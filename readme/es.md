# Telegram Drive Web

**Idiomas:** [English](../README.md) | [Bahasa Indonesia](id.md) | [Bahasa Melayu](ms.md) | [简体中文](zh-CN.md) | [日本語](ja.md) | [한국어](ko.md) | **Español** | [Português (Brasil)](pt-BR.md) | [Français](fr.md) | [Deutsch](de.md)

Una versión web independiente de [Telegram Drive](https://github.com/caamer20/Telegram-Drive) para ejecutar en un VPS. El backend de Node.js se
conecta directamente a tu cuenta de Telegram mediante MTProto, almacena un **índice de directorios**
(carpetas, archivos, tamaños, tipos, fechas, estado de cifrado) en SQLite en el servidor y ofrece
una interfaz de navegador limpia para explorar el contenido de las carpetas, buscar archivos,
obtener vistas previas, descargar, subir y gestionar archivos.

Los archivos reales permanecen en tu cuenta de Telegram (Saved Messages y los canales usados como
carpetas). Esta aplicación web **no** es un relay/almacenamiento en la nube separado y no requiere
que la aplicación de escritorio Tauri permanezca abierta.

## Capturas de pantalla

| Vista general de todas las carpetas | Vista de cuadrícula de carpeta |
| --- | --- |
| ![Vista general de todas las carpetas](screenshots/overview.png) | ![Vista de cuadrícula de carpeta](screenshots/folder-grid.png) |

| Vista previa de archivo | Página de enlace público |
| --- | --- |
| ![Vista previa de archivo](screenshots/preview.png) | ![Página de enlace público](screenshots/share-page.png) |

| Diseño móvil | Configuración inicial |
| --- | --- |
| ![Diseño móvil](screenshots/mobile.png) | ![Configuración inicial](screenshots/setup.png) |

## Características

- Inicio de sesión en el panel de administración con contraseña de administrador (scrypt) y cookie
  de sesión HttpOnly, además de protección origin/CSRF.
- Conexión MTProto de Telegram usando tu propio `api_id`/`api_hash`: código de inicio de sesión +
  verificación en dos pasos (2FA). La sesión y `api_hash` se almacenan cifrados en el servidor.
- Detección de carpetas compatibles con la aplicación de escritorio:
  - **Saved Messages** como Inicio.
  - Canales de difusión titulados `... [TD]` o de tu propiedad con la descripción
    `[telegram-drive-folder]`.
- Índice de directorios persistente en SQLite (`data/drive.db`) que sobrevive a reinicios y se puede
  resincronizar por carpeta o para todas las carpetas.
- Página de resumen **Todas las carpetas**: una lista clicable de cada carpeta, con vistas previas
  de archivos recientes en cada una. Haz clic en una carpeta para abrir su contenido, en un archivo
  para previsualizarlo o usa el botón de volver para regresar a la lista de carpetas.
- **Subcarpetas anidadas**: crea carpetas dentro de carpetas mediante el botón **+ Subcarpeta** o
  eligiendo una ubicación en el modal de carpeta. La jerarquía se muestra en la barra lateral, las
  migas de pan y la página de carpeta (las subcarpetas aparecen encima de la lista de archivos). La
  jerarquía reside en SQLite; cada carpeta/subcarpeta sigue siendo su propio canal privado `[TD]` en
  Telegram.
- **Archivado automático**: las carpetas de canal recién creadas se mueven directamente a
  **Chats archivados** de Telegram para que la lista principal de chats no se llene. El botón de
  archivo de la barra lateral (**Archivar todas las carpetas en Chats archivados**) también archiva
  las carpetas existentes. Las carpetas archivadas siguen siendo detectadas y sincronizadas por la
  aplicación web.
- **Multilingüe**: selector de idioma en la página de inicio de sesión y en la barra lateral para
  **Bahasa Indonesia, English, Bahasa Melayu, 简体中文, 日本語, 한국어, Español, Português (Brasil),
  Français y Deutsch**. La elección se guarda en el navegador; el idioma inicial sigue el idioma del
  navegador (con indonesio/inglés como alternativa).
- Vistas de cuadrícula/lista limpias, búsqueda por carpeta y global, ordenación por
  nombre/fecha/tamaño, paginación, tema oscuro/claro y diseño móvil.
- Vistas previas para imágenes (JPEG/PNG/GIF/WebP/BMP/AVIF), vídeo, audio, PDF y archivos de
  texto/código.
- Descargas de archivos con soporte `Range` (incluida la búsqueda en vídeo/audio), carga de uno o
  varios archivos (arrastrar y soltar) con progreso preciso en dos fases (subida al VPS y luego a
  Telegram), renombrar, eliminar archivos, crear carpetas (canales privados `[TD]`) y eliminar
  carpetas.
- **Compartir archivos (enlaces para compartir)**: crea un enlace público `/s/<token>` para un solo
  archivo, con **contraseña** y **caducidad** opcionales (nunca, 1 hora, 24 horas, 7 días, 30 días).
  Los enlaces se pueden copiar, abrir, listar y revocar en cualquier momento. La página pública puede
  previsualizar/descargar el archivo sin inicio de sesión de administrador; los archivos se siguen
  transmitiendo desde Telegram a través del servidor (no se duplica el archivo en almacenamiento
  público). El enlace solo funciona mientras la sesión de Telegram en el servidor esté activa.
- Todas las solicitudes de archivos del administrador pasan por la sesión del panel; los tokens para
  compartir se generan aleatoriamente (192 bits), se almacenan cifrados en SQLite y se pueden revocar
  o limitar por caducidad.

### Limitaciones conocidas

- **TDENC2 no se descifra en la aplicación web.** Los archivos con extensión `.tdenc`/`TDENC2` se
  pueden descargar, pero deben abrirse con la aplicación de escritorio Telegram Drive y su clave de
  bóveda/frase de paso.
- **Las cargas web son siempre de texto plano estándar** (todavía no hay cifrado de bóveda/frase de
  paso en la aplicación web).
- Telegram en sí almacena los canales de forma plana. Las subcarpetas de la versión web son canales
  privados separados cuya relación padre-hijo reside en SQLite (`folders.parent_id`); por lo tanto,
  la jerarquía de subcarpetas aparece en esta aplicación web, mientras que la aplicación
  Telegram/de escritorio ve esos canales como una lista plana de carpetas. Al eliminar una carpeta
  principal, sus subcarpetas se mueven a la carpeta superior (o a la raíz).
- Aún no hay múltiples cuentas, inicio de sesión por QR ni inicio de sesión por correo de Telegram.
  Si Telegram solicita verificación por correo, inicia sesión una vez mediante la aplicación
  oficial/de escritorio e inténtalo de nuevo.
- Un único objeto de Telegram está limitado a 2.000.000.000 bytes (límite de Telegram Drive). El
  índice predeterminado escanea como máximo 50.000 mensajes por carpeta (`INDEX_LIMIT`).
- Folder Sync, WebDAV, la API REST de escritorio, los enlaces para compartir locales y las funciones
  de patrocinador de escritorio no forman parte de esta versión web.

Esta versión web sigue las mismas reglas: una carpeta creada mediante el botón **Carpeta** crea un
canal de difusión privado titulado `Nombre [TD]` con la misma descripción de marcador, de modo que
la carpeta también aparece en la aplicación de escritorio.

## Ejecución en un VPS

### Opción 1 — Docker Compose (recomendado)

Requisitos previos: Docker + complemento Docker Compose.

```bash
cd web
cp .env.example .env
mkdir -p data
sudo chown -R 1000:1000 data   # el contenedor se ejecuta como el usuario node (uid 1000)

# Ajusta .env si es necesario y después:
docker compose up -d --build
docker compose logs -f
```

El panel escucha en `127.0.0.1:8787` en el host. Coloca un proxy inverso HTTPS delante, por ejemplo
Caddy:

```caddyfile
drive.example.com {
    reverse_proxy 127.0.0.1:8787
}
```

Luego habilita esto en `.env` / `docker-compose.yml`:

```env
COOKIE_SECURE=true
PUBLIC_URL=https://drive.example.com
```

Abre `https://drive.example.com`, crea la contraseña de administrador y conecta tu cuenta de Telegram.

### Opción 2 — Node.js directamente + systemd

Requisitos previos: **Node.js 22.13+** (se recomienda Node 24 LTS; se utiliza el módulo integrado
`node:sqlite`).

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

Ejemplo de `/etc/systemd/system/telegram-drive-web.service`:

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

Coloca Nginx/Caddy con TLS delante de `127.0.0.1:8787`. Si el proxy inverso no reenvía
correctamente las cabeceras `Origin`/`Host`, configura `PUBLIC_URL` como la URL pública para que la
comprobación CSRF siga coincidiendo. Configura `COOKIE_SECURE=true` para HTTPS.

### Ejecución local / prueba

```bash
cd web
npm ci
cp .env.example .env
npm start
# abre http://127.0.0.1:8787
```

Modo de demostración para ver la interfaz sin una cuenta de Telegram:

```bash
# Windows PowerShell: $env:WEB_DEMO="1"; $env:DATA_DIR="./data-demo"; npm start
WEB_DEMO=1 DATA_DIR=./data-demo npm start
```

El modo de demostración usa un fixture local (sin conexión a Telegram) y resulta útil para probar
la interfaz.

### Configuración del entorno

| Variable | Predeterminado | Descripción |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | Dirección de enlace. Usa `0.0.0.0` dentro de un contenedor/detrás de un proxy. |
| `PORT` | `8787` | Puerto HTTP del panel. |
| `DATA_DIR` | `./data` | Ubicación de `drive.db`, `secret.key` y los archivos temporales de carga. |
| `WEB_DEMO` | `0` | `1` = modo de demostración sin Telegram. No usar en producción. |
| `MAX_UPLOAD_BYTES` | `2000000000` | Tamaño máximo de un único archivo subido. |
| `INDEX_LIMIT` | `50000` | Número máximo de mensajes escaneados por carpeta y sincronización. |
| `INDEX_STALE_SECONDS` | `300` | Antigüedad del índice antes de que se actualice automáticamente al abrir. |
| `SESSION_DAYS` | `30` | Duración de las sesiones de inicio de sesión del panel de administración. |
| `COOKIE_SECURE` | `auto` | Se requiere `true` detrás de HTTPS público. |
| `PUBLIC_URL` | vacío | Origen público, p. ej. `https://drive.example.com`, para comprobaciones CSRF y enlaces para compartir. |
| `TRUST_PROXY` | `true` | Confiar en `X-Forwarded-*` del proxy inverso local. |
| `LOG_LEVEL` | `info` | `info`, `warn` o `silent`. |
| `TELEGRAM_TRANSPORT` | `tcp` | `tcp` (TCPObfuscated directo) o `websocket` (WSS mediante `*.web.telegram.org`). |
| `TELEGRAM_PROXY_URL` | vacío | Proxy opcional: `socks5://user:pass@host:port`, `socks4://...`, `http://...` o `https://...`. Cuando se configura, reemplaza al transporte directo. |
| `TELEGRAM_PROXY_TIMEOUT_SECONDS` | `10` | Tiempo de espera del handshake del proxy (segundos). |
| `TELEGRAM_USE_IPV6` | `0` | `1` para probar direcciones IPv6 de Telegram. |
| `TELEGRAM_TIMEOUT_SECONDS` | `15` | Tiempo de espera por intento de conexión TCP al DC de Telegram. |
| `TELEGRAM_CONNECT_RETRIES` | `3` | Número de intentos para la conexión inicial. |
| `TELEGRAM_RECONNECT_RETRIES` | `3` | Límite de intentos de reconexión antes de que falle una operación (nunca se queda colgado para siempre). |
| `TELEGRAM_CONNECT_WAIT_SECONDS` | `75` | Presupuesto total de tiempo de conexión para las operaciones del panel. |
| `TELEGRAM_OPERATION_TIMEOUT_SECONDS` | `60` | Tiempo de espera para solicitudes de Telegram que no son de transferencia. |
| `TELEGRAM_IDLE_TIMEOUT_SECONDS` | `90` | Tiempo de espera sin respuesta durante la sincronización/descarga de carpetas. |
| `TELEGRAM_ARCHIVE_NEW_FOLDERS` | `1` | `1` = las carpetas de canal nuevas se mueven automáticamente a Chats archivados de Telegram; `0` = se dejan en la lista principal de chats. |

## Primer uso

1. Abre el panel → crea la contraseña de administrador (al menos 8 caracteres).
2. Introduce `api_id`, `api_hash` (de [my.telegram.org](https://my.telegram.org) → **API development tools**) y el número de teléfono en formato internacional (`+62...`).
3. Introduce el código de inicio de sesión de Telegram y después la contraseña 2FA si tu cuenta la tiene activada.
4. El panel escanea los diálogos de Telegram, reconoce Inicio + los canales de carpeta `[TD]` y luego indexa los archivos en SQLite.
5. Abre una carpeta para ver sus archivos en vista de cuadrícula/lista. Los archivos no indexados se sincronizan automáticamente en segundo plano.

Las credenciales de Telegram nunca se envían al navegador después de iniciar sesión. La sesión de
Telegram y `api_hash` se cifran con AES-256-GCM usando `data/secret.key`; el hash de la contraseña de
administrador usa scrypt. No compartas el contenido de `data/` ni de `.env`.

## Copia de seguridad y recuperación

**Copia fácil desde el panel:** Abre la barra lateral y haz clic en el icono de base de datos (**Copia de seguridad y restauración**) para descargar un único archivo `.tdbackup` que contiene `drive.db` y `secret.key`. Para migrar a otro VPS o restaurar los datos, instala la aplicación allí y abre el diálogo de copia de seguridad tras iniciar sesión o elige **Importar desde archivo de copia** en la pantalla de configuración inicial. El servidor aplicará la copia y se reiniciará automáticamente. El archivo incluye la sesión de Telegram cifrada y su clave, así que guárdalo como una contraseña.

Lo único que necesitas respaldar del VPS es:

- `data/drive.db` (y `drive.db-wal`/`drive.db-shm` si el proceso se detuvo abruptamente): índice de
  directorios, hash de la contraseña de administrador, sesiones del panel y credenciales de Telegram
  cifradas.
- `data/secret.key`: clave de descifrado de la sesión/hash de API. Sin este archivo, la sesión de
  Telegram no se puede restaurar y tendrás que iniciar sesión de nuevo.

Detén el servicio mientras copias los archivos o usa la copia de seguridad de SQLite. Los archivos
reales permanecen a salvo en Telegram; el índice se puede reconstruir con **Sincronizar todas las
carpetas** si se pierde la base de datos. Mantén copias de seguridad separadas de los archivos
importantes en Telegram.

## Captcha de Cloudflare Turnstile (opcional)

Para proteger el panel de configuración e inicio de sesión de administrador frente a intentos automatizados, crea un widget de Turnstile en el panel de Cloudflare para el dominio del panel y establece ambas claves en `.env`:

```env
TURNSTILE_SITE_KEY=tu-clave-del-sitio
TURNSTILE_SECRET_KEY=tu-clave-secreta
```

Reinicia el servicio. Las pantallas de configuración e inicio de sesión mostrarán el desafío de Cloudflare y el servidor verificará el token antes de comprobar la contraseña. Deja ambas variables vacías para desactivar el captcha; si solo se establece una, el servidor se negará a iniciar. Detrás de un proxy inverso, mantén `TRUST_PROXY=true` para que la IP del cliente se reenvíe correctamente. Solo para pruebas automáticas, `TURNSTILE_VERIFY_URL` puede sobrescribir el endpoint de verificación.

## Seguridad

- Al usar enlaces para compartir detrás de un proxy inverso/dominio, configura `PUBLIC_URL` (por
  ejemplo, `https://drive.example.com`) para que las URL de los enlaces para compartir generados usen
  el dominio público correcto. Los enlaces para compartir son URL de capacidad: cualquiera que posea
  el enlace (y su contraseña, si se estableció) puede ver/descargar el archivo. Revoca los enlaces
  cuando ya no se necesiten y usa siempre HTTPS.
- Nunca expongas el puerto del panel directamente a internet sin HTTPS/proxy inverso.
- Usa una contraseña de administrador fuerte y única; el panel puede eliminar archivos y canales de
  Telegram.
- Restringe el acceso al VPS y protege `data/secret.key`, `.env` y las copias de seguridad de la
  base de datos.
- La aplicación rechaza la incrustación de terceros, establece una CSP estricta, sanitiza los tipos
  MIME inline (HTML/SVG/JS no se ejecutan en el origen del panel) y comprueba `Origin` para las
  solicitudes que modifican el estado.
- Todas las cargas desde la aplicación web son estándar y no están cifradas en el cliente. Si
  necesitas cifrado TDENC2, usa la aplicación de escritorio.
- No compartas `api_hash`, códigos de inicio de sesión, sesiones ni claves de cifrado.

## Pruebas

Las pruebas de comportamiento disponibles son **de extremo a extremo** mediante un servidor HTTP
real, una base de datos SQLite y un fixture de Telegram controlado (modo de demostración):

```bash
cd web
npm test        # igual que npm run test:e2e
```

Cobertura: autenticación de administrador, CSRF, descubrimiento/sincronización de carpetas,
listado/ordenación/búsqueda, descarga + Range, cabeceras de vista previa inline, carga multipart,
renombrar, eliminar, crear/eliminar carpeta, enlaces para compartir (acceso público, desbloqueo con
contraseña, caducidad, revocación), archivar todo, cierre de sesión y persistencia del índice tras
reiniciar el servidor. El fixture de demostración no prueba una conexión en vivo a los servidores de
Telegram; para producción, verifica igualmente el inicio de sesión y la sincronización con una cuenta
real de Telegram.

## Resolución de problemas

- **Registro `Connection to dc 5 via ... timed out` / carpeta atascada en "Indexando..."**:
  la conectividad TCP/443 al DC de Telegram está bloqueada o es lenta (común en algunos ISP o redes
  de VPS). Si TCP 443 hacia Telegram no es fiable, prueba:
  1. `TELEGRAM_TRANSPORT=websocket` en `.env` y reinicia el servicio (usa WSS a
     `*.web.telegram.org`).
  2. O enruta a través de un proxy: `TELEGRAM_PROXY_URL=socks5://user:pass@host:port` (también admite
     `http://`/`https://`). El proxy debe permitir conexiones a los hosts de Telegram.
  3. Asegúrate de que el firewall/VPS permita conexiones salientes a los DC de Telegram (TCP 443) y de
     que el reloj del sistema sea correcto. Prueba `TELEGRAM_USE_IPV6=1` si el VPS tiene IPv6.
  Cuando se recupere la conectividad, pulsa **Reintentar** en el banner de la carpeta o el botón de
  sincronización. Esta versión web ahora limita los reintentos/reconexiones y añade tiempos de
  espera para que la interfaz muestre un error en lugar de quedarse colgada para siempre.
- **Las carpetas en Chats archivados vuelven a la lista principal de chats**: Telegram tiene un
  ajuste *Keep archived chats archived* (en algunas versiones: *Auto-archive*). Activa ese ajuste en
  la aplicación de Telegram para que los chats archivados no abandonen automáticamente el archivo
  cuando lleguen mensajes nuevos. Los mensajes que subes tú mismo desde un canal de carpeta
  generalmente no lo desarchivan. Para volver a archivar todas las carpetas, pulsa el botón de
  archivo de la barra lateral.
- **El inicio de sesión de Telegram falla con `EMAIL_REQUIRED`**: Telegram está pidiendo verificación
  por correo para iniciar sesión desde un dispositivo nuevo. Inicia sesión una vez en la aplicación
  oficial/de escritorio y vuelve a intentarlo (o usa una sesión existente).
- **`FLOOD_WAIT` / sincronización lenta**: Telegram limita la tasa de solicitudes; espera según se
  indique, reduce el tamaño de la carpeta o aumenta `INDEX_STALE_SECONDS` para que no vuelva a
  escanear con demasiada frecuencia.
- **El inicio de sesión de administrador tiene éxito pero vuelve a la página de inicio de sesión**:
  normalmente se debe a que la cookie `Secure` se envía por una conexión HTTP. Para acceso HTTPS
  configura `COOKIE_SECURE=true`; para pruebas HTTP locales configura `COOKIE_SECURE=false`.
- **403 `BAD_ORIGIN`**: `PUBLIC_URL` no coincide con el origen que abriste, o el proxy inverso cambia
  `Host`. Haz coincidir `PUBLIC_URL` con la URL pública.
- **Permisos de `data/` en Docker**: asegúrate de que el directorio `data/` del host sea escribible
  por uid 1000 (el usuario `node`).
- **El vídeo/PDF no se muestra en algunos navegadores**: la compatibilidad con códecs/visor de PDF
  depende del navegador; el botón de descarga siempre está disponible.

## Estructura de carpetas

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

## Referencias de implementación de Telegram Drive de escritorio

- Carpetas como canales privados: `app/src-tauri/src/commands/fs/folders.rs` (`broadcast: true, megagroup: false`, título `[TD]`, about `[telegram-drive-folder]`).
- Detección de carpetas y atributos de archivos: `app/src-tauri/src/commands/fs/listing.rs`.
- Límite de 2 GB y comportamiento de TDENC2: consulta el README raíz, `Docs/TDENC2_FORMAT.md` y `Docs/TDMP1_FORMAT.md`.
