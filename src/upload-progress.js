const entries = new Map();
const TTL_MS = 6 * 60 * 60 * 1000;

function prune(now = Date.now()) {
  for (const [id, entry] of entries) {
    if (now - entry.updatedAt > TTL_MS) entries.delete(id);
  }
}

export function createUploadProgress(id, { owner = null, total = 0 } = {}) {
  if (!id) return null;
  prune();
  const entry = {
    id: String(id),
    owner,
    phase: 'receiving',
    uploaded: 0,
    total: Number(total || 0),
    ratio: 0,
    error: null,
    code: null,
    result: null,
    startedAt: Date.now(),
    updatedAt: Date.now(),
  };
  entries.set(entry.id, entry);
  return entry;
}

export function updateUploadProgress(id, owner, patch = {}) {
  if (!id) return;
  const entry = entries.get(String(id));
  if (!entry || entry.owner !== owner) return;
  Object.assign(entry, patch, { updatedAt: Date.now() });
}

export function getUploadProgress(id, owner = null) {
  const entry = entries.get(String(id));
  if (!entry) return null;
  if (Date.now() - entry.updatedAt > TTL_MS) {
    entries.delete(String(id));
    return null;
  }
  if (entry.owner !== owner) return null;
  return {
    phase: entry.phase,
    uploaded: entry.uploaded,
    total: entry.total,
    ratio: entry.ratio,
    error: entry.error,
    code: entry.code || null,
    result: entry.result || null,
  };
}

export function clearUploadProgress(id) {
  if (id) entries.delete(String(id));
}
