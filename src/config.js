import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const webRoot = path.resolve(__dirname, '..');

try {
  const envPath = path.join(webRoot, '.env');
  if (fs.existsSync(envPath)) {
    process.loadEnvFile(envPath);
  }
} catch {
  // A missing or unreadable .env file is fine; environment variables still work.
}

function parseBool(value, fallback = false) {
  if (value === undefined || value === null || value === '') return fallback;
  return ['1', 'true', 'yes', 'on'].includes(String(value).trim().toLowerCase());
}

function parsePositiveInt(value, fallback) {
  const parsed = Number.parseInt(String(value ?? ''), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export const config = {
  version: '1.0.0',
  webRoot,
  host: process.env.HOST || '127.0.0.1',
  port: parsePositiveInt(process.env.PORT, 8787),
  dataDir: path.resolve(process.env.DATA_DIR || path.join(webRoot, 'data')),
  demoMode: parseBool(process.env.WEB_DEMO, false),
  maxUploadBytes: parsePositiveInt(process.env.MAX_UPLOAD_BYTES, 2_000_000_000),
  indexLimit: parsePositiveInt(process.env.INDEX_LIMIT, 50_000),
  indexStaleMs: parsePositiveInt(process.env.INDEX_STALE_SECONDS, 300) * 1000,
  sessionDays: parsePositiveInt(process.env.SESSION_DAYS, 30),
  cookieSecure:
    process.env.COOKIE_SECURE === 'true'
      ? true
      : process.env.COOKIE_SECURE === 'false'
        ? false
        : 'auto',
  trustProxy: parseBool(process.env.TRUST_PROXY, true),
  publicUrl: (process.env.PUBLIC_URL || '').replace(/\/+$/, ''),
  logLevel: (process.env.LOG_LEVEL || 'info').toLowerCase(),
  telegramTransport: (process.env.TELEGRAM_TRANSPORT || 'tcp').trim().toLowerCase(),
  telegramProxyUrl: (process.env.TELEGRAM_PROXY_URL || '').trim(),
  telegramProxyTimeoutSeconds: parsePositiveInt(process.env.TELEGRAM_PROXY_TIMEOUT_SECONDS, 10),
  telegramTimeoutSeconds: parsePositiveInt(process.env.TELEGRAM_TIMEOUT_SECONDS, 15),
  telegramConnectRetries: parsePositiveInt(process.env.TELEGRAM_CONNECT_RETRIES, 3),
  telegramReconnectRetries: parsePositiveInt(process.env.TELEGRAM_RECONNECT_RETRIES, 3),
  telegramConnectWaitSeconds: parsePositiveInt(process.env.TELEGRAM_CONNECT_WAIT_SECONDS, 75),
  telegramOperationTimeoutSeconds: parsePositiveInt(
    process.env.TELEGRAM_OPERATION_TIMEOUT_SECONDS,
    60,
  ),
  telegramIdleTimeoutSeconds: parsePositiveInt(process.env.TELEGRAM_IDLE_TIMEOUT_SECONDS, 90),
  telegramUseIpv6: parseBool(process.env.TELEGRAM_USE_IPV6, false),
  telegramArchiveNewFolders: parseBool(process.env.TELEGRAM_ARCHIVE_NEW_FOLDERS, true),
  demoDownloadSlots: parsePositiveInt(process.env.DEMO_DOWNLOAD_SLOTS, 0),
  turnstileSiteKey: (process.env.TURNSTILE_SITE_KEY || '').trim(),
  turnstileSecretKey: (process.env.TURNSTILE_SECRET_KEY || '').trim(),
  turnstileVerifyUrl: (
    process.env.TURNSTILE_VERIFY_URL ||
    'https://challenges.cloudflare.com/turnstile/v0/siteverify'
  ).trim(),
};
