# Telegram Drive Web

**Sprachen:** [English](../README.md) | [Bahasa Indonesia](id.md) | [Bahasa Melayu](ms.md) | [简体中文](zh-CN.md) | [日本語](ja.md) | [한국어](ko.md) | [Español](es.md) | [Português (Brasil)](pt-BR.md) | [Français](fr.md) | **Deutsch**

Eine eigenständige Webversion von [Telegram Drive](https://github.com/caamer20/Telegram-Drive) für den Betrieb auf einem VPS. Das Node.js-Backend
verbindet sich direkt über MTProto mit Ihrem Telegram-Konto, speichert einen **Verzeichnisindex**
(Ordner, Dateien, Größen, Typen, Daten, Verschlüsselungsstatus) in SQLite auf dem Server und bietet
eine übersichtliche Browser-Oberfläche zum Durchsuchen von Ordnerinhalten, Suchen von Dateien,
Anzeigen von Vorschauen, Herunterladen, Hochladen und Verwalten von Dateien.

Die eigentlichen Dateien verbleiben in Ihrem Telegram-Konto (Saved Messages und den als Ordner
verwendeten Kanälen). Diese Web-App ist **kein** separater Relay-/Cloudspeicher und erfordert nicht,
dass die Tauri-Desktop-App geöffnet bleibt.

## Screenshots

| Übersicht aller Ordner | Ordner-Rasteransicht |
| --- | --- |
| ![Übersicht aller Ordner](screenshots/overview.png) | ![Ordner-Rasteransicht](screenshots/folder-grid.png) |

| Dateivorschau | Öffentliche Freigabeseite |
| --- | --- |
| ![Dateivorschau](screenshots/preview.png) | ![Öffentliche Freigabeseite](screenshots/share-page.png) |

| Mobile Ansicht | Ersteinrichtung |
| --- | --- |
| ![Mobile Ansicht](screenshots/mobile.png) | ![Ersteinrichtung](screenshots/setup.png) |

## Funktionen

- Anmeldung am Admin-Panel mit einem Admin-Passwort (scrypt) und HttpOnly-Sitzungscookie sowie
  Origin-/CSRF-Schutz.
- Telegram-MTProto-Verbindung mit Ihrem eigenen `api_id`/`api_hash`: Anmeldecode +
  Zwei-Faktor-Authentifizierung (2FA). Die Sitzung und `api_hash` werden verschlüsselt auf dem Server
  gespeichert.
- Erkennung von mit der Desktop-App kompatiblen Ordnern:
  - **Saved Messages** als Startseite.
  - Broadcast-Kanäle mit dem Titel `... [TD]` oder in Ihrem Besitz mit der Beschreibung
    `[telegram-drive-folder]`.
- Persistenter Verzeichnisindex in SQLite (`data/drive.db`), der Neustarts übersteht und pro Ordner
  oder für alle Ordner neu synchronisiert werden kann.
- Übersichtsseite **Alle Ordner**: eine anklickbare Liste aller Ordner, einschließlich Vorschauen
  der neuesten Dateien in jedem Ordner. Klicken Sie auf einen Ordner, um seinen Inhalt zu öffnen,
  auf eine Datei, um sie in der Vorschau anzuzeigen, oder verwenden Sie die Zurück-Schaltfläche, um
  zur Ordnerliste zurückzukehren.
- **Verschachtelte Unterordner**: Erstellen Sie Ordner innerhalb von Ordnern über die Schaltfläche
  **+ Unterordner** oder durch Auswahl eines Speicherorts im Ordner-Dialog. Die Hierarchie wird in
  der Seitenleiste, im Breadcrumb-Pfad und auf der Ordnerseite angezeigt (Unterordner erscheinen über
  der Dateiliste). Die Hierarchie liegt in SQLite; jeder Ordner/Unterordner ist weiterhin ein eigener
  privater `[TD]`-Kanal auf Telegram.
- **Automatische Archivierung**: Neu erstellte Kanalordner werden direkt in Telegrams **Archivierte
  Chats** verschoben, damit die Hauptchatliste nicht überfüllt wird. Die Archiv-Schaltfläche in der
  Seitenleiste (**Alle Ordner in archivierte Chats verschieben**) archiviert auch vorhandene Ordner.
  Ordner im Archiv werden von der Web-App weiterhin erkannt und synchronisiert.
- **Mehrsprachig**: Sprachauswahl auf der Anmeldeseite und in der Seitenleiste für **Bahasa
  Indonesia, English, Bahasa Melayu, 简体中文, 日本語, 한국어, Español, Português (Brasil), Français und
  Deutsch**. Die Auswahl wird im Browser gespeichert; die Startsprache folgt der Browsersprache (mit
  Rückfall auf Indonesisch/Englisch).
- Übersichtliche Raster-/Listenansichten, ordnerbezogene und globale Suche, Sortierung nach
  Name/Datum/Größe, Paginierung, dunkles/helles Design und mobile Darstellung.
- Vorschauen für Bilder (JPEG/PNG/GIF/WebP/BMP/AVIF), Video, Audio, PDF und Text-/Codedateien.
- Dateidownloads mit `Range`-Unterstützung (einschließlich Spulen in Video/Audio), Einzel-/
  Mehrfachdatei-Uploads (Drag & Drop) mit genauer zweiphasiger Fortschrittsanzeige (Upload auf den
  VPS, dann Upload zu Telegram), Umbenennen, Löschen von Dateien, Erstellen von Ordnern (private
  `[TD]`-Kanäle) und Löschen von Ordnern.
- **Dateien teilen (Freigabelinks)**: Erstellen Sie einen öffentlichen Link `/s/<token>` für eine
  einzelne Datei, mit optionalem **Passwort** und optionalem **Ablauf** (nie, 1 Stunde, 24 Stunden,
  7 Tage, 30 Tage). Links können jederzeit kopiert, geöffnet, aufgelistet und widerrufen werden. Die
  öffentliche Seite kann die Datei ohne Admin-Anmeldung in der Vorschau anzeigen/herunterladen;
  Dateien werden weiterhin über den Server aus Telegram gestreamt (keine duplizierte Datei im
  öffentlichen Speicher). Der Link funktioniert nur, solange die Telegram-Sitzung auf dem Server
  aktiv ist.
- Alle Admin-Dateianfragen laufen über die Panel-Sitzung; Freigabetokens werden zufällig generiert
  (192 Bit), verschlüsselt in SQLite gespeichert und können widerrufen oder mit einem Ablauf
  versehen werden.

### Bekannte Einschränkungen

- **TDENC2 wird in der Web-App nicht entschlüsselt.** Dateien mit der Endung `.tdenc`/`TDENC2`
  können weiterhin heruntergeladen werden, müssen aber mit der Telegram Drive Desktop-App und ihrem
  Tresorschlüssel/Passwort geöffnet werden.
- **Web-Uploads sind immer standardmäßiges Klartextformat** (noch keine
  Tresor-/Passwortverschlüsselung in der Web-App).
- Telegram selbst speichert Kanäle flach. Unterordner in der Webversion sind separate private Kanäle,
  deren Eltern-Kind-Beziehung in SQLite liegt (`folders.parent_id`); die Unterordnerhierarchie
  erscheint daher in dieser Web-App, während die Telegram-/Desktop-App diese Kanäle als flache
  Ordnerliste sieht. Beim Löschen eines übergeordneten Ordners werden seine Unterordner in den
  darüberliegenden Ordner (oder in das Stammverzeichnis) verschoben.
- Noch kein Mehrkontobetrieb, keine QR-Anmeldung und keine Telegram-E-Mail-Anmeldung. Wenn Telegram
  eine E-Mail-Bestätigung anfordert, melden Sie sich einmal über die offizielle/Desktop-App an und
  versuchen Sie es erneut.
- Ein einzelnes Telegram-Objekt ist auf 2.000.000.000 Bytes begrenzt (Telegram-Drive-Limit). Der
  Standardindex durchsucht höchstens 50.000 Nachrichten pro Ordner (`INDEX_LIMIT`).
- Folder Sync, WebDAV, die Desktop-REST-API, lokale Freigabelinks und Desktop-Sponsorfunktionen sind
  nicht Teil dieser Webversion.

Diese Webversion folgt denselben Regeln: Ein über die Schaltfläche **Ordner** erstellter Ordner
erstellt einen privaten Broadcast-Kanal mit dem Titel `Name [TD]` und derselben Marker-Beschreibung,
sodass der Ordner auch in der Desktop-App erscheint.

## Betrieb auf einem VPS

### Option 1 — Docker Compose (empfohlen)

Voraussetzungen: Docker + Docker-Compose-Plugin.

```bash
cd web
cp .env.example .env
mkdir -p data
sudo chown -R 1000:1000 data   # der Container läuft als Benutzer node (uid 1000)

# Passen Sie .env bei Bedarf an, dann:
docker compose up -d --build
docker compose logs -f
```

Das Panel lauscht auf dem Host auf `127.0.0.1:8787`. Setzen Sie einen HTTPS-Reverse-Proxy davor, zum
Beispiel Caddy:

```caddyfile
drive.example.com {
    reverse_proxy 127.0.0.1:8787
}
```

Aktivieren Sie dann Folgendes in `.env` / `docker-compose.yml`:

```env
COOKIE_SECURE=true
PUBLIC_URL=https://drive.example.com
```

Öffnen Sie `https://drive.example.com`, erstellen Sie das Admin-Passwort und verbinden Sie dann Ihr
Telegram-Konto.

### Option 2 — Node.js direkt + systemd

Voraussetzungen: **Node.js 22.13+** (Node 24 LTS empfohlen; das eingebaute Modul `node:sqlite` wird
verwendet).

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

Beispiel für `/etc/systemd/system/telegram-drive-web.service`:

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

Setzen Sie Nginx/Caddy mit TLS vor `127.0.0.1:8787`. Wenn der Reverse-Proxy die Header
`Origin`/`Host` nicht korrekt weiterleitet, setzen Sie `PUBLIC_URL` auf die öffentliche URL, damit
die CSRF-Prüfung weiterhin übereinstimmt. Setzen Sie `COOKIE_SECURE=true` für HTTPS.

### Lokal ausführen / ausprobieren

```bash
cd web
npm ci
cp .env.example .env
npm start
# öffnen Sie http://127.0.0.1:8787
```

Demo-Modus, um die Oberfläche ohne Telegram-Konto anzuzeigen:

```bash
# Windows PowerShell: $env:WEB_DEMO="1"; $env:DATA_DIR="./data-demo"; npm start
WEB_DEMO=1 DATA_DIR=./data-demo npm start
```

Der Demo-Modus verwendet ein lokales Fixture (ohne Telegram-Verbindung) und eignet sich zum
Ausprobieren der Oberfläche.

### Umgebungskonfiguration

| Variable | Standard | Beschreibung |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | Bind-Adresse. Verwenden Sie `0.0.0.0` in einem Container/hinter einem Proxy. |
| `PORT` | `8787` | HTTP-Port des Panels. |
| `DATA_DIR` | `./data` | Speicherort von `drive.db`, `secret.key` und temporären Upload-Dateien. |
| `WEB_DEMO` | `0` | `1` = Demo-Modus ohne Telegram. Nicht in der Produktion verwenden. |
| `MAX_UPLOAD_BYTES` | `2000000000` | Maximale Größe einer einzelnen hochgeladenen Datei. |
| `INDEX_LIMIT` | `50000` | Maximale Anzahl gescannter Nachrichten pro Ordner und Synchronisierung. |
| `INDEX_STALE_SECONDS` | `300` | Alter des Index, bevor er beim Öffnen automatisch aktualisiert wird. |
| `SESSION_DAYS` | `30` | Lebensdauer der Anmeldesitzungen des Admin-Panels. |
| `COOKIE_SECURE` | `auto` | `true` ist hinter öffentlichem HTTPS erforderlich. |
| `PUBLIC_URL` | leer | Öffentliche Origin, z. B. `https://drive.example.com`, für CSRF-Prüfungen und Freigabelinks. |
| `TRUST_PROXY` | `true` | `X-Forwarded-*` vom lokalen Reverse-Proxy vertrauen. |
| `LOG_LEVEL` | `info` | `info`, `warn` oder `silent`. |
| `TELEGRAM_TRANSPORT` | `tcp` | `tcp` (direktes TCPObfuscated) oder `websocket` (WSS über `*.web.telegram.org`). |
| `TELEGRAM_PROXY_URL` | leer | Optionaler Proxy: `socks5://user:pass@host:port`, `socks4://...`, `http://...` oder `https://...`. Wenn gesetzt, ersetzt er den direkten Transport. |
| `TELEGRAM_PROXY_TIMEOUT_SECONDS` | `10` | Timeout für den Proxy-Handshake (Sekunden). |
| `TELEGRAM_USE_IPV6` | `0` | `1`, um Telegram-IPv6-Adressen zu versuchen. |
| `TELEGRAM_TIMEOUT_SECONDS` | `15` | Timeout pro TCP-Verbindungsversuch zum Telegram-DC. |
| `TELEGRAM_CONNECT_RETRIES` | `3` | Anzahl der Versuche für die anfängliche Verbindung. |
| `TELEGRAM_RECONNECT_RETRIES` | `3` | Limit für Wiederverbindungsversuche, bevor ein Vorgang fehlschlägt (hängt nie endlos). |
| `TELEGRAM_CONNECT_WAIT_SECONDS` | `75` | Gesamtes Verbindungszeitbudget für Panel-Vorgänge. |
| `TELEGRAM_OPERATION_TIMEOUT_SECONDS` | `60` | Timeout für Telegram-Anfragen, die keine Übertragungen sind. |
| `TELEGRAM_IDLE_TIMEOUT_SECONDS` | `90` | Timeout ohne Antwort während Ordner-Synchronisierung/-Download. |
| `TELEGRAM_ARCHIVE_NEW_FOLDERS` | `1` | `1` = neue Kanalordner werden automatisch in Telegrams Archivierte Chats verschoben; `0` = in der Hauptchatliste belassen. |

## Erstmaliger Ablauf

1. Öffnen Sie das Panel → erstellen Sie das Admin-Passwort (mindestens 8 Zeichen).
2. Geben Sie `api_id`, `api_hash` (von [my.telegram.org](https://my.telegram.org) → **API development tools**) und die Telefonnummer im internationalen Format (`+62...`) ein.
3. Geben Sie den Telegram-Anmeldecode und dann das 2FA-Passwort ein, falls Ihr Konto es aktiviert hat.
4. Das Panel durchsucht Telegram-Dialoge, erkennt Startseite + `[TD]`-Ordnerkanäle und indexiert dann die Dateien in SQLite.
5. Öffnen Sie einen Ordner, um seine Dateien in Raster-/Listenansicht zu sehen. Nicht indexierte Dateien werden automatisch im Hintergrund synchronisiert.

Telegram-Anmeldedaten werden nach der Anmeldung nie an den Browser gesendet. Die Telegram-Sitzung
und `api_hash` werden mit AES-256-GCM unter Verwendung von `data/secret.key` verschlüsselt; der Hash
des Admin-Passworts verwendet scrypt. Geben Sie die Inhalte von `data/` oder `.env` nicht weiter.

## Sicherung und Wiederherstellung

**Einfaches Backup aus dem Panel:** Öffne die Seitenleiste und klicke auf das Datenbank-Symbol (**Backup & Wiederherstellung**), um eine einzelne `.tdbackup`-Datei mit `drive.db` und `secret.key` herunterzuladen. Für den Umzug auf einen anderen VPS oder zur Wiederherstellung installierst du die App auf dem neuen Server und öffnest nach dem Login den Backup-Dialog oder wählst im Erstkonfigurationsbildschirm **Aus Sicherungsdatei importieren**. Der Server wendet das Backup an und startet automatisch neu. Die Datei enthält die verschlüsselte Telegram-Sitzung samt Schlüssel – bewahre sie wie ein Passwort auf.

Die einzigen Dinge, die Sie vom VPS sichern müssen, sind:

- `data/drive.db` (und `drive.db-wal`/`drive.db-shm`, falls der Prozess abrupt beendet wurde) —
  Verzeichnisindex, Admin-Passwort-Hash, Panel-Sitzungen, verschlüsselte Telegram-Anmeldedaten.
- `data/secret.key` — Entschlüsselungsschlüssel für Sitzung/API-Hash. Ohne diese Datei kann die
  Telegram-Sitzung nicht wiederhergestellt werden und Sie müssen sich erneut anmelden.

Beenden Sie den Dienst, während Sie die Dateien kopieren, oder verwenden Sie SQLite-Backup. Die
eigentlichen Dateien bleiben in Telegram sicher; der Index kann mit **Alle Ordner synchronisieren**
neu aufgebaut werden, wenn die Datenbank verloren geht. Bewahren Sie separate Sicherungen wichtiger
Dateien in Telegram auf.

## Cloudflare Turnstile-Captcha (optional)

Um das Admin-Einrichtungs- und Anmelde-Panel vor automatisierten Versuchen zu schützen, erstelle im Cloudflare-Dashboard ein Turnstile-Widget für die Panel-Domain und setze beide Schlüssel in `.env`:

```env
TURNSTILE_SITE_KEY=dein-site-key
TURNSTILE_SECRET_KEY=dein-secret-key
```

Starte den Dienst neu. Die Einrichtungs- und Anmeldeseiten zeigen die Cloudflare-Prüfung an, und der Server validiert das Token, bevor er das Passwort prüft. Lasse beide Variablen leer, um die Captcha zu deaktivieren; ist nur eine gesetzt, verweigert der Server den Start. Hinter einem Reverse-Proxy `TRUST_PROXY=true` beibehalten, damit die Client-IP korrekt weitergegeben wird. Nur für automatisierte Tests kann `TURNSTILE_VERIFY_URL` den Verifizierungs-Endpunkt überschreiben.

## Sicherheit

- Wenn Sie Freigabelinks hinter einem Reverse-Proxy/einer Domain verwenden, setzen Sie `PUBLIC_URL`
  (z. B. `https://drive.example.com`), damit generierte Freigabe-URLs die korrekte öffentliche Domain
  verwenden. Freigabelinks sind Capability-URLs: Jeder, der den Link (und gegebenenfalls sein
  Passwort) besitzt, kann die Datei ansehen/herunterladen. Widerrufen Sie Links, wenn sie nicht mehr
  benötigt werden, und verwenden Sie immer HTTPS.
- Stellen Sie den Panel-Port niemals direkt ohne HTTPS/Reverse-Proxy ins Internet.
- Verwenden Sie ein starkes, eindeutiges Admin-Passwort; das Panel kann Dateien und Telegram-Kanäle
  löschen.
- Beschränken Sie den VPS-Zugriff und schützen Sie `data/secret.key`, `.env` und
  Datenbanksicherungen.
- Die App lehnt Einbettung durch Dritte ab, setzt eine strenge CSP, bereinigt Inline-MIME-Typen
  (HTML/SVG/JS werden nicht auf der Panel-Origin ausgeführt) und prüft `Origin` für
  zustandsändernde Anfragen.
- Alle Uploads aus der Web-App sind standardmäßig und nicht clientseitig verschlüsselt. Wenn Sie
  TDENC2-Verschlüsselung benötigen, verwenden Sie die Desktop-App.
- Geben Sie `api_hash`, Anmeldecodes, Sitzungen oder Verschlüsselungsschlüssel nicht weiter.

## Tests

Die verfügbaren Verhaltenstests sind **End-to-End** über einen echten HTTP-Server, eine
SQLite-Datenbank und ein kontrolliertes Telegram-Fixture (Demo-Modus):

```bash
cd web
npm test        # entspricht npm run test:e2e
```

Abdeckung: Admin-Authentifizierung, CSRF, Ordnererkennung/-synchronisierung,
Auflistung/Sortierung/Suche, Download + Range, Inline-Vorschau-Header, Multipart-Upload, Umbenennen,
Löschen, Ordner erstellen/löschen, Freigabelinks (öffentlicher Zugriff, Passwortentsperrung, Ablauf,
Widerruf), Alle archivieren, Abmeldung und Indexpersistenz nach Server-Neustart. Das Demo-Fixture
testet keine Live-Verbindung zu Telegram-Servern; für die Produktion sollten Sie Anmeldung und
Synchronisierung dennoch mit einem echten Telegram-Konto überprüfen.

## Fehlerbehebung

- **Log `Connection to dc 5 via ... timed out` / Ordner bleibt bei „Indexierung...“ hängen**: Die
  TCP/443-Konnektivität zum Telegram-DC ist blockiert/langsam (häufig bei einigen ISPs oder
  VPS-Netzen). Wenn TCP 443 zu Telegram unzuverlässig ist, versuchen Sie:
  1. `TELEGRAM_TRANSPORT=websocket` in `.env` und starten Sie den Dienst neu (verwendet WSS zu
     `*.web.telegram.org`).
  2. Oder leiten Sie über einen Proxy: `TELEGRAM_PROXY_URL=socks5://user:pass@host:port` (unterstützt
     auch `http://`/`https://`). Der Proxy muss Verbindungen zu Telegram-Hosts zulassen.
  3. Stellen Sie sicher, dass die Firewall/der VPS ausgehende Verbindungen zu Telegram-DCs (TCP 443)
     zulässt und die Systemuhr korrekt ist. Versuchen Sie `TELEGRAM_USE_IPV6=1`, wenn der VPS IPv6
     hat.
  Nachdem die Konnektivität wiederhergestellt ist, drücken Sie **Erneut versuchen** im Ordner-Banner
  oder auf die Synchronisierungsschaltfläche. Diese Webversion begrenzt jetzt
  Wiederholungsversuche/Wiederverbindungen und fügt Timeouts hinzu, damit die Oberfläche einen
  Fehler anzeigt, anstatt endlos zu hängen.
- **Ordner in Archivierte Chats wandern zurück in die Hauptchatliste**: Telegram hat eine Einstellung
  *Keep archived chats archived* (in einigen Versionen: *Auto-archive*). Aktivieren Sie diese
  Einstellung in der Telegram-App, damit archivierte Chats das Archiv nicht automatisch verlassen,
  wenn neue Nachrichten eintreffen. Nachrichten, die Sie selbst aus einem Ordnerkanal hochladen,
  heben die Archivierung in der Regel nicht auf. Um alle Ordner erneut zu archivieren, klicken Sie
  auf die Archiv-Schaltfläche in der Seitenleiste.
- **Telegram-Anmeldung schlägt mit `EMAIL_REQUIRED` fehl**: Telegram fordert eine E-Mail-Bestätigung
  für eine Anmeldung von einem neuen Gerät an. Melden Sie sich einmal in der offiziellen/Desktop-App
  an und versuchen Sie es erneut (oder verwenden Sie eine vorhandene Sitzung).
- **`FLOOD_WAIT` / langsame Synchronisierung**: Telegram begrenzt die Anfragefrequenz; warten Sie wie
  angegeben, reduzieren Sie die Ordnergröße oder erhöhen Sie `INDEX_STALE_SECONDS`, damit nicht zu
  oft neu gescannt wird.
- **Admin-Anmeldung erfolgreich, aber Rückkehr zur Anmeldeseite**: Meist wird das `Secure`-Cookie
  über eine HTTP-Verbindung gesendet. Setzen Sie für HTTPS-Zugriff `COOKIE_SECURE=true`; für lokale
  HTTP-Tests `COOKIE_SECURE=false`.
- **403 `BAD_ORIGIN`**: `PUBLIC_URL` stimmt nicht mit der geöffneten Origin überein oder der
  Reverse-Proxy ändert `Host`. Bringen Sie `PUBLIC_URL` mit der öffentlichen URL in Übereinstimmung.
- **`data/`-Berechtigungen in Docker**: Stellen Sie sicher, dass das Host-Verzeichnis `data/` von
  uid 1000 (dem Benutzer `node`) beschreibbar ist.
- **Video/PDF wird in einigen Browsern nicht angezeigt**: Codec-/PDF-Viewer-Unterstützung hängt vom
  Browser ab; die Download-Schaltfläche ist immer verfügbar.

## Ordnerstruktur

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

## Implementierungsreferenzen für Telegram Drive Desktop

- Ordner als private Kanäle: `app/src-tauri/src/commands/fs/folders.rs` (`broadcast: true, megagroup: false`, Titel `[TD]`, about `[telegram-drive-folder]`).
- Ordnererkennung & Dateiattribute: `app/src-tauri/src/commands/fs/listing.rs`.
- 2-GB-Limit und TDENC2-Verhalten: Siehe Root-README, `Docs/TDENC2_FORMAT.md` und `Docs/TDMP1_FORMAT.md`.
