import { HttpError, normalizeTelegramError } from './errors.js';
import { classifyFile } from './files.js';

function iso(ms) {
  return ms ? new Date(ms).toISOString() : null;
}

export class Indexer {
  constructor({ store, provider, config }) {
    this.store = store;
    this.provider = provider;
    this.config = config;
    this.folderJobs = new Map();
    this.discovery = {
      state: 'idle',
      startedAt: null,
      finishedAt: null,
      error: null,
    };
    this.discoveryPromise = null;
    this.lastDiscoveryAt = 0;
    this.syncAllState = {
      syncing: false,
      startedAt: null,
      finishedAt: null,
      total: 0,
      completed: 0,
      error: null,
    };
    this.syncAllPromise = null;
  }

  normalizeError(error) {
    if (error instanceof HttpError) return error;
    return normalizeTelegramError(error);
  }

  getSyncState(folderId) {
    const id = String(folderId);
    const folder = this.store.getFolder(id);
    const job = this.folderJobs.get(id);
    const syncing = job?.state === 'syncing';
    const lastError = folder?.lastError || job?.error || null;
    return {
      syncing,
      state: syncing
        ? 'syncing'
        : lastError
          ? 'error'
          : folder?.lastIndexedAt
            ? 'idle'
            : 'never',
      error: lastError,
      startedAt: iso(job?.startedAt),
      finishedAt: iso(job?.finishedAt),
    };
  }

  getFoldersWithSync() {
    return this.store.getFolders().map((folder) => ({
      ...folder,
      sync: this.getSyncState(folder.id),
    }));
  }

  getSyncOverview() {
    const folders = this.store.getFolders();
    const jobs = folders.map((folder) => ({
      folderId: folder.id,
      ...this.getSyncState(folder.id),
    }));
    return {
      discovery: { ...this.discovery },
      syncing: Boolean(this.syncAllState.syncing || jobs.some((job) => job.syncing)),
      all: { ...this.syncAllState },
      folders: jobs,
    };
  }

  startDiscovery({ force = false } = {}) {
    if (this.discoveryPromise) return this.discoveryPromise;
    if (!force && this.lastDiscoveryAt > 0 && Date.now() - this.lastDiscoveryAt < 30_000) {
      return Promise.resolve(this.store.getFolders());
    }
    this.discovery = {
      state: 'syncing',
      startedAt: Date.now(),
      finishedAt: null,
      error: null,
    };
    this.discoveryPromise = (async () => {
      try {
        const status = this.provider.status();
        if (!status.authorized) {
          throw new HttpError(409, 'TELEGRAM_NOT_CONNECTED', 'Connect your Telegram account first.');
        }
        const channels = await this.provider.listFolders();
        this.store.replaceRemoteChannels(channels);
        this.lastDiscoveryAt = Date.now();
        this.discovery = {
          state: 'idle',
          startedAt: this.discovery.startedAt,
          finishedAt: Date.now(),
          error: null,
        };
        return this.store.getFolders();
      } catch (error) {
        const normalized = this.normalizeError(error);
        this.discovery = {
          state: 'error',
          startedAt: this.discovery.startedAt,
          finishedAt: Date.now(),
          error: normalized.message,
        };
        throw normalized;
      } finally {
        this.discoveryPromise = null;
      }
    })();
    return this.discoveryPromise;
  }

