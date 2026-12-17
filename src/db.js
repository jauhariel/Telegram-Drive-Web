import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const SORT_COLUMNS = {
  name: 'f.name COLLATE NOCASE',
  size: 'f.size',
  date: 'f.telegram_date',
  kind: 'f.kind',
};

function nowSeconds() {
  return Math.floor(Date.now() / 1000);
}

function isoFromSeconds(seconds) {
  if (!seconds) return null;
  return new Date(Number(seconds) * 1000).toISOString();
}

function escapeLike(value) {
  return String(value).replace(/[\\%_]/g, (match) => `\\${match}`);
}

export function folderDisplayName(title) {
  return String(title || '')
    .replace(/\s*\[TD\]/gi, '')
    .replace(/\[TD\]/gi, '')
    .trim();
}

export function mapFolderRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    kind: row.kind,
    parentId: row.parent_id || null,
    channelId: row.channel_id,
    title: row.title,
    name: row.name,
    username: row.username || null,
    isPublic: Boolean(row.is_public),
    about: row.about || null,
    displayOrder: Number(row.display_order || 0),
    available: Boolean(row.available),
    lastIndexedAt: isoFromSeconds(row.last_indexed_at),
    lastSyncComplete: Boolean(row.last_sync_complete),
    lastError: row.last_error || null,
    fileCount: Number(row.file_count || 0),
    totalSize: Number(row.total_size || 0),
    createdAt: isoFromSeconds(row.created_at),
    updatedAt: isoFromSeconds(row.updated_at),
  };
}

export function mapFileRow(row) {
  if (!row) return null;
  return {
    key: `${row.folder_id}:${row.message_id}`,
    id: Number(row.message_id),
    folderId: row.folder_id,
    folderName: row.folder_name || null,
    name: row.name,
    size: Number(row.size || 0),
    mimeType: row.mime_type || 'application/octet-stream',
    ext: row.file_ext || null,
    kind: row.kind || 'file',
    createdAt: row.created_at,
    telegramDate: Number(row.telegram_date || 0),
    caption: row.caption || null,
    documentId: row.document_id || null,
    isProtected: Boolean(row.is_protected),
    updatedAt: isoFromSeconds(row.updated_at),
  };
}

export function mapShareRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    tokenHash: row.token_hash,
    tokenEnc: row.token_enc,
    folderId: row.folder_id,
    messageId: Number(row.message_id),
    fileName: row.file_name,
    fileSize: Number(row.file_size || 0),
    mimeType: row.mime_type || null,
    passwordHash: row.password_hash || null,
    expiresAt: row.expires_at == null ? null : Number(row.expires_at),
    revoked: Boolean(row.revoked),
    createdAt: Number(row.created_at || 0),
  };
}

