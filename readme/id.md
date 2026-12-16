# Telegram Drive Web

**Bahasa:** [English](../README.md) | **Bahasa Indonesia** | [Bahasa Melayu](ms.md) | [简体中文](zh-CN.md) | [日本語](ja.md) | [한국어](ko.md) | [Español](es.md) | [Português (Brasil)](pt-BR.md) | [Français](fr.md) | [Deutsch](de.md)

Versi web mandiri dari [Telegram Drive](https://github.com/caamer20/Telegram-Drive) untuk dijalankan di VPS. Backend Node.js terhubung
langsung ke akun Telegram lewat MTProto, menyimpan **indeks direktori** (folder, file, ukuran,
tipe, tanggal, status enkripsi) ke SQLite di server, lalu menyajikan UI browser yang rapi untuk
melihat isi folder, mencari file, pratinjau, mengunduh, mengunggah, dan mengelola file.

File aslinya tetap tersimpan di akun Telegram kamu (Saved Messages dan channel yang dipakai
sebagai folder). Web ini **bukan** relay/penyimpanan cloud terpisah dan tidak membutuhkan
aplikasi desktop Tauri tetap menyala.

## Tangkapan layar

| Ikhtisar semua folder | Tampilan grid folder |
| --- | --- |
| ![Ikhtisar semua folder](screenshots/overview.png) | ![Tampilan grid folder](screenshots/folder-grid.png) |

| Pratinjau file | Halaman share publik |
| --- | --- |
| ![Pratinjau file](screenshots/preview.png) | ![Halaman share publik](screenshots/share-page.png) |

| Tampilan mobile | Penyiapan pertama kali |
| --- | --- |
| ![Tampilan mobile](screenshots/mobile.png) | ![Penyiapan pertama kali](screenshots/setup.png) |

## Fitur

- Login panel dengan kata sandi admin (scrypt) dan cookie sesi HttpOnly + proteksi origin/CSRF.
- Koneksi Telegram MTProto memakai `api_id`/`api_hash` milikmu sendiri: kode login + verifikasi
  dua langkah (2FA). Sesi dan `api_hash` disimpan terenkripsi di server.
- Deteksi folder yang kompatibel dengan aplikasi desktop:
  - **Saved Messages** sebagai Home.
  - Channel broadcast berjudul `... [TD]` atau channel milikmu dengan deskripsi
    `[telegram-drive-folder]`.
- Indeks direktori persisten di SQLite (`data/drive.db`), tetap tampil setelah restart dan
  bisa disinkronkan ulang per folder atau semua folder.
- Halaman **Semua folder**: daftar semua folder yang bisa diklik, lengkap dengan pratinjau
  file terbaru di dalam tiap folder. Klik folder untuk membuka isinya, klik file untuk
  pratinjau, atau gunakan tombol kembali untuk melihat daftar folder lagi.
- **Subfolder bertingkat**: buat folder di dalam folder lewat tombol **+ Subfolder** atau
  pilihan lokasi di modal folder. Hierarki ditampilkan di sidebar, breadcrumb, dan halaman
  folder (subfolder muncul di atas daftar file). Susunan hierarki disimpan di SQLite;
  setiap folder/subfolder tetap berupa channel privat `[TD]` sendiri di Telegram.
- **Arsip otomatis**: folder channel yang baru dibuat langsung dipindahkan ke **Archived
  Chats** Telegram agar daftar chat utama tidak penuh. Tombol arsip di sidebar
  (**Arsipkan semua folder ke Archived Chats**) mengarsipkan folder lama sekaligus. Folder
  di arsip tetap terdeteksi dan disinkronkan oleh web.
- **Multi-bahasa**: pemilih bahasa di halaman login dan sidebar untuk **Bahasa Indonesia,
  English, Bahasa Melayu, 简体中文, 日本語, 한국어, Español, Português (Brasil), Français, dan
  Deutsch**. Pilihan disimpan di browser; bahasa awal mengikuti bahasa browser (fallback
  Indonesia/English).
- Tampilan grid/daftar yang rapi, pencarian per folder atau semua folder, sortir nama/tanggal/
  ukuran, pagination, dark/light theme, dan layout mobile.
- Pratinjau gambar (JPEG/PNG/GIF/WebP/BMP/AVIF), video, audio, PDF, dan file teks/kode.
- Unduh file dengan dukungan `Range` (termasuk lompatan video/audio), unggah satu/banyak file
  (drag & drop) dengan progres dua fase yang akurat (kirim ke server VPS lalu unggah ke
  Telegram), ubah nama, hapus file, buat folder (channel privat `[TD]`) dan hapus folder.
- **Bagikan file (share link)**: buat link publik `/s/<token>` untuk satu file, dengan opsi
  **kata sandi** dan **masa berlaku** (tanpa batas, 1 jam, 24 jam, 7 hari, 30 hari). Link
  bisa disalin, dibuka, dilihat daftarnya, dan dicabut kapan saja. Halaman publik bisa
  pratinjau/unduh file tanpa login admin; file tetap dialirkan dari Telegram lewat server
  (tidak ada duplikat file di storage publik). Link hanya berfungsi selama sesi Telegram
  di server aktif.
- Semua request file admin melewati sesi panel; token share dibuat acak (192-bit), disimpan
  terenkripsi di SQLite, dan dapat dicabut/dibatasi masa berlakunya.

### Batasan yang perlu diketahui

- **TDENC2 tidak didekripsi di web.** File berakhiran `.tdenc`/`TDENC2` tetap bisa diunduh
  tetapi harus dibuka dengan aplikasi desktop Telegram Drive dan kunci vault/passphrase-nya.
- **Unggahan dari web selalu plaintext standar** (belum ada enkripsi vault/passphrase di web).
- Telegram sendiri menyimpan channel secara datar. Subfolder di versi web adalah channel
  privat terpisah yang hubungan induk-anaknya disimpan di SQLite (`folders.parent_id`);
  jadi hierarki subfolder tampil di web ini, sedangkan aplikasi Telegram/desktop melihat
  channel-channel tersebut sebagai daftar folder biasa. Menghapus folder induk akan
  memindahkan subfoldernya ke folder induk di atasnya (atau root).
- Belum ada multi-akun, QR login, atau login email Telegram. Jika Telegram meminta verifikasi
  email, login sekali lewat aplikasi resmi/desktop lalu coba lagi.
- Satu objek Telegram dibatasi 2.000.000.000 byte (batas Telegram Drive). Default indeks
  memindai maksimal 50.000 pesan per folder (`INDEX_LIMIT`).
- Folder Sync, WebDAV, REST API desktop, share link lokal, dan fitur sponsor desktop tidak
  termasuk di versi web ini.

Versi web ini mengikuti aturan yang sama: folder yang dibuat lewat tombol **Folder** akan
membuat channel broadcast privat berjudul `Nama [TD]` dengan deskripsi penanda yang sama,
sehingga folder tersebut juga muncul di aplikasi desktop.

## Menjalankan di VPS

### Opsi 1 — Docker Compose (disarankan)

Prasyarat: Docker + Docker Compose plugin.

```bash
cd web
cp .env.example .env
mkdir -p data
sudo chown -R 1000:1000 data   # container berjalan sebagai user node (uid 1000)

# Sesuaikan .env bila perlu, lalu:
docker compose up -d --build
docker compose logs -f
```

Panel mendengarkan di `127.0.0.1:8787` pada host. Pasang reverse proxy dengan HTTPS di
depannya, misalnya Caddy:

```caddyfile
drive.example.com {
    reverse_proxy 127.0.0.1:8787
}
```

Lalu di `.env` / `docker-compose.yml` aktifkan:

```env
COOKIE_SECURE=true
PUBLIC_URL=https://drive.example.com
```

Buka `https://drive.example.com`, buat kata sandi admin, lalu hubungkan akun Telegram.

### Opsi 2 — Node.js langsung + systemd

Prasyarat: **Node.js 22.13+** (disarankan Node 24 LTS; modul `node:sqlite` bawaan dipakai).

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

Contoh `/etc/systemd/system/telegram-drive-web.service`:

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

Pasang Nginx/Caddy dengan TLS di depan `127.0.0.1:8787`. Jika reverse proxy tidak
meneruskan header `Origin`/`Host` dengan benar, set `PUBLIC_URL` sesuai URL publik agar
pemeriksaan CSRF tetap cocok. Untuk HTTPS set `COOKIE_SECURE=true`.

### Menjalankan lokal / uji coba

```bash
cd web
npm ci
cp .env.example .env
npm start
# buka http://127.0.0.1:8787
```

Mode demo untuk melihat UI tanpa akun Telegram:

```bash
# Windows PowerShell: $env:WEB_DEMO="1"; $env:DATA_DIR="./data-demo"; npm start
WEB_DEMO=1 DATA_DIR=./data-demo npm start
```

Mode demo memakai fixture lokal (bukan koneksi Telegram) dan cocok untuk mencoba tampilan.

### Konfigurasi lingkungan

| Variabel | Default | Keterangan |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | Alamat bind. Gunakan `0.0.0.0` di dalam container/behind proxy. |
| `PORT` | `8787` | Port HTTP panel. |
| `DATA_DIR` | `./data` | Lokasi `drive.db`, `secret.key`, dan temp upload. |
| `WEB_DEMO` | `0` | `1` = mode demo tanpa Telegram. Jangan dipakai di produksi. |
| `MAX_UPLOAD_BYTES` | `2000000000` | Batas ukuran satu file upload. |
| `INDEX_LIMIT` | `50000` | Maksimum pesan dipindai per folder sekali sinkron. |
| `INDEX_STALE_SECONDS` | `300` | Umur indeks sebelum dibuka ulang otomatis. |
| `SESSION_DAYS` | `30` | Umur sesi login panel admin. |
| `COOKIE_SECURE` | `auto` | `true` wajib di belakang HTTPS publik. |
| `PUBLIC_URL` | kosong | Origin publik, mis. `https://drive.example.com`, untuk cek CSRF dan link bagikan. |
| `TRUST_PROXY` | `true` | Percaya `X-Forwarded-*` dari reverse proxy lokal. |
| `LOG_LEVEL` | `info` | `info`, `warn`, atau `silent`. |
| `TELEGRAM_TRANSPORT` | `tcp` | `tcp` (TCPObfuscated langsung) atau `websocket` (WSS via `*.web.telegram.org`). |
| `TELEGRAM_PROXY_URL` | kosong | Proxy opsional: `socks5://user:pass@host:port`, `socks4://...`, `http://...`, atau `https://...`. Jika diisi, menggantikan transport langsung. |
| `TELEGRAM_PROXY_TIMEOUT_SECONDS` | `10` | Timeout handshake proxy (detik). |
| `TELEGRAM_USE_IPV6` | `0` | `1` untuk mencoba alamat IPv6 Telegram. |
| `TELEGRAM_TIMEOUT_SECONDS` | `15` | Timeout satu percobaan koneksi TCP ke DC Telegram. |
| `TELEGRAM_CONNECT_RETRIES` | `3` | Jumlah percobaan saat koneksi awal. |
| `TELEGRAM_RECONNECT_RETRIES` | `3` | Batas percobaan reconnect sebelum operasi gagal (tidak menggantung selamanya). |
| `TELEGRAM_CONNECT_WAIT_SECONDS` | `75` | Batas waktu total koneksi untuk operasi panel. |
| `TELEGRAM_OPERATION_TIMEOUT_SECONDS` | `60` | Timeout request Telegram non-transfer. |
| `TELEGRAM_IDLE_TIMEOUT_SECONDS` | `90` | Batas waktu tanpa respons saat sinkronisasi folder/download. |
| `TELEGRAM_ARCHIVE_NEW_FOLDERS` | `1` | `1` = folder channel baru otomatis masuk Archived Chats Telegram; `0` = biarkan di chat utama. |

## Alur pertama kali

1. Buka panel → buat kata sandi admin (minimal 8 karakter).
2. Masukkan `api_id`, `api_hash` (dari [my.telegram.org](https://my.telegram.org) → **API development tools**), dan nomor telepon format internasional (`+62...`).
3. Masukkan kode login Telegram, lalu kata sandi 2FA bila akun mengaktifkannya.
4. Panel memindai dialog Telegram, mengenali Home + channel folder `[TD]`, lalu mengindeks file ke SQLite.
5. Buka folder untuk melihat isi file dalam grid/daftar. File yang belum terindeks akan otomatis disinkronkan di latar belakang.

Kredensial Telegram tidak pernah dikirim ke browser setelah login. Sesi Telegram dan
`api_hash` dienkripsi AES-256-GCM memakai `data/secret.key`; hash kata sandi admin memakai
scrypt. Jangan bagikan isi folder `data/` atau `.env`.

## Backup dan pemulihan

**Backup mudah dari panel:** Buka sidebar dan klik ikon database (**Backup & pemulihan**) untuk mengunduh satu file `.tdbackup` berisi `drive.db` dan `secret.key`. Untuk pindah ke VPS lain atau memulihkan data, pasang aplikasi di server baru lalu buka dialog backup setelah login atau pilih **Impor dari file backup** di layar setup pertama. Server akan menerapkan backup dan restart otomatis. File backup berisi sesi Telegram terenkripsi beserta kuncinya, jadi simpan seperti kata sandi.

Yang perlu dibackup dari VPS hanya:

- `data/drive.db` (dan `drive.db-wal`/`drive.db-shm` bila proses berhenti mendadak) — indeks direktori, hash kata sandi admin, sesi panel, kredensial Telegram terenkripsi.
- `data/secret.key` — kunci dekripsi sesi/API hash. Tanpa file ini, sesi Telegram tidak bisa dipulihkan dan kamu harus login ulang.

Hentikan service saat menyalin file, atau gunakan backup SQLite. File asli tetap aman di
Telegram; indeks bisa dibangun ulang dengan **Sinkronkan semua folder** jika database hilang.
Tetap simpan backup terpisah untuk file penting di Telegram.

## Captcha Cloudflare Turnstile (opsional)

Untuk melindungi panel setup dan login admin dari percobaan otomatis, buat widget Turnstile di dashboard Cloudflare untuk domain panel kamu, lalu isi kedua kunci di `.env`:

```env
TURNSTILE_SITE_KEY=site-key-kamu
TURNSTILE_SECRET_KEY=secret-key-kamu
```

Restart service. Layar setup dan login akan menampilkan tantangan Cloudflare dan server memverifikasi token sebelum memeriksa kata sandi. Kosongkan kedua variabel untuk menonaktifkan captcha; jika hanya satu yang diisi, server menolak start. Di belakang reverse proxy, biarkan `TRUST_PROXY=true` agar IP klien diteruskan dengan benar. Khusus pengujian otomatis, `TURNSTILE_VERIFY_URL` dapat mengganti endpoint verifikasi.

## Keamanan

- Saat memakai share link di belakang reverse proxy/domain, set `PUBLIC_URL` (misalnya
  `https://drive.example.com`) agar URL share yang dibuat memakai domain publik yang benar.
  Share link adalah capability URL: siapa pun yang memegang link (dan kata sandinya bila
  diisi) bisa melihat/mengunduh file. Cabut link bila sudah tidak diperlukan dan selalu
  gunakan HTTPS.
- Jangan pernah expose port panel langsung ke internet tanpa HTTPS/reverse proxy.
- Gunakan kata sandi admin yang kuat dan unik; panel bisa menghapus file dan channel Telegram.
- Batasi akses VPS dan lindungi `data/secret.key`, `.env`, serta backup database.
- Aplikasi ini menolak frame pihak ketiga, menetapkan CSP ketat, menyanitasi MIME inline
  (HTML/SVG/JS tidak dieksekusi di origin panel), dan memeriksa `Origin` untuk request yang
  mengubah data.
- Semua unggahan standard dari web tidak dienkripsi di sisi klien. Jika butuh enkripsi
  TDENC2, gunakan aplikasi desktop.
- Jangan membagikan `api_hash`, kode login, sesi, atau kunci enkripsi.

## Pengujian

Tes perilaku yang tersedia adalah **end-to-end** lewat HTTP server nyata, database SQLite,
dan fixture Telegram terkontrol (mode demo):

```bash
cd web
npm test        # sama dengan npm run test:e2e
```

Cakupan: auth admin, CSRF, discovery/sync folder, listing/sortir/pencarian, unduh + Range,
header pratinjau inline, unggah multipart, ubah nama, hapus, buat/hapus folder, share link
(akses publik, unlock kata sandi, kedaluwarsa, cabut), arsipkan semua, logout, dan persistensi
indeks setelah restart server. Fixture demo tidak menguji koneksi live ke server Telegram;
untuk produksi tetap verifikasi login dan sinkronisasi dengan akun Telegram asli.

## Troubleshooting

- **Log `Connection to dc 5 via ... timed out` / folder berhenti di “Mengindeks...”**:
  koneksi TCP/443 ke DC Telegram sedang terblokir/lambat (sering terjadi di beberapa ISP atau
  jaringan VPS). Jika port 443 TCP ke Telegram tidak bisa diandalkan, coba:
  1. `TELEGRAM_TRANSPORT=websocket` di `.env` lalu restart service (memakai WSS ke
     `*.web.telegram.org`).
  2. Atau arahkan lewat proxy: `TELEGRAM_PROXY_URL=socks5://user:pass@host:port` (bisa juga
     `http://`/`https://`). Proxy harus mendukung koneksi ke host Telegram.
  3. Pastikan firewall/VPS mengizinkan koneksi keluar ke DC Telegram (TCP 443) dan waktu
     sistem benar. Coba `TELEGRAM_USE_IPV6=1` bila VPS punya IPv6.
  Setelah koneksi pulih, tekan **Coba lagi** pada banner folder atau tombol sinkronkan.
  Versi web sekarang membatasi retry/reconnect dan memberi timeout agar UI menampilkan error,
  bukan menggantung tanpa akhir.
- **Folder di Archived Chats kembali ke chat utama**: Telegram punya pengaturan
  *Keep archived chats archived* (beberapa versi: *Auto-archive*). Aktifkan pengaturan itu
  di aplikasi Telegram agar chat arsip tidak otomatis keluar dari arsip saat ada pesan baru.
  Pesan yang kamu unggah sendiri dari channel folder umumnya tidak membuka arsip.
  Untuk mengarsipkan ulang semua folder, klik tombol arsip di sidebar.
- **Login Telegram gagal `EMAIL_REQUIRED`**: Telegram meminta verifikasi email untuk login
  perangkat baru. Login sekali di aplikasi resmi/desktop, lalu coba lagi (atau gunakan sesi
  yang sudah ada).
- **`FLOOD_WAIT` / sinkronisasi lama**: Telegram membatasi laju request; tunggu sesuai pesan,
  kurangi ukuran folder, atau naikkan `INDEX_STALE_SECONDS` agar tidak sering scan ulang.
- **Login admin berhasil tapi kembali ke halaman login**: biasanya cookie `Secure` dikirim di
  koneksi HTTP. Untuk akses HTTPS set `COOKIE_SECURE=true`; untuk uji HTTP lokal set
  `COOKIE_SECURE=false`.
- **403 `BAD_ORIGIN`**: `PUBLIC_URL` tidak sama dengan origin yang dibuka, atau reverse proxy
  mengubah `Host`. Samakan `PUBLIC_URL` dengan URL publik.
- **Izin `data/` di Docker**: pastikan host `data/` bisa ditulis uid 1000 (user `node`).
- **Video/PDF tidak tampil di browser tertentu**: dukungan codec/PDF viewer tergantung
  browser; tombol unduh selalu tersedia.

## Struktur folder

```text
web/
  server.mjs                 # entry point: init store/provider, listen
  src/
    app.js                   # Express routes, streaming/Range, upload, error handler
    auth.js                  # admin password, cookie session, CSRF origin guard
    config.js                # environment config
    crypto.js                # secret.key, AES-GCM, scrypt
    db.js                    # SQLite directory store (folders/files/settings/sessions)
    errors.js                # HttpError + normalisasi error Telegram
    files.js                 # klasifikasi tipe file, MIME inline aman, Content-Disposition
    indexer.js               # discovery & sync folder, status antrean
    providers/
      demo.js                # fixture mode demo (WEB_DEMO=1)
      telegram.js            # klien MTProto (teleproto)
  public/                    # UI statis (HTML/CSS/JS) tanpa build step
    i18n.js                  # 10 bahasa + helper t()/bahasa
  scripts/smoke.mjs          # E2E HTTP/SQLite smoke test
  scripts/check-i18n.mjs     # validasi kelengkapan kunci & placeholder semua bahasa
  Dockerfile / docker-compose.yml / .env.example
```

## Referensi implementasi Telegram Drive desktop

- Folder sebagai channel privat: `app/src-tauri/src/commands/fs/folders.rs` (`broadcast: true, megagroup: false`, judul `[TD]`, about `[telegram-drive-folder]`).
- Deteksi folder & atribut file: `app/src-tauri/src/commands/fs/listing.rs`.
- Batas 2 GB dan perilaku TDENC2: lihat README root, `Docs/TDENC2_FORMAT.md`, dan `Docs/TDMP1_FORMAT.md`.
