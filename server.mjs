import path from 'node:path';
import { config } from './src/config.js';
import { Store } from './src/db.js';
import { loadSecretKey } from './src/crypto.js';
import { Indexer } from './src/indexer.js';
import { createApp } from './src/app.js';
import { DemoProvider } from './src/providers/demo.js';
import { TelegramProvider } from './src/providers/telegram.js';
import { applyPendingRestore } from './src/backup.js';

if (Boolean(config.turnstileSiteKey) !== Boolean(config.turnstileSecretKey)) {
  console.error(
    'Cloudflare Turnstile configuration is incomplete: set both TURNSTILE_SITE_KEY and TURNSTILE_SECRET_KEY (or leave both empty).',
  );
  process.exit(1);
}

let restoredFromBackup = false;
try {
  restoredFromBackup = applyPendingRestore(config.dataDir);
} catch (error) {
  console.error('Failed to apply the pending backup restore:', error?.message || error);
  process.exit(1);
}

const secretKey = loadSecretKey(config.dataDir);
const store = new Store(path.join(config.dataDir, 'drive.db'));
const provider = config.demoMode
  ? new DemoProvider({ maxActiveDownloads: config.demoDownloadSlots })
  : new TelegramProvider({ store, secretKey, config });
const indexer = new Indexer({ store, provider, config });
const app = createApp({
  store,
  provider,
  indexer,
  appConfig: config,
  secretKey,
  requestRestart: () => shutdown('backup-restore'),
});

let server = null;
let closing = false;

async function shutdown(signal) {
  if (closing) return;
  closing = true;
  console.log(`\nReceived ${signal}; shutting down...`);
  const finish = () => {
    try {
      store.close();
    } catch {
      // Store may already be closed.
    }
    process.exit(0);
  };
  if (!server) return finish();
  server.close(finish);
  server.closeIdleConnections?.();
  setTimeout(finish, 5000).unref();
}

async function main() {
  // Listen immediately; restoring the saved Telegram session can take a few
  // seconds and the UI reports its progress through /api/status.
  provider.init().catch((error) => {
    console.error('[telegram] initialization failed:', error?.message || error);
  });

  server = app.listen(config.port, config.host, () => {
    const shownHost = config.host === '0.0.0.0' || config.host === '::' ? 'localhost' : config.host;
    console.log(`Telegram Drive Web ${config.version}`);
    console.log(`  URL:       http://${shownHost}:${config.port}`);
    console.log(`  Bind:      ${config.host}:${config.port}`);
    console.log(`  Data dir:  ${config.dataDir}`);
    console.log(`  Mode:      ${config.demoMode ? 'demo (no Telegram connection)' : 'Telegram MTProto'}`);
    if (restoredFromBackup) console.log('  Restore:   applied pending backup');
  });
  // Allow large uploads on slow connections (the app accepts up to 2 GB).
  server.requestTimeout = 2 * 60 * 60 * 1000;
  server.headersTimeout = 60_000;
  server.keepAliveTimeout = 65_000;
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

main().catch((error) => {
  console.error('Failed to start Telegram Drive Web:', error?.message || error);
  process.exit(1);
});
