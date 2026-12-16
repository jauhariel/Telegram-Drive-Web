# Telegram Drive Web

**Idiomas:** [English](../README.md) | [Bahasa Indonesia](id.md) | [Bahasa Melayu](ms.md) | [简体中文](zh-CN.md) | [日本語](ja.md) | [한국어](ko.md) | [Español](es.md) | **Português (Brasil)** | [Français](fr.md) | [Deutsch](de.md)

Uma versão web independente do [Telegram Drive](https://github.com/caamer20/Telegram-Drive) para executar em um VPS. O backend em Node.js se
conecta diretamente à sua conta do Telegram via MTProto, armazena um **índice de diretórios**
(pastas, arquivos, tamanhos, tipos, datas, status de criptografia) em SQLite no servidor e oferece
uma interface de navegador limpa para navegar pelo conteúdo das pastas, pesquisar arquivos,
visualizar, baixar, enviar e gerenciar arquivos.

Os arquivos reais permanecem na sua conta do Telegram (Saved Messages e os canais usados como
pastas). Este aplicativo web **não** é um relay/armazenamento em nuvem separado e não exige que o
aplicativo desktop Tauri permaneça aberto.

## Capturas de tela

| Visão geral de todas as pastas | Visualização em grade da pasta |
| --- | --- |
| ![Visão geral de todas as pastas](screenshots/overview.png) | ![Visualização em grade da pasta](screenshots/folder-grid.png) |

| Pré-visualização de arquivo | Página de compartilhamento pública |
| --- | --- |
| ![Pré-visualização de arquivo](screenshots/preview.png) | ![Página de compartilhamento pública](screenshots/share-page.png) |

| Layout móvel | Configuração inicial |
| --- | --- |
| ![Layout móvel](screenshots/mobile.png) | ![Configuração inicial](screenshots/setup.png) |

## Recursos

- Login no painel de administração com senha de administrador (scrypt) e cookie de sessão HttpOnly,
  além de proteção origin/CSRF.
- Conexão MTProto do Telegram usando seu próprio `api_id`/`api_hash`: código de login + verificação
  em duas etapas (2FA). A sessão e o `api_hash` são armazenados criptografados no servidor.
- Detecção de pastas compatíveis com o aplicativo desktop:
  - **Saved Messages** como Início.
  - Canais de transmissão intitulados `... [TD]` ou de sua propriedade com a descrição
    `[telegram-drive-folder]`.
- Índice de diretórios persistente em SQLite (`data/drive.db`) que sobrevive a reinicializações e
  pode ser ressincronizado por pasta ou para todas as pastas.
- Página de visão geral **Todas as pastas**: uma lista clicável de todas as pastas, incluindo
  pré-visualizações de arquivos recentes em cada pasta. Clique em uma pasta para abrir seu conteúdo,
  em um arquivo para visualizá-lo ou use o botão voltar para retornar à lista de pastas.
- **Subpastas aninhadas**: crie pastas dentro de pastas pelo botão **+ Subpasta** ou escolhendo um
  local no modal de pasta. A hierarquia é exibida na barra lateral, nas migalhas de pão e na página
  da pasta (as subpastas aparecem acima da lista de arquivos). A hierarquia fica no SQLite; cada
  pasta/subpasta continua sendo seu próprio canal privado `[TD]` no Telegram.
- **Arquivamento automático**: pastas de canal recém-criadas são movidas direto para **Chats
  arquivados** do Telegram para que a lista principal de chats não fique cheia. O botão de arquivar
  na barra lateral (**Arquivar todas as pastas em Chats arquivados**) também arquiva pastas
  existentes. As pastas arquivadas continuam sendo detectadas e sincronizadas pelo aplicativo web.
- **Multilíngue**: seletor de idioma na página de login e na barra lateral para **Bahasa Indonesia,
  English, Bahasa Melayu, 简体中文, 日本語, 한국어, Español, Português (Brasil), Français e
  Deutsch**. A escolha é salva no navegador; o idioma inicial segue o idioma do navegador (com
  fallback para indonésio/inglês).
- Visualizações em grade/lista limpas, pesquisa por pasta e global, ordenação por
  nome/data/tamanho, paginação, tema escuro/claro e layout para celular.
- Pré-visualizações para imagens (JPEG/PNG/GIF/WebP/BMP/AVIF), vídeo, áudio, PDF e arquivos de
  texto/código.
- Downloads de arquivos com suporte a `Range` (incluindo busca em vídeo/áudio), upload de um ou
  vários arquivos (arrastar e soltar) com progresso preciso em duas fases (envio ao VPS e depois ao
  Telegram), renomear, excluir arquivos, criar pastas (canais privados `[TD]`) e excluir pastas.
- **Compartilhar arquivos (links de compartilhamento)**: crie um link público `/s/<token>` para um
  único arquivo, com **senha** e **expiração** opcionais (nunca, 1 hora, 24 horas, 7 dias, 30 dias).
  Os links podem ser copiados, abertos, listados e revogados a qualquer momento. A página pública
  pode visualizar/baixar o arquivo sem login de administrador; os arquivos continuam sendo
  transmitidos do Telegram pelo servidor (sem arquivo duplicado em armazenamento público). O link só
  funciona enquanto a sessão do Telegram no servidor estiver ativa.
- Todas as solicitações de arquivos do administrador passam pela sessão do painel; tokens de
  compartilhamento são gerados aleatoriamente (192 bits), armazenados criptografados no SQLite e
  podem ser revogados ou receber uma expiração.

### Limitações conhecidas

- **O TDENC2 não é descriptografado no aplicativo web.** Arquivos com extensão `.tdenc`/`TDENC2`
  ainda podem ser baixados, mas devem ser abertos com o aplicativo desktop Telegram Drive e sua
  chave de cofre/frase-senha.
- **Uploads pela web são sempre texto simples padrão** (ainda não há criptografia de
  cofre/frase-senha no aplicativo web).
- O próprio Telegram armazena canais de forma plana. Subpastas na versão web são canais privados
  separados cuja relação pai-filho fica no SQLite (`folders.parent_id`); portanto, a hierarquia de
  subpastas aparece neste aplicativo web, enquanto o aplicativo Telegram/desktop vê esses canais
  como uma lista plana de pastas. Excluir uma pasta pai move suas subpastas para a pasta pai acima
  dela (ou raiz).
- Ainda não há múltiplas contas, login por QR ou login por e-mail do Telegram. Se o Telegram pedir
  verificação por e-mail, faça login uma vez pelo aplicativo oficial/desktop e tente novamente.
- Um único objeto do Telegram é limitado a 2.000.000.000 bytes (limite do Telegram Drive). O índice
  padrão varre no máximo 50.000 mensagens por pasta (`INDEX_LIMIT`).
- Folder Sync, WebDAV, a API REST do desktop, links de compartilhamento locais e recursos de
  patrocinador do desktop não fazem parte desta versão web.

A versão web segue as mesmas regras: uma pasta criada pelo botão **Pasta** cria um canal de
transmissão privado intitulado `Nome [TD]` com a mesma descrição marcadora, para que a pasta também
apareça no aplicativo desktop.

## Execução em um VPS

### Opção 1 — Docker Compose (recomendado)

Pré-requisitos: Docker + plugin Docker Compose.

```bash
cd web
cp .env.example .env
mkdir -p data
sudo chown -R 1000:1000 data   # o contêiner é executado como o usuário node (uid 1000)

# Ajuste o .env se necessário e depois:
docker compose up -d --build
docker compose logs -f
```

O painel escuta em `127.0.0.1:8787` no host. Coloque um proxy reverso HTTPS na frente dele, por
exemplo Caddy:

```caddyfile
drive.example.com {
    reverse_proxy 127.0.0.1:8787
}
```

Em seguida, ative isto em `.env` / `docker-compose.yml`:

```env
COOKIE_SECURE=true
PUBLIC_URL=https://drive.example.com
```

Abra `https://drive.example.com`, crie a senha de administrador e conecte sua conta do Telegram.

### Opção 2 — Node.js diretamente + systemd

Pré-requisitos: **Node.js 22.13+** (Node 24 LTS recomendado; o módulo interno `node:sqlite` é
usado).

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

Exemplo de `/etc/systemd/system/telegram-drive-web.service`:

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

Coloque Nginx/Caddy com TLS na frente de `127.0.0.1:8787`. Se o proxy reverso não encaminhar os
cabeçalhos `Origin`/`Host` corretamente, defina `PUBLIC_URL` para a URL pública para que a
verificação CSRF continue correspondendo. Defina `COOKIE_SECURE=true` para HTTPS.

### Execução local / teste

```bash
cd web
npm ci
cp .env.example .env
npm start
# abra http://127.0.0.1:8787
```

Modo de demonstração para ver a interface sem uma conta do Telegram:

```bash
# Windows PowerShell: $env:WEB_DEMO="1"; $env:DATA_DIR="./data-demo"; npm start
WEB_DEMO=1 DATA_DIR=./data-demo npm start
```

O modo de demonstração usa um fixture local (sem conexão com o Telegram) e é útil para experimentar
a interface.

### Configuração de ambiente

| Variável | Padrão | Descrição |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | Endereço de bind. Use `0.0.0.0` dentro de um contêiner/atrás de um proxy. |
| `PORT` | `8787` | Porta HTTP do painel. |
| `DATA_DIR` | `./data` | Local de `drive.db`, `secret.key` e arquivos temporários de upload. |
| `WEB_DEMO` | `0` | `1` = modo de demonstração sem Telegram. Não use em produção. |
| `MAX_UPLOAD_BYTES` | `2000000000` | Tamanho máximo de um único arquivo enviado. |
| `INDEX_LIMIT` | `50000` | Número máximo de mensagens varridas por pasta a cada sincronização. |
| `INDEX_STALE_SECONDS` | `300` | Idade do índice antes de ser atualizado automaticamente ao abrir. |
| `SESSION_DAYS` | `30` | Duração das sessões de login do painel de administração. |
| `COOKIE_SECURE` | `auto` | `true` é obrigatório atrás de HTTPS público. |
| `PUBLIC_URL` | vazio | Origem pública, ex. `https://drive.example.com`, para verificações CSRF e links de compartilhamento. |
| `TRUST_PROXY` | `true` | Confiar em `X-Forwarded-*` do proxy reverso local. |
| `LOG_LEVEL` | `info` | `info`, `warn` ou `silent`. |
| `TELEGRAM_TRANSPORT` | `tcp` | `tcp` (TCPObfuscated direto) ou `websocket` (WSS via `*.web.telegram.org`). |
| `TELEGRAM_PROXY_URL` | vazio | Proxy opcional: `socks5://user:pass@host:port`, `socks4://...`, `http://...` ou `https://...`. Quando definido, substitui o transporte direto. |
| `TELEGRAM_PROXY_TIMEOUT_SECONDS` | `10` | Tempo limite do handshake do proxy (segundos). |
| `TELEGRAM_USE_IPV6` | `0` | `1` para tentar endereços IPv6 do Telegram. |
| `TELEGRAM_TIMEOUT_SECONDS` | `15` | Tempo limite por tentativa de conexão TCP ao DC do Telegram. |
| `TELEGRAM_CONNECT_RETRIES` | `3` | Número de tentativas para a conexão inicial. |
| `TELEGRAM_RECONNECT_RETRIES` | `3` | Limite de tentativas de reconexão antes de uma operação falhar (nunca trava para sempre). |
| `TELEGRAM_CONNECT_WAIT_SECONDS` | `75` | Orçamento total de tempo de conexão para operações do painel. |
| `TELEGRAM_OPERATION_TIMEOUT_SECONDS` | `60` | Tempo limite para solicitações do Telegram que não são de transferência. |
| `TELEGRAM_IDLE_TIMEOUT_SECONDS` | `90` | Tempo limite sem resposta durante sincronização/download de pastas. |
| `TELEGRAM_ARCHIVE_NEW_FOLDERS` | `1` | `1` = novas pastas de canal são movidas automaticamente para Chats arquivados do Telegram; `0` = deixá-las na lista principal de chats. |

## Primeiro acesso

1. Abra o painel → crie a senha de administrador (pelo menos 8 caracteres).
2. Insira `api_id`, `api_hash` (de [my.telegram.org](https://my.telegram.org) → **API development tools**) e o número de telefone no formato internacional (`+62...`).
3. Insira o código de login do Telegram e depois a senha 2FA, se sua conta a tiver ativada.
4. O painel varre os diálogos do Telegram, reconhece Início + canais de pasta `[TD]` e depois indexa os arquivos no SQLite.
5. Abra uma pasta para ver seus arquivos em visualização de grade/lista. Arquivos não indexados são sincronizados automaticamente em segundo plano.

As credenciais do Telegram nunca são enviadas ao navegador após o login. A sessão do Telegram e o
`api_hash` são criptografados com AES-256-GCM usando `data/secret.key`; o hash da senha de
administrador usa scrypt. Não compartilhe o conteúdo de `data/` ou `.env`.

## Backup e recuperação

**Backup fácil pelo painel:** Abra a barra lateral e clique no ícone do banco de dados (**Backup e restauração**) para baixar um único arquivo `.tdbackup` contendo `drive.db` e `secret.key`. Para migrar para outro VPS ou restaurar os dados, instale o aplicativo no novo servidor e abra o diálogo de backup após fazer login ou escolha **Importar de arquivo de backup** na tela de configuração inicial. O servidor aplicará o backup e reiniciará automaticamente. O arquivo inclui a sessão do Telegram criptografada e sua chave, então guarde-o como uma senha.

As únicas coisas que você precisa fazer backup no VPS são:

- `data/drive.db` (e `drive.db-wal`/`drive.db-shm` se o processo parou abruptamente) — índice de
  diretórios, hash da senha de administrador, sessões do painel, credenciais do Telegram
  criptografadas.
- `data/secret.key` — chave de descriptografia da sessão/hash da API. Sem este arquivo, a sessão do
  Telegram não pode ser restaurada e você precisará fazer login novamente.

Pare o serviço ao copiar os arquivos ou use o backup do SQLite. Os arquivos reais permanecem
seguros no Telegram; o índice pode ser reconstruído com **Sincronizar todas as pastas** se o banco
de dados for perdido. Mantenha backups separados de arquivos importantes no Telegram.

## Captcha do Cloudflare Turnstile (opcional)

Para proteger o painel de configuração e login de administrador contra tentativas automatizadas, crie um widget Turnstile no painel da Cloudflare para o domínio do painel e defina ambas as chaves no `.env`:

```env
TURNSTILE_SITE_KEY=sua-chave-do-site
TURNSTILE_SECRET_KEY=sua-chave-secreta
```

Reinicie o serviço. As telas de configuração e login mostrarão o desafio da Cloudflare e o servidor verificará o token antes de conferir a senha. Deixe ambas as variáveis vazias para desativar o captcha; se apenas uma for definida, o servidor se recusará a iniciar. Atrás de um proxy reverso, mantenha `TRUST_PROXY=true` para que o IP do cliente seja encaminhado corretamente. Apenas para testes automatizados, `TURNSTILE_VERIFY_URL` pode substituir o endpoint de verificação.

## Segurança

- Ao usar links de compartilhamento atrás de um proxy reverso/domínio, defina `PUBLIC_URL` (por
  exemplo, `https://drive.example.com`) para que as URLs de compartilhamento geradas usem o domínio
  público correto. Links de compartilhamento são URLs de capacidade: qualquer pessoa que tenha o
  link (e sua senha, se definida) pode visualizar/baixar o arquivo. Revogue os links quando não
  forem mais necessários e use sempre HTTPS.
- Nunca exponha a porta do painel diretamente à internet sem HTTPS/proxy reverso.
- Use uma senha de administrador forte e exclusiva; o painel pode excluir arquivos e canais do
  Telegram.
- Restrinja o acesso ao VPS e proteja `data/secret.key`, `.env` e backups do banco de dados.
- O aplicativo recusa enquadramento por terceiros, define uma CSP rigorosa, sanitiza tipos MIME
  inline (HTML/SVG/JS não são executados na origem do painel) e verifica `Origin` para solicitações
  que alteram estado.
- Todos os uploads do aplicativo web são padrão e não criptografados no lado do cliente. Se você
  precisar de criptografia TDENC2, use o aplicativo desktop.
- Não compartilhe `api_hash`, códigos de login, sessões ou chaves de criptografia.

## Testes

Os testes comportamentais disponíveis são **de ponta a ponta** por meio de um servidor HTTP real,
banco de dados SQLite e um fixture controlado do Telegram (modo de demonstração):

```bash
cd web
npm test        # igual a npm run test:e2e
```

Cobertura: autenticação de administrador, CSRF, descoberta/sincronização de pastas,
listagem/ordenação/pesquisa, download + Range, cabeçalhos de visualização inline, upload multipart,
renomear, excluir, criar/excluir pasta, links de compartilhamento (acesso público, desbloqueio por
senha, expiração, revogação), arquivar tudo, logout e persistência do índice após reiniciar o
servidor. O fixture de demonstração não testa uma conexão ao vivo com os servidores do Telegram;
para produção, ainda verifique o login e a sincronização com uma conta real do Telegram.

## Solução de problemas

- **Log `Connection to dc 5 via ... timed out` / pasta parada em "Indexando..."**: a conectividade
  TCP/443 com o DC do Telegram está bloqueada/lenta (comum em alguns ISPs ou redes de VPS). Se o TCP
  443 para o Telegram não for confiável, tente:
  1. `TELEGRAM_TRANSPORT=websocket` no `.env` e reinicie o serviço (usa WSS para
     `*.web.telegram.org`).
  2. Ou encaminhe por um proxy: `TELEGRAM_PROXY_URL=socks5://user:pass@host:port` (também suporta
     `http://`/`https://`). O proxy deve permitir conexões aos hosts do Telegram.
  3. Certifique-se de que o firewall/VPS permite conexões de saída para os DCs do Telegram (TCP 443)
     e que o relógio do sistema está correto. Tente `TELEGRAM_USE_IPV6=1` se o VPS tiver IPv6.
  Depois que a conectividade for restaurada, pressione **Tentar novamente** no banner da pasta ou no
  botão de sincronização. Esta versão web agora limita tentativas/reconexões e adiciona tempos limite
  para que a interface mostre um erro em vez de travar para sempre.
- **Pastas em Chats arquivados voltam para a lista principal**: o Telegram tem uma configuração
  *Keep archived chats archived* (em algumas versões: *Auto-archive*). Ative essa configuração no
  aplicativo do Telegram para que os chats arquivados não saiam automaticamente do arquivo quando
  novas mensagens chegarem. As mensagens que você mesmo envia de um canal de pasta geralmente não o
  desarquivam. Para arquivar todas as pastas novamente, clique no botão de arquivar na barra
  lateral.
- **Login do Telegram falha com `EMAIL_REQUIRED`**: o Telegram está pedindo verificação por e-mail
  para login em um novo dispositivo. Faça login uma vez no aplicativo oficial/desktop e tente
  novamente (ou use uma sessão existente).
- **`FLOOD_WAIT` / sincronização lenta**: o Telegram limita a taxa de solicitações; espere conforme
  instruído, reduza o tamanho da pasta ou aumente `INDEX_STALE_SECONDS` para que não varra com tanta
  frequência.
- **O login de administrador é bem-sucedido, mas volta para a página de login**: geralmente o cookie
  `Secure` está sendo enviado por uma conexão HTTP. Para acesso HTTPS, defina `COOKIE_SECURE=true`;
  para testes HTTP locais, defina `COOKIE_SECURE=false`.
- **403 `BAD_ORIGIN`**: `PUBLIC_URL` não corresponde à origem que você abriu, ou o proxy reverso
  altera `Host`. Faça `PUBLIC_URL` corresponder à URL pública.
- **Permissões de `data/` no Docker**: verifique se o diretório `data/` do host pode ser gravado pelo
  uid 1000 (o usuário `node`).
- **Vídeo/PDF não é exibido em alguns navegadores**: o suporte a codec/visualizador de PDF depende do
  navegador; o botão de download está sempre disponível.

## Estrutura de pastas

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

## Referências de implementação do Telegram Drive desktop

- Pastas como canais privados: `app/src-tauri/src/commands/fs/folders.rs` (`broadcast: true, megagroup: false`, título `[TD]`, about `[telegram-drive-folder]`).
- Detecção de pastas e atributos de arquivos: `app/src-tauri/src/commands/fs/listing.rs`.
- Limite de 2 GB e comportamento do TDENC2: consulte o README raiz, `Docs/TDENC2_FORMAT.md` e `Docs/TDMP1_FORMAT.md`.
