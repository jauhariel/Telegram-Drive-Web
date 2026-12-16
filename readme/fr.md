# Telegram Drive Web

**Langues :** [English](../README.md) | [Bahasa Indonesia](id.md) | [Bahasa Melayu](ms.md) | [简体中文](zh-CN.md) | [日本語](ja.md) | [한국어](ko.md) | [Español](es.md) | [Português (Brasil)](pt-BR.md) | **Français** | [Deutsch](de.md)

Une version web autonome de [Telegram Drive](https://github.com/caamer20/Telegram-Drive) à exécuter sur un VPS. Le backend Node.js se connecte
directement à votre compte Telegram via MTProto, stocke un **index de répertoire** (dossiers,
fichiers, tailles, types, dates, état du chiffrement) dans SQLite sur le serveur et sert une
interface de navigateur épurée pour parcourir le contenu des dossiers, rechercher des fichiers,
prévisualiser, télécharger, envoyer et gérer les fichiers.

Les fichiers réels restent dans votre compte Telegram (Saved Messages et les canaux utilisés comme
dossiers). Cette application web **n'est pas** un stockage cloud/relais séparé et ne nécessite pas
que l'application de bureau Tauri reste ouverte.

## Captures d’écran

| Vue d’ensemble de tous les dossiers | Vue grille du dossier |
| --- | --- |
| ![Vue d’ensemble de tous les dossiers](screenshots/overview.png) | ![Vue grille du dossier](screenshots/folder-grid.png) |

| Aperçu de fichier | Page de partage publique |
| --- | --- |
| ![Aperçu de fichier](screenshots/preview.png) | ![Page de partage publique](screenshots/share-page.png) |

| Mise en page mobile | Configuration initiale |
| --- | --- |
| ![Mise en page mobile](screenshots/mobile.png) | ![Configuration initiale](screenshots/setup.png) |

## Fonctionnalités

- Connexion au panneau d'administration avec un mot de passe administrateur (scrypt) et un cookie de
  session HttpOnly, plus une protection origine/CSRF.
- Connexion MTProto à Telegram avec votre propre `api_id`/`api_hash` : code de connexion +
  vérification en deux étapes (2FA). La session et `api_hash` sont stockés chiffrés sur le serveur.
- Détection des dossiers compatibles avec l'application de bureau :
  - **Saved Messages** comme Accueil.
  - Canaux de diffusion intitulés `... [TD]` ou qui vous appartiennent avec la description
    `[telegram-drive-folder]`.
- Index de répertoire persistant dans SQLite (`data/drive.db`) qui survit aux redémarrages et peut
  être resynchronisé par dossier ou pour tous les dossiers.
- Page d'aperçu **Tous les dossiers** : une liste cliquable de chaque dossier, avec des aperçus des
  fichiers récents dans chaque dossier. Cliquez sur un dossier pour ouvrir son contenu, sur un
  fichier pour le prévisualiser, ou utilisez le bouton retour pour revenir à la liste des dossiers.
- **Sous-dossiers imbriqués** : créez des dossiers à l'intérieur de dossiers via le bouton
  **+ Sous-dossier** ou en choisissant un emplacement dans la fenêtre modale de dossier. La
  hiérarchie est affichée dans la barre latérale, le fil d'Ariane et la page du dossier (les
  sous-dossiers apparaissent au-dessus de la liste des fichiers). La hiérarchie est stockée dans
  SQLite ; chaque dossier/sous-dossier reste son propre canal privé `[TD]` sur Telegram.
- **Archivage automatique** : les nouveaux dossiers de canal sont déplacés directement vers
  **Discussions archivées** de Telegram afin que la liste principale des discussions ne soit pas
  encombrée. Le bouton d'archivage de la barre latérale (**Archiver tous les dossiers dans les
  discussions archivées**) archive également les dossiers existants. Les dossiers archivés sont
  toujours détectés et synchronisés par l'application web.
- **Multi-langue** : sélecteur de langue sur la page de connexion et dans la barre latérale pour
  **Bahasa Indonesia, English, Bahasa Melayu, 简体中文, 日本語, 한국어, Español, Português (Brasil),
  Français et Deutsch**. Le choix est enregistré dans le navigateur ; la langue initiale suit la
  langue du navigateur (repli sur l'indonésien/l'anglais).
- Vues grille/liste épurées, recherche par dossier et globale, tri par nom/date/taille, pagination,
  thème sombre/clair et mise en page mobile.
