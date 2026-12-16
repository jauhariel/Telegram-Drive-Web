# Telegram Drive Web

**言語：** [English](../README.md) | [Bahasa Indonesia](id.md) | [Bahasa Melayu](ms.md) | [简体中文](zh-CN.md) | **日本語** | [한국어](ko.md) | [Español](es.md) | [Português (Brasil)](pt-BR.md) | [Français](fr.md) | [Deutsch](de.md)

VPS 上で実行するための [Telegram Drive](https://github.com/caamer20/Telegram-Drive) のスタンドアロン Web 版です。Node.js バックエンド
は MTProto を介してお使いの Telegram アカウントに直接接続し、**ディレクトリ索引**
（フォルダー、ファイル、サイズ、種類、日付、暗号化状態）をサーバー上の SQLite に保存
して、フォルダーの内容の閲覧、ファイル検索、プレビュー、ダウンロード、アップロード、
ファイル管理のためのクリーンなブラウザー UI を提供します。

実際のファイルはお使いの Telegram アカウント（Saved Messages およびフォルダーとして
使用されるチャンネル）に残ります。この Web アプリは別のリレー/クラウドストレージでは
**ありません**。また、Tauri デスクトップアプリを開いたままにする必要もありません。

## スクリーンショット

| すべてのフォルダー概要 | フォルダーのグリッド表示 |
| --- | --- |
| ![すべてのフォルダー概要](screenshots/overview.png) | ![フォルダーのグリッド表示](screenshots/folder-grid.png) |

| ファイルプレビュー | 公開共有ページ |
| --- | --- |
| ![ファイルプレビュー](screenshots/preview.png) | ![公開共有ページ](screenshots/share-page.png) |

| モバイルレイアウト | 初回セットアップ |
| --- | --- |
| ![モバイルレイアウト](screenshots/mobile.png) | ![初回セットアップ](screenshots/setup.png) |

## 機能

- 管理者パスワード（scrypt）による管理者パネルへのログイン、HttpOnly セッション
  Cookie、およびオリジン/CSRF 保護。
- ご自身の `api_id`/`api_hash` を使用した Telegram MTProto 接続：ログインコード＋
  二段階認証（2FA）。セッションと `api_hash` はサーバー上に暗号化して保存されます。
- デスクトップアプリと互換性のあるフォルダーの検出：
  - **Saved Messages** を Home として扱う。
  - タイトルが `... [TD]` のブロードキャストチャンネル、またはご自身が所有し説明が
    `[telegram-drive-folder]` のブロードキャストチャンネル。
- SQLite（`data/drive.db`）に保存される永続的なディレクトリ索引。再起動後も保持され、
  フォルダーごとまたはすべてのフォルダーを再同期できます。
- **すべてのフォルダー** 概要ページ：各フォルダーの最近のファイルプレビューを含む、
  クリック可能なすべてのフォルダーの一覧。フォルダーをクリックすると内容が開き、
  ファイルをクリックするとプレビューされ、戻るボタンでフォルダー一覧に戻ります。
- **ネストされたサブフォルダー**：**+ サブフォルダー** ボタン、またはフォルダー
  モーダルで場所を選択して、フォルダー内にフォルダーを作成します。階層はサイドバー、
  パンくずリスト、フォルダーページ（ファイル一覧の上にサブフォルダーが表示されます）
  に表示されます。階層は SQLite に保存され、各フォルダー/サブフォルダーは依然として
  Telegram 上の独立したプライベート `[TD]` チャンネルです。
- **自動アーカイブ**：新しく作成したチャンネルフォルダーは Telegram の**アーカイブ
  チャット**に直接移動され、メインチャット一覧が散らかりません。サイドバーのアーカイブ
  ボタン（**すべてのフォルダーをアーカイブチャットへ移動**）でも既存のフォルダーを
  アーカイブできます。アーカイブ内のフォルダーも Web アプリによって検出・同期され
  ます。
- **多言語**：ログインページとサイドバーの言語ピッカーで **Bahasa Indonesia、
  English、Bahasa Melayu、简体中文、日本語、한국어、Español、Português (Brasil)、
  Français、Deutsch** を選択できます。選択はブラウザーに保存され、初期言語は
  ブラウザーの言語に従います（インドネシア語/英語にフォールバック）。
- クリーンなグリッド/リスト表示、フォルダー単位および全体検索、名前/日付/サイズに
  よる並び替え、ページネーション、ダーク/ライトテーマ、モバイルレイアウト。
- 画像（JPEG/PNG/GIF/WebP/BMP/AVIF）、動画、音声、PDF、テキスト/コードファイルの
  プレビュー。
- `Range` 対応のファイルダウンロード（動画/音声のシークを含む）、単一/複数ファイルの
  アップロード（ドラッグ＆ドロップ）と正確な 2 段階の進捗（VPS へのアップロード、
  その後 Telegram へのアップロード）、名前変更、ファイル削除、フォルダー作成
  （プライベート `[TD]` チャンネル）、フォルダー削除。
- **ファイル共有（共有リンク）**：単一ファイル用の公開 `/s/<token>` リンクを作成し
  ます。**パスワード**と**有効期限**（なし、1 時間、24 時間、7 日、30 日）を任意で
  設定できます。リンクのコピー、オープン、一覧表示、取り消しはいつでも可能です。公開
  ページでは管理者ログインなしでファイルをプレビュー/ダウンロードできますが、ファイル
  は引き続きサーバー経由で Telegram からストリーミングされます（公開ストレージに
  重複ファイルは保存されません）。リンクはサーバー上の Telegram セッションが有効な
  間のみ機能します。
- 管理者のファイルリクエストはすべてパネルセッションを経由します。共有トークンは
  ランダムに生成（192 ビット）され、SQLite に暗号化して保存され、取り消しや有効期限
  の設定が可能です。

### 既知の制限

- **Web アプリでは TDENC2 を復号しません。** `.tdenc`/`TDENC2` で終わるファイルは
  引き続きダウンロードできますが、Telegram Drive デスクトップアプリとその vault
  キー/パスフレーズで開く必要があります。
- **Web からのアップロードは常に標準の平文**です（Web アプリにはまだ vault/
  パスフレーズ暗号化がありません）。
- Telegram 自体はチャンネルをフラットに保存します。Web 版のサブフォルダーは個別の
  プライベートチャンネルで、親子関係は SQLite（`folders.parent_id`）に保存されます。
  そのため、この Web アプリではサブフォルダー階層が表示されますが、Telegram/
  デスクトップアプリではそれらのチャンネルはフラットなフォルダー一覧として見えます。
  親フォルダーを削除すると、サブフォルダーはその上の親（またはルート）へ移動します。
- 複数アカウント、QR ログイン、Telegram のメールログインはまだありません。Telegram
  がメール確認を求める場合は、公式/デスクトップアプリで一度ログインしてから再試行
  してください。
- 単一の Telegram オブジェクトは 2,000,000,000 バイトに制限されます（Telegram Drive
  の制限）。デフォルトの索引はフォルダーごとに最大 50,000 メッセージをスキャンします
  （`INDEX_LIMIT`）。
- フォルダー同期、WebDAV、デスクトップ REST API、ローカル共有リンク、デスクトップの
  スポンサー機能はこの Web 版に含まれていません。

この Web 版も同じルールに従います。**フォルダー** ボタンで作成したフォルダーは、同じ
マーカー説明を持つプライベートなブロードキャストチャンネル（タイトル `Name [TD]`）を
作成するため、デスクトップアプリにも表示されます。

## VPS での実行

### オプション 1 — Docker Compose（推奨）

前提条件：Docker + Docker Compose プラグイン。

```bash
cd web
cp .env.example .env
mkdir -p data
sudo chown -R 1000:1000 data   # the container runs as the node user (uid 1000)

# Adjust .env if needed, then:
docker compose up -d --build
docker compose logs -f
```

パネルはホストの `127.0.0.1:8787` で待ち受けます。前面に HTTPS リバースプロキシ
（例：Caddy）を配置してください：

```caddyfile
drive.example.com {
    reverse_proxy 127.0.0.1:8787
}
```

次に `.env` / `docker-compose.yml` で以下を有効にします：

```env
COOKIE_SECURE=true
PUBLIC_URL=https://drive.example.com
```

`https://drive.example.com` を開き、管理者パスワードを作成してから Telegram アカウント
を接続します。

### オプション 2 — Node.js を直接実行 + systemd

前提条件：**Node.js 22.13+**（Node 24 LTS を推奨。組み込みの `node:sqlite` モジュールを
使用します）。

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

`/etc/systemd/system/telegram-drive-web.service` の例：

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

`127.0.0.1:8787` の前面に TLS 付きの Nginx/Caddy を配置します。リバースプロキシが
`Origin`/`Host` ヘッダーを正しく転送しない場合は、CSRF チェックが一致し続けるよう
`PUBLIC_URL` を公開 URL に設定してください。HTTPS では `COOKIE_SECURE=true` を設定
します。

### ローカルでの実行 / 試用

```bash
cd web
npm ci
cp .env.example .env
npm start
# open http://127.0.0.1:8787
```

Telegram アカウントなしで UI を確認できるデモモード：

```bash
# Windows PowerShell: $env:WEB_DEMO="1"; $env:DATA_DIR="./data-demo"; npm start
WEB_DEMO=1 DATA_DIR=./data-demo npm start
```

デモモードはローカルのフィクスチャを使用し（Telegram 接続なし）、UI を試すのに便利
です。

### 環境設定

| 変数 | デフォルト | 説明 |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | バインドアドレス。コンテナ内やプロキシの背後では `0.0.0.0` を使用します。 |
| `PORT` | `8787` | パネルの HTTP ポート。 |
| `DATA_DIR` | `./data` | `drive.db`、`secret.key`、アップロード一時ファイルの場所。 |
| `WEB_DEMO` | `0` | `1` = Telegram なしのデモモード。本番環境では使用しないでください。 |
| `MAX_UPLOAD_BYTES` | `2000000000` | アップロードする単一ファイルの最大サイズ。 |
| `INDEX_LIMIT` | `50000` | 1 回の同期でフォルダーごとにスキャンする最大メッセージ数。 |
| `INDEX_STALE_SECONDS` | `300` | 開いたときに索引が自動更新されるまでの経過時間。 |
| `SESSION_DAYS` | `30` | 管理者パネルのログインセッションの有効期間。 |
| `COOKIE_SECURE` | `auto` | 公開 HTTPS の背後では `true` が必要です。 |
| `PUBLIC_URL` | 空 | 公開オリジン（例：`https://drive.example.com`）。CSRF チェックと共有リンクに使用します。 |
| `TRUST_PROXY` | `true` | ローカルのリバースプロキシからの `X-Forwarded-*` を信頼します。 |
| `LOG_LEVEL` | `info` | `info`、`warn` または `silent`。 |
| `TELEGRAM_TRANSPORT` | `tcp` | `tcp`（直接 TCPObfuscated）または `websocket`（`*.web.telegram.org` 経由の WSS）。 |
| `TELEGRAM_PROXY_URL` | 空 | オプションのプロキシ：`socks5://user:pass@host:port`、`socks4://...`、`http://...`、`https://...`。設定すると直接トランスポートを置き換えます。 |
| `TELEGRAM_PROXY_TIMEOUT_SECONDS` | `10` | プロキシハンドシェイクのタイムアウト（秒）。 |
| `TELEGRAM_USE_IPV6` | `0` | `1` で Telegram の IPv6 アドレスを試行します。 |
| `TELEGRAM_TIMEOUT_SECONDS` | `15` | Telegram DC への TCP 接続試行ごとのタイムアウト。 |
| `TELEGRAM_CONNECT_RETRIES` | `3` | 初回接続の試行回数。 |
| `TELEGRAM_RECONNECT_RETRIES` | `3` | 操作が失敗するまでの再接続試行回数の上限（永久にハングすることはありません）。 |
| `TELEGRAM_CONNECT_WAIT_SECONDS` | `75` | パネル操作の合計接続時間予算。 |
| `TELEGRAM_OPERATION_TIMEOUT_SECONDS` | `60` | 転送以外の Telegram リクエストのタイムアウト。 |
| `TELEGRAM_IDLE_TIMEOUT_SECONDS` | `90` | フォルダー同期/ダウンロード中の無応答タイムアウト。 |
| `TELEGRAM_ARCHIVE_NEW_FOLDERS` | `1` | `1` = 新しいチャンネルフォルダーを Telegram のアーカイブチャットへ自動的に移動します。`0` = メインチャット一覧に残します。 |

## 初回の流れ

1. パネルを開く → 管理者パスワードを作成（8 文字以上）。
2. `api_id`、`api_hash`（[my.telegram.org](https://my.telegram.org) → **API development tools** から取得）と、国際形式の電話番号（`+62...`）を入力します。
3. Telegram のログインコードを入力し、アカウントで 2FA が有効なら 2FA パスワードを入力します。
4. パネルが Telegram のダイアログをスキャンし、Home と `[TD]` フォルダーチャンネルを認識して、ファイルを SQLite に索引付けします。
5. フォルダーを開くと、ファイルがグリッド/リスト表示で表示されます。未索引のファイルはバックグラウンドで自動的に同期されます。

ログイン後、Telegram の認証情報がブラウザーに送信されることはありません。Telegram
セッションと `api_hash` は `data/secret.key` を使って AES-256-GCM で暗号化され、
管理者パスワードのハッシュには scrypt が使用されます。`data/` や `.env` の内容を共有
しないでください。

## バックアップと復元

**パネルからの簡単バックアップ：** サイドバーを開き、データベースアイコン（**バックアップと復元**）をクリックすると、`drive.db` と `secret.key` を含む単一の `.tdbackup` ファイルをダウンロードできます。別の VPS への移行や復元を行うには、新しいサーバーにアプリをインストールし、ログイン後にバックアップダイアログを開くか、初回セットアップ画面で**バックアップファイルからインポート**を選択します。サーバーはバックアップを適用して自動的に再起動します。バックアップファイルには暗号化された Telegram セッションとその鍵が含まれるため、パスワードと同様に安全に保管してください。

VPS からバックアップする必要があるのは次のものだけです：

- `data/drive.db`（プロセスが突然停止した場合は `drive.db-wal`/`drive.db-shm` も）—
  ディレクトリ索引、管理者パスワードのハッシュ、パネルセッション、暗号化された
  Telegram 認証情報。
- `data/secret.key` — セッション/API ハッシュの復号キー。このファイルがないと
  Telegram セッションを復元できず、再度ログインする必要があります。

ファイルをコピーする際はサービスを停止するか、SQLite バックアップを使用してください。
実際のファイルは Telegram 内に安全に残っています。データベースを失った場合は
**すべてのフォルダーを同期** で索引を再構築できます。Telegram 内の重要なファイルは
別途バックアップしてください。

## Cloudflare Turnstile キャプチャ（任意）

管理者のセットアップおよびログインパネルを自動化された試行から守るには、Cloudflare ダッシュボードでパネルのドメイン用の Turnstile ウィジェットを作成し、`.env` に両方のキーを設定します：

```env
TURNSTILE_SITE_KEY=your-site-key
TURNSTILE_SECRET_KEY=your-secret-key
```

サービスを再起動してください。セットアップ画面とログイン画面に Cloudflare のチャレンジが表示され、サーバーはパスワードを確認する前にトークンを検証します。両方の変数を空にするとキャプチャが無効になります。片方だけ設定した場合、サーバーは起動を拒否します。リバースプロキシの背後では、クライアント IP が正しく転送されるよう `TRUST_PROXY=true` のままにしてください。自動テスト用に限り、`TURNSTILE_VERIFY_URL` で検証エンドポイントを上書きできます。

## セキュリティ

- リバースプロキシ/ドメインの背後で共有リンクを使用する場合は、`PUBLIC_URL`（例：
  `https://drive.example.com`）を設定して、生成される共有 URL が正しい公開ドメインを
  使用するようにしてください。共有リンクはケイパビリティ URL です：リンク（および
  設定されている場合はパスワード）を持つ誰でもファイルを閲覧/ダウンロードできます。
  不要になったリンクは取り消し、常に HTTPS を使用してください。
- HTTPS/リバースプロキシなしでパネルのポートをインターネットに直接公開しないで
  ください。
- 強力で固有の管理者パスワードを使用してください。パネルはファイルや Telegram
  チャンネルを削除できます。
- VPS へのアクセスを制限し、`data/secret.key`、`.env`、データベースのバックアップを
  保護してください。
- アプリはサードパーティによるフレーミングを拒否し、厳格な CSP を設定し、インライン
  MIME タイプをサニタイズし（HTML/SVG/JS はパネルのオリジンで実行されません）、状態
  を変更するリクエストの `Origin` をチェックします。
- Web アプリからのアップロードはすべて標準であり、クライアント側で暗号化されません。
  TDENC2 暗号化が必要な場合はデスクトップアプリを使用してください。
- `api_hash`、ログインコード、セッション、暗号化キーを共有しないでください。

## テスト

利用できる振る舞いテストは、実際の HTTP サーバー、SQLite データベース、制御された
Telegram フィクスチャ（デモモード）を使った**エンドツーエンド**テストです：

```bash
cd web
npm test        # same as npm run test:e2e
```

カバレッジ：管理者認証、CSRF、フォルダーの検出/同期、一覧/並び替え/検索、ダウンロード
+ Range、インラインプレビューヘッダー、multipart アップロード、名前変更、削除、
フォルダーの作成/削除、共有リンク（公開アクセス、パスワード解除、有効期限、取り消し）、
すべてのアーカイブ、ログアウト、サーバー再起動後の索引の永続性。デモ用フィクスチャは
Telegram サーバーへのライブ接続をテストしません。本番では実際の Telegram アカウントで
ログインと同期を確認してください。

## トラブルシューティング

- **ログに `Connection to dc 5 via ... timed out` / フォルダーが「索引付け中...」で止まる**：
  Telegram DC への TCP/443 接続がブロックされているか遅延しています（一部の ISP や
  VPS ネットワークでよく発生します）。Telegram への TCP 443 が不安定な場合は、次を
  試してください：
  1. `.env` に `TELEGRAM_TRANSPORT=websocket` を設定してサービスを再起動します（`*.web.telegram.org` への WSS を使用）。
  2. またはプロキシ経由でルーティングします：`TELEGRAM_PROXY_URL=socks5://user:pass@host:port`（`http://`/`https://` にも対応）。プロキシは Telegram のホストへの接続を許可する必要があります。
  3. ファイアウォール/VPS が Telegram DC へのアウトバウンド接続（TCP 443）を許可していること、システムクロックが正しいことを確認してください。VPS に IPv6 がある場合は `TELEGRAM_USE_IPV6=1` を試してください。
  接続が回復したら、フォルダーのバナーにある **再試行** または同期ボタンを押してください。
  この Web 版では再試行/再接続回数を制限し、タイムアウトを追加したため、UI が永久に
  ハングせずエラーを表示します。
- **アーカイブチャット内のフォルダーがメインチャット一覧に戻る**：Telegram には
  *Keep archived chats archived*（一部のバージョンでは *Auto-archive*）という設定が
  あります。新しいメッセージが届いてもアーカイブ済みチャットが自動的にアーカイブを
  離れないよう、Telegram アプリでこの設定を有効にしてください。フォルダーチャンネル
  からご自身でアップロードしたメッセージでは通常、アーカイブは解除されません。
  すべてのフォルダーを再アーカイブするには、サイドバーのアーカイブボタンをクリック
  します。
- **Telegram ログインが `EMAIL_REQUIRED` で失敗する**：Telegram が新しいデバイスでの
  ログインにメール確認を求めています。公式/デスクトップアプリで一度ログインしてから
  再試行してください（または既存のセッションを使用してください）。
- **`FLOOD_WAIT` / 同期が遅い**：Telegram はリクエストのレートを制限します。指示に
  従って待つか、フォルダーのサイズを小さくするか、`INDEX_STALE_SECONDS` を増やして
  頻繁に再スキャンされないようにしてください。
- **管理者ログインは成功するがログインページに戻る**：通常、`Secure` Cookie が HTTP
  接続経由で送信されています。HTTPS アクセスでは `COOKIE_SECURE=true` を設定し、
  ローカルでの HTTP テストでは `COOKIE_SECURE=false` を設定してください。
- **403 `BAD_ORIGIN`**：`PUBLIC_URL` が開いたオリジンと一致しないか、リバースプロキシ
  が `Host` を変更しています。`PUBLIC_URL` を公開 URL に一致させてください。
- **Docker の `data/` パーミッション**：ホストの `data/` ディレクトリが uid 1000
  （`node` ユーザー）で書き込み可能であることを確認してください。
- **一部のブラウザーで動画/PDF が表示されない**：コーデック/PDF ビューアーのサポート
  はブラウザーによって異なります。ダウンロードボタンは常に利用できます。

## フォルダー構造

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

## デスクトップ版 Telegram Drive の実装リファレンス

- フォルダーをプライベートチャンネルとして：`app/src-tauri/src/commands/fs/folders.rs`（`broadcast: true, megagroup: false`、タイトル `[TD]`、説明 `[telegram-drive-folder]`）。
- フォルダーの検出とファイル属性：`app/src-tauri/src/commands/fs/listing.rs`。
- 2 GB の制限と TDENC2 の動作：ルートの README、`Docs/TDENC2_FORMAT.md`、`Docs/TDMP1_FORMAT.md` を参照してください。