  startSyncFolder(folderId) {
    const id = String(folderId);
    const folder = this.store.getFolder(id);
    if (!folder) throw new HttpError(404, 'FOLDER_NOT_FOUND', 'Folder not found.');
    const existing = this.folderJobs.get(id);
    if (existing?.state === 'syncing') return existing.promise;

    const job = {
      state: 'syncing',
      startedAt: Date.now(),
      finishedAt: null,
      error: null,
      promise: null,
    };
    this.folderJobs.set(id, job);

    job.promise = (async () => {
      try {
        const status = this.provider.status();
        if (!status.authorized) {
          throw new HttpError(409, 'TELEGRAM_NOT_CONNECTED', 'Connect your Telegram account first.');
        }
        const result = await this.provider.fetchMessages(folder, {
          limit: this.config.indexLimit,
        });
        this.store.replaceFolderFiles(id, result.files, { complete: result.complete });
        this.store.markFolderSynced(id, { complete: result.complete });
        job.state = 'idle';
        job.error = null;
      } catch (error) {
        const normalized = this.normalizeError(error);
        this.store.markFolderError(id, normalized.message);
        job.state = 'error';
        job.error = normalized.message;
      } finally {
        job.finishedAt = Date.now();
      }
      return this.getSyncState(id);
    })();

    return job.promise;
  }

  ensureFresh(folderId) {
    const folder = this.store.getFolder(folderId);
    if (!folder) throw new HttpError(404, 'FOLDER_NOT_FOUND', 'Folder not found.');
    const status = this.provider.status();
    if (!status.authorized) return;
    const active = this.folderJobs.get(String(folderId));
    if (active?.state === 'syncing') return;
    const indexedAt = folder.lastIndexedAt ? new Date(folder.lastIndexedAt).getTime() : 0;
    const stale =
      !indexedAt ||
      Date.now() - indexedAt > this.config.indexStaleMs ||
      Boolean(folder.lastError) ||
      Boolean(folder.lastSyncComplete === false);
    if (stale) {
      this.startSyncFolder(folderId).catch(() => {});
    }
  }

  startSyncAll({ wait = false } = {}) {
    if (this.syncAllPromise) {
      return wait ? this.syncAllPromise : this.getSyncOverview();
    }
    const state = this.syncAllState;
    state.syncing = true;
    state.startedAt = Date.now();
    state.finishedAt = null;
    state.total = 0;
    state.completed = 0;
    state.error = null;

    this.syncAllPromise = (async () => {
      try {
        const status = this.provider.status();
        if (!status.authorized) {
          throw new HttpError(409, 'TELEGRAM_NOT_CONNECTED', 'Connect your Telegram account first.');
        }
        await this.startDiscovery({ force: true });
        const folders = this.store.getFolders();
        state.total = folders.length;
        for (const folder of folders) {
          await this.startSyncFolder(folder.id);
          state.completed += 1;
        }
      } catch (error) {
        state.error = this.normalizeError(error).message;
      } finally {
        state.syncing = false;
        state.finishedAt = Date.now();
        this.syncAllPromise = null;
      }
      return this.getSyncOverview();
    })();

    return wait ? this.syncAllPromise : this.getSyncOverview();
  }

  maybeDiscover() {
    const status = this.provider.status();
    if (!status.authorized || this.discoveryPromise) return;
    if (this.lastDiscoveryAt > 0 && Date.now() - this.lastDiscoveryAt < 4 * 60 * 1000) return;
    this.startDiscovery({ force: false }).catch(() => {});
  }

  async discoverAndReturn() {
    const status = this.provider.status();
    if (!status.authorized) {
      throw new HttpError(409, 'TELEGRAM_NOT_CONNECTED', 'Connect your Telegram account first.');
    }
    await this.startDiscovery({ force: true });
    return this.getFoldersWithSync();
  }

  async createFolder(name, parentId = null) {
    const displayName = String(name || '').trim();
    if (!displayName) throw new HttpError(400, 'INVALID_NAME', 'Folder name cannot be empty.');
    if (displayName.length > 100) {
      throw new HttpError(400, 'INVALID_NAME', 'Folder name must be 100 characters or fewer.');
    }
    let resolvedParentId = null;
    if (parentId && String(parentId) !== '__folders__') {
      const parent = this.store.getFolder(String(parentId));
      if (!parent || !parent.available) {
        throw new HttpError(404, 'PARENT_NOT_FOUND', 'Folder induk tidak ditemukan.');
      }
      resolvedParentId = parent.id;
    }
    const status = this.provider.status();
    if (!status.authorized) {
      throw new HttpError(409, 'TELEGRAM_NOT_CONNECTED', 'Connect your Telegram account first.');
    }
    const channel = await this.provider.createFolder(displayName);
    const folder = this.store.upsertChannelFolder(channel, resolvedParentId);
    // A brand-new folder has no files yet; indexing once makes it available
    // immediately and confirms it can be read by the connected account.
    this.startSyncFolder(folder.id).catch(() => {});
    return folder;
  }

