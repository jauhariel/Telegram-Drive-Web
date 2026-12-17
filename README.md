# Telegram Drive Web

**Languages:** **English** | [Bahasa Indonesia](readme/id.md) | [Bahasa Melayu](readme/ms.md) | [简体中文](readme/zh-CN.md) | [日本語](readme/ja.md) | [한국어](readme/ko.md) | [Español](readme/es.md) | [Português (Brasil)](readme/pt-BR.md) | [Français](readme/fr.md) | [Deutsch](readme/de.md)

A standalone web version of [Telegram Drive](https://github.com/caamer20/Telegram-Drive) for running on a VPS. The Node.js backend connects
directly to your Telegram account over MTProto, stores a **directory index** (folders, files,
sizes, types, dates, encryption status) in SQLite on the server, and serves a clean browser UI
for browsing folder contents, searching files, previewing, downloading, uploading, and managing
files.

The actual files remain in your Telegram account (Saved Messages and the channels used as
folders). This web app is **not** a separate relay/cloud storage and does not require the Tauri
desktop app to stay open.

## Screenshots

| All folders overview | Folder grid view |
| --- | --- |
| ![All folders overview](readme/screenshots/overview.png) | ![Folder grid view](readme/screenshots/folder-grid.png) |

| File preview modal | Public share page |
| --- | --- |
| ![File preview modal](readme/screenshots/preview.png) | ![Public share page](readme/screenshots/share-page.png) |

| Mobile layout | First-run setup |
| --- | --- |
| ![Mobile layout](readme/screenshots/mobile.png) | ![First-run setup](readme/screenshots/setup.png) |

## Features

- Admin panel login with an admin password (scrypt) and HttpOnly session cookie plus origin/CSRF protection.
- **Settings modal** (gear button in the sidebar): change the admin password (other login sessions are
  signed out), sign out other sessions, theme/language/default view, Telegram reconnect/disconnect,
  storage statistics with file-type breakdown, backup/archive/sync shortcuts, and a global list of
  active share links with copy/open/revoke actions.
- Telegram MTProto connection using your own `api_id`/`api_hash`: login code + two-step verification
  (2FA). The session and `api_hash` are stored encrypted on the server.
- Detection of desktop-app-compatible folders:
  - **Saved Messages** as Home.
  - Broadcast channels titled `... [TD]` or owned by you with the description
    `[telegram-drive-folder]`.
- Persistent directory index in SQLite (`data/drive.db`) that survives restarts and can be
  resynchronized per folder or for all folders.
- **All folders** overview page: a clean clickable list of top-level folders with file counts,
  total sizes, and subfolder counts. Subfolders are hidden from this page and appear inside their
  parent folder, but remain searchable globally.
- **Nested subfolders**: create folders inside folders via the **Add folder** / **+ Subfolder**
  buttons or by choosing a location in the folder modal. The hierarchy is shown in the sidebar,
  breadcrumb, and folder page (subfolders appear above the file list and follow the grid/list
  view toggle). The hierarchy lives in SQLite; every folder/subfolder is still its own private
  `[TD]` channel on Telegram.
- **Automatic archiving**: newly created channel folders are moved straight to Telegram's
  **Archived Chats** so the main chat list does not get cluttered. The archive button in the
  sidebar (**Archive all folders to Archived Chats**) also archives existing folders. Folders in
  the archive are still detected and synced by the web app.
- **Multi-language**: language picker on the login page and sidebar for **Bahasa Indonesia,
  English, Bahasa Melayu, 简体中文, 日本語, 한국어, Español, Português (Brasil), Français, and
  Deutsch**. The choice is saved in the browser; the initial language follows the browser
  language (falling back to Indonesian/English).
- Clean grid/list views, per-folder and global search, name/date/size sorting, pagination,
  dark/light theme, and mobile layout.
- Previews for images (JPEG/PNG/GIF/WebP/BMP/AVIF), video, audio, PDF, and text/code files.
- File downloads with `Range` support (including video/audio seeking), single/multiple file
  uploads (drag & drop) with accurate two-phase progress (upload to the VPS, then upload to
  Telegram), rename, delete files, create folders (private `[TD]` channels), and delete folders.
  Uploads larger than 4 MB are sent in 8 MB chunks with background Telegram processing, so files
  up to 2 GB work through Cloudflare's 100 MB per-request proxy limit.
- **Multi-select ZIP downloads**: enter selection mode, pick files in a folder or search results,
  and download them together as a streaming ZIP archive (up to 200 files). Files are streamed
  sequentially from Telegram so the archive stays within Telegram's concurrent download limits.
- **Share files (share links)**: create a public `/s/<token>` link for a single file, with optional
  **password** and **expiry** (never, 1 hour, 24 hours, 7 days, 30 days). Links can be copied,
  opened, listed, and revoked at any time. The public page can preview/download the file without
  admin login; files are still streamed from Telegram through the server (no duplicated file in
  public storage). The link only works while the Telegram session on the server is active.
- All admin file requests go through the panel session; share tokens are randomly generated
  (192-bit), stored encrypted in SQLite, and can be revoked or given an expiry.

### Known limitations

- **TDENC2 is not decrypted in the web app.** Files ending in `.tdenc`/`TDENC2` can still be
  downloaded, but must be opened with the Telegram Drive desktop app and its vault
  key/passphrase.
- **Web uploads are always standard plaintext** (no vault/passphrase encryption in the web app yet).
- Telegram itself stores channels flat. Subfolders in the web version are separate private channels
  whose parent-child relationship lives in SQLite (`folders.parent_id`); the subfolder hierarchy
  therefore appears in this web app, while the Telegram/desktop app sees those channels as a flat
  folder list. Deleting a parent folder moves its subfolders to the parent above it (or root).
- No multi-account, QR login, or Telegram email login yet. If Telegram asks for email verification,
  log in once through the official/desktop app and try again.
- A single Telegram object is limited to 2,000,000,000 bytes (Telegram Drive limit). The default
  index scans at most 50,000 messages per folder (`INDEX_LIMIT`).
- Folder Sync, WebDAV, the desktop REST API, local share links, and desktop sponsor features are
  not part of this web version.

This web version follows the same rules: a folder created through the **Folder** button creates a
private broadcast channel titled `Name [TD]` with the same marker description, so the folder also
appears in the desktop app.

## Running on a VPS

### Option 1 — Docker Compose (recommended)

Prerequisites: Docker + Docker Compose plugin.

```bash
cd web
cp .env.example .env
mkdir -p data
sudo chown -R 1000:1000 data   # the container runs as the node user (uid 1000)

# Adjust .env if needed, then:
docker compose up -d --build
docker compose logs -f
```

The panel listens on `127.0.0.1:8787` on the host. Put an HTTPS reverse proxy in front of it, for
example Caddy:

```caddyfile
drive.example.com {
    reverse_proxy 127.0.0.1:8787
}
```

Then enable this in `.env` / `docker-compose.yml`:

```env
COOKIE_SECURE=true
PUBLIC_URL=https://drive.example.com
```

Open `https://drive.example.com`, create the admin password, then connect your Telegram account.

### Option 2 — Node.js directly + systemd

Prerequisites: **Node.js 22.13+** (Node 24 LTS recommended; the built-in `node:sqlite` module is used).

```bash
sudo useradd --system --home /opt/telegram-drive-web --shell /usr/sbin/nologin telegramdrive
sudo mkdir -p /opt/telegram-drive-web
sudo cp -r web/. /opt/telegram-drive-web/
cd /opt/telegram-drive-web
sudo npm ci --omit=dev --no-audit --no-fund
sudo cp .env.example .env
sudo chown -R telegramdrive:telegramdrive /opt/telegram-drive-web
sudo -u telegramdrive node -e "console.log('node ok')"
```

Example `/etc/systemd/system/telegram-drive-web.service`:

```ini
[Unit]
Description=Telegram Drive Web
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=telegramdrive
Group=telegramdrive
WorkingDirectory=/opt/telegram-drive-web
EnvironmentFile=/opt/telegram-drive-web/.env
ExecStart=/usr/bin/node server.mjs
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now telegram-drive-web
sudo journalctl -u telegram-drive-web -f
```

Put Nginx/Caddy with TLS in front of `127.0.0.1:8787`. If the reverse proxy does not forward the
`Origin`/`Host` headers correctly, set `PUBLIC_URL` to the public URL so the CSRF check keeps
matching. Set `COOKIE_SECURE=true` for HTTPS.

If you upload large files, make sure every layer in front of the app allows the same size as
`MAX_UPLOAD_BYTES` (default 2 GB):

- **Cloudflare proxied DNS** limits request bodies to 100 MB on Free/Pro plans (200 MB Business,
  500 MB Enterprise). The web panel automatically splits files larger than 4 MB into 8 MB chunks and
  processes the final Telegram upload asynchronously with progress polling, so uploads up to 2 GB
  work through Cloudflare. Direct API clients using the non-chunked `/upload` endpoint are still
  subject to the 100 MB limit.
- **Caddy** has no default body limit; remove or raise any `request_body { max_size ... }` block.
- **Nginx** defaults to a 1 MB body limit. Set:
  ```nginx
  client_max_body_size 2000m;
  proxy_request_buffering off;
  proxy_read_timeout 3600s;
  ```
- A stalled upload at a low percentage means the browser-to-server transfer stopped before Telegram
  was reached; check the browser Network panel for `413`/`524` responses and the reverse proxy logs.

### Running locally / trying it out

```bash
cd web
npm ci
cp .env.example .env
npm start
# open http://127.0.0.1:8787
```

Demo mode to view the UI without a Telegram account:

```bash
# Windows PowerShell: $env:WEB_DEMO="1"; $env:DATA_DIR="./data-demo"; npm start
WEB_DEMO=1 DATA_DIR=./data-demo npm start
```

Demo mode uses a local fixture (no Telegram connection) and is useful for trying out the UI.

### Environment configuration

| Variable | Default | Description |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | Bind address. Use `0.0.0.0` inside a container/behind a proxy. |
| `PORT` | `8787` | HTTP port of the panel. |
| `DATA_DIR` | `./data` | Location of `drive.db`, `secret.key`, and upload temp files. |
| `WEB_DEMO` | `0` | `1` = demo mode without Telegram. Do not use in production. |
| `MAX_UPLOAD_BYTES` | `2000000000` | Maximum size of a single uploaded file. |
| `INDEX_LIMIT` | `50000` | Maximum messages scanned per folder per sync. |
| `INDEX_STALE_SECONDS` | `300` | Index age before it is automatically refreshed on open. |
| `SESSION_DAYS` | `30` | Lifetime of admin panel login sessions. |
| `COOKIE_SECURE` | `auto` | `true` is required behind public HTTPS. |
| `PUBLIC_URL` | empty | Public origin, e.g. `https://drive.example.com`, for CSRF checks and share links. |
| `TRUST_PROXY` | `true` | Trust `X-Forwarded-*` from the local reverse proxy. |
| `LOG_LEVEL` | `info` | `info`, `warn`, or `silent`. |
| `TELEGRAM_TRANSPORT` | `tcp` | `tcp` (direct TCPObfuscated) or `websocket` (WSS via `*.web.telegram.org`). |
| `TELEGRAM_PROXY_URL` | empty | Optional proxy: `socks5://user:pass@host:port`, `socks4://...`, `http://...`, or `https://...`. When set, replaces the direct transport. |
| `TELEGRAM_PROXY_TIMEOUT_SECONDS` | `10` | Proxy handshake timeout (seconds). |
| `TELEGRAM_USE_IPV6` | `0` | `1` to try Telegram IPv6 addresses. |
| `TELEGRAM_TIMEOUT_SECONDS` | `15` | Timeout per Telegram DC TCP connection attempt. |
| `TELEGRAM_CONNECT_RETRIES` | `3` | Number of attempts for the initial connection. |
| `TELEGRAM_RECONNECT_RETRIES` | `3` | Reconnect attempt limit before an operation fails (never hangs forever). |
| `TELEGRAM_CONNECT_WAIT_SECONDS` | `75` | Total connection time budget for panel operations. |
| `TELEGRAM_OPERATION_TIMEOUT_SECONDS` | `60` | Timeout for non-transfer Telegram requests. |
| `TELEGRAM_IDLE_TIMEOUT_SECONDS` | `90` | No-response timeout during folder sync/download. |
| `TELEGRAM_ARCHIVE_NEW_FOLDERS` | `1` | `1` = new channel folders are automatically moved to Telegram Archived Chats; `0` = leave them in the main chat list. |

## First-time flow

1. Open the panel → create the admin password (at least 8 characters).
2. Enter `api_id`, `api_hash` (from [my.telegram.org](https://my.telegram.org) → **API development tools**), and the phone number in international format (`+62...`).
3. Enter the Telegram login code, then the 2FA password if your account has it enabled.
4. The panel scans Telegram dialogs, recognizes Home + `[TD]` folder channels, then indexes files into SQLite.
5. Open a folder to see its files in grid/list view. Unindexed files are synchronized automatically in the background.

Telegram credentials are never sent to the browser after login. The Telegram session and `api_hash`
are encrypted with AES-256-GCM using `data/secret.key`; the admin password hash uses scrypt. Do not
share the contents of `data/` or `.env`.

## Backup and recovery

**Easy backup from the panel:** Open the sidebar and click the database icon (**Backup & restore**) to download a single `.tdbackup` file containing `drive.db` and `secret.key`. To move to another VPS or restore data, install the app on the new server, then open the backup dialog after logging in or choose **Import from backup file** on the first-run setup screen. The server applies the backup and restarts automatically. The backup file includes the encrypted Telegram session and its encryption key, so store it like a password.

The only things you need to back up from the VPS are:

- `data/drive.db` (and `drive.db-wal`/`drive.db-shm` if the process stopped abruptly) — directory
  index, admin password hash, panel sessions, encrypted Telegram credentials.
- `data/secret.key` — decryption key for the session/API hash. Without this file, the Telegram session
  cannot be restored and you have to log in again.

Stop the service while copying the files, or use SQLite backup. The actual files remain safe in
Telegram; the index can be rebuilt with **Sync all folders** if the database is lost. Keep separate
backups of important files in Telegram.

## Cloudflare Turnstile captcha (optional)

To protect the admin setup and login panel from automated attempts, create a Turnstile widget in the Cloudflare dashboard for your panel domain, then set both keys in `.env`:

```env
TURNSTILE_SITE_KEY=your-site-key
TURNSTILE_SECRET_KEY=your-secret-key
```

Restart the service. The setup and login screens will show Cloudflare's challenge and the server verifies the token before checking the password. Leave both variables empty to disable the captcha; if only one is set, the server refuses to start. Behind a reverse proxy, keep `TRUST_PROXY=true` so the client IP is forwarded correctly. For automated tests only, `TURNSTILE_VERIFY_URL` can override the verification endpoint.

## Security

- When using share links behind a reverse proxy/domain, set `PUBLIC_URL` (for example
  `https://drive.example.com`) so generated share URLs use the correct public domain. Share links are
  capability URLs: anyone holding the link (and its password, if set) can view/download the file.
  Revoke links when no longer needed and always use HTTPS.
- Never expose the panel port directly to the internet without HTTPS/reverse proxy.
- Use a strong, unique admin password; the panel can delete files and Telegram channels.
- Restrict VPS access and protect `data/secret.key`, `.env`, and database backups.
- The app refuses third-party framing, sets a strict CSP, sanitizes inline MIME types (HTML/SVG/JS
  are not executed on the panel origin), and checks `Origin` for state-changing requests.
- All uploads from the web app are standard and not client-side encrypted. If you need TDENC2
  encryption, use the desktop app.
- Do not share `api_hash`, login codes, sessions, or encryption keys.

## Testing

The behavioral tests available are **end-to-end** through a real HTTP server, SQLite database, and a
controlled Telegram fixture (demo mode):

```bash
cd web
npm test        # same as npm run test:e2e
```

Coverage: admin auth, CSRF, folder discovery/sync, listing/sorting/search, download + Range, inline
preview headers, multipart upload, rename, delete, create/delete folder, share links (public access,
password unlock, expiry, revoke), archive-all, logout, and index persistence across server restart.
The demo fixture does not test a live connection to Telegram servers; for production, still verify
login and synchronization with a real Telegram account.

## Troubleshooting

- **Log `Connection to dc 5 via ... timed out` / folder stuck at "Indexing..."**:
  TCP/443 connectivity to the Telegram DC is blocked/slow (common on some ISPs or VPS networks). If
  TCP 443 to Telegram is unreliable, try:
  1. `TELEGRAM_TRANSPORT=websocket` in `.env` and restart the service (uses WSS to
     `*.web.telegram.org`).
  2. Or route through a proxy: `TELEGRAM_PROXY_URL=socks5://user:pass@host:port` (also supports
     `http://`/`https://`). The proxy must allow connections to Telegram hosts.
  3. Make sure the firewall/VPS allows outbound connections to Telegram DCs (TCP 443) and the system
     clock is correct. Try `TELEGRAM_USE_IPV6=1` if the VPS has IPv6.
  After connectivity recovers, press **Try again** on the folder banner or the sync button. This web
  version now limits retries/reconnects and adds timeouts so the UI shows an error instead of hanging
  forever.
- **Folders in Archived Chats move back to the main chat list**: Telegram has a
  *Keep archived chats archived* setting (in some versions: *Auto-archive*). Enable that setting in
  the Telegram app so archived chats do not automatically leave the archive when new messages
  arrive. Messages you upload yourself from a folder channel generally do not unarchive it. To
  re-archive all folders, click the archive button in the sidebar.
- **Telegram login fails with `EMAIL_REQUIRED`**: Telegram is asking for email verification for a
  new device login. Log in once in the official/desktop app, then try again (or use an existing
  session).
- **`FLOOD_WAIT` / slow synchronization**: Telegram rate-limits requests; wait as instructed, reduce
  folder size, or increase `INDEX_STALE_SECONDS` so it does not rescan too often.
- **Admin login succeeds but returns to the login page**: usually the `Secure` cookie is sent over an
  HTTP connection. For HTTPS access set `COOKIE_SECURE=true`; for local HTTP testing set
  `COOKIE_SECURE=false`.
- **403 `BAD_ORIGIN`**: `PUBLIC_URL` does not match the origin you opened, or the reverse proxy
  changes `Host`. Match `PUBLIC_URL` to the public URL.
- **`data/` permissions in Docker**: make sure the host `data/` directory is writable by uid 1000
  (the `node` user).
- **Video/PDF does not display in some browsers**: codec/PDF viewer support depends on the browser;
  the download button is always available.

## Folder structure

```text
web/
  server.mjs                 # entry point: init store/provider, listen
  src/
    app.js                   # Express routes, streaming/Range, upload, error handler
    auth.js                  # admin password, cookie session, CSRF origin guard
    config.js                # environment config
    crypto.js                # secret.key, AES-GCM, scrypt
    db.js                    # SQLite directory store (folders/files/settings/sessions)
    errors.js                # HttpError + Telegram error normalization
    files.js                 # file type classification, safe inline MIME, Content-Disposition
    indexer.js               # folder discovery & sync, queue status
    providers/
      demo.js                # demo mode fixture (WEB_DEMO=1)
      telegram.js            # MTProto client (teleproto)
  public/                    # static UI (HTML/CSS/JS) with no build step
    i18n.js                  # 10 languages + t()/language helpers
  scripts/smoke.mjs          # E2E HTTP/SQLite smoke test
  scripts/check-i18n.mjs     # key & placeholder completeness validation for all languages
  Dockerfile / docker-compose.yml / .env.example
```

## Desktop Telegram Drive implementation references

- Folders as private channels: `app/src-tauri/src/commands/fs/folders.rs` (`broadcast: true, megagroup: false`, title `[TD]`, about `[telegram-drive-folder]`).
- Folder detection & file attributes: `app/src-tauri/src/commands/fs/listing.rs`.
- 2 GB limit and TDENC2 behavior: see the root README, `Docs/TDENC2_FORMAT.md`, and `Docs/TDMP1_FORMAT.md`.
