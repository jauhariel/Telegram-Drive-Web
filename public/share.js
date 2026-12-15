import {
  t,
  getLanguage,
  setLanguage,
  applyStaticTranslations,
  languageOptionsHtml,
} from './i18n.js';

const ICONS = {
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 15-5-5L5 20"/>',
  video: '<rect x="3" y="5" width="14" height="14" rx="2"/><path d="m17 10 4-2v8l-4-2z"/>',
  audio: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  pdf: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 15h8M8 18h5"/>',
  archive: '<path d="M21 8v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8"/><path d="M3 4h18v4H3z"/><path d="M10 12h4"/>',
  text: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h6"/>',
  doc: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h8"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  download: '<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',
  alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
  key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6M15.5 7.5 18 10l3-3-2.5-2.5"/>',
};

function ic(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.file}</svg>`;
}

const $ = (selector, root = document) => root.querySelector(selector);

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatBytes(bytes) {
  const value = Number(bytes || 0);
  if (!Number.isFinite(value) || value <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const exponent = Math.min(Math.floor(Math.log(value) / Math.log(1024)), units.length - 1);
  const amount = value / 1024 ** exponent;
  const digits = exponent === 0 || amount >= 100 ? 0 : amount >= 10 ? 1 : 2;
  return `${new Intl.NumberFormat(getLanguage(), { maximumFractionDigits: digits }).format(amount)} ${units[exponent]}`;
}

function formatDate(iso, includeTime = false) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  const options = { day: '2-digit', month: 'short', year: 'numeric' };
  if (includeTime) {
    options.hour = '2-digit';
    options.minute = '2-digit';
  }
  return new Intl.DateTimeFormat(getLanguage(), options).format(date);
}

const PREVIEWABLE_IMAGE_EXTS = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'avif']);
const TEXT_LIKE_EXTS = new Set([
  'txt', 'md', 'markdown', 'csv', 'tsv', 'json', 'jsonl', 'xml', 'yaml', 'yml', 'toml',
  'ini', 'cfg', 'conf', 'log', 'html', 'htm', 'css', 'scss', 'js', 'mjs', 'cjs', 'jsx',
  'ts', 'tsx', 'py', 'rb', 'go', 'rs', 'java', 'kt', 'c', 'h', 'cc', 'cpp', 'hpp', 'cs',
  'php', 'sh', 'bash', 'zsh', 'ps1', 'sql', 'vue', 'svelte', 'lock', 'env', 'diff', 'patch',
  'svg',
]);

function kindIcon(file) {
  if (file.isProtected || file.kind === 'protected') return 'lock';
  switch (file.kind) {
    case 'image':
      return 'image';
    case 'video':
      return 'video';
    case 'audio':
      return 'audio';
    case 'pdf':
      return 'pdf';
    case 'archive':
      return 'archive';
    case 'text':
      return 'text';
    case 'doc':
      return 'doc';
    default:
      return 'file';
  }
}

const token = decodeURIComponent(location.pathname.split('/').pop() || '');
const content = () => $('#share-content');

function shareUrl(suffix = '') {
  return `/api/public/share/${encodeURIComponent(token)}${suffix}`;
}

async function publicJson(path, options = {}) {
  const response = await fetch(path, { credentials: 'same-origin', ...options });
  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }
  if (!response.ok) {
    const error = new Error(payload?.error || t('share.loadError'));
    error.code = payload?.code || 'SHARE_LOAD_ERROR';
    error.status = response.status;
    throw error;
  }
  return payload;
}

function errorMessage(error) {
  const keys = {
    SHARE_EXPIRED: 'share.expiredError',
    SHARE_REVOKED: 'share.revokedError',
    SHARE_NOT_FOUND: 'share.notFoundError',
    SHARE_FILE_UNAVAILABLE: 'share.unavailableError',
    SHARE_RATE_LIMITED: 'share.rateLimitedError',
    SHARE_PASSWORD_INVALID: 'share.wrongPassword',
    TELEGRAM_NOT_CONNECTED: 'share.loadError',
    TELEGRAM_UNREACHABLE: 'share.loadError',
    TELEGRAM_TIMEOUT: 'share.loadError',
  };
  const key = keys[error?.code];
  return key ? t(key) : error?.message || t('share.loadError');
}

function renderError(error) {
  content().innerHTML = `
    <div class="share-error">
      <span class="empty-icon">${ic('alert')}</span>
      <h1 class="auth-title">${escapeHtml(t('share.errorTitle'))}</h1>
      <p class="auth-subtitle">${escapeHtml(errorMessage(error))}</p>
    </div>
  `;
}

function renderPasswordPrompt(metadata) {
  content().innerHTML = `
    <div class="share-lock-head">
      <span class="empty-icon">${ic('lock')}</span>
      <h1 class="auth-title">${escapeHtml(t('share.passwordPromptTitle'))}</h1>
      <p class="auth-subtitle">${escapeHtml(t('share.passwordPromptBody'))}</p>
    </div>
    <form id="share-unlock-form" class="form-stack" novalidate>
      <div class="form-field">
        <label for="share-password-input">${escapeHtml(t('share.passwordField'))}</label>
        <input id="share-password-input" class="input" type="password" autocomplete="off" placeholder="${escapeHtml(t('share.passwordField'))}" />
      </div>
      <div id="share-error" class="form-error hidden"></div>
      <button class="primary-btn btn-block" type="submit" id="share-unlock-submit">${ic('key')} ${escapeHtml(t('share.unlock'))}</button>
    </form>
  `;
  const input = $('#share-password-input');
  input?.focus();
  $('#share-unlock-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const errorBox = $('#share-error');
    errorBox.classList.add('hidden');
    errorBox.innerHTML = '';
    const password = $('#share-password-input').value;
    if (!password) {
      errorBox.classList.remove('hidden');
      errorBox.innerHTML = `${ic('alert')}<span>${escapeHtml(t('share.wrongPassword'))}</span>`;
      return;
    }
    const button = $('#share-unlock-submit');
    button.disabled = true;
    button.innerHTML = `<span class="spinner"></span> ${escapeHtml(t('share.unlocking'))}`;
    try {
      const data = await publicJson(shareUrl('/unlock'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      renderFile(data);
    } catch (error) {
      errorBox.classList.remove('hidden');
      errorBox.innerHTML = `${ic('alert')}<span>${escapeHtml(errorMessage(error))}</span>`;
      button.disabled = false;
      button.innerHTML = `${ic('key')} ${escapeHtml(t('share.unlock'))}`;
    }
  });
}

function renderFallback(file, title, description) {
  return `
    <div class="share-preview-fallback">
      <span class="file-glyph kind-${escapeHtml(file.kind || 'file')}">${ic(kindIcon(file))}</span>
      <h2>${escapeHtml(title)}</h2>
      <p>${escapeHtml(description)}</p>
    </div>
  `;
}

function renderFile(file) {
  document.title = `${file.name} · Telegram Drive Web`;
  const ext = String(file.ext || '').toLowerCase();
  const mime = String(file.mimeType || '').toLowerCase();
  const locked = file.isProtected || file.kind === 'protected';
  const rawUrl = shareUrl('/raw');
  const downloadUrl = shareUrl('/download');
  let preview;

  if (locked) {
    preview = renderFallback(file, t('preview.lockedTitle'), t('preview.lockedBody'));
  } else if (file.kind === 'image' && PREVIEWABLE_IMAGE_EXTS.has(ext)) {
    preview = `<img class="preview-image share-preview-image" src="${rawUrl}" alt="${escapeHtml(file.name)}" />`;
  } else if (file.kind === 'video') {
    preview = `<video class="preview-video share-preview-video" controls preload="metadata" src="${rawUrl}"></video>`;
  } else if (file.kind === 'audio') {
    preview = `<audio class="preview-audio" controls src="${rawUrl}"></audio>`;
  } else if (file.kind === 'pdf') {
    preview = `<iframe class="preview-pdf share-preview-pdf" src="${rawUrl}" title="${escapeHtml(file.name)}"></iframe>`;
  } else if (
    file.kind === 'text' ||
    mime.startsWith('text/') ||
    mime === 'application/json' ||
    mime === 'application/xml' ||
    TEXT_LIKE_EXTS.has(ext)
  ) {
    if (Number(file.size || 0) > 2 * 1024 * 1024) {
      preview = renderFallback(file, t('preview.tooLargeTitle'), t('preview.tooLargeBody'));
    } else {
      preview = `<pre class="preview-text share-preview-text" id="share-preview-text">${escapeHtml(t('preview.loadingText'))}</pre>`;
    }
  } else {
    preview = renderFallback(file, t('preview.unavailableTitle'), t('preview.unavailableBody'));
  }

  const expiresText = file.expiresAt
    ? ` · ${escapeHtml(t('share.expiresAt', { time: formatDate(file.expiresAt, true) }))}`
    : '';
  content().innerHTML = `
    <div class="share-file-head">
      <span class="file-glyph kind-${escapeHtml(file.kind || 'file')}">${ic(kindIcon(file))}</span>
      <div class="share-file-info">
        <h1 class="auth-title share-file-name">${escapeHtml(file.name)}</h1>
        <p class="auth-subtitle share-file-meta">${escapeHtml(formatBytes(file.size))} · ${escapeHtml(formatDate(file.createdAt))}${expiresText}</p>
      </div>
    </div>
    <div class="share-preview">${preview}</div>
    <div class="share-actions">
      <a class="primary-btn btn-block share-download-btn" href="${downloadUrl}">${ic('download')} ${escapeHtml(t('preview.download'))}</a>
    </div>
  `;

  const textTarget = $('#share-preview-text');
  if (textTarget) {
    fetch(rawUrl, { credentials: 'same-origin' })
      .then(async (response) => {
        if (!response.ok) throw new Error(t('preview.loadFailed'));
        return response.text();
      })
      .then((text) => {
        const target = $('#share-preview-text');
        if (target) target.textContent = text.slice(0, 400_000);
      })
      .catch((error) => {
        const target = $('#share-preview-text');
        if (target) target.textContent = error.message || t('preview.loadFailed');
      });
  }
}

async function loadShare() {
  setLanguage(getLanguage());
  document.documentElement.lang = getLanguage();
  applyStaticTranslations();
  const languageSelect = $('#share-language-select');
  if (languageSelect) {
    languageSelect.innerHTML = languageOptionsHtml(getLanguage());
    languageSelect.value = getLanguage();
    languageSelect.addEventListener('change', () => {
      if (languageSelect.value && languageSelect.value !== getLanguage()) {
        setLanguage(languageSelect.value);
        window.location.reload();
      }
    });
  }
  try {
    const data = await publicJson(shareUrl());
    if (data.requiresPassword) renderPasswordPrompt(data);
    else renderFile(data);
  } catch (error) {
    renderError(error);
  }
}

loadShare();