export class Store {
  constructor(dbPath) {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true, mode: 0o700 });
    this.db = new DatabaseSync(dbPath);
    this.db.exec('PRAGMA journal_mode = WAL');
    this.db.exec('PRAGMA foreign_keys = ON');
    this.db.exec('PRAGMA busy_timeout = 5000');
    this.migrate();
    this.ensureHome();
    try {
      fs.chmodSync(dbPath, 0o600);
    } catch {
      // chmod is best effort on Windows.
    }
  }

  migrate() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS app_sessions (
        token_hash TEXT PRIMARY KEY,
        created_at INTEGER NOT NULL,
        expires_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS folders (
        id TEXT PRIMARY KEY,
        channel_id TEXT,
        access_hash TEXT,
        parent_id TEXT,
        kind TEXT NOT NULL DEFAULT 'channel',
        title TEXT NOT NULL,
        name TEXT NOT NULL,
        username TEXT,
        is_public INTEGER NOT NULL DEFAULT 0,
        about TEXT,
        display_order INTEGER NOT NULL DEFAULT 0,
        available INTEGER NOT NULL DEFAULT 1,
        last_indexed_at INTEGER,
        last_sync_complete INTEGER NOT NULL DEFAULT 1,
        last_error TEXT,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS files (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        folder_id TEXT NOT NULL REFERENCES folders(id) ON DELETE CASCADE,
        message_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        size INTEGER NOT NULL DEFAULT 0,
        mime_type TEXT,
        file_ext TEXT,
        kind TEXT NOT NULL DEFAULT 'file',
        created_at TEXT NOT NULL,
        telegram_date INTEGER NOT NULL DEFAULT 0,
        caption TEXT,
        document_id TEXT,
        is_protected INTEGER NOT NULL DEFAULT 0,
        present INTEGER NOT NULL DEFAULT 1,
        updated_at INTEGER NOT NULL,
        UNIQUE(folder_id, message_id)
      );

      CREATE INDEX IF NOT EXISTS idx_files_folder_present
        ON files(folder_id, present);
      CREATE INDEX IF NOT EXISTS idx_files_present_date
        ON files(present, telegram_date DESC);
      CREATE INDEX IF NOT EXISTS idx_files_present_name
        ON files(present, name COLLATE NOCASE);
      CREATE INDEX IF NOT EXISTS idx_folders_available_order
        ON folders(available, display_order);

      CREATE TABLE IF NOT EXISTS file_shares (
        id TEXT PRIMARY KEY,
        token_hash TEXT NOT NULL UNIQUE,
        token_enc TEXT NOT NULL,
        folder_id TEXT NOT NULL REFERENCES folders(id) ON DELETE CASCADE,
        message_id INTEGER NOT NULL,
        file_name TEXT NOT NULL,
        file_size INTEGER NOT NULL DEFAULT 0,
        mime_type TEXT,
        password_hash TEXT,
        expires_at INTEGER,
        revoked INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_file_shares_file
        ON file_shares(folder_id, message_id);
    `);

    // Older databases created before nested folders existed need the parent_id
    // column added in place without disturbing their directory index.
    const columns = this.db.prepare('PRAGMA table_info(folders)').all();
    if (!columns.some((column) => column.name === 'parent_id')) {
      this.db.exec('ALTER TABLE folders ADD COLUMN parent_id TEXT');
    }
  }

  ensureHome() {
    const now = nowSeconds();
    this.db
      .prepare(
        `INSERT INTO folders (
           id, channel_id, access_hash, parent_id, kind, title, name, username, is_public,
           about, display_order, available, created_at, updated_at
         ) VALUES ('home', NULL, NULL, NULL, 'home', 'Saved Messages', 'Saved Messages', NULL, 0,
                   'Personal Telegram Saved Messages', 0, 1, ?, ?)
         ON CONFLICT(id) DO UPDATE SET available = 1, parent_id = NULL`,
      )
      .run(now, now);
  }

  close() {
    this.db.close();
  }

  snapshotTo(targetPath) {
    const escaped = String(targetPath).replace(/'/g, "''");
    this.db.exec(`VACUUM INTO '${escaped}'`);
  }

  transaction(fn) {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const result = fn();
      this.db.exec('COMMIT');
      return result;
    } catch (error) {
      try {
        this.db.exec('ROLLBACK');
      } catch {
        // Ignore rollback errors; preserve the original failure.
      }
      throw error;
    }
  }

  // Settings and app sessions -------------------------------------------------

  getSetting(key) {
    const row = this.db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
    return row ? row.value : null;
  }

  setSetting(key, value) {
    this.db
      .prepare(
        `INSERT INTO settings (key, value) VALUES (?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      )
      .run(key, String(value));
  }

  deleteSetting(key) {
    this.db.prepare('DELETE FROM settings WHERE key = ?').run(key);
  }

  createSession(tokenHash, expiresAt) {
    const now = nowSeconds();
    this.pruneSessions(now);
    this.db
      .prepare(
        `INSERT INTO app_sessions (token_hash, created_at, expires_at)
         VALUES (?, ?, ?)
         ON CONFLICT(token_hash) DO UPDATE SET expires_at = excluded.expires_at`,
      )
      .run(tokenHash, now, expiresAt);
  }

  getSession(tokenHash, now = nowSeconds()) {
    const row = this.db
      .prepare(
        'SELECT token_hash, created_at, expires_at FROM app_sessions WHERE token_hash = ? AND expires_at > ?',
      )
      .get(tokenHash, now);
    return row || null;
  }

  deleteSession(tokenHash) {
    this.db.prepare('DELETE FROM app_sessions WHERE token_hash = ?').run(tokenHash);
  }

  deleteOtherSessions(keepTokenHash) {
    this.db
      .prepare('DELETE FROM app_sessions WHERE token_hash <> ?')
      .run(String(keepTokenHash || ''));
  }

  pruneSessions(now = nowSeconds()) {
    this.db.prepare('DELETE FROM app_sessions WHERE expires_at <= ?').run(now);
  }

  // Folder directory ----------------------------------------------------------

  replaceRemoteChannels(channels) {
    const now = nowSeconds();
    const existingRows = this.db
      .prepare('SELECT id, display_order FROM folders')
      .all();
    const existing = new Map(existingRows.map((row) => [row.id, row]));
    let nextOrder =
      existingRows.reduce((max, row) => Math.max(max, Number(row.display_order || 0)), 0) + 1;

    const upsert = this.db.prepare(
      `INSERT INTO folders (
         id, channel_id, access_hash, kind, title, name, username, is_public,
         about, display_order, available, created_at, updated_at
       ) VALUES (?, ?, ?, 'channel', ?, ?, ?, ?, ?, ?, 1, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         channel_id = excluded.channel_id,
         access_hash = excluded.access_hash,
         title = excluded.title,
         name = excluded.name,
         username = excluded.username,
         is_public = excluded.is_public,
         about = excluded.about,
         available = 1,
         updated_at = excluded.updated_at`,
    );

    this.transaction(() => {
      this.db.prepare("UPDATE folders SET available = 0 WHERE kind = 'channel'").run();
      this.db.prepare("UPDATE folders SET available = 1 WHERE kind = 'home'").run();
      for (const channel of channels) {
        const id = String(channel.channelId);
        const previous = existing.get(id);
        const order = previous ? Number(previous.display_order || 0) : nextOrder++;
        upsert.run(
          id,
          String(channel.channelId),
          channel.accessHash != null ? String(channel.accessHash) : null,
          String(channel.title || channel.name || 'Folder'),
          folderDisplayName(channel.name || channel.title || 'Folder') || 'Folder',
          channel.username || null,
          channel.isPublic || channel.username ? 1 : 0,
          channel.about || null,
          order,
          now,
          now,
        );
      }
    });
  }

  upsertChannelFolder(channel, parentId = null) {
    const now = nowSeconds();
    const id = String(channel.channelId);
    const existing = this.db
      .prepare('SELECT display_order FROM folders WHERE id = ?')
      .get(id);
    let order = existing ? Number(existing.display_order || 0) : null;
    if (order === null) {
      const row = this.db
        .prepare('SELECT COALESCE(MAX(display_order), 0) AS max_order FROM folders')
        .get();
      order = Number(row?.max_order || 0) + 1;
    }
    let resolvedParent = parentId ? String(parentId) : null;
    if (resolvedParent) {
      const parent = this.db
        .prepare('SELECT id FROM folders WHERE id = ?')
        .get(resolvedParent);
      if (!parent) resolvedParent = null;
    }
    this.db
      .prepare(
        `INSERT INTO folders (
           id, channel_id, access_hash, parent_id, kind, title, name, username, is_public,
           about, display_order, available, created_at, updated_at
         ) VALUES (?, ?, ?, ?, 'channel', ?, ?, ?, ?, ?, ?, 1, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           channel_id = excluded.channel_id,
           access_hash = excluded.access_hash,
           title = excluded.title,
           name = excluded.name,
           username = excluded.username,
           is_public = excluded.is_public,
           about = excluded.about,
           available = 1,
           updated_at = excluded.updated_at`,
      )
      .run(
        id,
        String(channel.channelId),
        channel.accessHash != null ? String(channel.accessHash) : null,
        resolvedParent,
        String(channel.title || channel.name || 'Folder'),
        folderDisplayName(channel.name || channel.title || 'Folder') || 'Folder',
        channel.username || null,
        channel.isPublic || channel.username ? 1 : 0,
        channel.about || null,
        order,
        now,
        now,
      );
    return this.getFolder(id);
  }

  renameFolder(folderId, name, title = null) {
    const id = String(folderId);
    const displayName = String(name || '').trim();
    const nextTitle = String(title || `${displayName} [TD]`);
    const now = nowSeconds();
    this.db
      .prepare('UPDATE folders SET title = ?, name = ?, updated_at = ? WHERE id = ?')
      .run(nextTitle, folderDisplayName(nextTitle) || displayName, now, id);
    return this.getFolder(id);
  }

  moveFolder(folderId, parentId = null) {
    const id = String(folderId);
    const resolvedParent = parentId ? String(parentId) : null;
    const now = nowSeconds();
    this.db
      .prepare('UPDATE folders SET parent_id = ?, updated_at = ? WHERE id = ?')
      .run(resolvedParent, now, id);
    return this.getFolder(id);
  }

  getFolders() {
    return this.db
      .prepare(
        `SELECT f.*, COALESCE(c.file_count, 0) AS file_count,
                COALESCE(c.total_size, 0) AS total_size
         FROM folders f
         LEFT JOIN (
           SELECT folder_id, COUNT(*) AS file_count, COALESCE(SUM(size), 0) AS total_size
           FROM files
           WHERE present = 1
           GROUP BY folder_id
         ) c ON c.folder_id = f.id
         WHERE f.available = 1
         ORDER BY CASE WHEN f.kind = 'home' THEN 0 ELSE 1 END,
                  f.display_order ASC,
                  f.name COLLATE NOCASE ASC`,
      )
      .all()
      .map(mapFolderRow);
  }

  getFolder(folderId) {
    const row = this.db
      .prepare(
        `SELECT f.*, COALESCE(c.file_count, 0) AS file_count,
                COALESCE(c.total_size, 0) AS total_size
         FROM folders f
         LEFT JOIN (
           SELECT folder_id, COUNT(*) AS file_count, COALESCE(SUM(size), 0) AS total_size
           FROM files
           WHERE present = 1
           GROUP BY folder_id
         ) c ON c.folder_id = f.id
         WHERE f.id = ?`,
      )
      .get(String(folderId));
    return mapFolderRow(row);
  }

  /**
   * Internal-only channel credentials used by the Telegram provider. They are
   * deliberately not part of mapFolderRow because folder objects are returned
   * to the browser API.
   */
  getFolderAccessHash(folderId) {
    const row = this.db
      .prepare('SELECT channel_id, access_hash, kind FROM folders WHERE id = ?')
      .get(String(folderId));
    if (!row) return null;
    return {
      kind: row.kind,
      channelId: row.channel_id || null,
      accessHash: row.access_hash || null,
    };
  }

  markFolderSynced(folderId, { complete = true } = {}) {
    const now = nowSeconds();
    this.db
      .prepare(
        `UPDATE folders
         SET last_indexed_at = ?, last_sync_complete = ?, last_error = NULL, updated_at = ?
         WHERE id = ?`,
      )
      .run(now, complete ? 1 : 0, now, String(folderId));
  }

  markFolderError(folderId, message) {
    const now = nowSeconds();
    this.db
      .prepare('UPDATE folders SET last_error = ?, updated_at = ? WHERE id = ?')
      .run(String(message || 'Sync failed').slice(0, 500), now, String(folderId));
  }

  deleteFolder(folderId) {
    const id = String(folderId);
    const row = this.db.prepare('SELECT parent_id FROM folders WHERE id = ?').get(id);
    if (!row) return;
    this.transaction(() => {
      // Keep child folders reachable by moving them to the deleted folder's
      // parent (or root) instead of leaving dangling parent ids.
      this.db
        .prepare('UPDATE folders SET parent_id = ? WHERE parent_id = ?')
        .run(row.parent_id || null, id);
      this.db.prepare('DELETE FROM folders WHERE id = ?').run(id);
    });
  }

  // File directory ------------------------------------------------------------

  replaceFolderFiles(folderId, files, { complete = true } = {}) {
    const now = nowSeconds();
    const upsert = this.db.prepare(
      `INSERT INTO files (
         folder_id, message_id, name, size, mime_type, file_ext, kind,
         created_at, telegram_date, caption, document_id, is_protected, present, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
       ON CONFLICT(folder_id, message_id) DO UPDATE SET
         name = excluded.name,
         size = excluded.size,
         mime_type = excluded.mime_type,
         file_ext = excluded.file_ext,
         kind = excluded.kind,
         created_at = excluded.created_at,
         telegram_date = excluded.telegram_date,
         caption = excluded.caption,
         document_id = excluded.document_id,
         is_protected = excluded.is_protected,
         present = 1,
         updated_at = excluded.updated_at`,
    );

    this.transaction(() => {
      if (complete) {
        this.db
          .prepare('UPDATE files SET present = 0 WHERE folder_id = ?')
          .run(String(folderId));
      }
      for (const file of files) {
        upsert.run(
          String(folderId),
          Number(file.messageId ?? file.id),
          file.name,
          Number(file.size || 0),
          file.mimeType || 'application/octet-stream',
          file.ext || null,
          file.kind || 'file',
          file.createdAt || new Date().toISOString(),
          Number(file.telegramDate || 0),
          file.caption || null,
          file.documentId != null ? String(file.documentId) : null,
          file.isProtected ? 1 : 0,
          now,
        );
      }
      if (complete) {
        this.db
          .prepare('DELETE FROM files WHERE folder_id = ? AND present = 0')
          .run(String(folderId));
        this.db
          .prepare(
            `DELETE FROM file_shares
             WHERE folder_id = ?
               AND NOT EXISTS (
                 SELECT 1 FROM files f
                 WHERE f.folder_id = file_shares.folder_id
                   AND f.message_id = file_shares.message_id
                   AND f.present = 1
               )`,
          )
          .run(String(folderId));
      }
    });
  }

  moveFile(sourceFolderId, messageId, destinationFolderId, moved) {
    const sourceId = String(sourceFolderId);
    const destinationId = String(destinationFolderId);
    const previousMessageId = Number(messageId);
    const nextMessageId = Number(moved.messageId ?? moved.id);
    this.transaction(() => {
      this.db
        .prepare('DELETE FROM files WHERE folder_id = ? AND message_id = ?')
        .run(sourceId, previousMessageId);
      this.upsertFile(destinationId, moved);
      this.db
        .prepare(
          `UPDATE file_shares
           SET folder_id = ?, message_id = ?, file_name = ?, file_size = ?
           WHERE folder_id = ? AND message_id = ?`,
        )
        .run(
          destinationId,
          nextMessageId,
          moved.name,
          Number(moved.size || 0),
          sourceId,
          previousMessageId,
        );
    });
    return this.getFile(destinationId, nextMessageId);
  }

  upsertFile(folderId, file) {
    const now = nowSeconds();
    this.db
      .prepare(
        `INSERT INTO files (
           folder_id, message_id, name, size, mime_type, file_ext, kind,
           created_at, telegram_date, caption, document_id, is_protected, present, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
         ON CONFLICT(folder_id, message_id) DO UPDATE SET
           name = excluded.name,
           size = excluded.size,
           mime_type = excluded.mime_type,
           file_ext = excluded.file_ext,
           kind = excluded.kind,
           created_at = excluded.created_at,
           telegram_date = excluded.telegram_date,
           caption = excluded.caption,
           document_id = excluded.document_id,
           is_protected = excluded.is_protected,
           present = 1,
           updated_at = excluded.updated_at`,
      )
      .run(
        String(folderId),
        Number(file.messageId ?? file.id),
        file.name,
        Number(file.size || 0),
        file.mimeType || 'application/octet-stream',
        file.ext || null,
        file.kind || 'file',
        file.createdAt || new Date().toISOString(),
        Number(file.telegramDate || 0),
        file.caption || null,
        file.documentId != null ? String(file.documentId) : null,
        file.isProtected ? 1 : 0,
        now,
      );
    return this.getFile(folderId, file.messageId ?? file.id);
  }

  getFile(folderId, messageId) {
    const row = this.db
      .prepare(
        `SELECT f.*, folders.name AS folder_name
         FROM files f
         JOIN folders ON folders.id = f.folder_id
         WHERE f.folder_id = ? AND f.message_id = ?`,
      )
      .get(String(folderId), Number(messageId));
    return mapFileRow(row);
  }

  renameFile(folderId, messageId, name, kind = null) {
    const now = nowSeconds();
    const ext = name.includes('.') ? name.split('.').pop().toLowerCase().slice(0, 16) : null;
    this.db
      .prepare(
        `UPDATE files
         SET name = ?, file_ext = ?, caption = ?, kind = COALESCE(?, kind), updated_at = ?
         WHERE folder_id = ? AND message_id = ?`,
      )
      .run(name, ext, name, kind, now, String(folderId), Number(messageId));
    return this.getFile(folderId, messageId);
  }

  deleteFile(folderId, messageId) {
    this.transaction(() => {
      this.db
        .prepare('DELETE FROM file_shares WHERE folder_id = ? AND message_id = ?')
        .run(String(folderId), Number(messageId));
      this.db
        .prepare('DELETE FROM files WHERE folder_id = ? AND message_id = ?')
        .run(String(folderId), Number(messageId));
    });
  }

  getRecentFiles(folderId, limit = 4) {
    const safeLimit = Math.min(Math.max(Number.parseInt(limit, 10) || 4, 1), 20);
    const rows = this.db
      .prepare(
        `SELECT f.*, folders.name AS folder_name
         FROM files f
         JOIN folders ON folders.id = f.folder_id
         WHERE f.folder_id = ? AND f.present = 1
         ORDER BY f.telegram_date DESC, f.message_id DESC
         LIMIT ?`,
      )
      .all(String(folderId), safeLimit);
    return rows.map(mapFileRow);
  }

  listFiles(folderId, options = {}) {
    const {
      search = '',
      sort = 'name',
      order = 'asc',
      kind = '',
      page = 1,
      limit = 24,
    } = options;

    const safeLimit = Math.min(Math.max(Number.parseInt(limit, 10) || 24, 1), 100);
    const safePage = Math.max(Number.parseInt(page, 10) || 1, 1);
    const direction = String(order).toLowerCase() === 'desc' ? 'DESC' : 'ASC';
    const sortColumn = SORT_COLUMNS[sort] || SORT_COLUMNS.name;

    const where = ['f.present = 1', 'folders.available = 1'];
    const params = [];
    if (folderId) {
      where.push('f.folder_id = ?');
      params.push(String(folderId));
    }
    const term = String(search || '').trim();
    if (term) {
      where.push("f.name LIKE ? ESCAPE '\\'");
      params.push(`%${escapeLike(term)}%`);
    }
    if (kind) {
      where.push('f.kind = ?');
      params.push(String(kind));
    }

    const whereSql = where.join(' AND ');
    const totalRow = this.db
      .prepare(
        `SELECT COUNT(*) AS total
         FROM files f
         JOIN folders ON folders.id = f.folder_id
         WHERE ${whereSql}`,
      )
      .get(...params);
    const total = Number(totalRow?.total || 0);
    const totalPages = Math.max(1, Math.ceil(total / safeLimit));
    const effectivePage = Math.min(safePage, totalPages);
    const offset = (effectivePage - 1) * safeLimit;

    const rows = this.db
      .prepare(
        `SELECT f.*, folders.name AS folder_name
         FROM files f
         JOIN folders ON folders.id = f.folder_id
         WHERE ${whereSql}
         ORDER BY ${sortColumn} ${direction}, f.message_id DESC
         LIMIT ? OFFSET ?`,
      )
      .all(...params, safeLimit, offset);

    return {
      items: rows.map(mapFileRow),
      total,
      page: effectivePage,
      limit: safeLimit,
      totalPages,
    };
  }

  // File share links ----------------------------------------------------------

  createShare({
    id,
    tokenHash,
    tokenEnc,
    folderId,
    messageId,
    fileName,
    fileSize = 0,
    mimeType = null,
    passwordHash = null,
    expiresAt = null,
  }) {
    const now = nowSeconds();
    this.db
      .prepare(
        `INSERT INTO file_shares (
           id, token_hash, token_enc, folder_id, message_id, file_name, file_size,
           mime_type, password_hash, expires_at, revoked, created_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`,
      )
      .run(
        String(id),
        String(tokenHash),
        String(tokenEnc),
        String(folderId),
        Number(messageId),
        String(fileName),
        Number(fileSize || 0),
        mimeType || null,
        passwordHash || null,
        expiresAt != null ? Number(expiresAt) : null,
        now,
      );
    return this.getShareById(id);
  }

  getShareById(id) {
    return mapShareRow(
      this.db.prepare('SELECT * FROM file_shares WHERE id = ?').get(String(id)),
    );
  }

  getShareByTokenHash(tokenHash) {
    return mapShareRow(
      this.db
        .prepare('SELECT * FROM file_shares WHERE token_hash = ?')
        .get(String(tokenHash)),
    );
  }

  listSharesForFile(folderId, messageId) {
    return this.db
      .prepare(
        `SELECT * FROM file_shares
         WHERE folder_id = ? AND message_id = ?
         ORDER BY created_at DESC, id DESC`,
      )
      .all(String(folderId), Number(messageId))
      .map(mapShareRow);
  }

  listActiveShares() {
    return this.db
      .prepare(
        `SELECT * FROM file_shares
         WHERE revoked = 0
         ORDER BY created_at DESC, id DESC`,
      )
      .all()
      .map(mapShareRow);
  }

  revokeShare(id) {
    this.db
      .prepare('UPDATE file_shares SET revoked = 1 WHERE id = ?')
      .run(String(id));
    return this.getShareById(id);
  }

  getStats() {
    const fileRow = this.db
      .prepare(
        `SELECT COUNT(*) AS files, COALESCE(SUM(size), 0) AS size
         FROM files WHERE present = 1`,
      )
      .get();
    const folderRow = this.db
      .prepare(
        `SELECT COUNT(*) AS folders,
                COALESCE(SUM(CASE WHEN last_indexed_at IS NOT NULL THEN 1 ELSE 0 END), 0) AS indexed
         FROM folders WHERE available = 1`,
      )
      .get();
    const lastRow = this.db
      .prepare('SELECT MAX(last_indexed_at) AS last_indexed FROM folders')
      .get();
    const kindRows = this.db
      .prepare(
        `SELECT kind, COUNT(*) AS files, COALESCE(SUM(size), 0) AS size
         FROM files WHERE present = 1
         GROUP BY kind
         ORDER BY size DESC, kind ASC`,
      )
      .all();
    return {
      files: Number(fileRow?.files || 0),
      totalSize: Number(fileRow?.size || 0),
      folders: Number(folderRow?.folders || 0),
      indexedFolders: Number(folderRow?.indexed || 0),
      lastIndexedAt: isoFromSeconds(lastRow?.last_indexed),
      kinds: kindRows.map((row) => ({
        kind: row.kind || 'file',
        files: Number(row.files || 0),
        size: Number(row.size || 0),
      })),
    };
  }
}
