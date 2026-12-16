# Telegram Drive Web

**语言：** [English](../README.md) | [Bahasa Indonesia](id.md) | [Bahasa Melayu](ms.md) | **简体中文** | [日本語](ja.md) | [한국어](ko.md) | [Español](es.md) | [Português (Brasil)](pt-BR.md) | [Français](fr.md) | [Deutsch](de.md)

[Telegram Drive](https://github.com/caamer20/Telegram-Drive) 的独立网页版，可在 VPS 上运行。Node.js 后端通过 MTProto 直接连接到你的
Telegram 账号，将**目录索引**（文件夹、文件、大小、类型、日期、加密状态）存储在服务器
上的 SQLite 中，并提供简洁的浏览器 UI，用于浏览文件夹内容、搜索文件、预览、下载、上传
和管理文件。

实际文件仍保留在你的 Telegram 账号中（Saved Messages 以及用作文件夹的频道）。此 Web
应用**不是**独立的 relay/云存储，也不要求 Tauri 桌面应用保持打开。

## 界面截图

| 所有文件夹概览 | 文件夹网格视图 |
| --- | --- |
| ![所有文件夹概览](screenshots/overview.png) | ![文件夹网格视图](screenshots/folder-grid.png) |

| 文件预览 | 公开分享页面 |
| --- | --- |
| ![文件预览](screenshots/preview.png) | ![公开分享页面](screenshots/share-page.png) |

| 移动端布局 | 首次设置 |
| --- | --- |
| ![移动端布局](screenshots/mobile.png) | ![首次设置](screenshots/setup.png) |

## 功能

- 使用管理员密码（scrypt）登录管理面板，并配有 HttpOnly 会话 Cookie 以及 origin/CSRF
  防护。
- 使用你自己的 `api_id`/`api_hash` 连接 Telegram MTProto：登录码 + 两步验证（2FA）。
  会话和 `api_hash` 在服务器上加密存储。
- 检测与桌面应用兼容的文件夹：
  - 将 **Saved Messages** 作为 Home。
  - 标题为 `... [TD]` 的广播频道，或由你拥有且描述为 `[telegram-drive-folder]` 的广播
    频道。
- SQLite 中的持久化目录索引（`data/drive.db`），重启后仍然存在，可按文件夹或对所有
  文件夹重新同步。
- **所有文件夹** 概览页面：可点击的文件夹列表，包含每个文件夹中最近文件的预览。点击
  文件夹可打开其内容，点击文件可预览，或使用返回按钮回到文件夹列表。
- **嵌套子文件夹**：通过 **+ 子文件夹** 按钮或在文件夹模态框中选择位置，在文件夹内
  创建文件夹。层级显示在侧边栏、面包屑导航和文件夹页面中（子文件夹显示在文件列表
  上方）。层级保存在 SQLite 中；每个文件夹/子文件夹仍然是 Telegram 上独立的私密
  `[TD]` 频道。
- **自动归档**：新建的频道文件夹会直接移入 Telegram 的**已归档聊天**，让主聊天列表
  保持整洁。侧边栏中的归档按钮（**将所有文件夹归档到已归档聊天**）也会归档现有
  文件夹。归档中的文件夹仍会被 Web 应用检测和同步。
- **多语言**：登录页面和侧边栏中的语言选择器支持 **Bahasa Indonesia、English、Bahasa
  Melayu、简体中文、日本語、한국어、Español、Português (Brasil)、Français 和 Deutsch**。
  选择会保存在浏览器中；初始语言跟随浏览器语言（回退到印尼语/英语）。
- 简洁的网格/列表视图、单文件夹和全局搜索、按名称/日期/大小排序、分页、深色/浅色
  主题以及移动端布局。
- 支持图片（JPEG/PNG/GIF/WebP/BMP/AVIF）、视频、音频、PDF 和文本/代码文件的预览。
- 支持 `Range` 的文件下载（包括视频/音频拖动定位）、单文件/多文件上传（拖放）及准确
  的两阶段进度（先上传到 VPS，再上传到 Telegram）、重命名、删除文件、创建文件夹
  （私密 `[TD]` 频道）和删除文件夹。
- **分享文件（分享链接）**：为单个文件创建公开的 `/s/<token>` 链接，可选**密码**和
  **有效期**（永久、1 小时、24 小时、7 天、30 天）。链接可随时复制、打开、查看列表和
  撤销。公开页面无需管理员登录即可预览/下载文件；文件仍通过服务器从 Telegram 流式
  传输（公开存储中不会重复保存文件）。链接仅在服务器上的 Telegram 会话处于活动状态
  时有效。
- 所有管理员文件请求都经过面板会话；分享令牌随机生成（192 位），在 SQLite 中加密
  存储，并可撤销或设置过期时间。

### 已知限制

- **Web 应用不会解密 TDENC2。** 以 `.tdenc`/`TDENC2` 结尾的文件仍可下载，但必须使用
  Telegram Drive 桌面应用及其 vault 密钥/密码短语打开。
- **Web 上传始终是标准明文**（Web 应用尚不支持 vault/密码短语加密）。
- Telegram 本身以扁平方式存储频道。Web 版中的子文件夹是独立的私密频道，其父子关系
  保存在 SQLite（`folders.parent_id`）中；因此子文件夹层级会出现在此 Web 应用中，而
  Telegram/桌面应用会将这些频道视为扁平的文件夹列表。删除父文件夹会将其子文件夹移动
  到上一级父文件夹（或根目录）。
- 尚不支持多账号、QR 登录或 Telegram 邮箱登录。如果 Telegram 要求邮箱验证，请先通过
  官方/桌面应用登录一次，然后重试。
- 单个 Telegram 对象限制为 2,000,000,000 字节（Telegram Drive 限制）。默认索引每个
  文件夹每次同步最多扫描 50,000 条消息（`INDEX_LIMIT`）。
- 文件夹同步、WebDAV、桌面 REST API、本地分享链接和桌面赞助者功能不属于此 Web 版本。

此 Web 版本遵循相同的规则：通过 **文件夹** 按钮创建的文件夹会创建标题为 `Name [TD]`
的私密广播频道，并带有相同的标记描述，因此该文件夹也会出现在桌面应用中。

## 在 VPS 上运行

### 选项 1 — Docker Compose（推荐）

前置条件：Docker + Docker Compose 插件。

```bash
cd web
cp .env.example .env
mkdir -p data
sudo chown -R 1000:1000 data   # the container runs as the node user (uid 1000)

# Adjust .env if needed, then:
docker compose up -d --build
docker compose logs -f
```

面板监听主机上的 `127.0.0.1:8787`。在其前方放置 HTTPS 反向代理，例如 Caddy：

```caddyfile
drive.example.com {
    reverse_proxy 127.0.0.1:8787
}
```

然后在 `.env` / `docker-compose.yml` 中启用以下配置：

```env
COOKIE_SECURE=true
PUBLIC_URL=https://drive.example.com
```

打开 `https://drive.example.com`，创建管理员密码，然后连接你的 Telegram 账号。

### 选项 2 — 直接使用 Node.js + systemd

前置条件：**Node.js 22.13+**（推荐 Node 24 LTS；使用内置的 `node:sqlite` 模块）。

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

示例 `/etc/systemd/system/telegram-drive-web.service`：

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

在 `127.0.0.1:8787` 前方放置带 TLS 的 Nginx/Caddy。如果反向代理未正确转发
`Origin`/`Host` 标头，请将 `PUBLIC_URL` 设置为公开 URL，以便 CSRF 检查继续匹配。HTTPS
需设置 `COOKIE_SECURE=true`。

### 本地运行 / 试用

```bash
cd web
npm ci
cp .env.example .env
npm start
# open http://127.0.0.1:8787
```

无需 Telegram 账号即可查看 UI 的演示模式：

```bash
# Windows PowerShell: $env:WEB_DEMO="1"; $env:DATA_DIR="./data-demo"; npm start
WEB_DEMO=1 DATA_DIR=./data-demo npm start
```

演示模式使用本地 fixture（不连接 Telegram），适合试用 UI。

### 环境配置

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | 绑定地址。在容器内或代理后方使用 `0.0.0.0`。 |
| `PORT` | `8787` | 面板的 HTTP 端口。 |
| `DATA_DIR` | `./data` | `drive.db`、`secret.key` 以及上传临时文件的位置。 |
| `WEB_DEMO` | `0` | `1` = 无 Telegram 的演示模式。请勿在生产环境中使用。 |
| `MAX_UPLOAD_BYTES` | `2000000000` | 单个上传文件的最大大小。 |
| `INDEX_LIMIT` | `50000` | 每次同步每个文件夹扫描的最大消息数。 |
| `INDEX_STALE_SECONDS` | `300` | 打开时索引自动刷新前的索引存在时长。 |
| `SESSION_DAYS` | `30` | 管理员面板登录会话的有效期。 |
| `COOKIE_SECURE` | `auto` | 在公开 HTTPS 后方必须为 `true`。 |
| `PUBLIC_URL` | 空 | 公开 origin，例如 `https://drive.example.com`，用于 CSRF 检查和分享链接。 |
| `TRUST_PROXY` | `true` | 信任来自本地反向代理的 `X-Forwarded-*`。 |
| `LOG_LEVEL` | `info` | `info`、`warn` 或 `silent`。 |
| `TELEGRAM_TRANSPORT` | `tcp` | `tcp`（直接 TCPObfuscated）或 `websocket`（通过 `*.web.telegram.org` 的 WSS）。 |
| `TELEGRAM_PROXY_URL` | 空 | 可选代理：`socks5://user:pass@host:port`、`socks4://...`、`http://...` 或 `https://...`。设置后会取代直接传输。 |
| `TELEGRAM_PROXY_TIMEOUT_SECONDS` | `10` | 代理握手超时（秒）。 |
| `TELEGRAM_USE_IPV6` | `0` | `1` 表示尝试 Telegram IPv6 地址。 |
| `TELEGRAM_TIMEOUT_SECONDS` | `15` | 每次尝试连接 Telegram DC TCP 的超时时间。 |
| `TELEGRAM_CONNECT_RETRIES` | `3` | 初始连接的尝试次数。 |
| `TELEGRAM_RECONNECT_RETRIES` | `3` | 操作失败前的重连尝试上限（绝不会永久挂起）。 |
| `TELEGRAM_CONNECT_WAIT_SECONDS` | `75` | 面板操作的总连接时间预算。 |
| `TELEGRAM_OPERATION_TIMEOUT_SECONDS` | `60` | 非传输类 Telegram 请求的超时时间。 |
| `TELEGRAM_IDLE_TIMEOUT_SECONDS` | `90` | 文件夹同步/下载期间无响应的超时时间。 |
| `TELEGRAM_ARCHIVE_NEW_FOLDERS` | `1` | `1` = 新建的频道文件夹会自动移入 Telegram 已归档聊天；`0` = 保留在主聊天列表中。 |

## 首次使用流程

1. 打开面板 → 创建管理员密码（至少 8 个字符）。
2. 输入 `api_id`、`api_hash`（来自 [my.telegram.org](https://my.telegram.org) → **API development tools**）以及国际格式的电话号码（`+62...`）。
3. 输入 Telegram 登录码，如果你的账号启用了 2FA，再输入 2FA 密码。
4. 面板扫描 Telegram 对话，识别 Home + `[TD]` 文件夹频道，然后将文件索引到 SQLite。
5. 打开文件夹即可在网格/列表视图中查看其文件。未索引的文件会在后台自动同步。

登录后，Telegram 凭据绝不会发送到浏览器。Telegram 会话和 `api_hash` 使用
`data/secret.key` 通过 AES-256-GCM 加密；管理员密码哈希使用 scrypt。请勿分享 `data/`
或 `.env` 的内容。

## 备份与恢复

**从面板快速备份：** 打开侧边栏并点击数据库图标（**备份与恢复**），即可下载一个包含 `drive.db` 和 `secret.key` 的 `.tdbackup` 文件。要迁移到另一台 VPS 或恢复数据，请在新服务器安装应用，然后登录后打开备份对话框，或在首次设置页面选择**从备份文件导入**。服务器将应用备份并自动重启。备份文件包含加密的 Telegram 会话及其密钥，请像密码一样妥善保管。

你只需从 VPS 备份以下内容：

- `data/drive.db`（以及进程突然停止时的 `drive.db-wal`/`drive.db-shm`）——目录索引、
  管理员密码哈希、面板会话、加密的 Telegram 凭据。
- `data/secret.key` —— 会话/API 哈希的解密密钥。没有此文件，Telegram 会话将无法
  恢复，你必须重新登录。

复制文件时请停止服务，或使用 SQLite 备份。实际文件仍安全地保存在 Telegram 中；如果
数据库丢失，可通过 **同步所有文件夹** 重建索引。请为 Telegram 中的重要文件保留单独的
备份。

## Cloudflare Turnstile 验证码（可选）

为防止管理员设置和登录面板被自动化尝试攻击，请在 Cloudflare 控制台中为面板域名创建 Turnstile 小部件，然后在 `.env` 中设置两个密钥：

```env
TURNSTILE_SITE_KEY=你的站点密钥
TURNSTILE_SECRET_KEY=你的密钥
```

重新启动服务。设置和登录页面会显示 Cloudflare 验证，服务器在检查密码前会先验证令牌。将两个变量都留空可禁用验证码；如果只设置其中一个，服务器将拒绝启动。在反向代理后面请保持 `TRUST_PROXY=true`，以便正确传递客户端 IP。仅用于自动化测试时，可用 `TURNSTILE_VERIFY_URL` 覆盖验证端点。

## 安全性

- 在反向代理/域名后使用分享链接时，请设置 `PUBLIC_URL`（例如
  `https://drive.example.com`），以便生成的分享 URL 使用正确的公开域名。分享链接是
  能力型 URL：任何持有链接（及其密码，如有设置）的人都可以查看/下载文件。不再需要
  时请撤销链接，并始终使用 HTTPS。
- 切勿在没有 HTTPS/反向代理的情况下将面板端口直接暴露到互联网。
- 使用强且唯一的管理员密码；面板可以删除文件和 Telegram 频道。
- 限制 VPS 访问权限，并保护 `data/secret.key`、`.env` 和数据库备份。
- 应用拒绝第三方嵌入（framing），设置严格的 CSP，清理内联 MIME 类型（HTML/SVG/JS
  不会在面板 origin 上执行），并检查状态变更请求的 `Origin`。
- 来自 Web 应用的所有上传都是标准的，未进行客户端加密。如果你需要 TDENC2 加密，请
  使用桌面应用。
- 请勿分享 `api_hash`、登录码、会话或加密密钥。

## 测试

可用的行为测试是通过真实 HTTP 服务器、SQLite 数据库和受控的 Telegram fixture（演示
模式）进行的**端到端**测试：

```bash
cd web
npm test        # same as npm run test:e2e
```

覆盖范围：管理员认证、CSRF、文件夹发现/同步、列出/排序/搜索、下载 + Range、内联预览
标头、multipart 上传、重命名、删除、创建/删除文件夹、分享链接（公开访问、密码解锁、
过期、撤销）、全部归档、退出登录，以及服务器重启后索引的持久性。演示 fixture 不测试
与 Telegram 服务器的实时连接；在生产环境中，仍需使用真实 Telegram 账号验证登录和
同步。

## 故障排除

- **日志出现 `Connection to dc 5 via ... timed out` / 文件夹卡在“正在索引...”**：到
  Telegram DC 的 TCP/443 连接被阻断或很慢（在某些 ISP 或 VPS 网络上很常见）。如果到
  Telegram 的 TCP 443 不可靠，请尝试：
  1. 在 `.env` 中设置 `TELEGRAM_TRANSPORT=websocket` 并重启服务（使用到
     `*.web.telegram.org` 的 WSS）。
  2. 或通过代理路由：`TELEGRAM_PROXY_URL=socks5://user:pass@host:port`（也支持
     `http://`/`https://`）。代理必须允许连接到 Telegram 主机。
  3. 确保防火墙/VPS 允许到 Telegram DC 的出站连接（TCP 443），并且系统时钟正确。
     如果 VPS 支持 IPv6，请尝试 `TELEGRAM_USE_IPV6=1`。
  连接恢复后，请按文件夹横幅上的 **重试** 或同步按钮。此网页版现在限制重试/重连次数
  并增加了超时，因此 UI 会显示错误，而不会永久挂起。
- **已归档聊天中的文件夹回到主聊天列表**：Telegram 有一个 *Keep archived chats
  archived* 设置（某些版本中为 *Auto-archive*）。请在 Telegram 应用中启用该设置，以便
  新消息到达时已归档聊天不会自动离开归档。你从文件夹频道自行上传的消息通常不会取消
  归档。要重新归档所有文件夹，请点击侧边栏中的归档按钮。
- **Telegram 登录失败并返回 `EMAIL_REQUIRED`**：Telegram 要求对新设备登录进行邮箱
  验证。请先在官方/桌面应用中登录一次，然后重试（或使用现有会话）。
- **`FLOOD_WAIT` / 同步缓慢**：Telegram 会限流请求；请按指示等待、减小文件夹大小，
  或增大 `INDEX_STALE_SECONDS` 以免过于频繁地重新扫描。
- **管理员登录成功但返回登录页面**：通常是因为 `Secure` Cookie 通过 HTTP 连接发送。
  HTTPS 访问请设置 `COOKIE_SECURE=true`；本地 HTTP 测试请设置
  `COOKIE_SECURE=false`。
- **403 `BAD_ORIGIN`**：`PUBLIC_URL` 与你打开的 origin 不匹配，或者反向代理更改了
  `Host`。请让 `PUBLIC_URL` 与公开 URL 一致。
- **Docker 中的 `data/` 权限**：确保宿主机 `data/` 目录可由 uid 1000（`node` 用户）
  写入。
- **视频/PDF 在某些浏览器中不显示**：编解码器/PDF 查看器支持取决于浏览器；下载按钮
  始终可用。

## 文件夹结构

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

## 桌面版 Telegram Drive 实现参考

- 文件夹作为私密频道：`app/src-tauri/src/commands/fs/folders.rs`（`broadcast: true, megagroup: false`，标题 `[TD]`，描述 `[telegram-drive-folder]`）。
- 文件夹检测与文件属性：`app/src-tauri/src/commands/fs/listing.rs`。
- 2 GB 限制和 TDENC2 行为：请参阅根目录 README、`Docs/TDENC2_FORMAT.md` 和 `Docs/TDMP1_FORMAT.md`。
