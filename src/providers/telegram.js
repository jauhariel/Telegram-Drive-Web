import bigInt from 'big-integer';
import {
  TelegramClient,
  Api,
  Logger,
  TcpTransport,
  SocksTransport,
  HttpProxyTransport,
  WebSocketTransport,
} from 'teleproto';
import { StringSession } from 'teleproto/sessions';
import { CustomFile } from 'teleproto/client/uploads';
import { decryptSecret, encryptSecret } from '../crypto.js';
import { HttpError } from '../errors.js';
import { classifyFile, fileExtension, isProtectedName, safeDisplayName } from '../files.js';
import { folderDisplayName } from '../db.js';

const SESSION_KEY = 'telegram_session_enc';
const API_ID_KEY = 'telegram_api_id';
const API_HASH_KEY = 'telegram_api_hash_enc';

const TELEGRAM_FOLDER_MARKER = '[telegram-drive-folder]';
const TELEGRAM_FOLDER_ABOUT = `Telegram Drive Storage Folder\n${TELEGRAM_FOLDER_MARKER}`;

function maskPhone(phone) {
  const text = String(phone || '');
  if (text.length <= 4) return '••••';
  return `${'•'.repeat(Math.max(0, text.length - 4))}${text.slice(-4)}`;
}

function normalizePhone(value) {
  return String(value || '').trim().replace(/[\s\-().]/g, '');
}

function defaultDocumentName(mimeType) {
  const mime = String(mimeType || '').toLowerCase();
  if (mime.startsWith('video/')) {
    if (mime.includes('webm')) return 'Video.webm';
    if (mime.includes('quicktime')) return 'Video.mov';
    return 'Video.mp4';
  }
  if (mime.startsWith('audio/')) {
    if (mime.includes('mpeg')) return 'Audio.mp3';
    if (mime.includes('ogg')) return 'Audio.ogg';
    if (mime.includes('wav')) return 'Audio.wav';
    if (mime.includes('flac')) return 'Audio.flac';
    return 'Audio.m4a';
  }
  if (mime.startsWith('image/')) {
    if (mime.includes('png')) return 'Image.png';
    if (mime.includes('webp')) return 'Image.webp';
    if (mime.includes('gif')) return 'Image.gif';
    return 'Image.jpg';
  }
  return 'Document.bin';
}

function toIsoFromSeconds(seconds) {
  const value = Number(seconds);
  return new Date((Number.isFinite(value) ? value : Math.floor(Date.now() / 1000)) * 1000).toISOString();
}

function isTL(value, constructor, className) {
  return Boolean(value && (value instanceof constructor || value.className === className));
}

function photoByteSize(photo) {
  const sizes = Array.isArray(photo?.sizes) ? photo.sizes : [];
  for (let index = sizes.length - 1; index >= 0; index -= 1) {
    const size = sizes[index];
    if (Array.isArray(size?.sizes) && size.sizes.length) {
      return Number(size.sizes[size.sizes.length - 1] || 0);
    }
    if (size?.size != null) return Number(size.size);
    if (size?.bytes?.length) return size.bytes.length;
  }
  return 0;
}

function publicUser(user) {
  if (!user) return null;
  return {
    id: user.id != null ? String(user.id) : null,
    firstName: user.firstName || user.first_name || '',
    lastName: user.lastName || user.last_name || '',
    username: user.username || null,
  };
}

function positiveNumber(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function withTimeout(promise, ms, message, code = 'TELEGRAM_TIMEOUT') {
  if (!ms || ms <= 0) return promise;
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(
        () => reject(new HttpError(504, code, message)),
        ms,
      );
    }),
  ]).finally(() => clearTimeout(timer));
}

const SESSION_INVALID_CODES = new Set([
  'AUTH_KEY_UNREGISTERED',
  'AUTH_KEY_INVALID',
  'AUTH_KEY_DUPLICATED',
  'SESSION_REVOKED',
  'SESSION_EXPIRED',
]);

function telegramErrorCode(error) {
  const raw = String(error?.errorMessage || error?.message || error || '');
  const match = /^[A-Z][A-Z0-9_]+/.exec(raw);
  return match ? match[0] : '';
}

function connectionErrorMessage(error, modeLabel) {
  const detail = String(error?.message || error || 'unknown error')
    .replace(/\s+/g, ' ')
    .slice(0, 240);
  return (
    `Tidak dapat terhubung ke Telegram (${detail}). Periksa koneksi internet/VPS, ` +
    `lalu coba lagi. Jika jaringan memblokir Telegram, atur TELEGRAM_TRANSPORT=websocket ` +
    `atau TELEGRAM_PROXY_URL di .env dan restart server. (mode: ${modeLabel})`
  );
}

