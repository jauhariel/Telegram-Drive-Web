import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { DatabaseSync } from 'node:sqlite';
import { randomToken } from './crypto.js';
import { HttpError } from './errors.js';

export const BACKUP_FORMAT = 'telegram-drive-web-backup';
export const BACKUP_VERSION = 1;
export const BACKUP_EXTENSION = '.tdbackup';

const MAX_RESTORE_OUTPUT_BYTES = 512 * 1024 * 1024;
const REQUIRED_TABLES = ['settings', 'app_sessions', 'folders', 'files', 'file_shares'];

function sha256Hex(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

export function backupFileName(date = new Date()) {
  const pad = (value) => String(value).padStart(2, '0');
  const stamp = `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}-${pad(
    date.getUTCHours(),
  )}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}`;
  return `telegram-drive-backup-${stamp}${BACKUP_EXTENSION}`;
}

export function createBackupBuffer({ store, secretKey, appConfig }) {
  if (!secretKey || secretKey.length !== 32) {
    throw new HttpError(500, 'BACKUP_KEY_MISSING', 'The server encryption key is not available.');
  }
  if (!store || typeof store.snapshotTo !== 'function') {
    throw new HttpError(500, 'BACKUP_UNAVAILABLE', 'The directory store cannot be backed up.');
  }
  const tempDir = path.join(appConfig.dataDir, 'tmp');
  fs.mkdirSync(tempDir, { recursive: true, mode: 0o700 });
  const snapshotPath = path.join(tempDir, `backup-${Date.now()}-${randomToken(6)}.db`);
  let dbBuffer;
  try {
    store.snapshotTo(snapshotPath);
    dbBuffer = fs.readFileSync(snapshotPath);
  } finally {
    fs.rmSync(snapshotPath, { force: true });
  }
  if (dbBuffer.length < 100 || dbBuffer.subarray(0, 16).toString('ascii') !== 'SQLite format 3\u0000') {
    throw new HttpError(500, 'BACKUP_FAILED', 'Could not create a valid database snapshot.');
  }
  const payload = {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    createdAt: new Date().toISOString(),
    appVersion: appConfig.version,
    secretKey: secretKey.toString('hex'),
    secretKeySha256: sha256Hex(secretKey),
    dbSha256: sha256Hex(dbBuffer),
    db: zlib.gzipSync(dbBuffer, { level: 6 }).toString('base64'),
  };
  return zlib.gzipSync(Buffer.from(JSON.stringify(payload), 'utf8'), { level: 6 });
}

export function parseBackupBuffer(input, { tempDir }) {
  if (!Buffer.isBuffer(input) || input.length === 0) {
    throw new HttpError(400, 'BACKUP_FILE_REQUIRED', 'Choose a backup file to import.');
  }
  let json;
  try {
    const raw = zlib.gunzipSync(input, { maxOutputLength: MAX_RESTORE_OUTPUT_BYTES });
    json = JSON.parse(raw.toString('utf8'));
  } catch {
    throw new HttpError(400, 'INVALID_BACKUP', 'This backup file is invalid or corrupted.');
  }
  if (!json || typeof json !== 'object' || json.format !== BACKUP_FORMAT) {
    throw new HttpError(400, 'INVALID_BACKUP', 'This backup file is invalid or corrupted.');
  }
  if (Number(json.version) !== BACKUP_VERSION) {
    throw new HttpError(
      400,
      'BACKUP_VERSION_UNSUPPORTED',
      'This backup version is not supported by this server.',
    );
  }
  if (typeof json.secretKey !== 'string' || !/^[0-9a-fA-F]{64}$/.test(json.secretKey)) {
    throw new HttpError(400, 'INVALID_BACKUP', 'The backup encryption key is invalid.');
  }
  const secretKey = Buffer.from(json.secretKey, 'hex');
  if (json.secretKeySha256 && sha256Hex(secretKey) !== String(json.secretKeySha256).toLowerCase()) {
    throw new HttpError(400, 'INVALID_BACKUP', 'The backup encryption key checksum does not match.');
  }
  if (typeof json.db !== 'string' || !json.db) {
    throw new HttpError(400, 'INVALID_BACKUP', 'The backup database is missing.');
  }
  let dbBuffer;
  try {
    dbBuffer = zlib.gunzipSync(Buffer.from(json.db, 'base64'));
  } catch {
    throw new HttpError(400, 'INVALID_BACKUP', 'The backup database could not be decompressed.');
  }
  if (!json.dbSha256 || sha256Hex(dbBuffer) !== String(json.dbSha256).toLowerCase()) {
    throw new HttpError(400, 'INVALID_BACKUP', 'The backup database checksum does not match.');
  }
  if (dbBuffer.subarray(0, 16).toString('ascii') !== 'SQLite format 3\u0000') {
    throw new HttpError(400, 'INVALID_BACKUP', 'The backup database is not a valid SQLite file.');
  }
  fs.mkdirSync(tempDir, { recursive: true, mode: 0o700 });
  const checkPath = path.join(tempDir, `restore-check-${Date.now()}-${randomToken(6)}.db`);
  try {
    fs.writeFileSync(checkPath, dbBuffer, { mode: 0o600 });
    let db;
    try {
      db = new DatabaseSync(checkPath);
      const integrity = db.prepare('PRAGMA integrity_check').all();
      const first = integrity[0] ? Object.values(integrity[0])[0] : null;
      if (first !== 'ok') {
        throw new Error('integrity check failed');
      }
      const tables = new Set(
        db
          .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
          .all()
          .map((row) => String(row.name)),
      );
      for (const table of REQUIRED_TABLES) {
        if (!tables.has(table)) throw new Error(`missing table ${table}`);
      }
    } catch {
      throw new HttpError(400, 'INVALID_BACKUP', 'The backup database failed validation.');
    } finally {
      try {
        db?.close();
      } catch {
        // Temp database already closed.
      }
    }
  } finally {
    fs.rmSync(checkPath, { force: true });
  }
  return {
    dbBuffer,
    secretKey,
    meta: {
      createdAt: typeof json.createdAt === 'string' ? json.createdAt : null,
      appVersion: typeof json.appVersion === 'string' ? json.appVersion : null,
    },
  };
}

export function stageRestore({ dataDir, backup }) {
  const stagingDir = path.join(dataDir, `restore-staging-${randomToken(8)}`);
  const pendingDir = path.join(dataDir, 'restore-pending');
  fs.mkdirSync(stagingDir, { recursive: true, mode: 0o700 });
  try {
    fs.writeFileSync(path.join(stagingDir, 'drive.db'), backup.dbBuffer, { mode: 0o600 });
    fs.writeFileSync(path.join(stagingDir, 'secret.key'), `${backup.secretKey.toString('hex')}\n`, {
      mode: 0o600,
    });
    fs.writeFileSync(
      path.join(stagingDir, 'manifest.json'),
      JSON.stringify({ ...backup.meta, stagedAt: new Date().toISOString() }),
      { mode: 0o600 },
    );
    fs.rmSync(pendingDir, { recursive: true, force: true });
    fs.renameSync(stagingDir, pendingDir);
  } catch (error) {
    fs.rmSync(stagingDir, { recursive: true, force: true });
    if (error instanceof HttpError) throw error;
    throw new HttpError(500, 'RESTORE_STAGE_FAILED', 'Could not stage the backup for restore.');
  }
}

/**
 * Apply a staged restore before the store/provider are opened at startup.
 * Replacing both files before opening SQLite guarantees the restored session
 * and directory index are always decrypted with the matching secret key.
 */
export function applyPendingRestore(dataDir) {
  const pendingDir = path.join(dataDir, 'restore-pending');
  if (!fs.existsSync(pendingDir)) return false;
  const pendingDb = path.join(pendingDir, 'drive.db');
  const pendingKey = path.join(pendingDir, 'secret.key');
  if (!fs.existsSync(pendingDb) || !fs.existsSync(pendingKey)) {
    fs.rmSync(pendingDir, { recursive: true, force: true });
    return false;
  }
  fs.mkdirSync(dataDir, { recursive: true, mode: 0o700 });
  const tmpDb = path.join(dataDir, `.restore-drive-${randomToken(6)}.db`);
  const tmpKey = path.join(dataDir, `.restore-key-${randomToken(6)}.tmp`);
  try {
    fs.copyFileSync(pendingDb, tmpDb);
    fs.copyFileSync(pendingKey, tmpKey);
    try {
      fs.chmodSync(tmpDb, 0o600);
      fs.chmodSync(tmpKey, 0o600);
    } catch {
      // chmod is best effort on Windows.
    }
    for (const suffix of ['', '-wal', '-shm']) {
      fs.rmSync(path.join(dataDir, `drive.db${suffix}`), { force: true });
    }
    fs.rmSync(path.join(dataDir, 'secret.key'), { force: true });
    fs.renameSync(tmpDb, path.join(dataDir, 'drive.db'));
    fs.renameSync(tmpKey, path.join(dataDir, 'secret.key'));
    fs.rmSync(pendingDir, { recursive: true, force: true });
    return true;
  } catch (error) {
    fs.rmSync(tmpDb, { force: true });
    fs.rmSync(tmpKey, { force: true });
    throw error;
  }
}
