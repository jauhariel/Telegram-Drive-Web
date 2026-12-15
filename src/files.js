import path from 'node:path';

const KIND_BY_EXTENSION = {
  image: new Set(['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg', 'heic', 'heif', 'avif', 'tif', 'tiff']),
  video: new Set(['mp4', 'm4v', 'mov', 'mkv', 'webm', 'avi', '3gp', 'ts', 'mpeg', 'mpg']),
  audio: new Set(['mp3', 'm4a', 'aac', 'ogg', 'oga', 'opus', 'wav', 'flac', 'wma', 'amr']),
  pdf: new Set(['pdf']),
  archive: new Set(['zip', 'rar', '7z', 'tar', 'gz', 'tgz', 'bz2', 'xz', 'zst']),
  text: new Set([
    'txt', 'md', 'markdown', 'csv', 'tsv', 'json', 'jsonl', 'xml', 'yaml', 'yml', 'toml',
    'ini', 'cfg', 'conf', 'log', 'html', 'htm', 'css', 'scss', 'js', 'mjs', 'cjs', 'jsx',
    'ts', 'tsx', 'py', 'rb', 'go', 'rs', 'java', 'kt', 'c', 'h', 'cc', 'cpp', 'hpp', 'cs',
    'php', 'sh', 'bash', 'zsh', 'ps1', 'sql', 'vue', 'svelte', 'lock', 'env', 'diff', 'patch',
  ]),
  doc: new Set(['doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'odt', 'ods', 'odp', 'rtf', 'epub']),
};

const KIND_BY_MIME_PREFIX = [
  ['image/', 'image'],
  ['video/', 'video'],
  ['audio/', 'audio'],
];

export function fileExtension(name) {
  const ext = path.extname(String(name || '')).slice(1).toLowerCase();
  return ext || null;
}

export function classifyFile(name, mimeType) {
  const ext = fileExtension(name);
  const mime = String(mimeType || '').toLowerCase();
  if (ext && ext === 'pdf') return { kind: 'pdf', ext };
  if (mime === 'application/pdf') return { kind: 'pdf', ext: ext || 'pdf' };
  if (ext && ext === 'tdenc') return { kind: 'protected', ext };
  if (name === 'TDENC2' || mime === 'application/octet-stream') {
    if (ext && KIND_BY_EXTENSION.archive.has(ext)) return { kind: 'archive', ext };
  }
  if (ext) {
    for (const [kind, extensions] of Object.entries(KIND_BY_EXTENSION)) {
      if (extensions.has(ext)) return { kind, ext };
    }
  }
  for (const [prefix, kind] of KIND_BY_MIME_PREFIX) {
    if (mime.startsWith(prefix)) return { kind, ext };
  }
  if (mime.startsWith('text/') || mime === 'application/json' || mime === 'application/xml') {
    return { kind: 'text', ext };
  }
  return { kind: 'file', ext };
}

export function isProtectedName(name, mimeType) {
  const lower = String(name || '').toLowerCase();
  const mime = String(mimeType || '').toLowerCase();
  return lower.endsWith('.tdenc') || name === 'TDENC2' || mime === 'application/x-tdenc2';
}

export function safeDisplayName(value, fallback = 'Untitled') {
  const cleaned = String(value || '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 255);
  return cleaned || fallback;
}

/**
 * MIME types that are safe to serve inline in the browser. Anything else is
 * downgraded to plain text or an attachment so uploaded HTML/SVG/JS cannot run
 * on the application origin.
 */
export function inlineContentType(mimeType, name) {
  const mime = String(mimeType || '').toLowerCase().split(';')[0].trim();
  const ext = fileExtension(name);
  const allowedExact = new Set([
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    'image/bmp',
    'image/avif',
    'video/mp4',
    'video/webm',
    'video/quicktime',
    'video/ogg',
    'audio/mpeg',
    'audio/mp4',
    'audio/ogg',
    'audio/wav',
    'audio/webm',
    'audio/flac',
    'application/pdf',
  ]);
  if (allowedExact.has(mime)) return mime;
  if (mime.startsWith('text/') && !['text/html', 'text/xml'].includes(mime)) {
    return 'text/plain; charset=utf-8';
  }
  if (
    ['txt', 'md', 'markdown', 'csv', 'tsv', 'json', 'jsonl', 'xml', 'log', 'html', 'htm', 'css', 'js', 'mjs', 'ts', 'py', 'rs', 'go', 'yaml', 'yml', 'sql', 'ini', 'conf'].includes(ext)
  ) {
    return 'text/plain; charset=utf-8';
  }
  return 'application/octet-stream';
}

export function contentDisposition(type, name) {
  const fallback = String(name || 'file')
    .replace(/[^\x20-\x7e]/g, '_')
    .replace(/["\\]/g, '_')
    .slice(0, 180);
  const encoded = encodeURIComponent(String(name || 'file')).replace(/['()*]/g, (c) =>
    `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `${type}; filename="${fallback}"; filename*=UTF-8''${encoded}`;
}
