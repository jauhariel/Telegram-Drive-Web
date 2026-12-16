# Telegram Drive Web

**Bahasa:** [English](../README.md) | [Bahasa Indonesia](id.md) | **Bahasa Melayu** | [简体中文](zh-CN.md) | [日本語](ja.md) | [한국어](ko.md) | [Español](es.md) | [Português (Brasil)](pt-BR.md) | [Français](fr.md) | [Deutsch](de.md)

Versi web kendiri [Telegram Drive](https://github.com/caamer20/Telegram-Drive) untuk dijalankan pada VPS. Backend Node.js bersambung
terus ke akaun Telegram anda melalui MTProto, menyimpan **indeks direktori** (folder, fail,
saiz, jenis, tarikh, status penyulitan) dalam SQLite di pelayan, dan menyediakan UI pelayar
yang kemas untuk menyemak kandungan folder, mencari fail, pratonton, memuat turun, memuat
naik, dan mengurus fail.

Fail sebenar kekal dalam akaun Telegram anda (Saved Messages dan saluran yang digunakan
sebagai folder). Aplikasi web ini **bukan** penyimpanan relay/awan berasingan dan tidak
memerlukan aplikasi desktop Tauri dibiarkan terbuka.

## Tangkapan layar

| Gambaran keseluruhan semua folder | Paparan grid folder |
| --- | --- |
| ![Gambaran keseluruhan semua folder](screenshots/overview.png) | ![Paparan grid folder](screenshots/folder-grid.png) |

| Pratonton fail | Halaman kongsi awam |
| --- | --- |
| ![Pratonton fail](screenshots/preview.png) | ![Halaman kongsi awam](screenshots/share-page.png) |

| Susun atur mudah alih | Persediaan kali pertama |
| --- | --- |
| ![Susun atur mudah alih](screenshots/mobile.png) | ![Persediaan kali pertama](screenshots/setup.png) |

## Ciri-ciri

- Log masuk panel admin dengan kata laluan admin (scrypt) dan cookie sesi HttpOnly serta
  perlindungan origin/CSRF.
- Sambungan Telegram MTProto menggunakan `api_id`/`api_hash` anda sendiri: kod log masuk +
  pengesahan dua langkah (2FA). Sesi dan `api_hash` disimpan disulitkan di pelayan.
- Pengesanan folder yang serasi dengan aplikasi desktop:
  - **Saved Messages** sebagai Home.
  - Saluran broadcast bertajuk `... [TD]` atau dimiliki oleh anda dengan penerangan
    `[telegram-drive-folder]`.
- Indeks direktori kekal dalam SQLite (`data/drive.db`) yang kekal selepas dimulakan semula
  dan boleh disegerakkan semula bagi setiap folder atau semua folder.
- Halaman gambaran keseluruhan **Semua folder**: senarai setiap folder yang boleh diklik,
  termasuk pratonton fail terkini dalam setiap folder. Klik folder untuk membuka
  kandungannya, klik fail untuk pratontonnya, atau gunakan butang kembali untuk kembali ke
  senarai folder.
- **Subfolder bersarang**: cipta folder di dalam folder melalui butang **+ Subfolder** atau
  dengan memilih lokasi dalam modal folder. Hierarki dipaparkan di bar sisi, breadcrumb, dan
  halaman folder (subfolder muncul di atas senarai fail). Hierarki disimpan dalam SQLite;
  setiap folder/subfolder masih merupakan saluran peribadi `[TD]` tersendiri di Telegram.
- **Pengarkiban automatik**: folder saluran yang baru dicipta dipindahkan terus ke
  **Archived Chats** Telegram supaya senarai chat utama tidak bersesak. Butang arkib di bar
  sisi (**Arkibkan semua folder ke Archived Chats**) turut mengarkibkan folder sedia ada.
  Folder dalam arkib masih dikesan dan disegerakkan oleh aplikasi web.
- **Multi-bahasa**: pemilih bahasa di halaman log masuk dan bar sisi untuk **Bahasa
  Indonesia, English, Bahasa Melayu, 简体中文, 日本語, 한국어, Español, Português (Brasil),
  Français, dan Deutsch**. Pilihan disimpan dalam pelayar; bahasa awal mengikut bahasa
  pelayar (kembali kepada bahasa Indonesia/English).
- Paparan grid/senarai yang kemas, carian setiap folder dan global, susunan
  nama/tarikh/saiz, penomboran halaman, tema gelap/cerah, dan reka letak mudah alih.
- Pratonton untuk imej (JPEG/PNG/GIF/WebP/BMP/AVIF), video, audio, PDF, dan fail teks/kod.
- Memuat turun fail dengan sokongan `Range` (termasuk melompat dalam video/audio), memuat
  naik satu/banyak fail (seret & lepas) dengan kemajuan dua fasa yang tepat (muat naik ke
  VPS, kemudian muat naik ke Telegram), menamakan semula, memadam fail, mencipta folder
  (saluran `[TD]` peribadi), dan memadam folder.
- **Kongsi fail (pautan kongsi)**: cipta pautan awam `/s/<token>` untuk satu fail, dengan
  **kata laluan** dan **tamat tempoh** pilihan (tidak pernah, 1 jam, 24 jam, 7 hari, 30
  hari). Pautan boleh disalin, dibuka, disenaraikan, dan dicabut pada bila-bila masa.
  Halaman awam boleh pratonton/muat turun fail tanpa log masuk admin; fail masih dialirkan
  dari Telegram melalui pelayan (tiada fail pendua dalam storan awam). Pautan hanya
  berfungsi selagi sesi Telegram di pelayan aktif.
- Semua permintaan fail admin melalui sesi panel; token kongsi dijana secara rawak
  (192-bit), disimpan disulitkan dalam SQLite, dan boleh dicabut atau diberi tarikh tamat.

### Batasan yang diketahui

- **TDENC2 tidak dinyahsulit dalam aplikasi web.** Fail yang berakhir dengan `.tdenc`/`TDENC2`
  masih boleh dimuat turun, tetapi mesti dibuka dengan aplikasi desktop Telegram Drive dan
  kunci vault/frasa laluannya.
- **Muat naik web sentiasa teks biasa standard** (belum ada penyulitan vault/frasa laluan
  dalam aplikasi web).
- Telegram sendiri menyimpan saluran secara rata. Subfolder dalam versi web ialah saluran
  peribadi berasingan yang hubungan induk-anaknya terletak dalam SQLite
  (`folders.parent_id`); oleh itu, hierarki subfolder muncul dalam aplikasi web ini,
  manakala aplikasi Telegram/desktop melihat saluran tersebut sebagai senarai folder rata.
  Memadam folder induk akan memindahkan subfoldernya ke induk di atasnya (atau akar).
- Belum ada berbilang akaun, log masuk QR, atau log masuk e-mel Telegram. Jika Telegram
  meminta pengesahan e-mel, log masuk sekali melalui aplikasi rasmi/desktop dan cuba lagi.
- Satu objek Telegram dihadkan kepada 2,000,000,000 bait (had Telegram Drive). Indeks lalai
  mengimbas paling banyak 50,000 mesej bagi setiap folder (`INDEX_LIMIT`).
- Folder Sync, WebDAV, REST API desktop, pautan kongsi setempat, dan ciri penaja desktop
  bukan sebahagian daripada versi web ini.

Versi web ini mengikut peraturan yang sama: folder yang dicipta melalui butang **Folder**
akan mencipta saluran broadcast peribadi bertajuk `Name [TD]` dengan penerangan penanda
yang sama, jadi folder tersebut turut muncul dalam aplikasi desktop.

## Menjalankan di VPS

### Pilihan 1 — Docker Compose (disyorkan)

Prasyarat: Docker + pemalam Docker Compose.

```bash
cd web
cp .env.example .env
mkdir -p data
sudo chown -R 1000:1000 data   # the container runs as the node user (uid 1000)

# Adjust .env if needed, then:
docker compose up -d --build
docker compose logs -f
```

Panel mendengar pada `127.0.0.1:8787` di hos. Letakkan proksi terbalik HTTPS di hadapannya,
contohnya Caddy:

```caddyfile
drive.example.com {
    reverse_proxy 127.0.0.1:8787
}
```

Kemudian dayakan ini dalam `.env` / `docker-compose.yml`:

```env
COOKIE_SECURE=true
PUBLIC_URL=https://drive.example.com
```

Buka `https://drive.example.com`, cipta kata laluan admin, kemudian sambungkan akaun
Telegram anda.

### Pilihan 2 — Node.js secara langsung + systemd

Prasyarat: **Node.js 22.13+** (Node 24 LTS disyorkan; modul `node:sqlite` terbina dalam
digunakan).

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

Letakkan Nginx/Caddy dengan TLS di hadapan `127.0.0.1:8787`. Jika proksi terbalik tidak
meneruskan pengepala `Origin`/`Host` dengan betul, tetapkan `PUBLIC_URL` kepada URL awam
supaya semakan CSRF terus sepadan. Tetapkan `COOKIE_SECURE=true` untuk HTTPS.

### Menjalankan secara setempat / mencuba

```bash
cd web
npm ci
cp .env.example .env
npm start
# open http://127.0.0.1:8787
```

Mod demo untuk melihat UI tanpa akaun Telegram:

```bash
# Windows PowerShell: $env:WEB_DEMO="1"; $env:DATA_DIR="./data-demo"; npm start
WEB_DEMO=1 DATA_DIR=./data-demo npm start
```

Mod demo menggunakan fixture setempat (tiada sambungan Telegram) dan berguna untuk mencuba
UI.

### Konfigurasi persekitaran

| Pemboleh ubah | Lalai | Keterangan |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | Alamat ikatan. Gunakan `0.0.0.0` di dalam kontena/di belakang proksi. |
| `PORT` | `8787` | Port HTTP panel. |
| `DATA_DIR` | `./data` | Lokasi `drive.db`, `secret.key`, dan fail sementara muat naik. |
| `WEB_DEMO` | `0` | `1` = mod demo tanpa Telegram. Jangan gunakan dalam produksi. |
| `MAX_UPLOAD_BYTES` | `2000000000` | Saiz maksimum satu fail yang dimuat naik. |
| `INDEX_LIMIT` | `50000` | Maksimum mesej diimbas bagi setiap folder setiap penyegerakan. |
| `INDEX_STALE_SECONDS` | `300` | Umur indeks sebelum ia disegarkan semula secara automatik apabila dibuka. |
| `SESSION_DAYS` | `30` | Tempoh hayat sesi log masuk panel admin. |
| `COOKIE_SECURE` | `auto` | `true` diperlukan di belakang HTTPS awam. |
| `PUBLIC_URL` | kosong | Origin awam, mis. `https://drive.example.com`, untuk semakan CSRF dan pautan kongsi. |
| `TRUST_PROXY` | `true` | Percayai `X-Forwarded-*` daripada proksi terbalik setempat. |
| `LOG_LEVEL` | `info` | `info`, `warn`, atau `silent`. |
| `TELEGRAM_TRANSPORT` | `tcp` | `tcp` (TCPObfuscated langsung) atau `websocket` (WSS melalui `*.web.telegram.org`). |
| `TELEGRAM_PROXY_URL` | kosong | Proksi pilihan: `socks5://user:pass@host:port`, `socks4://...`, `http://...`, atau `https://...`. Jika ditetapkan, menggantikan pengangkutan langsung. |
| `TELEGRAM_PROXY_TIMEOUT_SECONDS` | `10` | Tamat masa jabat tangan proksi (saat). |
| `TELEGRAM_USE_IPV6` | `0` | `1` untuk mencuba alamat IPv6 Telegram. |
| `TELEGRAM_TIMEOUT_SECONDS` | `15` | Tamat masa setiap percubaan sambungan TCP DC Telegram. |
| `TELEGRAM_CONNECT_RETRIES` | `3` | Bilangan percubaan untuk sambungan awal. |
| `TELEGRAM_RECONNECT_RETRIES` | `3` | Had percubaan sambung semula sebelum operasi gagal (tidak pernah tergantung selamanya). |
| `TELEGRAM_CONNECT_WAIT_SECONDS` | `75` | Bajet masa sambungan keseluruhan untuk operasi panel. |
| `TELEGRAM_OPERATION_TIMEOUT_SECONDS` | `60` | Tamat masa untuk permintaan Telegram bukan pemindahan. |
| `TELEGRAM_IDLE_TIMEOUT_SECONDS` | `90` | Tamat masa tanpa respons semasa penyegerakan folder/muat turun. |
| `TELEGRAM_ARCHIVE_NEW_FOLDERS` | `1` | `1` = folder saluran baharu dipindahkan secara automatik ke Archived Chats Telegram; `0` = biarkan dalam senarai chat utama. |

## Aliran kali pertama

1. Buka panel → cipta kata laluan admin (sekurang-kurangnya 8 aksara).
2. Masukkan `api_id`, `api_hash` (dari [my.telegram.org](https://my.telegram.org) → **API development tools**), dan nombor telefon dalam format antarabangsa (`+62...`).
3. Masukkan kod log masuk Telegram, kemudian kata laluan 2FA jika akaun anda mengaktifkannya.
4. Panel mengimbas dialog Telegram, mengenal pasti Home + saluran folder `[TD]`, kemudian mengindeks fail ke SQLite.
5. Buka folder untuk melihat failnya dalam paparan grid/senarai. Fail yang belum diindeks disegerakkan secara automatik di latar belakang.

Kredensial Telegram tidak pernah dihantar ke pelayar selepas log masuk. Sesi Telegram dan
`api_hash` disulitkan dengan AES-256-GCM menggunakan `data/secret.key`; hash kata laluan
admin menggunakan scrypt. Jangan kongsi kandungan `data/` atau `.env`.

## Sandaran dan pemulihan

**Sandaran mudah dari panel:** Buka bar sisi dan klik ikon pangkalan data (**Sandaran & pemulihan**) untuk memuat turun satu fail `.tdbackup` yang mengandungi `drive.db` dan `secret.key`. Untuk berpindah ke VPS lain atau memulihkan data, pasang aplikasi di pelayan baharu kemudian buka dialog sandaran selepas log masuk atau pilih **Import daripada fail sandaran** pada skrin persediaan pertama. Pelayan akan menggunakan sandaran dan dimulakan semula secara automatik. Fail sandaran mengandungi sesi Telegram tersulit berserta kuncinya, jadi simpankannya seperti kata laluan.

Satu-satunya perkara yang perlu anda sandarkan daripada VPS ialah:

- `data/drive.db` (dan `drive.db-wal`/`drive.db-shm` jika proses berhenti secara
  tiba-tiba) — indeks direktori, hash kata laluan admin, sesi panel, kredensial Telegram
  yang disulitkan.
- `data/secret.key` — kunci penyahsulitan untuk sesi/hash API. Tanpa fail ini, sesi
  Telegram tidak dapat dipulihkan dan anda perlu log masuk semula.

Hentikan perkhidmatan semasa menyalin fail, atau gunakan sandaran SQLite. Fail sebenar kekal
selamat di Telegram; indeks boleh dibina semula dengan **Segerakkan semua folder** jika
pangkalan data hilang. Simpan sandaran berasingan bagi fail penting di Telegram.

## Captcha Cloudflare Turnstile (pilihan)

Untuk melindungi panel persediaan dan log masuk admin daripada cubaan automatik, cipta widget Turnstile dalam papan pemuka Cloudflare untuk domain panel anda, kemudian tetapkan kedua-dua kunci dalam `.env`:

```env
TURNSTILE_SITE_KEY=site-key-anda
TURNSTILE_SECRET_KEY=secret-key-anda
```

Mulakan semula perkhidmatan. Skrin persediaan dan log masuk akan memaparkan cabaran Cloudflare dan pelayan akan mengesahkan token sebelum menyemak kata laluan. Biarkan kedua-dua pemboleh ubah kosong untuk menyahaktifkan captcha; jika hanya satu ditetapkan, pelayan enggan bermula. Di belakang proksi terbalik, kekalkan `TRUST_PROXY=true` supaya IP klien diteruskan dengan betul. Untuk ujian automatik sahaja, `TURNSTILE_VERIFY_URL` boleh menukar titik akhir pengesahan.

## Keselamatan

- Apabila menggunakan pautan kongsi di belakang proksi terbalik/domain, tetapkan
  `PUBLIC_URL` (contohnya `https://drive.example.com`) supaya URL kongsi yang dijana
  menggunakan domain awam yang betul. Pautan kongsi ialah URL keupayaan: sesiapa yang
  memegang pautan (dan kata laluannya, jika ditetapkan) boleh melihat/memuat turun fail.
  Cabut pautan apabila tidak lagi diperlukan dan sentiasa gunakan HTTPS.
- Jangan sekali-kali mendedahkan port panel terus ke internet tanpa HTTPS/proksi terbalik.
- Gunakan kata laluan admin yang kuat dan unik; panel boleh memadam fail dan saluran
  Telegram.
- Sekat akses VPS dan lindungi `data/secret.key`, `.env`, serta sandaran pangkalan data.
- Aplikasi menolak pembingkaian pihak ketiga, menetapkan CSP yang ketat, membersihkan jenis
  MIME sebaris (HTML/SVG/JS tidak dilaksanakan pada origin panel), dan menyemak `Origin`
  untuk permintaan yang mengubah keadaan.
- Semua muat naik daripada aplikasi web adalah standard dan tidak disulitkan di pihak
  klien. Jika anda memerlukan penyulitan TDENC2, gunakan aplikasi desktop.
- Jangan kongsi `api_hash`, kod log masuk, sesi, atau kunci penyulitan.

## Pengujian

Ujian tingkah laku yang tersedia adalah **end-to-end** melalui pelayan HTTP sebenar,
pangkalan data SQLite, dan fixture Telegram yang dikawal (mod demo):

```bash
cd web
npm test        # same as npm run test:e2e
```

Liputan: pengesahan admin, CSRF, penemuan/penyegerakan folder, senarai/susunan/carian,
muat turun + Range, pengepala pratonton sebaris, muat naik multipart, namakan semula,
padam, cipta/padam folder, pautan kongsi (akses awam, buka kunci kata laluan, tamat
tempoh, cabut), arkibkan semua, log keluar, dan ketekalan indeks merentas permulaan semula
pelayan. Fixture demo tidak menguji sambungan langsung ke pelayan Telegram; untuk
produksi, sahkan juga log masuk dan penyegerakan dengan akaun Telegram sebenar.

## Penyelesaian masalah

- **Log `Connection to dc 5 via ... timed out` / folder tersekat pada "Mengindeks..."**:
  Ketersambungan TCP/443 ke DC Telegram disekat/perlahan (biasa berlaku pada sesetengah ISP
  atau rangkaian VPS). Jika TCP 443 ke Telegram tidak boleh diharapkan, cuba:
  1. `TELEGRAM_TRANSPORT=websocket` dalam `.env` dan mulakan semula perkhidmatan (menggunakan WSS ke
     `*.web.telegram.org`).
  2. Atau laluan melalui proksi: `TELEGRAM_PROXY_URL=socks5://user:pass@host:port` (juga menyokong
     `http://`/`https://`). Proksi mesti membenarkan sambungan ke hos Telegram.
  3. Pastikan tembok api/VPS membenarkan sambungan keluar ke DC Telegram (TCP 443) dan jam
     sistem adalah betul. Cuba `TELEGRAM_USE_IPV6=1` jika VPS mempunyai IPv6.
  Selepas ketersambungan pulih, tekan **Cuba lagi** pada sepanduk folder atau butang segerak.
  Versi web ini kini mengehadkan cubaan semula/sambung semula dan menambah tamat masa supaya
  UI menunjukkan ralat dan bukannya tergantung selamanya.
- **Folder dalam Archived Chats kembali ke senarai chat utama**: Telegram mempunyai tetapan
  *Keep archived chats archived* (dalam sesetengah versi: *Auto-archive*). Dayakan tetapan
  itu dalam aplikasi Telegram supaya chat yang diarkibkan tidak meninggalkan arkib secara
  automatik apabila mesej baharu tiba. Mesej yang anda muat naik sendiri daripada saluran
  folder biasanya tidak membatalkan arkib. Untuk mengarkibkan semula semua folder, klik
  butang arkib di bar sisi.
- **Log masuk Telegram gagal dengan `EMAIL_REQUIRED`**: Telegram meminta pengesahan e-mel
  untuk log masuk peranti baharu. Log masuk sekali dalam aplikasi rasmi/desktop, kemudian
  cuba lagi (atau gunakan sesi sedia ada).
- **`FLOOD_WAIT` / penyegerakan perlahan**: Telegram mengehadkan kadar permintaan; tunggu
  seperti diarahkan, kurangkan saiz folder, atau tingkatkan `INDEX_STALE_SECONDS` supaya ia
  tidak mengimbas semula terlalu kerap.
- **Log masuk admin berjaya tetapi kembali ke halaman log masuk**: biasanya cookie `Secure`
  dihantar melalui sambungan HTTP. Untuk akses HTTPS tetapkan `COOKIE_SECURE=true`; untuk
  ujian HTTP setempat tetapkan `COOKIE_SECURE=false`.
- **403 `BAD_ORIGIN`**: `PUBLIC_URL` tidak sepadan dengan origin yang anda buka, atau proksi
  terbalik mengubah `Host`. Padankan `PUBLIC_URL` dengan URL awam.
- **Kebenaran `data/` dalam Docker**: pastikan direktori `data/` hos boleh ditulis oleh uid
  1000 (pengguna `node`).
- **Video/PDF tidak dipaparkan dalam sesetengah pelayar**: sokongan codec/paparan PDF
  bergantung pada pelayar; butang muat turun sentiasa tersedia.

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

## Rujukan pelaksanaan Telegram Drive desktop

- Folder sebagai saluran peribadi: `app/src-tauri/src/commands/fs/folders.rs` (`broadcast: true, megagroup: false`, tajuk `[TD]`, penerangan `[telegram-drive-folder]`).
- Pengesanan folder & atribut fail: `app/src-tauri/src/commands/fs/listing.rs`.
- Had 2 GB dan tingkah laku TDENC2: lihat README akar, `Docs/TDENC2_FORMAT.md`, dan `Docs/TDMP1_FORMAT.md`.