export class TelegramProvider {
  constructor({ store, secretKey, config = {} }) {
    this.name = 'telegram';
    this.demo = false;
    this.store = store;
    this.secretKey = secretKey;
    this.config = config || {};
    this.timeoutSeconds = positiveNumber(this.config.telegramTimeoutSeconds, 15);
    this.connectRetries = Math.floor(positiveNumber(this.config.telegramConnectRetries, 3));
    this.reconnectRetries = Math.floor(
      positiveNumber(this.config.telegramReconnectRetries, 3),
    );
    this.operationTimeoutMs =
      positiveNumber(this.config.telegramOperationTimeoutSeconds, 60) * 1000;
    this.idleTimeoutMs = positiveNumber(this.config.telegramIdleTimeoutSeconds, 90) * 1000;
    this.connectWaitMs = positiveNumber(this.config.telegramConnectWaitSeconds, 75) * 1000;
    this.client = null;
    this.sessionString = null;
    this.authorized = false;
    this.initialized = false;
    this.initializing = false;
    this.initPromise = null;
    this.pending = null;
    this.me = null;
    this.lastError = null;
  }

  describeTransport() {
    if (this.config.telegramProxyUrl) return 'proxy';
    const mode = String(this.config.telegramTransport || 'tcp').trim().toLowerCase();
    if (mode === 'websocket' || mode === 'ws') return 'websocket';
    return mode || 'tcp';
  }

  buildTransport() {
    const proxyUrl = this.config.telegramProxyUrl;
    const proxyTimeout = positiveNumber(this.config.telegramProxyTimeoutSeconds, 10);
    if (proxyUrl) {
      let url;
      try {
        url = new URL(proxyUrl);
      } catch {
        throw new HttpError(
          500,
          'INVALID_TELEGRAM_PROXY',
          'TELEGRAM_PROXY_URL tidak valid. Contoh: socks5://user:pass@127.0.0.1:1080 atau http://127.0.0.1:8080',
        );
      }
      const protocol = url.protocol.toLowerCase();
      const host = url.hostname.replace(/^\[|\]$/g, '');
      const port = url.port ? Number.parseInt(url.port, 10) : null;
      if (!host) {
        throw new HttpError(500, 'INVALID_TELEGRAM_PROXY', 'TELEGRAM_PROXY_URL tidak memiliki host.');
      }
      const username = url.username ? decodeURIComponent(url.username) : undefined;
      const password = url.password ? decodeURIComponent(url.password) : undefined;
      if (protocol === 'socks5:' || protocol === 'socks:' || protocol === 'socks4:') {
        const isSocks4 = protocol === 'socks4:';
        return new SocksTransport({
          host,
          port: port || 1080,
          version: isSocks4 ? 4 : 5,
          username: isSocks4 ? undefined : username,
          password: isSocks4 ? undefined : password,
          timeout: proxyTimeout,
        });
      }
      if (protocol === 'http:' || protocol === 'https:') {
        return new HttpProxyTransport({
          host,
          port: port || (protocol === 'https:' ? 443 : 8080),
          username,
          password,
          tls: protocol === 'https:',
          timeout: proxyTimeout,
        });
      }
      throw new HttpError(
        500,
        'INVALID_TELEGRAM_PROXY',
        `Protokol proxy "${protocol}" belum didukung. Gunakan socks5://, socks4://, http://, atau https://.`,
      );
    }
    const mode = this.describeTransport();
    if (mode === 'websocket' || mode === 'ws') return new WebSocketTransport();
    if (mode === 'tcp') return new TcpTransport();
    throw new HttpError(
      500,
      'INVALID_TELEGRAM_TRANSPORT',
      'TELEGRAM_TRANSPORT harus bernilai tcp atau websocket.',
    );
  }

  buildClient(sessionString, apiId, apiHash) {
    const transport = this.buildTransport();
    const logger = new Logger(this.config.logLevel === 'silent' ? 'none' : 'warn');
    const client = new TelegramClient(new StringSession(sessionString || ''), apiId, apiHash, {
      transport,
      useIPV6: Boolean(this.config.telegramUseIpv6),
      connectionRetries: this.connectRetries,
      reconnectRetries: this.reconnectRetries,
      requestRetries: 3,
      timeout: this.timeoutSeconds,
      retryDelay: 1000,
      autoReconnect: true,
      floodSleepThreshold: 60,
      // File transfers open separate media connections. Bind them with
      // temporary auth keys so they never reuse the main session auth key,
      // which makes Telegram invalidate the session (AUTH_KEY_DUPLICATED).
      pfs: true,
      baseLogger: logger,
    });
    try {
      client.logger.setLevel(this.config.logLevel === 'silent' ? 'none' : 'warn');
    } catch {
      // Logger level customization is optional.
    }
    return client;
  }

  async destroyClient(client) {
    if (!client) return;
    try {
      await client.destroy();
    } catch {
      try {
        await client.disconnect();
      } catch {
        // Closing a failed connection is best effort.
      }
    }
  }