  async renameFolder(folderId, name) {
    const folder = this.store.getFolder(folderId);
    if (!folder) throw new HttpError(404, 'FOLDER_NOT_FOUND', 'Folder not found.');
    if (folder.kind === 'home') {
      throw new HttpError(400, 'CANNOT_RENAME_HOME', 'Saved Messages cannot be renamed as a folder.');
    }
    const displayName = String(name ?? '').trim();
    if (!displayName) throw new HttpError(400, 'INVALID_NAME', 'Folder name cannot be empty.');
    if (displayName.length > 100) {
      throw new HttpError(400, 'INVALID_NAME', 'Folder name must be 100 characters or fewer.');
    }
    const status = this.provider.status();
    if (!status.authorized) {
      throw new HttpError(409, 'TELEGRAM_NOT_CONNECTED', 'Connect your Telegram account first.');
    }
    const renamed = await this.provider.renameFolder(folder, displayName);
    return this.store.renameFolder(
      folder.id,
      renamed?.name || displayName,
      renamed?.title || null,
    );
  }

  async moveFolder(folderId, parentId = null) {
    const folder = this.store.getFolder(folderId);
    if (!folder) throw new HttpError(404, 'FOLDER_NOT_FOUND', 'Folder not found.');
    if (folder.kind === 'home') {
      throw new HttpError(400, 'CANNOT_MOVE_HOME', 'Saved Messages cannot be moved.');
    }
    let resolvedParent = null;
    if (parentId && String(parentId) !== '__folders__') {
      const parent = this.store.getFolder(String(parentId));
      if (!parent || !parent.available) {
        throw new HttpError(404, 'PARENT_NOT_FOUND', 'Folder induk tidak ditemukan.');
      }
      const seen = new Set();
      let cursor = parent;
      while (cursor && !seen.has(cursor.id)) {
        if (cursor.id === folder.id) {
          throw new HttpError(
            400,
            'INVALID_MOVE',
            'A folder cannot be moved into itself or one of its subfolders.',
          );
        }
        seen.add(cursor.id);
        cursor = cursor.parentId ? this.store.getFolder(cursor.parentId) : null;
      }
      resolvedParent = parent.id;
    }
    return this.store.moveFolder(folder.id, resolvedParent);
  }

  async archiveAllFolders() {
    const channels = this.store.getFolders().filter((folder) => folder.kind !== 'home');
    if (!channels.length) return { archived: 0, total: 0, skipped: 0 };
    const status = this.provider.status();
    if (!status.authorized) {
      throw new HttpError(409, 'TELEGRAM_NOT_CONNECTED', 'Connect your Telegram account first.');
    }
    if (typeof this.provider.archiveFolders !== 'function') {
      throw new HttpError(501, 'ARCHIVE_UNSUPPORTED', 'Provider ini tidak mendukung arsip folder.');
    }
    const result = await this.provider.archiveFolders(channels);
    return {
      archived: Number(result?.archived || 0),
      total: channels.length,
      skipped: Number(result?.skipped || 0),
    };
  }