- Aperçus pour les images (JPEG/PNG/GIF/WebP/BMP/AVIF), la vidéo, l'audio, le PDF et les fichiers
  texte/code.
- Téléchargements de fichiers avec prise en charge de `Range` (y compris la recherche vidéo/audio),
  envoi d'un ou plusieurs fichiers (glisser-déposer) avec une progression précise en deux phases
  (envoi vers le VPS, puis vers Telegram), renommage, suppression de fichiers, création de dossiers
  (canaux privés `[TD]`) et suppression de dossiers.
- **Partager des fichiers (liens de partage)** : créez un lien public `/s/<token>` pour un seul
  fichier, avec **mot de passe** et **expiration** facultatifs (jamais, 1 heure, 24 heures, 7 jours,
  30 jours). Les liens peuvent être copiés, ouverts, listés et révoqués à tout moment. La page
  publique peut prévisualiser/télécharger le fichier sans connexion administrateur ; les fichiers
  sont toujours diffusés depuis Telegram via le serveur (aucune duplication du fichier dans un
  stockage public). Le lien ne fonctionne que tant que la session Telegram sur le serveur est
  active.
- Toutes les requêtes de fichiers administrateur passent par la session du panneau ; les jetons de
  partage sont générés aléatoirement (192 bits), stockés chiffrés dans SQLite et peuvent être
  révoqués ou assortis d'une expiration.

### Limitations connues

- **TDENC2 n'est pas déchiffré dans l'application web.** Les fichiers se terminant par
  `.tdenc`/`TDENC2` peuvent toujours être téléchargés, mais doivent être ouverts avec l'application
  de bureau Telegram Drive et sa clé/mot de passe de coffre.