  async ensureConnected(client = this.client) {
    if (!client) throw new HttpError(409, 'TELEGRAM_NOT_CONNECTED', 'Connect your Telegram account first.');
    if (client.connected) return;
    try {
      await withTimeout(
        client.connect(),
        this.connectWaitMs,
        `Koneksi ke Telegram melewati batas waktu ${Math.round(this.connectWaitMs / 1000)} detik.`,
        'TELEGRAM_CONNECT_TIMEOUT',
      );
    } catch (error) {
      throw new HttpError(
        503,
        'TELEGRAM_UNREACHABLE',
        connectionErrorMessage(error, this.describeTransport()),
      );
    }
  }

  async init() {
    if (this.initialized) return this.status();
    if (this.initPromise) return this.initPromise;
    this.initializing = true;
    this.initPromise = this._init().finally(() => {
      this.initPromise = null;
      this.initializing = false;
      this.initialized = true;
    });
    return this.initPromise;
  }

  async _init() {
    this.lastError = null;
    try {
      const encryptedSession = this.store.getSetting(SESSION_KEY);
      if (!encryptedSession) {
        this.authorized = false;
        this.me = null;
        return this.status();
      }
      const apiIdRaw = this.store.getSetting(API_ID_KEY);
      const encryptedHash = this.store.getSetting(API_HASH_KEY);
      if (!apiIdRaw || !encryptedHash) {
        this.authorized = false;
        return this.status();
      }
      const apiId = Number.parseInt(apiIdRaw, 10);
      if (!Number.isFinite(apiId)) throw new HttpError(400, 'INVALID_CREDENTIALS', 'Saved API ID is invalid.');
      const apiHash = decryptSecret(this.secretKey, encryptedHash);
      const sessionString = decryptSecret(this.secretKey, encryptedSession);

      if (!this.client || this.sessionString !== sessionString) {
        await this.destroyClient(this.client);
        this.client = this.buildClient(sessionString, apiId, apiHash);
        this.sessionString = sessionString;
      }
      await this.ensureConnected(this.client);
      const valid = await withTimeout(
        this.client.checkAuthorization(),
        this.operationTimeoutMs,
        'Pemeriksaan sesi Telegram timeout.',
      );
      if (!valid) {
        this.authorized = false;
        this.me = null;
        this.store.deleteSetting(SESSION_KEY);
        this.sessionString = null;
        await this.destroyClient(this.client);
        this.client = null;
        this.lastError = 'The saved Telegram session is no longer valid. Sign in again.';
        return this.status();
      }
      this.authorized = true;
      const me = await withTimeout(
        this.client.getMe(),
        this.operationTimeoutMs,
        'Pengambilan profil Telegram timeout.',
      );
      this.me = publicUser(me);
      this.persistSession();
      return this.status();
    } catch (error) {
      this.authorized = false;
      this.me = null;
      this.lastError = error instanceof HttpError ? error.message : connectionErrorMessage(error, this.describeTransport());
      return this.status();
    }
  }

  persistSession() {
    if (!this.client || !this.authorized) return;
    try {
      const saved = this.client.session.save();
      if (typeof saved === 'string' && saved.length > 0) {
        this.sessionString = saved;
        this.store.setSetting(SESSION_KEY, encryptSecret(this.secretKey, saved));
      }
    } catch {
      // Saving the session is best effort; the live client still works.
    }
  }

  status() {
    return {
      demo: false,
      authorized: this.authorized,
      connected: Boolean(this.client?.connected),
      initializing: this.initializing,
      transport: this.describeTransport(),
      proxyConfigured: Boolean(this.config.telegramProxyUrl),
      me: this.me,
      stage: this.pending?.stage || null,
      delivery: this.pending?.delivery || null,
      passwordHint: this.pending?.hint || null,
      phone: this.pending?.phone ? maskPhone(this.pending.phone) : null,
      hasCredentials: Boolean(this.store.getSetting(API_ID_KEY) && this.store.getSetting(API_HASH_KEY)),
      error: this.lastError,
    };
  }

  async ready() {
    if (!this.initialized) await this.init();
    if (!this.client || !this.authorized) {
      const message = this.lastError || 'Connect your Telegram account first.';
      throw new HttpError(409, 'TELEGRAM_NOT_CONNECTED', message);
    }
    await this.ensureConnected(this.client);
    return this.client;
  }

  operation(promise, message = 'Permintaan ke Telegram timeout.') {
    return withTimeout(promise, this.operationTimeoutMs, message).catch((error) => {
      this.noteSessionError(error);
      throw error;
    });
  }

  noteSessionError(error) {
    const code = telegramErrorCode(error);
    if (!SESSION_INVALID_CODES.has(code)) return false;
    this.authorized = false;
    this.me = null;
    this.sessionString = null;
    this.lastError =
      code === 'AUTH_KEY_DUPLICATED'
        ? 'Telegram mengakhiri sesi ini karena terdeteksi dipakai dari beberapa koneksi sekaligus. Hubungkan ulang akun Telegram.'
        : 'The Telegram session is no longer valid. Connect again.';
    this.store.deleteSetting(SESSION_KEY);
    const client = this.client;
    this.client = null;
    if (client) this.destroyClient(client).catch(() => {});
    return true;
  }

