import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import express from 'express';
import multer from 'multer';
import { config as defaultConfig } from './config.js';
import {
  getSessionFromRequest,
  hasAdminPassword,
  registerAuthRoutes,
  requireAuth,
  sameOriginGuard,
} from './auth.js';
import {
  backupFileName,
  createBackupBuffer,
  parseBackupBuffer,
  stageRestore,
} from './backup.js';
import {
  decryptSecret,
  encryptSecret,
  hashPassword,
  randomToken,
  sha256,
  verifyPassword,
} from './crypto.js';
import { HttpError, normalizeTelegramError } from './errors.js';
import {
  contentDisposition,
  inlineContentType,
  safeDisplayName,
} from './files.js';
import {
  createUploadProgress,
  updateUploadProgress,
  getUploadProgress,
} from './upload-progress.js';
import { ZipStreamWriter } from './zip.js';

function asyncHandler(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

function decodeOriginalName(name) {
  const value = String(name || 'file');
  try {
    const decoded = Buffer.from(value, 'latin1').toString('utf8');
    if (!decoded.includes('\uFFFD')) return decoded;
  } catch {
    // Keep the original name when it is not latin1-encoded UTF-8.
  }
  return value;
}

function parseRangeHeader(header, size) {
  const text = String(header || '').trim();
  if (!text) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(text);
  if (!match || (match[1] === '' && match[2] === '')) return 'invalid';
  let start;
  let end;
  if (match[1] === '') {
    const suffix = Number.parseInt(match[2], 10);
    if (!Number.isFinite(suffix) || suffix <= 0) return 'invalid';
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = Number.parseInt(match[1], 10);
    end = match[2] === '' ? size - 1 : Number.parseInt(match[2], 10);
  }
  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start > end) {
    return 'invalid';
  }
  if (start >= size) return 'unsatisfiable';
  end = Math.min(end, size - 1);
  return { start, end };
}

