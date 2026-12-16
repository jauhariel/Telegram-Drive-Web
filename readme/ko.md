# Telegram Drive Web

**언어:** [English](../README.md) | [Bahasa Indonesia](id.md) | [Bahasa Melayu](ms.md) | [简体中文](zh-CN.md) | [日本語](ja.md) | **한국어** | [Español](es.md) | [Português (Brasil)](pt-BR.md) | [Français](fr.md) | [Deutsch](de.md)

VPS에서 실행하기 위한 [Telegram Drive](https://github.com/caamer20/Telegram-Drive)의 독립형 웹 버전입니다. Node.js 백엔드는 MTProto를
통해 Telegram 계정에 직접 연결하고, **디렉터리 색인**(폴더, 파일, 크기, 유형, 날짜,
암호화 상태)을 서버의 SQLite에 저장하며, 폴더 내용 탐색, 파일 검색, 미리 보기,
다운로드, 업로드, 파일 관리를 위한 깔끔한 브라우저 UI를 제공합니다.

실제 파일은 Telegram 계정(Saved Messages 및 폴더로 사용되는 채널)에 남아 있습니다. 이
웹 앱은 별도의 relay/클라우드 스토리지가 **아니며**, Tauri 데스크톱 앱을 열어 둘 필요도
없습니다.

## 스크린샷

| 전체 폴더 개요 | 폴더 그리드 보기 |
| --- | --- |
| ![전체 폴더 개요](screenshots/overview.png) | ![폴더 그리드 보기](screenshots/folder-grid.png) |

| 파일 미리보기 | 공개 공유 페이지 |
| --- | --- |
| ![파일 미리보기](screenshots/preview.png) | ![공개 공유 페이지](screenshots/share-page.png) |

| 모바일 레이아웃 | 첫 실행 설정 |
| --- | --- |
| ![모바일 레이아웃](screenshots/mobile.png) | ![첫 실행 설정](screenshots/setup.png) |

## 기능

- 관리자 비밀번호(scrypt)로 관리자 패널에 로그인하며 HttpOnly 세션 쿠키와 origin/CSRF
  보호를 사용합니다.
- 본인의 `api_id`/`api_hash`를 사용한 Telegram MTProto 연결: 로그인 코드 + 2단계
  인증(2FA). 세션과 `api_hash`는 서버에 암호화되어 저장됩니다.
- 데스크톱 앱과 호환되는 폴더 감지:
  - **Saved Messages**를 Home으로 사용.
  - 제목이 `... [TD]`인 방송 채널 또는 본인이 소유하고 설명이
    `[telegram-drive-folder]`인 방송 채널.
- SQLite(`data/drive.db`)에 저장되는 영구 디렉터리 색인으로 재시작 후에도 유지되며
  폴더별 또는 모든 폴더를 다시 동기화할 수 있습니다.
- **모든 폴더** 개요 페이지: 각 폴더의 최근 파일 미리 보기를 포함한, 클릭 가능한 모든
  폴더 목록. 폴더를 클릭하면 내용이 열리고, 파일을 클릭하면 미리 보기가 표시되며, 뒤로
  버튼으로 폴더 목록으로 돌아갑니다.
- **중첩 하위 폴더**: **+ 하위 폴더** 버튼을 사용하거나 폴더 모달에서 위치를 선택해
  폴더 안에 폴더를 만듭니다. 계층은 사이드바, 폴더 경로, 폴더 페이지(파일 목록 위에
  하위 폴더 표시)에 나타납니다. 계층은 SQLite에 저장되며 각 폴더/하위 폴더는 여전히
  Telegram의 독립적인 비공개 `[TD]` 채널입니다.
- **자동 보관**: 새로 만든 채널 폴더는 Telegram의 **보관된 채팅**으로 바로 이동되어 기본
  채팅 목록이 복잡해지지 않습니다. 사이드바의 보관 버튼(**모든 폴더를 보관된 채팅으로
  이동**)으로 기존 폴더도 보관할 수 있습니다. 보관된 폴더도 웹 앱에서 감지 및
  동기화됩니다.
- **다국어**: 로그인 페이지와 사이드바의 언어 선택기에서 **Bahasa Indonesia, English,
  Bahasa Melayu, 简体中文, 日本語, 한국어, Español, Português (Brasil), Français,
  Deutsch**를 선택할 수 있습니다. 선택은 브라우저에 저장되며 초기 언어는 브라우저 언어를
  따릅니다(인도네시아어/영어로 대체).
- 깔끔한 그리드/목록 보기, 폴더별 및 전체 검색, 이름/날짜/크기 정렬, 페이지네이션,
  다크/라이트 테마, 모바일 레이아웃.
- 이미지(JPEG/PNG/GIF/WebP/BMP/AVIF), 동영상, 오디오, PDF, 텍스트/코드 파일 미리 보기.
- `Range`를 지원하는 파일 다운로드(동영상/오디오 탐색 포함), 단일/다중 파일
  업로드(드래그 앤 드롭)와 정확한 2단계 진행률(VPS 업로드 후 Telegram 업로드), 이름
  변경, 파일 삭제, 폴더 만들기(비공개 `[TD]` 채널), 폴더 삭제.
- **파일 공유(공유 링크)**: 단일 파일용 공개 `/s/<token>` 링크를 만들고 선택적으로
  **비밀번호**와 **만료**(없음, 1시간, 24시간, 7일, 30일)를 설정합니다. 링크는 언제든지
  복사, 열기, 목록 확인, 취소가 가능합니다. 공개 페이지에서는 관리자 로그인 없이 파일을
  미리 보거나 다운로드할 수 있으며, 파일은 계속 서버를 통해 Telegram에서
  스트리밍됩니다(공개 스토리지에 중복 파일 없음). 링크는 서버의 Telegram 세션이 활성
  상태인 동안에만 작동합니다.
- 모든 관리자 파일 요청은 패널 세션을 거칩니다. 공유 토큰은 무작위로 생성(192비트)되어
  SQLite에 암호화 저장되며 취소하거나 만료를 설정할 수 있습니다.

### 알려진 제한 사항

- **웹 앱은 TDENC2를 복호화하지 않습니다.** `.tdenc`/`TDENC2`로 끝나는 파일은 계속
  다운로드할 수 있지만 Telegram Drive 데스크톱 앱과 해당 vault 키/암호 문구로 열어야
  합니다.
- **웹 업로드는 항상 표준 평문**입니다(웹 앱에는 아직 vault/암호 문구 암호화가 없음).
- Telegram 자체는 채널을 평면적으로 저장합니다. 웹 버전의 하위 폴더는 별도의 비공개
  채널이며 부모-자식 관계는 SQLite(`folders.parent_id`)에 저장됩니다. 따라서 하위 폴더
  계층은 이 웹 앱에 표시되지만 Telegram/데스크톱 앱에서는 해당 채널을 평면 폴더
  목록으로 봅니다. 부모 폴더를 삭제하면 하위 폴더가 그 상위 부모(또는 루트)로
  이동합니다.
- 다중 계정, QR 로그인, Telegram 이메일 로그인은 아직 지원되지 않습니다. Telegram이
  이메일 인증을 요구하면 공식/데스크톱 앱에서 한 번 로그인한 다음 다시 시도하세요.
- 단일 Telegram 객체는 2,000,000,000바이트로 제한됩니다(Telegram Drive 제한). 기본
  색인은 폴더당 최대 50,000개 메시지를 검색합니다(`INDEX_LIMIT`).
- 폴더 동기화, WebDAV, 데스크톱 REST API, 로컬 공유 링크, 데스크톱 후원자 기능은 이 웹
  버전에 포함되지 않습니다.

이 웹 버전도 동일한 규칙을 따릅니다. **폴더** 버튼으로 만든 폴더는 동일한 마커 설명을
가진 비공개 방송 채널(제목 `Name [TD]`)을 만들기 때문에 데스크톱 앱에도 나타납니다.

## VPS에서 실행하기

### 옵션 1 — Docker Compose(권장)

사전 요구 사항: Docker + Docker Compose 플러그인.

```bash
cd web
cp .env.example .env
mkdir -p data
sudo chown -R 1000:1000 data   # the container runs as the node user (uid 1000)

# Adjust .env if needed, then:
docker compose up -d --build
docker compose logs -f
```

패널은 호스트의 `127.0.0.1:8787`에서 수신 대기합니다. 앞에 HTTPS 리버스 프록시를
배치하세요. 예: Caddy:

```caddyfile
drive.example.com {
    reverse_proxy 127.0.0.1:8787
}
```

그런 다음 `.env` / `docker-compose.yml`에서 다음을 활성화하세요:

```env
COOKIE_SECURE=true
PUBLIC_URL=https://drive.example.com
```

`https://drive.example.com`을 열고 관리자 비밀번호를 만든 다음 Telegram 계정을
연결하세요.

### 옵션 2 — Node.js 직접 실행 + systemd

사전 요구 사항: **Node.js 22.13+**(Node 24 LTS 권장, 내장 `node:sqlite` 모듈 사용).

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

`/etc/systemd/system/telegram-drive-web.service` 예:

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

`127.0.0.1:8787` 앞에 TLS가 적용된 Nginx/Caddy를 배치하세요. 리버스 프록시가
`Origin`/`Host` 헤더를 올바르게 전달하지 않으면 CSRF 검사가 계속 일치하도록
`PUBLIC_URL`을 공개 URL로 설정하세요. HTTPS에서는 `COOKIE_SECURE=true`를 설정하세요.

### 로컬에서 실행 / 사용해 보기

```bash
cd web
npm ci
cp .env.example .env
npm start
# open http://127.0.0.1:8787
```

Telegram 계정 없이 UI를 볼 수 있는 데모 모드:

```bash
# Windows PowerShell: $env:WEB_DEMO="1"; $env:DATA_DIR="./data-demo"; npm start
WEB_DEMO=1 DATA_DIR=./data-demo npm start
```

데모 모드는 로컬 fixture를 사용하며(Telegram 연결 없음) UI를 사용해 보는 데 유용합니다.

### 환경 구성

| 변수 | 기본값 | 설명 |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | 바인딩 주소. 컨테이너 내부 또는 프록시 뒤에서는 `0.0.0.0`을 사용하세요. |
| `PORT` | `8787` | 패널의 HTTP 포트. |
| `DATA_DIR` | `./data` | `drive.db`, `secret.key` 및 업로드 임시 파일의 위치. |
| `WEB_DEMO` | `0` | `1` = Telegram 없는 데모 모드. 프로덕션에서는 사용하지 마세요. |
| `MAX_UPLOAD_BYTES` | `2000000000` | 업로드하는 단일 파일의 최대 크기. |
| `INDEX_LIMIT` | `50000` | 동기화당 폴더별로 검색하는 최대 메시지 수. |
| `INDEX_STALE_SECONDS` | `300` | 열 때 색인이 자동으로 새로 고쳐지기 전까지의 색인 경과 시간. |
| `SESSION_DAYS` | `30` | 관리자 패널 로그인 세션의 유효 기간. |
| `COOKIE_SECURE` | `auto` | 공개 HTTPS 뒤에서는 `true`가 필요합니다. |
| `PUBLIC_URL` | 비어 있음 | 공개 origin(예: `https://drive.example.com`)으로 CSRF 검사와 공유 링크에 사용합니다. |
| `TRUST_PROXY` | `true` | 로컬 리버스 프록시의 `X-Forwarded-*`를 신뢰합니다. |
| `LOG_LEVEL` | `info` | `info`, `warn` 또는 `silent`. |
| `TELEGRAM_TRANSPORT` | `tcp` | `tcp`(직접 TCPObfuscated) 또는 `websocket`(`*.web.telegram.org`를 통한 WSS). |
| `TELEGRAM_PROXY_URL` | 비어 있음 | 선택적 프록시: `socks5://user:pass@host:port`, `socks4://...`, `http://...`, `https://...`. 설정하면 직접 전송을 대체합니다. |
| `TELEGRAM_PROXY_TIMEOUT_SECONDS` | `10` | 프록시 핸드셰이크 시간 초과(초). |
| `TELEGRAM_USE_IPV6` | `0` | `1`이면 Telegram IPv6 주소를 시도합니다. |
| `TELEGRAM_TIMEOUT_SECONDS` | `15` | Telegram DC TCP 연결 시도당 시간 초과. |
| `TELEGRAM_CONNECT_RETRIES` | `3` | 초기 연결 시도 횟수. |
| `TELEGRAM_RECONNECT_RETRIES` | `3` | 작업이 실패하기 전까지 재연결 시도 한도(영원히 멈추지 않음). |
| `TELEGRAM_CONNECT_WAIT_SECONDS` | `75` | 패널 작업의 총 연결 시간 예산. |
| `TELEGRAM_OPERATION_TIMEOUT_SECONDS` | `60` | 전송이 아닌 Telegram 요청의 시간 초과. |
| `TELEGRAM_IDLE_TIMEOUT_SECONDS` | `90` | 폴더 동기화/다운로드 중 응답 없음 시간 초과. |
| `TELEGRAM_ARCHIVE_NEW_FOLDERS` | `1` | `1` = 새 채널 폴더를 Telegram 보관된 채팅으로 자동 이동, `0` = 기본 채팅 목록에 유지. |

## 첫 사용 흐름

1. 패널 열기 → 관리자 비밀번호 만들기(8자 이상).
2. `api_id`, `api_hash`([my.telegram.org](https://my.telegram.org) → **API development tools**에서 발급)와 국제 형식의 전화번호(`+62...`)를 입력하세요.
3. Telegram 로그인 코드를 입력한 다음 계정에 2FA가 활성화되어 있으면 2FA 비밀번호를 입력하세요.
4. 패널이 Telegram 대화를 검색하고 Home + `[TD]` 폴더 채널을 인식한 다음 파일을 SQLite에 색인합니다.
5. 폴더를 열면 그리드/목록 보기로 파일을 볼 수 있습니다. 색인되지 않은 파일은 백그라운드에서 자동으로 동기화됩니다.

로그인 후 Telegram 자격 증명은 브라우저로 전송되지 않습니다. Telegram 세션과
`api_hash`는 `data/secret.key`를 사용해 AES-256-GCM으로 암호화되며, 관리자 비밀번호
해시에는 scrypt를 사용합니다. `data/` 또는 `.env`의 내용을 공유하지 마세요.

## 백업 및 복구

**패널에서 간편 백업:** 사이드바를 열고 데이터베이스 아이콘(**백업 및 복원**)을 클릭하면 `drive.db`와 `secret.key`가 포함된 `.tdbackup` 파일 하나를 다운로드할 수 있습니다. 다른 VPS로 이전하거나 복원하려면 새 서버에 앱을 설치한 뒤 로그인 후 백업 대화상자를 열거나 첫 실행 설정 화면에서 **백업 파일에서 가져오기**를 선택하세요. 서버가 백업을 적용하고 자동으로 다시 시작됩니다. 백업 파일에는 암호화된 Telegram 세션과 키가 포함되므로 비밀번호처럼 안전하게 보관하세요.

VPS에서 백업해야 하는 것은 다음뿐입니다:

- `data/drive.db`(프로세스가 갑자기 중지된 경우 `drive.db-wal`/`drive.db-shm` 포함) —
  디렉터리 색인, 관리자 비밀번호 해시, 패널 세션, 암호화된 Telegram 자격 증명.
- `data/secret.key` — 세션/API 해시용 복호화 키. 이 파일이 없으면 Telegram 세션을
  복원할 수 없어 다시 로그인해야 합니다.

파일을 복사하는 동안 서비스를 중지하거나 SQLite 백업을 사용하세요. 실제 파일은
Telegram에 안전하게 남아 있습니다. 데이터베이스를 잃어버린 경우 **모든 폴더 동기화**로
색인을 다시 만들 수 있습니다. Telegram의 중요한 파일은 별도로 백업해 두세요.

## Cloudflare Turnstile 캡차(선택 사항)

관리자 설정 및 로그인 패널을 자동화된 시도로부터 보호하려면 Cloudflare 대시보드에서 패널 도메인용 Turnstile 위젯을 만들고 `.env`에 두 키를 모두 설정하세요:

```env
TURNSTILE_SITE_KEY=your-site-key
TURNSTILE_SECRET_KEY=your-secret-key
```

서비스를 다시 시작하세요. 설정 및 로그인 화면에 Cloudflare 챌린지가 표시되고 서버는 비밀번호를 확인하기 전에 토큰을 검증합니다. 두 변수를 모두 비워 두면 캡차가 비활성화됩니다. 하나만 설정하면 서버가 시작을 거부합니다. 리버스 프록시 뒤에서는 클라이언트 IP가 올바르게 전달되도록 `TRUST_PROXY=true`를 유지하세요. 자동 테스트 전용으로 `TURNSTILE_VERIFY_URL`을 사용해 검증 엔드포인트를 재정의할 수 있습니다.

## 보안

- 리버스 프록시/도메인 뒤에서 공유 링크를 사용하는 경우 `PUBLIC_URL`(예:
  `https://drive.example.com`)을 설정해 생성되는 공유 URL이 올바른 공개 도메인을
  사용하도록 하세요. 공유 링크는 기능 URL(capability URL)입니다. 링크(및 설정된 경우
  비밀번호)를 보유한 누구나 파일을 보고 다운로드할 수 있습니다. 더 이상 필요하지 않은
  링크는 취소하고 항상 HTTPS를 사용하세요.
- HTTPS/리버스 프록시 없이 패널 포트를 인터넷에 직접 노출하지 마세요.
- 강력하고 고유한 관리자 비밀번호를 사용하세요. 패널은 파일과 Telegram 채널을 삭제할
  수 있습니다.
- VPS 접근을 제한하고 `data/secret.key`, `.env`, 데이터베이스 백업을 보호하세요.
- 앱은 제3자 프레이밍을 거부하고 엄격한 CSP를 설정하며, 인라인 MIME 유형을
  정리하고(HTML/SVG/JS는 패널 origin에서 실행되지 않음), 상태를 변경하는 요청의
  `Origin`을 검사합니다.
- 웹 앱의 모든 업로드는 표준 방식이며 클라이언트 측 암호화가 되지 않습니다. TDENC2
  암호화가 필요하면 데스크톱 앱을 사용하세요.
- `api_hash`, 로그인 코드, 세션 또는 암호화 키를 공유하지 마세요.

## 테스트

제공되는 동작 테스트는 실제 HTTP 서버, SQLite 데이터베이스, 제어된 Telegram
fixture(데모 모드)를 통한 **엔드투엔드** 테스트입니다:

```bash
cd web
npm test        # same as npm run test:e2e
```

범위: 관리자 인증, CSRF, 폴더 검색/동기화, 목록/정렬/검색, 다운로드 + Range, 인라인
미리 보기 헤더, multipart 업로드, 이름 변경, 삭제, 폴더 만들기/삭제, 공유 링크(공개
액세스, 비밀번호 잠금 해제, 만료, 취소), 전체 보관, 로그아웃, 서버 재시작 후 색인
유지. 데모 fixture는 Telegram 서버에 대한 실제 연결을 테스트하지 않습니다.
프로덕션에서는 실제 Telegram 계정으로 로그인과 동기화를 확인하세요.

## 문제 해결

- **로그에 `Connection to dc 5 via ... timed out` / 폴더가 "색인 중..."에서 멈춤**:
  Telegram DC로의 TCP/443 연결이 차단되었거나 느립니다(일부 ISP 또는 VPS 네트워크에서
  흔함). Telegram으로의 TCP 443이 불안정하면 다음을 시도하세요:
  1. `.env`에 `TELEGRAM_TRANSPORT=websocket`을 설정하고 서비스를 재시작하세요(`*.web.telegram.org`로의 WSS 사용).
  2. 또는 프록시를 통해 라우팅하세요: `TELEGRAM_PROXY_URL=socks5://user:pass@host:port`(`http://`/`https://`도 지원). 프록시는 Telegram 호스트로의 연결을 허용해야 합니다.
  3. 방화벽/VPS가 Telegram DC로의 아웃바운드 연결(TCP 443)을 허용하고 시스템 시계가 올바른지 확인하세요. VPS에 IPv6가 있으면 `TELEGRAM_USE_IPV6=1`을 시도하세요.
  연결이 복구되면 폴더 배너의 **다시 시도** 또는 동기화 버튼을 누르세요. 이 웹 버전은
  이제 재시도/재연결 횟수를 제한하고 시간 초과를 추가하여 UI가 영원히 멈추지 않고
  오류를 표시합니다.
- **보관된 채팅의 폴더가 기본 채팅 목록으로 돌아옴**: Telegram에는 *Keep archived chats
  archived* (일부 버전에서는 *Auto-archive*) 설정이 있습니다. 새 메시지가 도착해도
  보관된 채팅이 보관함을 자동으로 떠나지 않도록 Telegram 앱에서 해당 설정을
  활성화하세요. 폴더 채널에서 직접 업로드한 메시지는 일반적으로 보관을 해제하지
  않습니다. 모든 폴더를 다시 보관하려면 사이드바의 보관 버튼을 클릭하세요.
- **Telegram 로그인이 `EMAIL_REQUIRED`로 실패함**: Telegram이 새 기기 로그인에 이메일
  인증을 요구하고 있습니다. 공식/데스크톱 앱에서 한 번 로그인한 다음 다시 시도하세요
  (또는 기존 세션 사용).
- **`FLOOD_WAIT` / 느린 동기화**: Telegram은 요청 속도를 제한합니다. 안내에 따라
  기다리거나 폴더 크기를 줄이거나 `INDEX_STALE_SECONDS`를 늘려 너무 자주 다시 검색되지
  않게 하세요.
- **관리자 로그인은 성공하지만 로그인 페이지로 돌아감**: 보통 `Secure` 쿠키가 HTTP
  연결을 통해 전송되기 때문입니다. HTTPS 액세스에는 `COOKIE_SECURE=true`를 설정하고
  로컬 HTTP 테스트에는 `COOKIE_SECURE=false`를 설정하세요.
- **403 `BAD_ORIGIN`**: `PUBLIC_URL`이 열어 본 origin과 일치하지 않거나 리버스
  프록시가 `Host`를 변경하고 있습니다. `PUBLIC_URL`을 공개 URL과 일치시키세요.
- **Docker의 `data/` 권한**: 호스트 `data/` 디렉터리가 uid 1000(`node` 사용자)에 의해
  쓰기 가능한지 확인하세요.
- **일부 브라우저에서 동영상/PDF가 표시되지 않음**: 코덱/PDF 뷰어 지원은 브라우저에
  따라 다릅니다. 다운로드 버튼은 항상 사용할 수 있습니다.

## 폴더 구조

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

## 데스크톱 Telegram Drive 구현 참조

- 폴더를 비공개 채널로: `app/src-tauri/src/commands/fs/folders.rs`(`broadcast: true, megagroup: false`, 제목 `[TD]`, 소개 `[telegram-drive-folder]`).
- 폴더 감지 및 파일 속성: `app/src-tauri/src/commands/fs/listing.rs`.
- 2GB 제한 및 TDENC2 동작: 루트 README, `Docs/TDENC2_FORMAT.md`, `Docs/TDMP1_FORMAT.md`를 참조하세요.