  clearPending() {
    const pending = this.pending;
    this.pending = null;
    if (pending?.client) this.destroyClient(pending.client).catch(() => {});
  }

  async sendCode({ apiId, apiHash, phone }) {
    const numericApiId = Number.parseInt(String(apiId || '').trim(), 10);
    const hash = String(apiHash || '').trim();
    const normalizedPhone = normalizePhone(phone);
    if (!Number.isFinite(numericApiId) || numericApiId <= 0 || numericApiId > 2_147_483_647) {
      throw new HttpError(400, 'INVALID_API_ID', 'API ID must be the numeric ID from my.telegram.org.');
    }
    if (!/^[0-9a-fA-F]{32}$/.test(hash)) {
      throw new HttpError(400, 'INVALID_API_HASH', 'API hash must be the 32-character value from my.telegram.org.');
    }
    if (!/^\+?\d{7,16}$/.test(normalizedPhone)) {
      throw new HttpError(400, 'INVALID_PHONE', 'Enter your phone number in international format, for example +628123456789.');
    }

    this.clearPending();
    this.lastError = null;
    let client = null;
    try {
      client = this.buildClient('', numericApiId, hash);
      await this.ensureConnected(client);
      const result = await withTimeout(
        client.sendCode({ apiId: numericApiId, apiHash: hash }, normalizedPhone),
        this.operationTimeoutMs,
        'Permintaan kode login ke Telegram timeout.',
      );
      if (result.emailRequired || result.emailCodeSent) {
        throw new HttpError(
          409,
          'EMAIL_REQUIRED',
          'Telegram requested email verification for this login. Sign in once with the official Telegram app or desktop app, then try again.',
        );
      }
      if (!result.phoneCodeHash) {
        throw new HttpError(502, 'TELEGRAM_ERROR', 'Telegram did not return a login code hash.');
      }
      this.pending = {
        stage: 'code',
        client,
        apiId: numericApiId,
        apiHash: hash,
        phone: normalizedPhone,
        phoneCodeHash: result.phoneCodeHash,
        delivery: result.isCodeViaApp ? 'Telegram app' : 'SMS',
        hint: null,
        createdAt: Date.now(),
      };
      return { next: 'code', delivery: this.pending.delivery, phone: maskPhone(normalizedPhone) };
    } catch (error) {
      await this.destroyClient(client);
      if (error instanceof HttpError) throw error;
      throw new HttpError(503, 'TELEGRAM_UNREACHABLE', connectionErrorMessage(error, this.describeTransport()));
    }
  }

  async finalizeAuthorization(client, apiId, apiHash, user) {
    let me = user || null;
    try {
      me = await withTimeout(client.getMe(), this.operationTimeoutMs, 'Pengambilan profil Telegram timeout.');
    } catch {
      // The sign-in response already carries the user.
    }
    this.client = client;
    this.authorized = true;
    this.me = publicUser(me || user);
    this.lastError = null;
    this.pending = null;
    this.store.setSetting(API_ID_KEY, String(apiId));
    this.store.setSetting(API_HASH_KEY, encryptSecret(this.secretKey, apiHash));
    this.persistSession();
    return { next: 'done', me: this.me, status: this.status() };
  }

  async submitCode({ code }) {
    if (!this.pending || this.pending.stage !== 'code') {
      throw new HttpError(409, 'AUTH_NOT_STARTED', 'Request a Telegram login code first.');
    }
    const phoneCode = String(code || '').replace(/\s+/g, '');
    if (!/^\d{4,8}$/.test(phoneCode)) {
      throw new HttpError(400, 'INVALID_CODE', 'Enter the numeric login code from Telegram.');
    }
    const pending = this.pending;
    try {
      const result = await this.operation(
        pending.client.invoke(
          new Api.auth.SignIn({
            phoneNumber: pending.phone,
            phoneCodeHash: pending.phoneCodeHash,
            phoneCode,
          }),
        ),
        'Verifikasi kode login ke Telegram timeout.',
      );
      if (result instanceof Api.auth.AuthorizationSignUpRequired) {
        throw new HttpError(
          409,
          'ACCOUNT_NOT_REGISTERED',
          'This phone number is not signed up on Telegram. Create the account in the official app first.',
        );
      }
      if (result instanceof Api.auth.Authorization) {
        return await this.finalizeAuthorization(
          pending.client,
          pending.apiId,
          pending.apiHash,
          result.user,
        );
      }
      throw new HttpError(502, 'TELEGRAM_ERROR', 'Unexpected response from Telegram sign-in.');
    } catch (error) {
      const errorCode = String(error?.errorMessage || '');
      if (errorCode === 'SESSION_PASSWORD_NEEDED') {
        let hint = null;
        try {
          const passwordState = await this.operation(
            pending.client.invoke(new Api.account.GetPassword()),
            'Permintaan status kata sandi Telegram timeout.',
          );
          hint = passwordState?.hint || null;
        } catch {
          hint = null;
        }
        pending.stage = 'password';
        pending.hint = hint;
        return { next: 'password', hint };
      }
      if (errorCode === 'PHONE_CODE_INVALID' || errorCode === 'PHONE_CODE_EXPIRED' || errorCode === 'PHONE_CODE_EMPTY') {
        this.lastError = 'The Telegram login code was not accepted.';
      }
      throw error;
    }
  }