  async deleteFolder(folderId) {
    const folder = this.store.getFolder(folderId);
    if (!folder) throw new HttpError(404, 'FOLDER_NOT_FOUND', 'Folder not found.');
    if (folder.kind === 'home') {
      throw new HttpError(400, 'CANNOT_DELETE_HOME', 'Saved Messages cannot be deleted as a folder.');
    }
    const status = this.provider.status();
    if (!status.authorized) {
      throw new HttpError(409, 'TELEGRAM_NOT_CONNECTED', 'Connect your Telegram account first.');
    }
    await this.provider.deleteFolder(folder);
    this.store.deleteFolder(folder.id);
    this.folderJobs.delete(folder.id);
    return true;
  }

  async renameFile(folderId, messageId, name) {
    const folder = this.store.getFolder(folderId);
    if (!folder) throw new HttpError(404, 'FOLDER_NOT_FOUND', 'Folder not found.');
    const existing = this.store.getFile(folder.id, messageId);
    if (!existing) throw new HttpError(404, 'FILE_NOT_FOUND', 'File not found in the directory index.');
    const displayName = String(name || '').trim();
    if (!displayName || displayName.length > 255 || /[\u0000-\u001f\u007f\\/]/.test(displayName)) {
      throw new HttpError(400, 'INVALID_NAME', 'Enter a file name without slashes or control characters.');
    }
    const status = this.provider.status();
    if (!status.authorized) {
      throw new HttpError(409, 'TELEGRAM_NOT_CONNECTED', 'Connect your Telegram account first.');
    }
    await this.provider.renameFile(folder, messageId, displayName);
    const classified = classifyFile(displayName, existing.mimeType);
    return this.store.renameFile(folder.id, messageId, displayName, classified.kind);
  }

  async moveFile(folderId, messageId, destinationFolderId) {
    const folder = this.store.getFolder(folderId);
    if (!folder) throw new HttpError(404, 'FOLDER_NOT_FOUND', 'Folder not found.');
    const existing = this.store.getFile(folder.id, messageId);
    if (!existing) throw new HttpError(404, 'FILE_NOT_FOUND', 'File not found in the directory index.');
    const destinationId = String(destinationFolderId ?? '').trim();
    if (!destinationId) {
      throw new HttpError(400, 'INVALID_DESTINATION', 'Choose a destination folder.');
    }
    const destination = this.store.getFolder(destinationId);
    if (!destination || !destination.available) {
      throw new HttpError(404, 'DESTINATION_NOT_FOUND', 'Destination folder not found.');
    }
    if (destination.id === folder.id) {
      throw new HttpError(400, 'SAME_FOLDER', 'File is already in this folder.');
    }
    const status = this.provider.status();
    if (!status.authorized) {
      throw new HttpError(409, 'TELEGRAM_NOT_CONNECTED', 'Connect your Telegram account first.');
    }
    const moved = await this.provider.moveFile(folder, Number(messageId), destination);
    return this.store.moveFile(folder.id, Number(messageId), destination.id, moved);
  }

  async deleteFile(folderId, messageId) {
    const folder = this.store.getFolder(folderId);
    if (!folder) throw new HttpError(404, 'FOLDER_NOT_FOUND', 'Folder not found.');
    const existing = this.store.getFile(folder.id, messageId);
    if (!existing) throw new HttpError(404, 'FILE_NOT_FOUND', 'File not found in the directory index.');
    const status = this.provider.status();
    if (!status.authorized) {
      throw new HttpError(409, 'TELEGRAM_NOT_CONNECTED', 'Connect your Telegram account first.');
    }
    await this.provider.deleteFile(folder, messageId);
    this.store.deleteFile(folder.id, messageId);
    return true;
  }

  async uploadFile(folderId, file) {
    const folder = this.store.getFolder(folderId);
    if (!folder) throw new HttpError(404, 'FOLDER_NOT_FOUND', 'Folder not found.');
    const status = this.provider.status();
    if (!status.authorized) {
      throw new HttpError(409, 'TELEGRAM_NOT_CONNECTED', 'Connect your Telegram account first.');
    }
    const uploaded = await this.provider.uploadFile(folder, file);
    return this.store.upsertFile(folder.id, uploaded);
  }
}