- **Les envois web sont toujours en texte brut standard** (pas encore de chiffrement par
  coffre/mot de passe dans l'application web).
- Telegram lui-même stocke les canaux de manière plate. Les sous-dossiers de la version web sont des
  canaux privés distincts dont la relation parent-enfant réside dans SQLite (`folders.parent_id`) ;
  la hiérarchie des sous-dossiers apparaît donc dans cette application web, tandis que l'application
  Telegram/de bureau voit ces canaux comme une liste plate de dossiers. La suppression d'un dossier
  parent déplace ses sous-dossiers vers le dossier parent supérieur (ou la racine).
- Pas encore de multi-comptes, de connexion par QR code ou par e-mail Telegram. Si Telegram demande
  une vérification par e-mail, connectez-vous une fois via l'application officielle/de bureau et
  réessayez.
- Un objet Telegram unique est limité à 2 000 000 000 d'octets (limite de Telegram Drive). L'index
  par défaut analyse au maximum 50 000 messages par dossier (`INDEX_LIMIT`).
- Folder Sync, WebDAV, l'API REST de bureau, les liens de partage locaux et les fonctionnalités de
  sponsor de bureau ne font pas partie de cette version web.

Cette version web suit les mêmes règles : un dossier créé via le bouton **Dossier** crée un canal de
diffusion privé intitulé `Nom [TD]` avec la même description de marqueur, afin que le dossier
apparaisse également dans l'application de bureau.

## Exécution sur un VPS

### Option 1 — Docker Compose (recommandé)

Prérequis : Docker + plugin Docker Compose.

```bash
cd web
cp .env.example .env
mkdir -p data
sudo chown -R 1000:1000 data   # le conteneur s'exécute en tant qu'utilisateur node (uid 1000)

# Ajustez .env si nécessaire, puis :
docker compose up -d --build
docker compose logs -f
```

Le panneau écoute sur `127.0.0.1:8787` sur l'hôte. Placez devant lui un reverse proxy HTTPS, par
exemple Caddy :

```caddyfile
drive.example.com {
    reverse_proxy 127.0.0.1:8787
}
```

Activez ensuite ceci dans `.env` / `docker-compose.yml` :

```env
COOKIE_SECURE=true
PUBLIC_URL=https://drive.example.com
```

Ouvrez `https://drive.example.com`, créez le mot de passe administrateur, puis connectez votre compte
Telegram.

### Option 2 — Node.js directement + systemd

Prérequis : **Node.js 22.13+** (Node 24 LTS recommandé ; le module intégré `node:sqlite` est
utilisé).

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

Exemple de `/etc/systemd/system/telegram-drive-web.service` :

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

Placez Nginx/Caddy avec TLS devant `127.0.0.1:8787`. Si le reverse proxy ne transmet pas correctement
les en-têtes `Origin`/`Host`, définissez `PUBLIC_URL` sur l'URL publique afin que la vérification
CSRF continue de correspondre. Définissez `COOKIE_SECURE=true` pour HTTPS.

### Exécution locale / essai

```bash
cd web
npm ci
cp .env.example .env
npm start
# ouvrez http://127.0.0.1:8787
```

Mode démo pour voir l'interface sans compte Telegram :

```bash
# Windows PowerShell : $env:WEB_DEMO="1"; $env:DATA_DIR="./data-demo"; npm start
WEB_DEMO=1 DATA_DIR=./data-demo npm start
```

Le mode démo utilise un fixture local (sans connexion Telegram) et est utile pour essayer
l'interface.

### Configuration de l'environnement

| Variable | Par défaut | Description |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | Adresse d'écoute. Utilisez `0.0.0.0` dans un conteneur/derrière un proxy. |
| `PORT` | `8787` | Port HTTP du panneau. |
| `DATA_DIR` | `./data` | Emplacement de `drive.db`, `secret.key` et des fichiers temporaires d'envoi. |
| `WEB_DEMO` | `0` | `1` = mode démo sans Telegram. Ne pas utiliser en production. |
| `MAX_UPLOAD_BYTES` | `2000000000` | Taille maximale d'un fichier envoyé. |
| `INDEX_LIMIT` | `50000` | Nombre maximal de messages analysés par dossier et par synchronisation. |
| `INDEX_STALE_SECONDS` | `300` | Âge de l'index avant son actualisation automatique à l'ouverture. |
| `SESSION_DAYS` | `30` | Durée de vie des sessions de connexion du panneau d'administration. |
| `COOKIE_SECURE` | `auto` | `true` est requis derrière un HTTPS public. |
| `PUBLIC_URL` | vide | Origine publique, par ex. `https://drive.example.com`, pour les vérifications CSRF et les liens de partage. |
| `TRUST_PROXY` | `true` | Faire confiance aux en-têtes `X-Forwarded-*` du reverse proxy local. |
| `LOG_LEVEL` | `info` | `info`, `warn` ou `silent`. |
| `TELEGRAM_TRANSPORT` | `tcp` | `tcp` (TCPObfuscated direct) ou `websocket` (WSS via `*.web.telegram.org`). |
| `TELEGRAM_PROXY_URL` | vide | Proxy facultatif : `socks5://user:pass@host:port`, `socks4://...`, `http://...` ou `https://...`. Lorsqu'il est défini, remplace le transport direct. |
| `TELEGRAM_PROXY_TIMEOUT_SECONDS` | `10` | Délai d'expiration de la poignée de main du proxy (secondes). |
| `TELEGRAM_USE_IPV6` | `0` | `1` pour essayer les adresses IPv6 de Telegram. |
| `TELEGRAM_TIMEOUT_SECONDS` | `15` | Délai d'expiration par tentative de connexion TCP au DC Telegram. |
| `TELEGRAM_CONNECT_RETRIES` | `3` | Nombre de tentatives pour la connexion initiale. |
| `TELEGRAM_RECONNECT_RETRIES` | `3` | Limite de tentatives de reconnexion avant l'échec d'une opération (ne bloque jamais indéfiniment). |
| `TELEGRAM_CONNECT_WAIT_SECONDS` | `75` | Budget total de temps de connexion pour les opérations du panneau. |
| `TELEGRAM_OPERATION_TIMEOUT_SECONDS` | `60` | Délai d'expiration pour les requêtes Telegram hors transfert. |
| `TELEGRAM_IDLE_TIMEOUT_SECONDS` | `90` | Délai d'expiration sans réponse pendant la synchronisation/téléchargement d'un dossier. |
| `TELEGRAM_ARCHIVE_NEW_FOLDERS` | `1` | `1` = les nouveaux dossiers de canal sont automatiquement déplacés vers les discussions archivées de Telegram ; `0` = les laisser dans la liste principale des discussions. |

## Premier démarrage

1. Ouvrez le panneau → créez le mot de passe administrateur (au moins 8 caractères).
2. Saisissez `api_id`, `api_hash` (depuis [my.telegram.org](https://my.telegram.org) → **API development tools**) et le numéro de téléphone au format international (`+62...`).
3. Saisissez le code de connexion Telegram, puis le mot de passe 2FA si votre compte l'a activé.
4. Le panneau analyse les dialogues Telegram, reconnaît Accueil + les canaux de dossier `[TD]`, puis indexe les fichiers dans SQLite.
5. Ouvrez un dossier pour voir ses fichiers en vue grille/liste. Les fichiers non indexés sont synchronisés automatiquement en arrière-plan.

Les identifiants Telegram ne sont jamais envoyés au navigateur après la connexion. La session
Telegram et `api_hash` sont chiffrés avec AES-256-GCM à l'aide de `data/secret.key` ; le hachage du
mot de passe administrateur utilise scrypt. Ne partagez pas le contenu de `data/` ni de `.env`.

## Sauvegarde et récupération

**Sauvegarde simple depuis le panneau :** Ouvrez la barre latérale et cliquez sur l’icône de base de données (**Sauvegarde et restauration**) pour télécharger un unique fichier `.tdbackup` contenant `drive.db` et `secret.key`. Pour migrer vers un autre VPS ou restaurer les données, installez l’application sur le nouveau serveur, puis ouvrez la boîte de dialogue de sauvegarde après connexion ou choisissez **Importer depuis un fichier de sauvegarde** sur l’écran de configuration initiale. Le serveur applique la sauvegarde et redémarre automatiquement. Le fichier contient la session Telegram chiffrée et sa clé : conservez-le comme un mot de passe.

Les seules choses à sauvegarder depuis le VPS sont :

- `data/drive.db` (et `drive.db-wal`/`drive.db-shm` si le processus s'est arrêté brutalement) —
  index de répertoire, hachage du mot de passe administrateur, sessions du panneau, identifiants
  Telegram chiffrés.
- `data/secret.key` — clé de déchiffrement de la session/du hachage API. Sans ce fichier, la session
  Telegram ne peut pas être restaurée et vous devez vous reconnecter.

Arrêtez le service pendant la copie des fichiers, ou utilisez la sauvegarde SQLite. Les fichiers
réels restent en sécurité dans Telegram ; l'index peut être reconstruit avec **Synchroniser tous les
dossiers** si la base de données est perdue. Conservez des sauvegardes distinctes des fichiers
importants dans Telegram.

## Captcha Cloudflare Turnstile (facultatif)

Pour protéger le panneau de configuration et de connexion administrateur contre les tentatives automatisées, créez un widget Turnstile dans le tableau de bord Cloudflare pour le domaine du panneau, puis renseignez les deux clés dans `.env` :

```env
TURNSTILE_SITE_KEY=votre-cle-site
TURNSTILE_SECRET_KEY=votre-cle-secrete
```

Redémarrez le service. Les écrans de configuration et de connexion afficheront le défi Cloudflare et le serveur vérifiera le jeton avant de contrôler le mot de passe. Laissez les deux variables vides pour désactiver le captcha ; si une seule est définie, le serveur refuse de démarrer. Derrière un reverse proxy, conservez `TRUST_PROXY=true` pour que l’IP du client soit transmise correctement. Pour les tests automatisés uniquement, `TURNSTILE_VERIFY_URL` peut remplacer le point de terminaison de vérification.

## Sécurité

- Lorsque vous utilisez des liens de partage derrière un reverse proxy/un domaine, définissez
  `PUBLIC_URL` (par exemple `https://drive.example.com`) pour que les URL de partage générées
  utilisent le bon domaine public. Les liens de partage sont des URL de capacité : toute personne
  détenant le lien (et son mot de passe, s'il est défini) peut afficher/télécharger le fichier.
  Révoquez les liens lorsqu'ils ne sont plus nécessaires et utilisez toujours HTTPS.
- N'exposez jamais le port du panneau directement à Internet sans HTTPS/reverse proxy.
- Utilisez un mot de passe administrateur fort et unique ; le panneau peut supprimer des fichiers et
  des canaux Telegram.
- Restreignez l'accès au VPS et protégez `data/secret.key`, `.env` et les sauvegardes de la base de
  données.
- L'application refuse l'encadrement par des tiers, définit une CSP stricte, assainit les types MIME
  inline (HTML/SVG/JS ne sont pas exécutés sur l'origine du panneau) et vérifie `Origin` pour les
  requêtes modifiant l'état.
- Tous les envois depuis l'application web sont standard et non chiffrés côté client. Si vous avez
  besoin du chiffrement TDENC2, utilisez l'application de bureau.
- Ne partagez pas `api_hash`, les codes de connexion, les sessions ou les clés de chiffrement.

## Tests

Les tests comportementaux disponibles sont **de bout en bout** via un vrai serveur HTTP, une base de
données SQLite et un fixture Telegram contrôlé (mode démo) :

```bash
cd web
npm test        # identique à npm run test:e2e
```

Couverture : authentification administrateur, CSRF, découverte/synchronisation des dossiers,
listage/tri/recherche, téléchargement + Range, en-têtes d'aperçu inline, envoi multipart, renommage,
suppression, création/suppression de dossier, liens de partage (accès public, déverrouillage par mot
de passe, expiration, révocation), archivage global, déconnexion et persistance de l'index après
redémarrage du serveur. Le fixture de démo ne teste pas une connexion en direct aux serveurs
Telegram ; pour la production, vérifiez quand même la connexion et la synchronisation avec un vrai
compte Telegram.

## Dépannage

- **Journal `Connection to dc 5 via ... timed out` / dossier bloqué sur « Indexation... »** : la
  connectivité TCP/443 vers le DC Telegram est bloquée/lente (fréquent chez certains FAI ou réseaux
  VPS). Si TCP 443 vers Telegram n'est pas fiable, essayez :
  1. `TELEGRAM_TRANSPORT=websocket` dans `.env` et redémarrez le service (utilise WSS vers
     `*.web.telegram.org`).
  2. Ou passez par un proxy : `TELEGRAM_PROXY_URL=socks5://user:pass@host:port` (prend aussi en
     charge `http://`/`https://`). Le proxy doit autoriser les connexions aux hôtes Telegram.
  3. Assurez-vous que le pare-feu/VPS autorise les connexions sortantes vers les DC Telegram (TCP
     443) et que l'horloge système est correcte. Essayez `TELEGRAM_USE_IPV6=1` si le VPS dispose
     d'IPv6.
  Une fois la connectivité rétablie, appuyez sur **Réessayer** dans la bannière du dossier ou sur le
  bouton de synchronisation. Cette version web limite désormais les tentatives de reconnexion et
  ajoute des délais d'expiration afin que l'interface affiche une erreur au lieu de bloquer
  indéfiniment.
- **Les dossiers dans Discussions archivées reviennent dans la liste principale** : Telegram dispose
  d'un paramètre *Keep archived chats archived* (dans certaines versions : *Auto-archive*). Activez
  ce paramètre dans l'application Telegram pour que les discussions archivées ne quittent pas
  automatiquement l'archive à l'arrivée de nouveaux messages. Les messages que vous envoyez vous-même
  depuis un canal de dossier ne le désarchivent généralement pas. Pour réarchiver tous les dossiers,
  cliquez sur le bouton d'archivage de la barre latérale.
- **La connexion Telegram échoue avec `EMAIL_REQUIRED`** : Telegram demande une vérification par
  e-mail pour une connexion depuis un nouvel appareil. Connectez-vous une fois dans l'application
  officielle/de bureau, puis réessayez (ou utilisez une session existante).
- **`FLOOD_WAIT` / synchronisation lente** : Telegram limite le débit des requêtes ; attendez comme
  indiqué, réduisez la taille du dossier ou augmentez `INDEX_STALE_SECONDS` pour éviter des analyses
  trop fréquentes.
- **La connexion administrateur réussit mais renvoie vers la page de connexion** : le cookie
  `Secure` est généralement envoyé sur une connexion HTTP. Pour l'accès HTTPS, définissez
  `COOKIE_SECURE=true` ; pour les tests HTTP locaux, définissez `COOKIE_SECURE=false`.
- **403 `BAD_ORIGIN`** : `PUBLIC_URL` ne correspond pas à l'origine que vous avez ouverte, ou le
  reverse proxy modifie `Host`. Faites correspondre `PUBLIC_URL` à l'URL publique.
- **Autorisations de `data/` dans Docker** : vérifiez que le répertoire `data/` de l'hôte est
  accessible en écriture par l'uid 1000 (l'utilisateur `node`).
- **La vidéo/le PDF ne s'affiche pas dans certains navigateurs** : la prise en charge des
  codecs/visionneuses PDF dépend du navigateur ; le bouton de téléchargement est toujours disponible.

## Structure des dossiers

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

## Références d'implémentation de Telegram Drive pour ordinateur

- Dossiers en tant que canaux privés : `app/src-tauri/src/commands/fs/folders.rs` (`broadcast: true, megagroup: false`, titre `[TD]`, about `[telegram-drive-folder]`).
- Détection des dossiers et attributs de fichiers : `app/src-tauri/src/commands/fs/listing.rs`.
- Limite de 2 Go et comportement de TDENC2 : voir le README racine, `Docs/TDENC2_FORMAT.md` et `Docs/TDMP1_FORMAT.md`.