  async submitPassword({ password }) {
    if (!this.pending || this.pending.stage !== 'password') {
      throw new HttpError(409, 'AUTH_NOT_STARTED', 'Enter the login code before the two-step password.');
    }
    const secret = typeof password === 'string' ? password : '';
    if (!secret) {
      throw new HttpError(400, 'INVALID_PASSWORD', 'Enter your Telegram two-step verification password.');
    }
    const pending = this.pending;
    let lastError = null;
    try {
      const user = await this.operation(
        pending.client.signInWithPassword(
          { apiId: pending.apiId, apiHash: pending.apiHash },
          {
            password: async () => secret,
            onError: async (error) => {
              lastError = error;
              return true;
            },
          },
        ),
        'Verifikasi kata sandi dua langkah timeout.',
      );
      return await this.finalizeAuthorization(
        pending.client,
        pending.apiId,
        pending.apiHash,
        user,
      );
    } catch (error) {
      if (!lastError && error instanceof HttpError) throw error;
      this.lastError = 'Two-step verification password was not accepted.';
      throw lastError || error;
    }
  }

  async reconnect() {
    this.clearPending();
    this.initialized = false;
    this.lastError = null;
    if (this.client) {
      await this.destroyClient(this.client);
      this.client = null;
    }
    this.sessionString = null;
    this.authorized = false;
    this.me = null;
    return this.init();
  }

  async logout() {
    this.clearPending();
    if (this.client) {
      try {
        if (this.client.connected) {
          await withTimeout(
            this.client.invoke(new Api.auth.LogOut()),
            Math.min(this.operationTimeoutMs, 15_000),
            'Logout Telegram timeout.',
          );
        }
      } catch {
        // Revoking server-side is best effort; local credentials are still cleared.
      }
      await this.destroyClient(this.client);
    }
    this.client = null;
    this.sessionString = null;
    this.authorized = false;
    this.me = null;
    this.lastError = null;
    this.store.deleteSetting(SESSION_KEY);
    return this.status();
  }

  folderChannel(folder) {
    if (!folder) throw new HttpError(404, 'FOLDER_NOT_FOUND', 'Folder not found.');
    let channelId = folder.channelId || null;
    let accessHash = folder.accessHash || null;
    if ((!channelId || !accessHash || accessHash === '0') && typeof this.store?.getFolderAccessHash === 'function') {
      const credentials = this.store.getFolderAccessHash(folder.id);
      if (credentials) {
        channelId = channelId || credentials.channelId;
        accessHash = accessHash || credentials.accessHash;
      }
    }
    if (!channelId || !accessHash || accessHash === '0') {
      throw new HttpError(
        409,
        'FOLDER_UNAVAILABLE',
        'Folder channel credentials are missing. Run folder discovery again.',
      );
    }
    return { channelId: String(channelId), accessHash: String(accessHash) };
  }

  resolvePeer(folder) {
    if (!folder) throw new HttpError(404, 'FOLDER_NOT_FOUND', 'Folder not found.');
    if (folder.kind === 'home' || folder.id === 'home') return 'me';
    const { channelId, accessHash } = this.folderChannel(folder);
    return new Api.InputPeerChannel({
      channelId: bigInt(channelId),
      accessHash: bigInt(accessHash),
    });
  }

  async fetchDialogs(client) {
    const byKey = new Map();
    // Fetch the main chat list and Archived Chats explicitly so archived
    // folder channels stay discoverable and are never marked unavailable.
    for (const folder of [0, 1]) {
      const dialogs = await this.operation(
        client.getDialogs({ limit: 1000, folder }),
        'Daftar dialog Telegram timeout.',
      );
      for (const dialog of dialogs) {
        const entity = dialog?.entity;
        const key = entity
          ? `${entity.className || entity.constructor?.name || 'entity'}:${entity.id}`
          : String(dialog?.id || '');
        if (key && !byKey.has(key)) byKey.set(key, dialog);
      }
    }
    return [...byKey.values()];
  }

  async listFolders() {
    const client = await this.ready();
    const dialogs = await this.fetchDialogs(client);
    const folders = [];
    let legacyChecks = 0;
    for (const dialog of dialogs) {
      const entity = dialog?.entity;
      if (!entity || !isTL(entity, Api.Channel, 'Channel')) continue;
      if (entity.megagroup || entity.forum) continue;
      if (!entity.broadcast) continue;
      const title = String(entity.title || '');
      let about = '';
      let include = /\[td\]/i.test(title);
      if (!include && entity.creator && legacyChecks < 40) {
        legacyChecks += 1;
        try {
          const full = await this.operation(
            client.invoke(
              new Api.channels.GetFullChannel({
                channel: new Api.InputChannel({
                  channelId: entity.id,
                  accessHash: entity.accessHash ?? bigInt.zero,
                }),
              }),
            ),
            'Pemeriksaan deskripsi channel Telegram timeout.',
          );
          about = full?.fullChat?.about || '';
          if (about.includes(TELEGRAM_FOLDER_MARKER)) include = true;
        } catch {
          // A channel we cannot inspect simply is not a Drive folder.
        }
      }
      if (!include) continue;
      folders.push({
        channelId: String(entity.id),
        accessHash: String(entity.accessHash ?? 0),
        title,
        name: folderDisplayName(title) || title || 'Folder',
        username: entity.username || null,
        isPublic: Boolean(entity.username),
        about: about || null,
      });
    }
    return folders;
  }