function toInt(value, fallback) {
  const parsed = Number.parseInt(String(value ?? ''), 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function createApp({
  store,
  provider,
  indexer,
  appConfig = defaultConfig,
  secretKey = null,
  requestRestart = null,
}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', appConfig.trustProxy ? 1 : false);

  const publicDir = path.join(appConfig.webRoot, 'public');
  const uploadDir = path.join(appConfig.dataDir, 'tmp');
  fs.mkdirSync(uploadDir, { recursive: true, mode: 0o700 });
  const instanceId = randomToken(8);
  const shareSigningKey = secretKey || crypto.randomBytes(32);
  const shareUnlockFailures = new Map();

  const upload = multer({
    storage: multer.diskStorage({
      destination: (req, file, callback) => callback(null, uploadDir),
      filename: (req, file, callback) => callback(null, `${Date.now()}-${randomToken(8)}.upload`),
    }),
    limits: {
      fileSize: appConfig.maxUploadBytes,
      files: 1,
      fields: 4,
    },
  });

  const backupUpload = multer({
    storage: multer.diskStorage({
      destination: (req, file, callback) => callback(null, uploadDir),
      filename: (req, file, callback) => callback(null, `${Date.now()}-${randomToken(8)}.tdbackup`),
    }),
    limits: {
      fileSize: Math.min(appConfig.maxUploadBytes, 512 * 1024 * 1024),
      files: 1,
      fields: 4,
    },
  });

  const MAX_CHUNK_BYTES = 16 * 1024 * 1024;
  const MAX_CHUNK_COUNT = 1024;
  const CHUNKED_UPLOAD_TTL_MS = 6 * 60 * 60 * 1000;
  const chunkUpload = multer({
    storage: multer.diskStorage({
      destination: (req, file, callback) => callback(null, uploadDir),
      filename: (req, file, callback) => callback(null, `${Date.now()}-${randomToken(8)}.chunk`),
    }),
    limits: {
      fileSize: MAX_CHUNK_BYTES,
      files: 1,
      fields: 4,
    },
  });
  const chunkedUploads = new Map();
  const pruneChunkedUploads = () => {
    const now = Date.now();
    for (const [id, session] of chunkedUploads) {
      if (now - session.updatedAt > CHUNKED_UPLOAD_TTL_MS) {
        chunkedUploads.delete(id);
        fs.rm(session.partPath, { force: true }, () => {});
      }
    }
  };

  const parseCookieHeader = (header) => {
    const cookies = {};
    for (const part of String(header || '').split(';')) {
      const index = part.indexOf('=');
      if (index < 0) continue;
      const key = part.slice(0, index).trim();
      if (!key) continue;
      const value = part.slice(index + 1).trim();
      try {
        cookies[key] = decodeURIComponent(value);
      } catch {
        cookies[key] = value;
      }
    }
    return cookies;
  };

  const shareCookieSecure = (req) =>
    typeof appConfig.cookieSecure === 'boolean'
      ? appConfig.cookieSecure
      : Boolean(req.secure);

  const publicBaseUrl = (req) =>
    appConfig.publicUrl || `${req.protocol}://${req.get('host')}`;

  const isoFromShareSeconds = (seconds) =>
    seconds == null ? null : new Date(Number(seconds) * 1000).toISOString();

  const shareMetadata = (row, file) => ({
    name: file.name,
    size: Number(file.size || 0),
    mimeType: file.mimeType,
    ext: file.ext,
    kind: file.kind,
    createdAt: file.createdAt,
    isProtected: file.isProtected,
    hasPassword: Boolean(row.passwordHash),
    expiresAt: isoFromShareSeconds(row.expiresAt),
  });

  const resolveShareRow = (token) => {
    const value = String(token || '');
    if (!value || value.length > 200) {
      throw new HttpError(404, 'SHARE_NOT_FOUND', 'Share link not found.');
    }
    const row = store.getShareByTokenHash(sha256(value));
    if (!row) throw new HttpError(404, 'SHARE_NOT_FOUND', 'Share link not found.');
    if (row.revoked) throw new HttpError(410, 'SHARE_REVOKED', 'This share link was revoked.');
    if (row.expiresAt && row.expiresAt * 1000 <= Date.now()) {
      throw new HttpError(410, 'SHARE_EXPIRED', 'This share link has expired.');
    }
    return row;
  };

  const sharedFileFor = (row) => {
    const folder = store.getFolder(row.folderId);
    const file = store.getFile(row.folderId, row.messageId);
    if (!folder || !folder.available || !file) {
      throw new HttpError(404, 'SHARE_FILE_UNAVAILABLE', 'The shared file is no longer available.');
    }
    return { folder, file };
  };

  const shareCookieName = (row) => `tdw_share_${row.id}`;

  const shareUnlockValue = (row) => {
    const expires = Math.floor(Date.now() / 1000) + 3600;
    const signature = crypto
      .createHmac('sha256', shareSigningKey)
      .update(`share:${row.id}:${row.tokenHash}:${expires}`)
      .digest('base64url');
    return { value: `${expires}.${signature}`, expires };
  };

  const isShareUnlocked = (req, row) => {
    if (!row.passwordHash) return true;
    const cookies = parseCookieHeader(req.headers.cookie);
    const raw = cookies[shareCookieName(row)];
    if (!raw) return false;
    const separator = raw.indexOf('.');
    if (separator < 0) return false;
    const expires = Number(raw.slice(0, separator));
    const signature = raw.slice(separator + 1);
    if (!Number.isFinite(expires) || expires < Math.floor(Date.now() / 1000)) return false;
    const expected = crypto
      .createHmac('sha256', shareSigningKey)
      .update(`share:${row.id}:${row.tokenHash}:${expires}`)
      .digest('base64url');
    const a = Buffer.from(signature);
    const b = Buffer.from(expected);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  };

  const shareTokenForRow = (row) => {
    try {
      return decryptSecret(shareSigningKey, row.tokenEnc);
    } catch {
      return null;
    }
  };

  const shareAdminPayload = (req, row) => {
    const token = shareTokenForRow(row);
    return {
      id: row.id,
      url: token ? `${publicBaseUrl(req)}/s/${encodeURIComponent(token)}` : null,
      fileName: row.fileName,
      fileSize: row.fileSize,
      hasPassword: Boolean(row.passwordHash),
      expiresAt: isoFromShareSeconds(row.expiresAt),
      expired: Boolean(row.expiresAt && row.expiresAt * 1000 <= Date.now()),
      createdAt: new Date(Number(row.createdAt) * 1000).toISOString(),
    };
  };

  const registerPublicShareRoutes = () => {
    app.get(
      '/api/public/share/:token',
      asyncHandler(async (req, res) => {
        const row = resolveShareRow(req.params.token);
        res.setHeader('Cache-Control', 'no-store');
        if (row.passwordHash && !isShareUnlocked(req, row)) {
          return res.json({
            requiresPassword: true,
            hasPassword: true,
            expiresAt: isoFromShareSeconds(row.expiresAt),
          });
        }
        const { file } = sharedFileFor(row);
        return res.json({
          requiresPassword: false,
          ...shareMetadata(row, file),
        });
      }),
    );

    app.post(
      '/api/public/share/:token/unlock',
      asyncHandler(async (req, res) => {
        const row = resolveShareRow(req.params.token);
        if (!row.passwordHash) {
          const { file } = sharedFileFor(row);
          return res.json({ ok: true, requiresPassword: false, ...shareMetadata(row, file) });
        }
        const failureKey = `${row.id}:${req.ip || req.socket?.remoteAddress || 'unknown'}`;
        const now = Date.now();
        const entry = shareUnlockFailures.get(failureKey);
        if (entry && entry.resetAt > now && entry.count >= 8) {
          throw new HttpError(429, 'SHARE_RATE_LIMITED', 'Too many attempts. Try again later.');
        }
        const password = typeof req.body?.password === 'string' ? req.body.password : '';
        if (!verifyPassword(password, row.passwordHash)) {
          if (!entry || entry.resetAt <= now) {
            shareUnlockFailures.set(failureKey, { count: 1, resetAt: now + 15 * 60 * 1000 });
          } else {
            entry.count += 1;
          }
          await new Promise((resolve) => setTimeout(resolve, 250));
          throw new HttpError(401, 'SHARE_PASSWORD_INVALID', 'Incorrect share password.');
        }
        shareUnlockFailures.delete(failureKey);
        const { value, expires } = shareUnlockValue(row);
        res.cookie(shareCookieName(row), value, {
          httpOnly: true,
          sameSite: 'lax',
          secure: shareCookieSecure(req),
          path: '/',
          maxAge: 3600 * 1000,
        });
        const { file } = sharedFileFor(row);
        return res.json({ ok: true, requiresPassword: false, ...shareMetadata(row, file) });
      }),
    );

    const shareContent = (attachment) =>
      asyncHandler(async (req, res) => {
        const row = resolveShareRow(req.params.token);
        if (row.passwordHash && !isShareUnlocked(req, row)) {
          throw new HttpError(
            401,
            'SHARE_PASSWORD_REQUIRED',
            'Unlock this share link with its password first.',
          );
        }
        const { folder, file } = sharedFileFor(row);
        await streamStoredFile(req, res, folder, file, attachment, {
          cacheControl: 'private, no-store',
        });
      });

    app.get('/api/public/share/:token/raw', shareContent(false));
    app.get('/api/public/share/:token/download', shareContent(true));
  };

  const registerBackupRoutes = () => {
    app.get(
      '/api/backup/download',
      requireAuth(store),
      asyncHandler(async (req, res) => {
        const buffer = createBackupBuffer({ store, secretKey, appConfig });
        const filename = backupFileName();
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('Content-Type', 'application/octet-stream');
        res.setHeader('Content-Disposition', contentDisposition('attachment', filename));
        res.setHeader('Content-Length', String(buffer.length));
        res.end(buffer);
      }),
    );

    const restoreHandler = asyncHandler(async (req, res) => {
      if (!req.file?.path) {
        throw new HttpError(400, 'BACKUP_FILE_REQUIRED', 'Choose a backup file to import.');
      }
      let parsed;
      try {
        const buffer = fs.readFileSync(req.file.path);
        parsed = parseBackupBuffer(buffer, { tempDir: uploadDir });
      } finally {
        fs.rmSync(req.file.path, { force: true });
      }
      stageRestore({ dataDir: appConfig.dataDir, backup: parsed });
      const restarting = Boolean(requestRestart);
      if (restarting) {
        res.on('finish', () => {
          setTimeout(() => {
            try {
              requestRestart();
            } catch {
              // The restart callback should not keep the HTTP response open.
            }
          }, 150);
        });
      }
      res.json({ ok: true, restarting, instanceId, meta: parsed.meta });
    });

    app.post('/api/backup/restore', (req, res, next) => {
      if (hasAdminPassword(store) && !getSessionFromRequest(req, store)) {
        return res.status(401).json({ error: 'Authentication required', code: 'UNAUTHORIZED' });
      }
      return backupUpload.single('file')(req, res, (error) => {
        if (error instanceof multer.MulterError) {
          if (error.code === 'LIMIT_FILE_SIZE') {
            return next(
              new HttpError(413, 'BACKUP_TOO_LARGE', 'The backup file is too large to import.'),
            );
          }
          return next(new HttpError(400, 'UPLOAD_ERROR', error.message || 'Upload failed.'));
        }
        if (error) return next(error);
        return restoreHandler(req, res, next);
      });
    });
  };

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    // The public share page never loads the Turnstile widget, so keep its CSP
    // limited to same-origin assets. The admin panel needs Cloudflare's script
    // and iframe origins for Turnstile verification.
    const challenge = req.path.startsWith('/s/') ? '' : ' https://challenges.cloudflare.com';
    res.setHeader(
      'Content-Security-Policy',
      `default-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; frame-src 'self' blob:${challenge}; style-src 'self' 'unsafe-inline'; script-src 'self'${challenge}; connect-src 'self'${challenge}; base-uri 'none'; form-action 'self'; object-src 'none'`,
    );
    next();
  });

  app.use(express.json({ limit: '128kb' }));
  app.use(express.urlencoded({ extended: false, limit: '128kb' }));
  app.use('/api', sameOriginGuard);

  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      version: appConfig.version,
      demoMode: appConfig.demoMode,
      instanceId,
    });
  });

  registerAuthRoutes(app, store);
  registerPublicShareRoutes();
  registerBackupRoutes();

  app.use('/api', requireAuth(store));

  const statusPayload = () => ({
    version: appConfig.version,
    demo: appConfig.demoMode,
    telegram: provider.status(),
    stats: store.getStats(),
    sync: indexer.getSyncOverview(),
  });

  app.get('/api/status', (req, res) => {
    if (provider.status().authorized) indexer.maybeDiscover();
    res.json(statusPayload());
  });

  // Telegram account connection ------------------------------------------------

  app.post(
    '/api/telegram/send-code',
    asyncHandler(async (req, res) => {
      const result = await provider.sendCode(req.body || {});
      res.json(result);
    }),
  );

  app.post(
    '/api/telegram/submit-code',
    asyncHandler(async (req, res) => {
      const result = await provider.submitCode(req.body || {});
      res.json(result);
    }),
  );

  app.post(
    '/api/telegram/submit-password',
    asyncHandler(async (req, res) => {
      const result = await provider.submitPassword(req.body || {});
      res.json(result);
    }),
  );

  app.post(
    '/api/telegram/reconnect',
    asyncHandler(async (req, res) => {
      const status = await provider.reconnect();
      res.json({ telegram: status, status: statusPayload() });
    }),
  );

  app.post(
    '/api/telegram/logout',
    asyncHandler(async (req, res) => {
      const status = await provider.logout();
      res.json({ telegram: status, status: statusPayload() });
    }),
  );

  // Folders --------------------------------------------------------------------

  app.get('/api/folders', (req, res) => {
    indexer.maybeDiscover();
    res.json({
      folders: indexer.getFoldersWithSync(),
      sync: indexer.getSyncOverview(),
    });
  });

  app.get('/api/overview', (req, res) => {
    indexer.maybeDiscover();
    res.json({
      folders: indexer.getFoldersWithSync(),
      sync: indexer.getSyncOverview(),
      stats: store.getStats(),
    });
  });

  app.post(
    '/api/folders/discover',
    asyncHandler(async (req, res) => {
      const folders = await indexer.discoverAndReturn();
      res.json({ folders, sync: indexer.getSyncOverview() });
    }),
  );

  app.post(
    '/api/folders',
    asyncHandler(async (req, res) => {
      const folder = await indexer.createFolder(req.body?.name, req.body?.parentId ?? null);
      res.status(201).json({
        folder: { ...folder, sync: indexer.getSyncState(folder.id) },
      });
    }),
  );

  app.patch(
    '/api/folders/:folderId',
    asyncHandler(async (req, res) => {
      const folder = await indexer.renameFolder(req.params.folderId, req.body?.name);
      res.json({
        folder: { ...folder, sync: indexer.getSyncState(folder.id) },
      });
    }),
  );

  app.post(
    '/api/folders/:folderId/move',
    asyncHandler(async (req, res) => {
      const folder = await indexer.moveFolder(req.params.folderId, req.body?.parentId ?? null);
      res.json({
        folder: { ...folder, sync: indexer.getSyncState(folder.id) },
      });
    }),
  );

  app.post(
    '/api/folders/archive',
    asyncHandler(async (req, res) => {
      const result = await indexer.archiveAllFolders();
      res.json(result);
    }),
  );

  app.delete(
    '/api/folders/:folderId',
    asyncHandler(async (req, res) => {
      await indexer.deleteFolder(req.params.folderId);
      res.json({ ok: true });
    }),
  );

  app.get(
    '/api/folders/:folderId/files',
    asyncHandler(async (req, res) => {
      const folderId = String(req.params.folderId);
      const folder = store.getFolder(folderId);
      if (!folder || !folder.available) {
        throw new HttpError(404, 'FOLDER_NOT_FOUND', 'Folder not found.');
      }
      indexer.ensureFresh(folderId);
      const result = store.listFiles(folderId, {
        search: req.query.search,
        sort: req.query.sort,
        order: req.query.order,
        kind: req.query.kind,
        page: toInt(req.query.page, 1),
        limit: toInt(req.query.limit, 24),
      });
      const sync = indexer.getSyncState(folderId);
      res.json({
        ...result,
        folder: { ...folder, sync },
        sync,
      });
    }),
  );

  app.post(
    '/api/folders/:folderId/sync',
    asyncHandler(async (req, res) => {
      const folder = store.getFolder(req.params.folderId);
      if (!folder) throw new HttpError(404, 'FOLDER_NOT_FOUND', 'Folder not found.');
      if (!provider.status().authorized) {
        throw new HttpError(409, 'TELEGRAM_NOT_CONNECTED', 'Connect your Telegram account first.');
      }
      const wait = req.query.wait === '1' || req.query.wait === 'true';
      if (wait) {
        await indexer.startSyncFolder(folder.id);
        const sync = indexer.getSyncState(folder.id);
        if (sync.state === 'error') {
          throw new HttpError(502, 'SYNC_FAILED', sync.error || 'Folder sync failed.');
        }
        return res.json({ sync, folder: store.getFolder(folder.id) });
      }
      indexer.startSyncFolder(folder.id).catch(() => {});
      return res.status(202).json({ sync: indexer.getSyncState(folder.id) });
    }),
  );

  app.get('/api/sync', (req, res) => {
    res.json(indexer.getSyncOverview());
  });

  app.post(
    '/api/sync',
    asyncHandler(async (req, res) => {
      if (!provider.status().authorized) {
        throw new HttpError(409, 'TELEGRAM_NOT_CONNECTED', 'Connect your Telegram account first.');
      }
      const wait = req.query.wait === '1' || req.query.wait === 'true';
      if (wait) {
        const overview = await indexer.startSyncAll({ wait: true });
        return res.json(overview);
      }
      indexer.startSyncAll({ wait: false });
      return res.status(202).json(indexer.getSyncOverview());
    }),
  );

  // Search and files -----------------------------------------------------------

  app.get(
    '/api/search',
    asyncHandler(async (req, res) => {
      const query = String(req.query.q || '').trim();
      const folderParam = req.query.folder ? String(req.query.folder) : '';
      const folderId = folderParam && folderParam !== 'all' ? folderParam : null;
      if (folderId) {
        const folder = store.getFolder(folderId);
        if (!folder || !folder.available) {
          throw new HttpError(404, 'FOLDER_NOT_FOUND', 'Folder not found.');
        }
      }
      const result = store.listFiles(folderId, {
        search: query,
        sort: req.query.sort || 'name',
        order: req.query.order || 'asc',
        kind: req.query.kind,
        page: toInt(req.query.page, 1),
        limit: toInt(req.query.limit, 24),
      });
      res.json({ ...result, query });
    }),
  );

  app.patch(
    '/api/files/:folderId/:messageId',
    asyncHandler(async (req, res) => {
      const file = await indexer.renameFile(
        req.params.folderId,
        toInt(req.params.messageId, -1),
        req.body?.name,
      );
      res.json({ file });
    }),
  );

  app.post(
    '/api/files/:folderId/:messageId/move',
    asyncHandler(async (req, res) => {
      const file = await indexer.moveFile(
        req.params.folderId,
        toInt(req.params.messageId, -1),
        req.body?.destinationFolderId,
      );
      res.json({ file });
    }),
  );

  app.delete(
    '/api/files/:folderId/:messageId',
    asyncHandler(async (req, res) => {
      await indexer.deleteFile(req.params.folderId, toInt(req.params.messageId, -1));
      res.json({ ok: true });
    }),
  );

  app.get(
    '/api/files/:folderId/:messageId/shares',
    asyncHandler(async (req, res) => {
      const folderId = String(req.params.folderId);
      const messageId = toInt(req.params.messageId, -1);
      const folder = store.getFolder(folderId);
      if (!folder || !folder.available) {
        throw new HttpError(404, 'FOLDER_NOT_FOUND', 'Folder not found.');
      }
      const file = store.getFile(folderId, messageId);
      if (!file) throw new HttpError(404, 'FILE_NOT_FOUND', 'File not found in the directory index.');
      const shares = store
        .listSharesForFile(folderId, messageId)
        .filter((share) => !share.revoked)
        .map((share) => shareAdminPayload(req, share));
      res.json({ shares });
    }),
  );

  app.post(
    '/api/files/:folderId/:messageId/share',
    asyncHandler(async (req, res) => {
      const folderId = String(req.params.folderId);
      const messageId = toInt(req.params.messageId, -1);
      const folder = store.getFolder(folderId);
      if (!folder || !folder.available) {
        throw new HttpError(404, 'FOLDER_NOT_FOUND', 'Folder not found.');
      }
      const file = store.getFile(folderId, messageId);
      if (!file) throw new HttpError(404, 'FILE_NOT_FOUND', 'File not found in the directory index.');

      let passwordHash = null;
      if (req.body?.password !== undefined && req.body?.password !== null) {
        const password = String(req.body.password);
        if (password.length > 0) {
          if (password.length < 4 || password.length > 128) {
            throw new HttpError(
              400,
              'INVALID_SHARE_PASSWORD',
              'Share password must be between 4 and 128 characters.',
            );
          }
          passwordHash = hashPassword(password);
        }
      }

      let expiresAt = null;
      if (
        req.body?.expiresInSeconds !== undefined &&
        req.body?.expiresInSeconds !== null &&
        req.body?.expiresInSeconds !== ''
      ) {
        const seconds = Number(req.body.expiresInSeconds);
        if (!Number.isFinite(seconds) || seconds <= 0 || seconds > 366 * 86400) {
          throw new HttpError(400, 'INVALID_EXPIRY', 'Share expiry is invalid.');
        }
        expiresAt = Math.floor(Date.now() / 1000) + Math.floor(seconds);
      }

      const id = crypto.randomUUID();
      const token = randomToken(24);
      const share = store.createShare({
        id,
        tokenHash: sha256(token),
        tokenEnc: encryptSecret(shareSigningKey, token),
        folderId,
        messageId,
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.mimeType,
        passwordHash,
        expiresAt,
      });
      res.status(201).json({ share: shareAdminPayload(req, share) });
    }),
  );

  app.get('/api/shares', (req, res) => {
    const shares = store
      .listActiveShares()
      .filter((share) => {
        const folder = store.getFolder(share.folderId);
        return Boolean(folder?.available && store.getFile(share.folderId, share.messageId));
      })
      .map((share) => shareAdminPayload(req, share));
    res.json({ shares });
  });

  app.delete(
    '/api/shares/:shareId',
    asyncHandler(async (req, res) => {
      const share = store.getShareById(req.params.shareId);
      if (!share) throw new HttpError(404, 'SHARE_NOT_FOUND', 'Share link not found.');
      store.revokeShare(share.id);
      res.json({ ok: true });
    }),
  );

  app.get(
    '/api/uploads/:uploadId/progress',
    asyncHandler(async (req, res) => {
      const progress = getUploadProgress(req.params.uploadId, req.auth?.tokenHash || null);
      if (!progress) {
        throw new HttpError(404, 'UPLOAD_NOT_FOUND', 'Upload progress not found.');
      }
      res.setHeader('Cache-Control', 'no-store');
      res.json(progress);
    }),
  );

  app.post(
    '/api/folders/:folderId/upload/chunk',
    (req, res, next) => {
      chunkUpload.single('file')(req, res, (error) => {
        if (error) return next(error);
        return next();
      });
    },
    asyncHandler(async (req, res) => {
      const chunkPath = req.file?.path || null;
      let session = null;
      try {
        if (!req.file) {
          throw new HttpError(400, 'FILE_REQUIRED', 'Choose a file to upload.');
        }
        const uploadId = String(req.get('x-upload-id') || '');
        if (!/^[A-Za-z0-9_-]{8,80}$/.test(uploadId)) {
          throw new HttpError(400, 'INVALID_UPLOAD_ID', 'Invalid upload id.');
        }
        const index = Number.parseInt(String(req.get('x-chunk-index') || ''), 10);
        const count = Number.parseInt(String(req.get('x-chunk-count') || ''), 10);
        const fileSize = Number.parseInt(String(req.get('x-file-size') || ''), 10);
        if (
          !Number.isInteger(index) ||
          !Number.isInteger(count) ||
          !Number.isInteger(fileSize) ||
          index < 0 ||
          count < 1 ||
          count > MAX_CHUNK_COUNT ||
          index >= count ||
          fileSize <= 0 ||
          fileSize > appConfig.maxUploadBytes
        ) {
          throw new HttpError(400, 'INVALID_CHUNK', 'Upload chunk metadata is invalid.');
        }
        const folderId = String(req.params.folderId);
        const folder = store.getFolder(folderId);
        if (!folder || !folder.available) {
          throw new HttpError(404, 'FOLDER_NOT_FOUND', 'Folder not found.');
        }
        const owner = req.auth?.tokenHash || null;
        pruneChunkedUploads();
        if (index === 0) {
          if (chunkedUploads.has(uploadId)) {
            throw new HttpError(409, 'UPLOAD_IN_PROGRESS', 'Upload is already in progress.');
          }
          let decodedName = '';
          try {
            decodedName = decodeURIComponent(String(req.get('x-file-name') || ''));
          } catch {
            decodedName = '';
          }
          let decodedType = '';
          try {
            decodedType = decodeURIComponent(String(req.get('x-file-type') || ''));
          } catch {
            decodedType = '';
          }
          session = {
            id: uploadId,
            owner,
            folderId,
            name: safeDisplayName(decodedName, 'file'),
            mimeType: decodedType || 'application/octet-stream',
            size: fileSize,
            totalChunks: count,
            nextIndex: 0,
            received: 0,
            partPath: path.join(uploadDir, `${uploadId}.part`),
            createdAt: Date.now(),
            updatedAt: Date.now(),
          };
          chunkedUploads.set(uploadId, session);
          createUploadProgress(uploadId, { owner, total: fileSize });
        } else {
          session = chunkedUploads.get(uploadId);
          if (!session) {
            throw new HttpError(
              404,
              'UPLOAD_SESSION_NOT_FOUND',
              'Upload session expired. Start the upload again.',
            );
          }
          if (session.owner !== owner || session.folderId !== folderId) {
            throw new HttpError(409, 'UPLOAD_SESSION_MISMATCH', 'Upload session does not match.');
          }
          if (
            session.size !== fileSize ||
            session.totalChunks !== count ||
            session.nextIndex !== index
          ) {
            throw new HttpError(
              409,
              'UPLOAD_CHUNK_OUT_OF_ORDER',
              'Upload chunk is out of order or does not match the session.',
            );
          }
        }
        if (session.received + req.file.size > session.size) {
          throw new HttpError(400, 'UPLOAD_TOO_LARGE', 'Upload chunks exceed the declared file size.');
        }
        await pipeline(
          fs.createReadStream(chunkPath),
          fs.createWriteStream(session.partPath, { flags: index === 0 ? 'w' : 'a' }),
        );
        session.received += req.file.size;
        session.nextIndex = index + 1;
        session.updatedAt = Date.now();
        updateUploadProgress(uploadId, owner, {
          phase: 'receiving',
          uploaded: session.received,
          total: session.size,
          ratio: session.size ? session.received / session.size : 0,
          error: null,
        });
        if (index < count - 1) {
          res.status(202).json({
            ok: true,
            received: session.received,
            next: session.nextIndex,
          });
          return;
        }
        if (session.received !== session.size || session.nextIndex !== session.totalChunks) {
          throw new HttpError(400, 'UPLOAD_INCOMPLETE', 'Upload is incomplete. Try again.');
        }
        chunkedUploads.delete(uploadId);
        const { partPath, name, mimeType, size: total, owner: sessionOwner } = session;
        updateUploadProgress(uploadId, sessionOwner, {
          phase: 'telegram',
          uploaded: 0,
          total,
          ratio: 0,
          error: null,
          code: null,
          result: null,
        });
        res.status(202).json({ ok: true, processing: true, uploadId });
        setImmediate(() => {
          indexer
            .uploadFile(folderId, {
              path: partPath,
              name,
              size: total,
              mimeType,
              onProgress: (ratio) => {
                const normalized = Math.min(1, Math.max(0, Number(ratio) || 0));
                updateUploadProgress(uploadId, sessionOwner, {
                  phase: normalized >= 0.999 ? 'finalizing' : 'telegram',
                  uploaded: Math.round(normalized * total),
                  total,
                  ratio: normalized,
                });
              },
            })
            .then((file) => {
              updateUploadProgress(uploadId, sessionOwner, {
                phase: 'done',
                uploaded: total,
                total,
                ratio: 1,
                error: null,
                code: null,
                result: file,
              });
            })
            .catch((error) => {
              updateUploadProgress(uploadId, sessionOwner, {
                phase: 'error',
                error: error?.message || 'Upload failed',
                code: error?.code || null,
                result: null,
              });
            })
            .finally(() => {
              fs.rm(partPath, { force: true }, () => {});
            });
        });
      } catch (error) {
        if (session && chunkedUploads.get(session.id) === session) {
          chunkedUploads.delete(session.id);
          fs.rm(session.partPath, { force: true }, () => {});
          updateUploadProgress(session.id, session.owner, {
            phase: 'error',
            error: error?.message || 'Upload failed',
            code: error?.code || null,
            result: null,
          });
        }
        throw error;
      } finally {
        if (chunkPath) {
          fs.rm(chunkPath, { force: true }, () => {});
        }
      }
    }),
  );

  app.post(
    '/api/folders/:folderId/upload',
    (req, res, next) => {
      const uploadId = req.get('x-upload-id');
      if (uploadId && /^[A-Za-z0-9_-]{8,80}$/.test(uploadId)) {
        req.uploadProgressId = uploadId;
        createUploadProgress(uploadId, {
          owner: req.auth?.tokenHash || null,
          total: Number(req.get('content-length')) || 0,
        });
      }
      next();
    },
    (req, res, next) => {
      upload.single('file')(req, res, (error) => {
        if (error) return next(error);
        return next();
      });
    },
    asyncHandler(async (req, res) => {
      const tempPath = req.file?.path || null;
      try {
        if (!req.file) {
          throw new HttpError(400, 'FILE_REQUIRED', 'Choose a file to upload.');
        }
        const folderId = String(req.params.folderId);
        const folder = store.getFolder(folderId);
        if (!folder || !folder.available) {
          throw new HttpError(404, 'FOLDER_NOT_FOUND', 'Folder not found.');
        }
        let name = decodeOriginalName(req.file.originalname);
        if (typeof req.body?.name === 'string' && req.body.name.trim()) {
          name = req.body.name;
        }
        name = safeDisplayName(name, 'file');
        const total = Number(req.file.size || 0);
        const progressId = req.uploadProgressId;
        const progressOwner = req.auth?.tokenHash || null;
        updateUploadProgress(progressId, progressOwner, {
          phase: 'telegram',
          uploaded: 0,
          total,
          ratio: 0,
          error: null,
        });
        try {
          const file = await indexer.uploadFile(folderId, {
            path: req.file.path,
            name,
            size: req.file.size,
            mimeType: req.file.mimetype || 'application/octet-stream',
            onProgress: (ratio) => {
              const normalized = Math.min(1, Math.max(0, Number(ratio) || 0));
              updateUploadProgress(progressId, progressOwner, {
                phase: normalized >= 0.999 ? 'finalizing' : 'telegram',
                uploaded: Math.round(normalized * total),
                ratio: normalized,
              });
            },
          });
          updateUploadProgress(progressId, progressOwner, {
            phase: 'done',
            uploaded: total,
            total,
            ratio: 1,
          });
          res.status(201).json({ file });
        } catch (error) {
          updateUploadProgress(progressId, progressOwner, {
            phase: 'error',
            error: error?.message || 'Upload failed',
          });
          throw error;
        }
      } finally {
        if (tempPath) {
          fs.rm(tempPath, { force: true }, () => {});
        }
      }
    }),
  );

  const streamStoredFile = async (req, res, folder, file, attachment, options = {}) => {
    const messageId = Number(file.id);
    const cacheControl = options.cacheControl || 'private, max-age=60';
    const totalSize = Math.max(0, Number(file.size || 0));
    let start = 0;
    let end = totalSize - 1;
    let partial = false;
    const rangeHeader = req.headers.range;
    if (rangeHeader) {
      const parsed = parseRangeHeader(rangeHeader, totalSize);
      if (parsed === 'invalid' || parsed === 'unsatisfiable' || totalSize === 0) {
        res.status(416);
        res.setHeader('Content-Range', `bytes */${totalSize}`);
        res.setHeader('Accept-Ranges', 'bytes');
        res.end();
        return;
      }
      if (parsed) {
        start = parsed.start;
        end = parsed.end;
        partial = true;
      }
    }
    const contentLength = totalSize === 0 ? 0 : end - start + 1;
    const contentType = attachment
      ? file.mimeType || 'application/octet-stream'
      : inlineContentType(file.mimeType, file.name);

    const applyHeaders = () => {
      res.status(partial ? 206 : 200);
      res.setHeader('Content-Type', contentType);
      res.setHeader(
        'Content-Disposition',
        contentDisposition(attachment ? 'attachment' : 'inline', file.name),
      );
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Cache-Control', cacheControl);
      if (!attachment) {
        // Inline previews are rendered in a same-origin iframe (PDF), img,
        // or media element. Permit only that embedding surface, never a
        // third-party page.
        res.removeHeader('X-Frame-Options');
        res.setHeader(
          'Content-Security-Policy',
          "default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; media-src 'self'; frame-ancestors 'self'",
        );
      }
      if (partial) res.setHeader('Content-Range', `bytes ${start}-${end}/${totalSize}`);
      if (totalSize > 0 || !rangeHeader) res.setHeader('Content-Length', String(contentLength));
    };

    if (req.method === 'HEAD' || contentLength === 0) {
      applyHeaders();
      res.end();
      return;
    }

    const controller = new AbortController();
    const abort = () => {
      if (!controller.signal.aborted) controller.abort();
    };
    const onResponseClose = () => {
      if (!res.writableEnded) abort();
    };
    res.on('close', onResponseClose);
    req.on('aborted', abort);

    const waitForDrain = () =>
      new Promise((resolve) => {
        if (controller.signal.aborted || res.destroyed) {
          resolve();
          return;
        }
        const done = () => {
          res.off('drain', done);
          res.off('close', done);
          controller.signal.removeEventListener('abort', done);
          resolve();
        };
        res.once('drain', done);
        res.once('close', done);
        controller.signal.addEventListener('abort', done, { once: true });
      });

    const writeChunk = async (chunk) => {
      if (!res.write(chunk)) await waitForDrain();
    };

    const iterator = provider
      .downloadStream(folder, messageId, { start, end, signal: controller.signal })
      [Symbol.asyncIterator]();
    try {
      let first;
      try {
        first = await iterator.next();
      } catch (error) {
        if (controller.signal.aborted) {
          res.destroy();
          return;
        }
        if (!res.headersSent) throw error;
        res.destroy();
        return;
      }
      if (controller.signal.aborted) {
        res.destroy();
        return;
      }
      if (first.done) {
        applyHeaders();
        res.end();
        return;
      }
      applyHeaders();
      let remaining = contentLength;
      let chunk = first.value;
      try {
        while (remaining > 0 && !controller.signal.aborted && !res.destroyed) {
          let part = chunk;
          if (part.length > remaining) part = part.subarray(0, remaining);
          if (part.length > 0) {
            remaining -= part.length;
            await writeChunk(part);
          }
          if (remaining <= 0) break;
          const next = await iterator.next();
          if (next.done) break;
          chunk = next.value;
        }
        if (controller.signal.aborted || res.destroyed) {
          if (!res.destroyed) res.destroy();
          return;
        }
        if (!res.writableEnded) res.end();
      } catch {
        if (!res.writableEnded) res.destroy();
      }
    } finally {
      res.off('close', onResponseClose);
      req.off('aborted', abort);
      // Always close the async generator. Leaving it suspended at `yield`
      // keeps the Telegram download slot acquired in teleproto forever, so
      // subsequent downloads queue until they time out.
      abort();
      try {
        await iterator.return?.();
      } catch {
        // Closing the download iterator is best effort.
      }
    }
  };

  const sendFile = (attachment) =>
    asyncHandler(async (req, res) => {
      const folderId = String(req.params.folderId);
      const messageId = toInt(req.params.messageId, -1);
      const folder = store.getFolder(folderId);
      if (!folder || !folder.available) {
        throw new HttpError(404, 'FOLDER_NOT_FOUND', 'Folder not found.');
      }
      const file = store.getFile(folderId, messageId);
      if (!file) throw new HttpError(404, 'FILE_NOT_FOUND', 'File not found in the directory index.');
      await streamStoredFile(req, res, folder, file, attachment);
    });

  app.get('/api/files/:folderId/:messageId/download', sendFile(true));
  app.get('/api/files/:folderId/:messageId/raw', sendFile(false));

  app.post(
    '/api/downloads/archive',
    asyncHandler(async (req, res) => {
      let rawItems = req.body?.items;
      if (typeof rawItems === 'string') {
        try {
          rawItems = JSON.parse(rawItems);
        } catch {
          rawItems = null;
        }
      }
      if (!Array.isArray(rawItems) || rawItems.length === 0) {
        throw new HttpError(400, 'ARCHIVE_EMPTY', 'Choose at least one file to download.');
      }
      if (rawItems.length > 200) {
        throw new HttpError(400, 'ARCHIVE_TOO_LARGE', 'Select at most 200 files per ZIP archive.');
      }
      const seen = new Set();
      const entries = [];
      for (const item of rawItems) {
        const folderId = String(item?.folderId ?? '');
        const messageId = Number(item?.id ?? item?.messageId);
        if (!folderId || !Number.isInteger(messageId) || messageId < 0) {
          throw new HttpError(400, 'ARCHIVE_INVALID_ITEM', 'One of the selected files is invalid.');
        }
        const key = `${folderId}:${messageId}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const folder = store.getFolder(folderId);
        if (!folder || !folder.available) {
          throw new HttpError(404, 'FOLDER_NOT_FOUND', 'Folder not found.');
        }
        const file = store.getFile(folderId, messageId);
        if (!file) {
          throw new HttpError(404, 'FILE_NOT_FOUND', 'File not found in the directory index.');
        }
        entries.push({ folder, file });
      }
      if (!entries.length) {
        throw new HttpError(400, 'ARCHIVE_EMPTY', 'Choose at least one file to download.');
      }

      const folderNames = new Set(entries.map((entry) => entry.folder.name));
      const baseName = folderNames.size === 1 ? entries[0].folder.name : 'Telegram Drive';
      const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
      const safeBase =
        String(baseName || 'Telegram Drive')
          .replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_')
          .trim()
          .slice(0, 80) || 'Telegram Drive';
      const filename = `${safeBase} - ${stamp}.zip`;

      const controller = new AbortController();
      const onClose = () => {
        if (!res.writableEnded) controller.abort();
      };
      const onAborted = () => controller.abort();
      res.on('close', onClose);
      req.on('aborted', onAborted);

      res.status(200);
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', contentDisposition('attachment', filename));
      res.setHeader('Cache-Control', 'private, no-store');

      const waitForDrain = () =>
        new Promise((resolve) => {
          if (controller.signal.aborted || res.destroyed) {
            resolve();
            return;
          }
          const done = () => {
            res.off('drain', done);
            res.off('close', done);
            controller.signal.removeEventListener('abort', done);
            resolve();
          };
          res.once('drain', done);
          res.once('close', done);
          controller.signal.addEventListener('abort', done, { once: true });
        });
      const zip = new ZipStreamWriter(async (chunk) => {
        if (controller.signal.aborted || res.destroyed) throw new Error('ARCHIVE_ABORTED');
        if (!res.write(chunk)) await waitForDrain();
        if (controller.signal.aborted || res.destroyed) throw new Error('ARCHIVE_ABORTED');
      });

      try {
        for (const { folder, file } of entries) {
          if (controller.signal.aborted || res.destroyed) break;
          const createdAt = file.createdAt ? new Date(file.createdAt) : new Date();
          const source = (async function* () {
            const iterator = provider
              .downloadStream(folder, Number(file.id), { signal: controller.signal })
              [Symbol.asyncIterator]();
            try {
              while (true) {
                if (controller.signal.aborted) break;
                const step = await iterator.next();
                if (step.done) break;
                yield step.value;
              }
            } finally {
              try {
                await iterator.return?.();
              } catch {
                // Closing the download iterator is best effort.
              }
            }
          })();
          await zip.addStream(file.name, source, { date: createdAt });
        }
        if (!controller.signal.aborted && !res.destroyed) await zip.finish();
        if (!res.writableEnded && !res.destroyed) res.end();
      } catch (error) {
        if (controller.signal.aborted || res.destroyed) return;
        if (!res.headersSent) throw error;
        res.destroy(error);
      } finally {
        res.off('close', onClose);
        req.off('aborted', onAborted);
      }
    }),
  );

  app.use('/api', (req, res) => {
    res.status(404).json({ error: 'API route not found', code: 'NOT_FOUND' });
  });

  // Static frontend -------------------------------------------------------------

  app.get('/s/:token', (req, res) => {
    res.sendFile(path.join(publicDir, 'share.html'));
  });

  app.use(
    express.static(publicDir, {
      index: false,
      etag: true,
      maxAge: 0,
    }),
  );

  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api/')) {
      return res.sendFile(path.join(publicDir, 'index.html'));
    }
    return next();
  });

  app.use((req, res) => {
    res.status(404).send('Not found');
  });

  // Error handling --------------------------------------------------------------

  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    let normalized;
    if (error instanceof multer.MulterError) {
      if (error.code === 'LIMIT_FILE_SIZE') {
        normalized = new HttpError(
          413,
          'FILE_TOO_LARGE',
          `File exceeds the upload limit of ${appConfig.maxUploadBytes} bytes.`,
        );
      } else {
        normalized = new HttpError(400, 'UPLOAD_ERROR', error.message || 'Upload failed.');
      }
    } else if (error instanceof HttpError) {
      normalized = error;
    } else if (error?.type === 'entity.parse.failed' || error instanceof SyntaxError) {
      normalized = new HttpError(400, 'INVALID_JSON', 'Request body must be valid JSON.');
    } else {
      normalized = normalizeTelegramError(error);
    }
    if (normalized.status >= 500 && appConfig.logLevel !== 'silent') {
      console.error(`[error] ${req.method} ${req.path}: ${normalized.code} ${normalized.message}`);
    }
    res.status(normalized.status || 500).json({
      error: normalized.message || 'Unexpected server error',
      code: normalized.code || 'SERVER_ERROR',
    });
  });

  return app;
}