  messageToFile(message, folderId) {
    if (!message || typeof message !== 'object') return null;
    const media = message.media;
    if (!media) return null;
    const rawCaption = String(message.message ?? message.rawText ?? '').trim();
    const caption = rawCaption ? safeDisplayName(rawCaption) : '';
    const dateSeconds = Number(message.date || Math.floor(Date.now() / 1000));
    const createdAt = toIsoFromSeconds(dateSeconds);

    const photo = isTL(media, Api.MessageMediaPhoto, 'MessageMediaPhoto')
      ? media.photo
      : message.photo;
    if (photo && isTL(photo, Api.Photo, 'Photo')) {
      const size = Number(photoByteSize(photo) || message.file?.size || 0);
      const name = caption || 'Photo.jpg';
      return {
        messageId: Number(message.id),
        folderId,
        name,
        size: Number.isFinite(size) ? size : 0,
        mimeType: 'image/jpeg',
        ext: 'jpg',
        kind: 'image',
        createdAt,
        telegramDate: dateSeconds,
        caption: caption || null,
        documentId: photo.id != null ? String(photo.id) : null,
        isProtected: false,
      };
    }

    const document = isTL(media, Api.MessageMediaDocument, 'MessageMediaDocument')
      ? media.document
      : message.document;
    if (!document || !isTL(document, Api.Document, 'Document')) return null;
    const mimeType = document.mimeType || 'application/octet-stream';
    const filenameAttr = Array.isArray(document.attributes)
      ? document.attributes.find((attribute) =>
          isTL(attribute, Api.DocumentAttributeFilename, 'DocumentAttributeFilename'),
        )
      : null;
    const documentName = filenameAttr?.fileName ? safeDisplayName(filenameAttr.fileName) : null;
    const fallbackName = defaultDocumentName(mimeType);
    const remoteName = documentName || fallbackName;
    const protectedFile = isProtectedName(remoteName, mimeType) || isProtectedName(caption, mimeType);
    const displayName = caption || (protectedFile && remoteName === 'TDENC2' ? 'Encrypted file' : remoteName);
    const extension = fileExtension(remoteName) || fileExtension(displayName);
    const classified = classifyFile(remoteName, mimeType);
    let kind = classified.kind;
    if (protectedFile) kind = 'protected';

    return {
      messageId: Number(message.id),
      folderId,
      name: displayName,
      size: Number(document.size || 0),
      mimeType,
      ext: extension || classified.ext || null,
      kind,
      createdAt,
      telegramDate: dateSeconds,
      caption: caption || null,
      documentId: document.id != null ? String(document.id) : null,
      isProtected: protectedFile,
    };
  }

  async fetchMessages(folder, { limit = 50_000 } = {}) {
    const client = await this.ready();
    const peer = this.resolvePeer(folder);
    const maxMessages = Math.max(1, Number(limit) || 50_000);
    const files = [];
    let scanned = 0;
    let complete = true;
    const iterator = client
      .iterMessages(peer, { limit: maxMessages + 1 })
      [Symbol.asyncIterator]();
    try {
      while (true) {
        let step;
        try {
          step = await withTimeout(
            iterator.next(),
            this.idleTimeoutMs,
            'Sinkronisasi berhenti karena Telegram tidak merespons.',
          );
        } catch (error) {
          this.noteSessionError(error);
          if (error instanceof HttpError) {
            throw new HttpError(
              503,
              'TELEGRAM_TIMEOUT',
              `${error.message} Periksa koneksi atau atur TELEGRAM_TRANSPORT/PROXY lalu coba lagi.`,
            );
          }
          throw error;
        }
        if (step.done) break;
        const message = step.value;
        scanned += 1;
        if (scanned > maxMessages) {
          complete = false;
          break;
        }
        const file = this.messageToFile(message, String(folder.id));
        if (file) files.push(file);
      }
    } finally {
      try {
        await iterator.return?.();
      } catch {
        // Closing the iterator after an error is best effort.
      }
    }
    return { files, complete };
  }

  async *downloadStream(folder, messageId, { start = 0, end = null, signal } = {}) {
    const client = await this.ready();
    const peer = this.resolvePeer(folder);
    const messages = await this.operation(
      client.getMessages(peer, { ids: [Number(messageId)] }),
      'Pengambilan metadata file dari Telegram timeout.',
    );
    const message = messages?.[0];
    if (!message || !message.media) {
      throw new HttpError(404, 'FILE_NOT_FOUND', 'The Telegram message no longer contains this file.');
    }
    const length = end == null ? undefined : Math.max(0, Number(end) - Number(start) + 1);
    let sent = 0;
    const controller = new AbortController();
    const abortFromCaller = () => controller.abort();
    if (signal?.aborted) controller.abort();
    else signal?.addEventListener('abort', abortFromCaller, { once: true });
    const iterator = client
      .iterDownload(message.media, {
        offset: Number(start) || 0,
        limit: length,
        requestSize: 512 * 1024,
        signal: controller.signal,
      })
      [Symbol.asyncIterator]();
    try {
      while (true) {
        if (controller.signal.aborted) return;
        let step;
        try {
          step = await withTimeout(
            iterator.next(),
            this.idleTimeoutMs,
            'Download berhenti karena Telegram tidak mengirim data.',
          );
        } catch (error) {
          if (signal?.aborted) return;
          this.noteSessionError(error);
          throw error;
        }
        if (step.done) break;
        if (controller.signal.aborted) return;
        let output = step.value;
        if (length != null) {
          const remaining = length - sent;
          if (remaining <= 0) break;
          if (output.length > remaining) output = output.subarray(0, remaining);
          sent += output.length;
        }
        if (output.length) yield output;
        if (length != null && sent >= length) break;
      }
    } finally {
      // Abort the underlying downloader before closing the iterator so a
      // timed-out or cancelled request releases Telegram's download slot
      // immediately instead of waiting for the next chunk.
      controller.abort();
      signal?.removeEventListener('abort', abortFromCaller);
      try {
        await iterator.return?.();
      } catch {
        // Closing the download iterator is best effort.
      }
    }
  }

  async uploadFile(folder, { path, name, size, mimeType, onProgress }) {
    const client = await this.ready();
    const peer = this.resolvePeer(folder);
    const displayName = safeDisplayName(name, 'file');
    const actualSize = Number(size);
    const customFile = new CustomFile(displayName, actualSize, path);
    let sent;
    try {
      sent = await client.sendFile(peer, {
        file: customFile,
        caption: '',
        forceDocument: true,
        fileSize: actualSize,
        workers: 2,
        progressCallback: (ratio) => {
          try {
            onProgress?.(Number(ratio) || 0);
          } catch {
            // Progress reporting must never break an upload.
          }
        },
      });
    } catch (error) {
      this.noteSessionError(error);
      throw error;
    }
    const file = this.messageToFile(sent, String(folder.id));
    if (file) return file;
    const dateSeconds = Number(sent?.date || Math.floor(Date.now() / 1000));
    const classified = classifyFile(displayName, mimeType);
    return {
      messageId: Number(sent?.id),
      folderId: String(folder.id),
      name: displayName,
      size: actualSize,
      mimeType: mimeType || 'application/octet-stream',
      ext: classified.ext,
      kind: classified.kind,
      createdAt: toIsoFromSeconds(dateSeconds),
      telegramDate: dateSeconds,
      caption: null,
      documentId: null,
      isProtected: isProtectedName(displayName, mimeType),
    };
  }

  async archiveFolders(folders) {
    const client = await this.ready();
    const list = (folders || []).filter((folder) => folder && folder.kind !== 'home');
    const peers = [];
    let skipped = 0;
    for (const folder of list) {
      try {
        const { channelId, accessHash } = this.folderChannel(folder);
        peers.push(
          new Api.InputFolderPeer({
            peer: new Api.InputPeerChannel({
              channelId: bigInt(channelId),
              accessHash: bigInt(accessHash),
            }),
            folderId: 1,
          }),
        );
      } catch {
        skipped += 1;
      }
    }
    let archived = 0;
    for (let index = 0; index < peers.length; index += 100) {
      const chunk = peers.slice(index, index + 100);
      await this.operation(
        client.invoke(new Api.folders.EditPeerFolders({ folderPeers: chunk })),
        'Mengarsipkan folder di Telegram timeout.',
      );
      archived += chunk.length;
    }
    return { archived, total: list.length, skipped };
  }

  async createFolder(name) {
    const client = await this.ready();
    const displayName = safeDisplayName(name, 'Folder');
    const channel = await withTimeout(
      client.createChannel({
        title: `${displayName} [TD]`,
        about: TELEGRAM_FOLDER_ABOUT,
        megagroup: false,
      }),
      this.operationTimeoutMs,
      'Pembuatan channel folder di Telegram timeout.',
    );
    let accessHash = channel.accessHash != null ? String(channel.accessHash) : null;
    let username = channel.username || null;
    if (!accessHash || accessHash === '0') {
      try {
        const dialogs = await this.operation(
          client.getDialogs({ limit: 500 }),
          'Pemeriksaan dialog Telegram setelah membuat folder timeout.',
        );
        const found = dialogs.find(
          (dialog) => dialog?.entity && String(dialog.entity.id) === String(channel.id),
        );
        if (found?.entity?.accessHash != null) accessHash = String(found.entity.accessHash);
        if (!username && found?.entity?.username) username = found.entity.username;
      } catch {
        // The channel exists; the next discovery pass will fill credentials.
      }
    }
    if (!accessHash || accessHash === '0') {
      throw new HttpError(
        502,
        'CHANNEL_CREDENTIALS',
        'Channel folder sudah dibuat di Telegram, tetapi access hash belum tersedia. Jalankan sinkronisasi folder atau muat ulang daftar folder untuk mengindeksnya.',
      );
    }
    const folder = {
      channelId: String(channel.id),
      accessHash,
      title: channel.title || `${displayName} [TD]`,
      name: folderDisplayName(channel.title || displayName) || displayName,
      username,
      isPublic: Boolean(username),
      about: TELEGRAM_FOLDER_ABOUT,
    };
    if (this.config.telegramArchiveNewFolders !== false) {
      try {
        await this.archiveFolders([{ ...folder, kind: 'channel', id: folder.channelId }]);
      } catch (error) {
        // The folder itself is valid; archiving is a best-effort chat-list
        // cleanup and must not fail folder creation.
        console.warn(
          `[telegram] folder dibuat tetapi gagal diarsipkan otomatis: ${error?.message || error}`,
        );
      }
    }
    return folder;
  }

  async renameFile(folder, messageId, newName) {
    const client = await this.ready();
    const peer = await this.operation(
      client.getInputEntity(this.resolvePeer(folder)),
      'Penyiapan peer Telegram timeout.',
    );
    await this.operation(
      client.invoke(
        new Api.messages.EditMessage({
          peer,
          id: Number(messageId),
          message: newName,
        }),
      ),
      'Ubah nama file di Telegram timeout.',
    );
    return true;
  }

  async moveFile(folder, messageId, destinationFolder) {
    const client = await this.ready();
    const sourcePeer = this.resolvePeer(folder);
    const destinationPeer = this.resolvePeer(destinationFolder);
    const forwarded = await this.operation(
      client.forwardMessages(destinationPeer, {
        messages: [Number(messageId)],
        fromPeer: sourcePeer,
        dropAuthor: true,
      }),
      'Memindahkan file di Telegram timeout.',
    );
    const newMessage = Array.isArray(forwarded) ? forwarded[0] : forwarded;
    if (!newMessage) {
      throw new HttpError(502, 'MOVE_FAILED', 'Telegram tidak mengembalikan pesan hasil pemindahan.');
    }
    const moved = this.messageToFile(newMessage, String(destinationFolder.id));
    if (!moved) {
      try {
        await client.deleteMessages(destinationPeer, [Number(newMessage.id)], { revoke: true });
      } catch {
        // Best-effort cleanup of the forwarded copy.
      }
      throw new HttpError(502, 'MOVE_FAILED', 'File hasil pemindahan tidak dapat dibaca dari Telegram.');
    }
    try {
      await this.operation(
        client.deleteMessages(sourcePeer, [Number(messageId)], { revoke: true }),
        'Menghapus file asal di Telegram timeout.',
      );
    } catch (error) {
      try {
        await client.deleteMessages(destinationPeer, [Number(newMessage.id)], { revoke: true });
      } catch {
        // Best-effort rollback of the forwarded copy.
      }
      throw error;
    }
    return moved;
  }

  async deleteFile(folder, messageId) {
    const client = await this.ready();
    const peer = this.resolvePeer(folder);
    await this.operation(
      client.deleteMessages(peer, [Number(messageId)], { revoke: true }),
      'Hapus file di Telegram timeout.',
    );
    return true;
  }

  async renameFolder(folder, name) {
    if (!folder || folder.kind === 'home') {
      throw new HttpError(400, 'CANNOT_RENAME_HOME', 'Saved Messages cannot be renamed as a folder.');
    }
    const displayName = safeDisplayName(name, 'Folder');
    const client = await this.ready();
    const { channelId, accessHash } = this.folderChannel(folder);
    const title = `${displayName} [TD]`;
    await this.operation(
      client.invoke(
        new Api.channels.EditTitle({
          channel: new Api.InputChannel({
            channelId: bigInt(channelId),
            accessHash: bigInt(accessHash),
          }),
          title,
        }),
      ),
      'Ubah nama folder di Telegram timeout.',
    );
    return { title, name: displayName };
  }

  async deleteFolder(folder) {
    const client = await this.ready();
    if (!folder || folder.kind === 'home') {
      throw new HttpError(400, 'CANNOT_DELETE_HOME', 'Saved Messages cannot be deleted as a folder.');
    }
    const { channelId, accessHash } = this.folderChannel(folder);
    await this.operation(
      client.invoke(
        new Api.channels.DeleteChannel({
          channel: new Api.InputChannel({
            channelId: bigInt(channelId),
            accessHash: bigInt(accessHash),
          }),
        }),
      ),
      'Hapus folder di Telegram timeout.',
    );
    return true;
  }
}
