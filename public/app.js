import {
  t,
  getLanguage,
  setLanguage,
  applyStaticTranslations,
  languageOptionsHtml,
} from './i18n.js';

const ICONS = {
  brand: '<path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z"/><path d="M8 10h8M8 13.5h5"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4.6a2 2 0 0 1 1.4.6L12.4 7H19a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  home: '<path d="m3 10 9-7 9 7"/><path d="M5 9v11h14V9"/><path d="M9 20v-6h6v6"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 15-5-5L5 20"/>',
  video: '<rect x="3" y="5" width="14" height="14" rx="2"/><path d="m17 10 4-2v8l-4-2z"/>',
  audio: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  pdf: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 15h8M8 18h5"/>',
  archive: '<path d="M21 8v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8"/><path d="M3 4h18v4H3z"/><path d="M10 12h4"/>',
  text: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h6"/>',
  doc: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h8"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
  download: '<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  refresh: '<path d="M21 12a9 9 0 0 1-15.5 6.2M3 12a9 9 0 0 1 15.5-6.2"/><path d="M3 4v5h5M21 20v-5h-5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  select: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="m8 12 3 3 5-6"/>',
  move: '<path d="M12 3v18M3 12h18"/><path d="m9 6 3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  logout: '<path d="M12 2v10M18.4 5.6a9 9 0 1 1-12.8 0"/>',
  disconnect: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  chevronLeft: '<path d="m15 18-6-6 6-6"/>',
  chevronRight: '<path d="m9 18 6-6-6-6"/>',
  minimize: '<path d="M5 12h14"/>',
  arrowUp: '<path d="M12 19V5M5 12l7-7 7 7"/>',
  arrowDown: '<path d="M12 5v14M19 12l-7 7-7-7"/>',
  external: '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6M15.5 7.5 18 10l3-3-2.5-2.5"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.59 13.51 6.83 3.98M15.41 6.51l-6.82 3.98"/>',
  database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
};

function ic(name, extraClass = '') {
  const body = ICONS[name] || ICONS.file;
  return `<svg class="${extraClass}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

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

function formatRelative(iso) {
  if (!iso) return t('relative.never');
  const time = new Date(iso).getTime();
  if (!Number.isFinite(time)) return t('relative.never');
  const seconds = Math.round((Date.now() - time) / 1000);
  if (seconds < 45) return t('relative.justNow');
  if (seconds < 3600) return t('relative.minutesAgo', { count: Math.max(1, Math.round(seconds / 60)) });
  if (seconds < 86400) return t('relative.hoursAgo', { count: Math.round(seconds / 3600) });
  if (seconds < 7 * 86400) return t('relative.daysAgo', { count: Math.round(seconds / 86400) });
  return formatDate(iso);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function folderCount(count) {
  return t('folder.count', { count });
}

function fileCount(count) {
  return t('file.count', { count });
}

function subfolderCount(count) {
  return t('subfolder.count', { count });
}

function saveLocal(key, value) {
  try {
    localStorage.setItem(`tdw_${key}`, String(value));
  } catch {
    // Private browsing may reject storage; in-memory state still works.
  }
}

function loadLocal(key, fallback) {
  try {
    return localStorage.getItem(`tdw_${key}`) ?? fallback;
  } catch {
    return fallback;
  }
}

function loadCollapsedFolders() {
  try {
    const parsed = JSON.parse(loadLocal('collapsed_folders', '[]'));
    return new Set(Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : []);
  } catch {
    return new Set();
  }
}

function saveCollapsedFolders() {
  saveLocal('collapsed_folders', JSON.stringify([...state.collapsedFolders]));
}

class ApiError extends Error {
  constructor(message, code, status) {
    super(message);
    this.name = 'ApiError';
    this.code = code || 'ERROR';
    this.status = status || 0;
  }
}

const OVERVIEW_ID = '__folders__';
const UPLOAD_CHUNK_SIZE = 8 * 1024 * 1024;
const UPLOAD_CHUNK_THRESHOLD = 4 * 1024 * 1024;

const state = {
  auth: null,
  status: null,
  folders: [],
  collapsedFolders: loadCollapsedFolders(),
  sync: null,
  activeFolderId: loadLocal('active_folder', OVERVIEW_ID),
  activeSync: null,
  files: [],
  fileMap: new Map(),
  total: 0,
  page: 1,
  limit: 24,
  totalPages: 1,
  search: '',
  searchScope: loadLocal('search_scope', 'folder') === 'all' ? 'all' : 'folder',
  sort: ['name', 'date', 'size'].includes(loadLocal('sort', 'name')) ? loadLocal('sort', 'name') : 'name',
  order: loadLocal('order', 'asc') === 'desc' ? 'desc' : 'asc',
  folderFilter: ['all', 'files', 'subfolders', 'empty'].includes(loadLocal('folder_filter', 'all'))
    ? loadLocal('folder_filter', 'all')
    : 'all',
  view: loadLocal('view', 'grid') === 'list' ? 'list' : 'grid',
  theme: loadLocal('theme', 'dark') === 'light' ? 'light' : 'dark',
  loading: false,
  loadSeq: 0,
  discoveryRequested: false,
  syncPolling: false,
  toastTimers: new Set(),
  uploadSeq: 0,
  uploadDrawerTimer: null,
  uploadDrawerMinimized: false,
  uploadSummary: null,
  selectionMode: false,
  selectedFiles: new Map(),
  sessionExpired: false,
};

const els = {};

function cacheElements() {
  const ids = [
    'boot-screen', 'auth-screen', 'auth-content', 'drive-shell', 'sidebar', 'sidebar-overlay',
    'sidebar-close-btn', 'menu-btn', 'new-folder-btn', 'folder-nav', 'sidebar-stats', 'account-box',
    'sync-all-btn', 'backup-btn', 'theme-toggle-btn', 'disconnect-telegram-btn', 'logout-btn', 'folder-title',
    'folder-meta', 'demo-badge', 'delete-folder-btn', 'rename-folder-btn', 'move-folder-btn', 'search-input', 'search-scope-btn',
    'sort-select', 'sort-order-btn', 'view-toggle-btn', 'refresh-btn', 'upload-btn',
    'folder-filter-select', 'sync-banner', 'drop-overlay', 'drop-target-label', 'content-area', 'pagination',
    'modal-root', 'upload-drawer', 'toast-root', 'file-input', 'back-to-folders-btn',
    'file-controls', 'folder-breadcrumb', 'new-folder-inline-btn',
    'select-btn', 'selection-bar', 'selection-count', 'select-all-btn', 'select-clear-btn',
    'selection-download-btn', 'upload-mini-btn', 'settings-btn', 'archive-folders-btn', 'language-select', 'auth-language-select',
  ];
  for (const id of ids) {
    els[id.replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = document.getElementById(id);
  }
}

async function api(path, options = {}) {
  const init = { credentials: 'same-origin', ...options };
  if (options.body !== undefined && !(options.body instanceof FormData) && typeof options.body !== 'string') {
    init.headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    init.body = JSON.stringify(options.body);
  }
  const response = await fetch(path, init);
  const type = response.headers.get('content-type') || '';
  let payload = null;
  if (type.includes('application/json')) {
    payload = await response.json().catch(() => null);
  } else {
    payload = await response.text().catch(() => '');
  }
  if (!response.ok) {
    const error = new ApiError(
      payload?.error || (typeof payload === 'string' && payload) || t('api.failed', { status: response.status }),
      payload?.code || 'ERROR',
      response.status,
    );
    if (
      response.status === 401 &&
      !path.startsWith('/api/auth/') &&
      !path.startsWith('/api/telegram/')
    ) {
      handleSessionExpired();
    }
    throw error;
  }
  return payload;
}

function setTheme(theme) {
  state.theme = theme === 'light' ? 'light' : 'dark';
  document.documentElement.dataset.theme = state.theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute(
    'content',
    state.theme === 'light' ? '#eff4fb' : '#0b1120',
  );
  saveLocal('theme', state.theme);
  if (els.themeToggleBtn) {
    els.themeToggleBtn.innerHTML = ic(state.theme === 'light' ? 'moon' : 'sun');
    els.themeToggleBtn.title = t(state.theme === 'light' ? 'header.themeToDark' : 'header.themeToLight');
  }
}

function initLanguage() {
  setLanguage(getLanguage());
  applyStaticTranslations();
  for (const select of [els.authLanguageSelect, els.languageSelect].filter(Boolean)) {
    select.innerHTML = languageOptionsHtml(getLanguage());
    select.value = getLanguage();
    select.addEventListener('change', () => {
      if (select.value && select.value !== getLanguage()) {
        setLanguage(select.value);
        window.location.reload();
      }
    });
  }
}

function showScreen(name) {
  els.bootScreen.classList.toggle('hidden', name !== 'boot');
  els.authScreen.classList.toggle('hidden', name !== 'auth');
  els.driveShell.classList.toggle('hidden', name !== 'drive');
}

function toast(message, type = 'info') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  const iconName = type === 'success' ? 'check' : type === 'error' ? 'alert' : 'info';
  el.innerHTML = `${ic(iconName)}<span>${escapeHtml(message)}</span>`;
  els.toastRoot.appendChild(el);
  const timer = setTimeout(() => {
    el.remove();
    state.toastTimers.delete(timer);
  }, type === 'error' ? 6000 : 4200);
  state.toastTimers.add(timer);
}

function showAuthError(message) {
  const box = $('#auth-error');
  if (!box) return;
  box.classList.remove('hidden');
  box.innerHTML = `${ic('alert')}<span>${escapeHtml(message)}</span>`;
}

function clearAuthError() {
  const box = $('#auth-error');
  if (!box) return;
  box.classList.add('hidden');
  box.innerHTML = '';
}

function handleSessionExpired() {
  if (state.sessionExpired) return;
  state.sessionExpired = true;
  state.status = null;
  state.folders = [];
  state.files = [];
  closeModal();
  hideUploadDrawer();
  showLogin();
}

// ---------------------------------------------------------------------------
// Auth screens
// ---------------------------------------------------------------------------

const TURNSTILE_SCRIPT_URL =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let turnstileWidgetId = null;
let turnstileScriptPromise = null;
let turnstileMountFailed = false;

function turnstileEnabled() {
  return Boolean(state.auth?.turnstile?.enabled && state.auth?.turnstile?.siteKey);
}

function turnstileMarkup(containerId) {
  if (!turnstileEnabled()) return '';
  return `<div class="turnstile-box"><div id="${containerId}"></div></div>`;
}

function resetTurnstile() {
  if (window.turnstile && turnstileWidgetId !== null) {
    try {
      window.turnstile.remove(turnstileWidgetId);
    } catch {
      // Widget DOM may already have been replaced.
    }
  }
  turnstileWidgetId = null;
  turnstileMountFailed = false;
}

function resetTurnstileChallenge() {
  if (window.turnstile && turnstileWidgetId !== null) {
    try {
      window.turnstile.reset(turnstileWidgetId);
    } catch {
      // Ignore reset failures; the next verification will surface any error.
    }
  }
}

async function loadTurnstileScript() {
  if (window.turnstile) return window.turnstile;
  if (!turnstileScriptPromise) {
    turnstileScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = TURNSTILE_SCRIPT_URL;
      script.async = true;
      script.defer = true;
      script.dataset.turnstile = '1';
      script.onload = () => {
        if (window.turnstile) resolve(window.turnstile);
        else reject(new Error('Turnstile API unavailable'));
      };
      script.onerror = () => reject(new Error('Turnstile script failed to load'));
      document.head.appendChild(script);
    });
  }
  try {
    return await turnstileScriptPromise;
  } catch (error) {
    turnstileScriptPromise = null;
    throw error;
  }
}

async function mountTurnstile(containerId) {
  if (!turnstileEnabled()) return;
  const container = document.getElementById(containerId);
  if (!container) return;
  turnstileMountFailed = false;
  try {
    const api = await loadTurnstileScript();
    if (!container.isConnected) return;
    resetTurnstile();
    container.innerHTML = '';
    turnstileWidgetId = api.render(container, {
      sitekey: state.auth.turnstile.siteKey,
      theme: state.theme === 'light' ? 'light' : 'dark',
    });
  } catch {
    if (!container.isConnected) return;
    turnstileMountFailed = true;
    container.innerHTML = `<div class="form-error">${ic('alert')}<span>${escapeHtml(t('captcha.loadFailed'))}</span></div>`;
  }
}

function getTurnstileToken(containerId) {
  if (!turnstileEnabled()) return '';
  const container = document.getElementById(containerId);
  if (!container || turnstileMountFailed) return '';
  if (window.turnstile && turnstileWidgetId !== null) {
    try {
      return window.turnstile.getResponse(turnstileWidgetId) || '';
    } catch {
      return '';
    }
  }
  return '';
}

function authErrorMessage(error) {
  const key = {
    CAPTCHA_REQUIRED: 'captcha.required',
    CAPTCHA_FAILED: 'captcha.failed',
    CAPTCHA_UNAVAILABLE: 'captcha.unavailable',
    INVALID_PASSWORD: 'login.errInvalid',
    RATE_LIMITED: 'login.errRateLimited',
    SETUP_REQUIRED: 'login.errSetupRequired',
    PASSWORD_TOO_SHORT: 'setup.errShort',
    PASSWORD_TOO_LONG: 'setup.errLong',
    ALREADY_CONFIGURED: 'setup.errAlready',
  }[error?.code];
  if (key) return t(key);
  if (error?.status === 401) return t('login.errInvalid');
  if (error?.status === 429) return t('login.errRateLimited');
  return error?.message || t('api.failed', { status: error?.status || 0 });
}

function showSetup() {
  resetTurnstile();
  showScreen('auth');
  els.authContent.innerHTML = `
    <h1 class="auth-title">${t('setup.title')}</h1>
    <p class="auth-subtitle">
      ${t('setup.subtitle')}
    </p>
    <form id="setup-form" class="form-stack" novalidate>
      <div class="form-field">
        <label for="setup-password">${t('setup.passwordLabel')}</label>
        <input id="setup-password" class="input" type="password" autocomplete="new-password" placeholder="${t('setup.passwordPlaceholder')}" />
      </div>
      <div class="form-field">
        <label for="setup-password-2">${t('setup.repeatLabel')}</label>
        <input id="setup-password-2" class="input" type="password" autocomplete="new-password" placeholder="${t('setup.repeatPlaceholder')}" />
      </div>
      ${turnstileMarkup('setup-turnstile')}
      <div id="auth-error" class="form-error hidden"></div>
      <button class="primary-btn btn-block" type="submit" id="setup-submit">${ic('key')} ${t('setup.submit')}</button>
    </form>
    <div class="auth-divider"></div>
    <button class="secondary-btn btn-block" type="button" id="setup-restore-btn">${ic('database')} ${t('backup.importButton')}</button>
    <input id="setup-backup-input" type="file" accept=".tdbackup" hidden />
    <p class="hint">${t('backup.restoreHint')}</p>
  `;
  const setupBackupInput = $('#setup-backup-input');
  $('#setup-restore-btn')?.addEventListener('click', () => setupBackupInput?.click());
  setupBackupInput?.addEventListener('change', () => {
    const file = setupBackupInput.files?.[0];
    setupBackupInput.value = '';
    if (file) requestBackupImport(file);
  });
  const form = $('#setup-form');
  const first = $('#setup-password');
  first?.focus();
  mountTurnstile('setup-turnstile');
  form?.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearAuthError();
    const password = $('#setup-password').value;
    const confirm = $('#setup-password-2').value;
    if (password.length < 8) {
      showAuthError(t('setup.errShort'));
      return;
    }
    if (password !== confirm) {
      showAuthError(t('setup.errMismatch'));
      return;
    }
    const turnstileToken = getTurnstileToken('setup-turnstile');
    if (turnstileEnabled() && !turnstileToken) {
      showAuthError(t(turnstileMountFailed ? 'captcha.loadFailed' : 'captcha.required'));
      return;
    }
    const button = $('#setup-submit');
    button.disabled = true;
    button.innerHTML = `<span class="spinner"></span> ${t('setup.submitting')}`;
    try {
      await api('/api/auth/setup', {
        method: 'POST',
        body: { password, ...(turnstileToken ? { turnstileToken } : {}) },
      });
      await bootDrive();
    } catch (error) {
      showAuthError(authErrorMessage(error));
      resetTurnstileChallenge();
      button.disabled = false;
      button.innerHTML = `${ic('key')} ${t('setup.submit')}`;
    }
  });
}

function showLogin() {
  resetTurnstile();
  showScreen('auth');
  state.sessionExpired = false;
  els.authContent.innerHTML = `
    <h1 class="auth-title">${t('login.title')}</h1>
    <p class="auth-subtitle">
      ${t('login.subtitle')}
    </p>
    <form id="login-form" class="form-stack" novalidate>
      <div class="form-field">
        <label for="login-password">${t('login.passwordLabel')}</label>
        <input id="login-password" class="input" type="password" autocomplete="current-password" placeholder="${t('login.passwordPlaceholder')}" />
      </div>
      ${turnstileMarkup('login-turnstile')}
      <div id="auth-error" class="form-error hidden"></div>
      <button class="primary-btn btn-block" type="submit" id="login-submit">${ic('key')} ${t('login.submit')}</button>
    </form>
  `;
  $('#login-password')?.focus();
  mountTurnstile('login-turnstile');
  $('#login-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearAuthError();
    const password = $('#login-password').value;
    if (!password) {
      showAuthError(t('login.errEmpty'));
      return;
    }
    const turnstileToken = getTurnstileToken('login-turnstile');
    if (turnstileEnabled() && !turnstileToken) {
      showAuthError(t(turnstileMountFailed ? 'captcha.loadFailed' : 'captcha.required'));
      return;
    }
    const button = $('#login-submit');
    button.disabled = true;
    button.innerHTML = `<span class="spinner"></span> ${t('login.checking')}`;
    try {
      await api('/api/auth/login', {
        method: 'POST',
        body: { password, ...(turnstileToken ? { turnstileToken } : {}) },
      });
      await bootDrive();
    } catch (error) {
      showAuthError(authErrorMessage(error));
      resetTurnstileChallenge();
      button.disabled = false;
      button.innerHTML = `${ic('key')} ${t('login.submit')}`;
    }
  });
}

function showTelegramConnecting() {
  resetTurnstile();
  showScreen('auth');
  els.authContent.innerHTML = `
    <h1 class="auth-title">${t('connect.connectingTitle')}</h1>
    <p class="auth-subtitle">${t('connect.connectingSubtitle')}</p>
    <div class="loading-inline"><span class="spinner large"></span><span>${t('connect.connectingWait')}</span></div>
    <div class="auth-banner">
      ${ic('info')}
      <span>${t('connect.connectingHint')}</span>
    </div>
  `;
}

async function pollTelegramInitialization() {
  while (true) {
    await sleep(1000);
    try {
      const status = await api('/api/status');
      state.status = status;
      if (!status.telegram?.initializing) {
        if (status.telegram?.authorized) {
          await enterDrive();
        } else {
          showTelegramConnect(status.telegram);
        }
        return;
      }
    } catch (error) {
      if (error.status === 401) return;
    }
  }
}

function showTelegramConnect(telegram) {
  resetTurnstile();
  showScreen('auth');
  const stage = telegram?.stage || 'credentials';
  const errorText = telegram?.error;
  const steps = `
    <div class="auth-steps" aria-hidden="true">
      <span class="auth-step ${stage === 'code' ? 'active' : ''}"></span>
      <span class="auth-step ${stage === 'password' ? 'active' : ''}"></span>
      <span class="auth-step"></span>
    </div>
  `;

  if (stage === 'code') {
    const delivery = escapeHtml(telegram.delivery || 'Telegram');
    const phone = telegram.phone ? ` (${escapeHtml(telegram.phone)})` : '';
    els.authContent.innerHTML = `
      <h1 class="auth-title">${t('connect.codeTitle')}</h1>
      <p class="auth-subtitle">
        ${t('connect.codeSubtitle', { delivery, phone })}
      </p>
      ${steps}
      <form id="tg-code-form" class="form-stack" novalidate>
        <div class="form-field">
          <label for="tg-code">${t('connect.codeLabel')}</label>
          <input id="tg-code" class="input input-mono" inputmode="numeric" autocomplete="one-time-code" maxlength="8" placeholder="12345" />
        </div>
        <div id="auth-error" class="form-error hidden"></div>
        <button class="primary-btn btn-block" type="submit" id="tg-code-submit">${ic('check')} ${t('connect.verify')}</button>
      </form>
      <div class="auth-actions">
        <button class="secondary-btn" type="button" id="tg-restart">${ic('refresh')} ${t('connect.restartCode')}</button>
      </div>
    `;
    const input = $('#tg-code');
    input?.focus();
    $('#tg-code-form')?.addEventListener('submit', async (event) => {
      event.preventDefault();
      clearAuthError();
      const code = $('#tg-code').value.trim();
      if (!/^\d{4,8}$/.test(code)) {
        showAuthError(t('connect.errCode'));
        return;
      }
      const button = $('#tg-code-submit');
      button.disabled = true;
      button.innerHTML = `<span class="spinner"></span> ${t('connect.verifying')}`;
      try {
        const result = await api('/api/telegram/submit-code', { method: 'POST', body: { code } });
        if (result.next === 'password') {
          showTelegramConnect({ ...telegram, stage: 'password', passwordHint: result.hint || null, error: null });
        } else {
          await finishTelegramConnect();
        }
      } catch (error) {
        showAuthError(error.message);
        button.disabled = false;
        button.innerHTML = `${ic('check')} ${t('connect.verify')}`;
      }
    });
    $('#tg-restart')?.addEventListener('click', () => {
      showTelegramConnect({ ...telegram, stage: 'credentials', error: null });
    });
    return;
  }

  if (stage === 'password') {
    els.authContent.innerHTML = `
      <h1 class="auth-title">${t('connect.passwordTitle')}</h1>
      <p class="auth-subtitle">
        ${t('connect.passwordSubtitle')}
        ${telegram.passwordHint ? `<br /><span class="hint">${t('connect.passwordHint', { hint: escapeHtml(telegram.passwordHint) })}</span>` : ''}
      </p>
      ${steps}
      <form id="tg-password-form" class="form-stack" novalidate>
        <div class="form-field">
          <label for="tg-password">${t('connect.passwordLabel')}</label>
          <input id="tg-password" class="input" type="password" autocomplete="current-password" placeholder="${t('connect.passwordPlaceholder')}" />
        </div>
        <div id="auth-error" class="form-error hidden"></div>
        <button class="primary-btn btn-block" type="submit" id="tg-password-submit">${ic('check')} ${t('connect.passwordSubmit')}</button>
      </form>
      <div class="auth-actions">
        <button class="secondary-btn" type="button" id="tg-restart">${ic('refresh')} ${t('connect.passwordRestart')}</button>
      </div>
    `;
    $('#tg-password')?.focus();
    $('#tg-password-form')?.addEventListener('submit', async (event) => {
      event.preventDefault();
      clearAuthError();
      const password = $('#tg-password').value;
      if (!password) {
        showAuthError(t('connect.errPassword'));
        return;
      }
      const button = $('#tg-password-submit');
      button.disabled = true;
      button.innerHTML = `<span class="spinner"></span> ${t('login.checking')}`;
      try {
        await api('/api/telegram/submit-password', { method: 'POST', body: { password } });
        await finishTelegramConnect();
      } catch (error) {
        showAuthError(error.message);
        button.disabled = false;
        button.innerHTML = `${ic('check')} ${t('connect.passwordSubmit')}`;
      }
    });
    $('#tg-restart')?.addEventListener('click', () => {
      showTelegramConnect({ ...telegram, stage: 'credentials', error: null });
    });
    return;
  }

  const transport = escapeHtml(telegram.transport || 'tcp');
  const proxy = telegram.proxyConfigured ? t('connect.proxyActive') : '';
  els.authContent.innerHTML = `
    <h1 class="auth-title">${t('connect.title')}</h1>
    <p class="auth-subtitle">
      ${t('connect.subtitle')}
    </p>
    ${steps}
    ${errorText && telegram?.hasCredentials ? `
      <div class="auth-banner">
        ${ic('alert')}
        <span><strong>${t('connect.restoreFailed')}</strong> ${escapeHtml(errorText)}
        <button class="mini-btn" type="button" id="tg-reconnect" style="margin-inline-start:6px">${ic('refresh')} ${t('connect.retry')}</button></span>
      </div>
    ` : ''}
    <div class="auth-banner">
      ${ic('info')}
      <span>${t('connect.apiInfoPrefix')}
        <a href="https://my.telegram.org" target="_blank" rel="noopener noreferrer">my.telegram.org</a>
        → <strong>API development tools</strong>. ${t('connect.apiInfoSuffix')}</span>
    </div>
    <form id="tg-credentials-form" class="form-stack" novalidate>
      <div class="form-field">
        <label for="tg-api-id">API ID</label>
        <input id="tg-api-id" class="input" inputmode="numeric" autocomplete="off" placeholder="1234567" />
      </div>
      <div class="form-field">
        <label for="tg-api-hash">API Hash</label>
        <input id="tg-api-hash" class="input input-mono" autocomplete="off" spellcheck="false" placeholder="${t('connect.apiHashPlaceholder')}" />
      </div>
      <div class="form-field">
        <label for="tg-phone">${t('connect.phoneLabel')}</label>
        <input id="tg-phone" class="input" type="tel" autocomplete="tel" placeholder="+628123456789" />
        <span class="hint">${t('connect.phoneHint')}</span>
      </div>
      <div id="auth-error" class="form-error hidden"></div>
      <button class="primary-btn btn-block" type="submit" id="tg-send-submit">${ic('upload')} ${t('connect.sendCode')}</button>
    </form>
    <p class="auth-footnote">
      ${t('connect.currentConnection', { transport, proxy })}
      ${t('connect.networkHint')}
    </p>
  `;
  $('#tg-api-id')?.focus();
  $('#tg-reconnect')?.addEventListener('click', async () => {
    clearAuthError();
    const button = $('#tg-reconnect');
    button.disabled = true;
    try {
      const result = await api('/api/telegram/reconnect', { method: 'POST' });
      state.status = result.status;
      if (result.telegram?.authorized) await enterDrive();
      else showTelegramConnect(result.telegram);
    } catch (error) {
      showAuthError(error.message);
      button.disabled = false;
    }
  });
  $('#tg-credentials-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearAuthError();
    const apiId = $('#tg-api-id').value.trim();
    const apiHash = $('#tg-api-hash').value.trim();
    const phone = $('#tg-phone').value.trim();
    if (!apiId || !apiHash || !phone) {
      showAuthError(t('connect.errMissing'));
      return;
    }
    const button = $('#tg-send-submit');
    button.disabled = true;
    button.innerHTML = `<span class="spinner"></span> ${t('connect.sending')}`;
    try {
      const result = await api('/api/telegram/send-code', {
        method: 'POST',
        body: { apiId, apiHash, phone },
      });
      showTelegramConnect({
        ...telegram,
        stage: 'code',
        delivery: result.delivery,
        phone: result.phone,
        error: null,
      });
    } catch (error) {
      showAuthError(error.message);
      button.disabled = false;
      button.innerHTML = `${ic('upload')} ${t('connect.sendCode')}`;
    }
  });
}

async function bootDrive() {
  try {
    const status = await api('/api/status');
    state.status = status;
    if (status.telegram?.initializing) {
      showTelegramConnecting();
      await pollTelegramInitialization();
      return;
    }
    if (!status.telegram?.authorized) {
      showTelegramConnect(status.telegram);
      return;
    }
    await enterDrive();
  } catch (error) {
    if (error.status === 401) {
      showLogin();
      return;
    }
    showScreen('auth');
    els.authContent.innerHTML = `
      <h1 class="auth-title">${t('boot.errorTitle')}</h1>
      <p class="auth-subtitle">${escapeHtml(error.message || t('boot.errorDefault'))}</p>
      <button class="primary-btn btn-block" type="button" id="retry-boot">${ic('refresh')} ${t('boot.retry')}</button>
    `;
    $('#retry-boot')?.addEventListener('click', () => window.location.reload());
  }
}

async function finishTelegramConnect() {
  toast(t('toast.telegramConnected'), 'success');
  state.discoveryRequested = false;
  await enterDrive();
}

// ---------------------------------------------------------------------------
// Drive shell
// ---------------------------------------------------------------------------

async function enterDrive() {
  showScreen('drive');
  updateAccountBox();
  await discoverFoldersOnce();
  await refreshFolders();
  await loadFiles();
  updateSyncUI();
  startPollingIfNeeded();
}

async function discoverFoldersOnce() {
  if (state.discoveryRequested) return;
  state.discoveryRequested = true;
  if (!state.status?.telegram?.authorized) return;
  showSyncBanner(t('sync.scanning'), 'sync');
  try {
    await api('/api/folders/discover', { method: 'POST' });
  } catch (error) {
    if (error.status === 401) return;
    if (error.code !== 'TELEGRAM_NOT_CONNECTED') {
      toast(t('toast.scanFailed', { error: error.message }), 'error');
    }
    hideSyncBanner();
    return;
  }
  hideSyncBanner();
}

function activeFolder() {
  if (state.activeFolderId === OVERVIEW_ID) return null;
  return state.folders.find((folder) => folder.id === state.activeFolderId) || null;
}

function parentFolderOf(folder) {
  if (!folder?.parentId || folder.parentId === OVERVIEW_ID) return null;
  return state.folders.find((item) => item.id === folder.parentId) || null;
}

function folderAncestors(folder) {
  const path = [];
  const seen = new Set();
  let current = folder;
  while (current && !seen.has(current.id)) {
    path.unshift(current);
    seen.add(current.id);
    current = parentFolderOf(current);
  }
  return path;
}

function folderPathLabel(folder) {
  return folderAncestors(folder)
    .map((item) => item.name)
    .join(' / ');
}

function directSubfolders(folderId) {
  if (!folderId || folderId === OVERVIEW_ID) return [];
  return state.folders.filter((folder) => folder.parentId === folderId);
}

function topLevelFolders(folders = state.folders) {
  const known = new Set(folders.map((folder) => folder.id));
  return folders.filter((folder) => !folder.parentId || !known.has(folder.parentId));
}

function folderDirectStats() {
  const folders = state.folders;
  const known = new Set(folders.map((folder) => folder.id));
  const childCounts = new Map();
  for (const folder of folders) {
    if (!folder.parentId || !known.has(folder.parentId)) continue;
    childCounts.set(folder.parentId, (childCounts.get(folder.parentId) || 0) + 1);
  }
  const stats = new Map();
  for (const folder of folders) {
    const files = Number(folder.fileCount || 0);
    const size = Number(folder.totalSize || 0);
    const subfolders = childCounts.get(folder.id) || 0;
    stats.set(folder.id, { files, size, subfolders, items: files + subfolders });
  }
  return stats;
}

function overviewFolderStats() {
  const folders = state.folders;
  const known = new Set(folders.map((folder) => folder.id));
  const children = new Map();
  for (const folder of folders) {
    if (!folder.parentId || !known.has(folder.parentId)) continue;
    if (!children.has(folder.parentId)) children.set(folder.parentId, []);
    children.get(folder.parentId).push(folder);
  }
  const stats = new Map();
  const compute = (folder, stack) => {
    if (stats.has(folder.id)) return stats.get(folder.id);
    if (stack.has(folder.id)) return { files: 0, size: 0, subfolders: 0, items: 0 };
    stack.add(folder.id);
    let files = Number(folder.fileCount || 0);
    let size = Number(folder.totalSize || 0);
    let subfolders = 0;
    for (const child of children.get(folder.id) || []) {
      if (stack.has(child.id)) continue;
      subfolders += 1;
      const childStats = compute(child, stack);
      files += childStats.files;
      size += childStats.size;
      subfolders += childStats.subfolders;
    }
    stack.delete(folder.id);
    const result = { files, size, subfolders, items: files + subfolders };
    stats.set(folder.id, result);
    return result;
  };
  for (const folder of folders) compute(folder, new Set());
  return stats;
}

function searchFolderMatches() {
  const term = state.search.trim().toLocaleLowerCase(getLanguage());
  if (!term) return [];
  const overviewMode = state.activeFolderId === OVERVIEW_ID;
  const folder = activeFolder();
  const scopeAll = overviewMode || state.searchScope === 'all';
  const pool = scopeAll ? state.folders : folder ? directSubfolders(folder.id) : [];
  return pool
    .filter((item) =>
      String(item.name || '').toLocaleLowerCase(getLanguage()).includes(term),
    )
    .sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), getLanguage()));
}

function folderTreeOptions(selectedId = '', { includeRoot = true, excludeIds = new Set() } = {}) {
  const folders = state.folders;
  const children = new Map();
  const known = new Set(folders.map((folder) => folder.id));
  for (const folder of folders) {
    const parentKey =
      folder.parentId && known.has(folder.parentId) ? folder.parentId : '__root__';
    if (!children.has(parentKey)) children.set(parentKey, []);
    children.get(parentKey).push(folder);
  }
  const options = includeRoot
    ? [`<option value="" ${!selectedId ? 'selected' : ''}>${escapeHtml(t('newFolder.rootOption'))}</option>`]
    : [];
  const walk = (parentKey, seen) => {
    for (const folder of children.get(parentKey) || []) {
      if (seen.has(folder.id)) continue;
      seen.add(folder.id);
      if (!excludeIds.has(folder.id)) {
        const path = folderPathLabel(folder);
        options.push(
          `<option value="${escapeHtml(folder.id)}" title="${escapeHtml(path)}" ${folder.id === selectedId ? 'selected' : ''}>${escapeHtml(path)}</option>`,
        );
      }
      walk(folder.id, seen);
    }
  };
  walk('__root__', new Set());
  return options.join('');
}

function folderDescendantIds(folderId) {
  const ids = new Set([String(folderId)]);
  const stack = [String(folderId)];
  while (stack.length) {
    const current = stack.pop();
    for (const child of directSubfolders(current)) {
      if (ids.has(child.id)) continue;
      ids.add(child.id);
      stack.push(child.id);
    }
  }
  return ids;
}

function folderHue(folder) {
  if (folder.kind === 'home') return 195;
  let hash = 0;
  for (const char of String(folder.id)) {
    hash = (hash * 31 + char.charCodeAt(0)) % 360;
  }
  const hues = [198, 220, 255, 285, 320, 12, 28, 45, 145, 170];
  return hues[Math.abs(hash) % hues.length];
}

async function refreshFolders() {
  const data = await api('/api/folders');
  state.folders = data.folders || [];
  state.sync = data.sync || state.sync;
  if (
    state.activeFolderId !== OVERVIEW_ID &&
    !state.folders.some((folder) => folder.id === state.activeFolderId)
  ) {
    state.activeFolderId = OVERVIEW_ID;
    saveLocal('active_folder', state.activeFolderId);
  }
  const active = state.folders.find((folder) => folder.id === state.activeFolderId);
  state.activeSync = active?.sync || (state.activeFolderId === OVERVIEW_ID ? null : state.activeSync);
  renderSidebar();
  updateHeader();
  updateSyncUI();
}

function renderSidebar() {
  const folders = state.folders;
  const statsMap = folderDirectStats();
  const totalFiles = folders.reduce((sum, folder) => sum + Number(folder.fileCount || 0), 0);
  const totalSize = folders.reduce((sum, folder) => sum + Number(folder.totalSize || 0), 0);
  const overviewActive = state.activeFolderId === OVERVIEW_ID;
  const overviewSyncing = folders.some((folder) => folder.sync?.syncing);
  const overviewItem = `
    <div class="folder-row" style="padding-inline-start:8px">
      <span class="folder-toggle-spacer" aria-hidden="true"></span>
      <button type="button" class="folder-item overview-item ${overviewActive ? 'active' : ''}" data-folder-id="${OVERVIEW_ID}" title="${escapeHtml(t('overview.title'))}">
        <span class="folder-icon" style="--hue:205">${ic('grid')}</span>
        <span class="folder-text">
          <span class="folder-name">${escapeHtml(t('overview.title'))}</span>
          <span class="folder-sub">${escapeHtml(folderCount(folders.length))} · ${escapeHtml(fileCount(totalFiles))}</span>
        </span>
        ${overviewSyncing
          ? `<span class="spinner folder-sync" aria-label="${escapeHtml(t('sidebar.syncingAria'))}"></span>`
          : `<span class="folder-count">${folders.length}</span>`}
      </button>
    </div>
  `;
  const childrenByParent = new Map();
  const known = new Set(folders.map((folder) => folder.id));
  for (const folder of folders) {
    const parentKey =
      folder.parentId && known.has(folder.parentId) ? folder.parentId : '__root__';
    if (!childrenByParent.has(parentKey)) childrenByParent.set(parentKey, []);
    childrenByParent.get(parentKey).push(folder);
  }
  const renderTree = (parentKey, depth, seen) => {
    const items = childrenByParent.get(parentKey) || [];
    return items
      .map((folder) => {
        if (seen.has(folder.id)) return '';
        seen.add(folder.id);
        const isHome = folder.kind === 'home';
        const active = folder.id === state.activeFolderId;
        const sub = isHome
          ? t('sidebar.homeSub')
          : folder.isPublic && folder.username
            ? `@${folder.username}`
            : t('sidebar.privateChannel');
        const syncing = Boolean(folder.sync?.syncing);
        const error = folder.sync?.state === 'error';
        const nested = depth > 0;
        const stats = statsMap.get(folder.id);
        const itemCount = stats ? stats.items : Number(folder.fileCount || 0);
        const hasChildren = (childrenByParent.get(folder.id) || []).length > 0;
        const collapsed = hasChildren && state.collapsedFolders.has(folder.id);
        const toggleLabel = t(collapsed ? 'sidebar.expandFolder' : 'sidebar.collapseFolder', {
          name: folder.name,
        });
        const toggle = hasChildren
          ? `<button type="button" class="folder-toggle" data-toggle-folder="${escapeHtml(folder.id)}" aria-expanded="${collapsed ? 'false' : 'true'}" aria-label="${escapeHtml(toggleLabel)}" title="${escapeHtml(toggleLabel)}">${ic('chevronRight')}</button>`
          : '<span class="folder-toggle-spacer" aria-hidden="true"></span>';
        return `
          <div class="folder-row" style="padding-inline-start:${8 + depth * 15}px">
            ${toggle}
            <button type="button" class="folder-item ${active ? 'active' : ''} ${nested ? 'is-nested' : ''}" data-folder-id="${escapeHtml(folder.id)}" title="${escapeHtml(folder.name)}">
              <span class="folder-icon" style="--hue:${folderHue(folder)}">${ic(isHome ? 'home' : 'folder')}</span>
              <span class="folder-text">
                <span class="folder-name">${escapeHtml(folder.name)}</span>
                <span class="folder-sub">${escapeHtml(sub)}${error ? escapeHtml(t('sidebar.syncFailedSuffix')) : ''}</span>
              </span>
              ${syncing ? `<span class="spinner folder-sync" aria-label="${escapeHtml(t('sidebar.syncingAria'))}"></span>` : `<span class="folder-count">${itemCount}</span>`}
            </button>
          </div>
        ` + (collapsed ? '' : renderTree(folder.id, depth + 1, seen));
      })
      .join('');
  };

  els.folderNav.innerHTML = overviewItem + renderTree('__root__', 0, new Set());

  els.sidebarStats.innerHTML = `
    <span>${t('sidebar.statsSummary', {
      folders: `<strong>${folders.length}</strong>`,
      files: `<strong>${totalFiles}</strong>`,
    })}</span>
    <span>${escapeHtml(t('sidebar.statsTotal', { size: formatBytes(totalSize) }))}</span>
  `;
  updateAccountBox();
}

function updateAccountBox() {
  const me = state.status?.telegram?.me;
  const demo = Boolean(state.status?.demo);
  if (!me) {
    els.accountBox.innerHTML = '';
    return;
  }
  const fullName = [me.firstName, me.lastName].filter(Boolean).join(' ') || me.username || 'Telegram';
  const initials = fullName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] || '')
    .join('')
    .toUpperCase();
  els.accountBox.innerHTML = `
    <span class="avatar">${escapeHtml(initials || 'T')}</span>
    <span class="account-text">
      <span class="account-name">${escapeHtml(fullName)}</span>
      <span class="account-handle">${demo ? escapeHtml(t('sidebar.demo')) : me.username ? `@${escapeHtml(me.username)}` : escapeHtml(t('sidebar.telegramAccount'))}</span>
    </span>
  `;
  els.demoBadge.classList.toggle('hidden', !demo);
  els.disconnectTelegramBtn.classList.toggle('hidden', demo);
  els.archiveFoldersBtn.classList.toggle('hidden', demo);
}

function updateHeader() {
  const overview = state.activeFolderId === OVERVIEW_ID;
  const folder = activeFolder();
  const hasSearch = Boolean(state.search);
  const searchingAll = hasSearch && (overview || state.searchScope === 'all');
  if (overview) {
    els.folderTitle.textContent = hasSearch ? t('header.searchTitleAll') : t('overview.title');
  } else if (searchingAll) {
    els.folderTitle.textContent = t('header.searchTitleAll');
  } else if (folder) {
    els.folderTitle.textContent = folder.name;
  } else {
    els.folderTitle.textContent = 'Telegram Drive';
  }

  const activeJob = state.activeSync || folder?.sync;
  const totalFiles = state.folders.reduce((sum, item) => sum + Number(item.fileCount || 0), 0);
  const totalSize = state.folders.reduce((sum, item) => sum + Number(item.totalSize || 0), 0);
  const metaParts = [];
  if (hasSearch) {
    const folderMatches = searchFolderMatches().length;
    metaParts.push(
      t('header.searchResults', { count: state.total + folderMatches, query: state.search }),
    );
  } else if (overview) {
    metaParts.push(folderCount(state.folders.length));
    metaParts.push(fileCount(totalFiles));
    metaParts.push(formatBytes(totalSize));
    const syncingFolders = state.folders.filter((item) => item.sync?.syncing).length;
    if (syncingFolders > 0) metaParts.push(t('header.syncingFolders', { count: syncingFolders }));
  } else if (folder) {
    const stats = folderDirectStats().get(folder.id);
    const childCount = directSubfolders(folder.id).length;
    metaParts.push(fileCount(stats?.files ?? Number(folder.fileCount || 0)));
    metaParts.push(formatBytes(stats?.size ?? folder.totalSize));
    if (childCount) metaParts.push(subfolderCount(childCount));
  }
  if (folder && !overview && !hasSearch) {
    if (activeJob?.syncing) metaParts.push(t('header.indexing'));
    else if (folder.lastError) metaParts.push(t('header.syncFailed'));
  }
  els.folderMeta.textContent = metaParts.join(' · ');
  const canManageFolder = !overview && folder && folder.kind !== 'home' && !hasSearch;
  els.deleteFolderBtn.classList.toggle('hidden', !canManageFolder);
  els.renameFolderBtn.classList.toggle('hidden', !canManageFolder);
  els.moveFolderBtn.classList.toggle('hidden', !canManageFolder);
  const parent = parentFolderOf(folder);
  const backLabel = overview ? t('overview.title') : parent?.name || t('overview.title');
  els.backToFoldersBtn.innerHTML = `${ic('chevronLeft')} ${escapeHtml(backLabel)}`;
  els.backToFoldersBtn.classList.toggle('hidden', overview && !hasSearch);

  if (folder) {
    const ancestors = folderAncestors(folder);
    const crumbs = [
      `<span class="breadcrumb-icon" aria-hidden="true">${ic('folder')}</span>`,
      `<button type="button" data-breadcrumb-overview>${escapeHtml(t('overview.title'))}</button>`,
    ];
    ancestors.forEach((item, index) => {
      crumbs.push('<span class="breadcrumb-sep">/</span>');
      if (index === ancestors.length - 1) {
        crumbs.push(`<span class="breadcrumb-current">${escapeHtml(item.name)}</span>`);
      } else {
        crumbs.push(
          `<button type="button" data-breadcrumb-folder="${escapeHtml(item.id)}">${escapeHtml(item.name)}</button>`,
        );
      }
    });
    els.folderBreadcrumb.innerHTML = crumbs.join('');
    els.folderBreadcrumb.classList.remove('hidden');
  } else {
    els.folderBreadcrumb.innerHTML = '';
    els.folderBreadcrumb.classList.add('hidden');
  }

  els.searchScopeBtn.classList.toggle('hidden', overview);
  els.searchScopeBtn.textContent =
    state.searchScope === 'all' ? t('search.scopeAll') : t('search.scopeFolder');
  els.searchScopeBtn.classList.toggle('all', state.searchScope === 'all');
  const showOverviewFilter = overview && !hasSearch;
  els.fileControls.classList.remove('hidden');
  els.folderFilterSelect.classList.toggle('hidden', !showOverviewFilter);
  els.sortSelect.classList.toggle('hidden', showOverviewFilter);
  els.sortOrderBtn.classList.toggle('hidden', showOverviewFilter);
  els.folderFilterSelect.value = state.folderFilter;
  els.uploadBtn.classList.toggle('hidden', overview);
  els.refreshBtn.title = overview ? t('header.syncAllTitle') : t('header.syncFolderTitle');
  els.searchInput.placeholder = overview
    ? t('header.searchAllPlaceholder')
    : t('search.placeholder');
  els.sortSelect.value = state.sort;
  els.sortOrderBtn.innerHTML = ic(state.order === 'asc' ? 'arrowUp' : 'arrowDown');
  els.sortOrderBtn.title = state.order === 'asc' ? t('sort.orderAsc') : t('sort.orderDesc');
  els.viewToggleBtn.innerHTML = ic(state.view === 'grid' ? 'list' : 'grid');
  els.viewToggleBtn.title = state.view === 'grid' ? t('header.viewList') : t('header.viewGrid');
  const showFileSelection = !(overview && !hasSearch);
  els.selectBtn.classList.toggle('hidden', !showFileSelection);
  els.selectBtn.classList.toggle('active', state.selectionMode && showFileSelection);
  els.selectBtn.innerHTML = ic(state.selectionMode ? 'close' : 'select');
  const selectLabel = t(state.selectionMode ? 'select.exit' : 'select.toggle');
  els.selectBtn.title = selectLabel;
  els.selectBtn.setAttribute('aria-label', selectLabel);
  els.selectBtn.setAttribute('aria-pressed', state.selectionMode ? 'true' : 'false');
  els.themeToggleBtn.innerHTML = ic(state.theme === 'light' ? 'moon' : 'sun');
  if (els.searchInput.value !== state.search && document.activeElement !== els.searchInput) {
    els.searchInput.value = state.search;
  }
  updateSelectionUI();
}

function showSyncBanner(text, mode = 'sync') {
  els.syncBanner.classList.remove('hidden', 'error');
  if (mode === 'error') els.syncBanner.classList.add('error');
  els.syncBanner.innerHTML = mode === 'error'
    ? `${ic('alert')}<span class="sync-text">${escapeHtml(text)}</span>`
    : `<span class="spinner"></span><span class="sync-text">${escapeHtml(text)}</span>`;
}

function hideSyncBanner() {
  els.syncBanner.classList.add('hidden');
  els.syncBanner.innerHTML = '';
}

function updateSyncUI() {
  const overviewMode = state.activeFolderId === OVERVIEW_ID;
  const folder = activeFolder();
  const activeJob = folder?.sync || state.activeSync;
  const overview = state.sync;
  const discoverySyncing = overview?.discovery?.state === 'syncing';
  const allSyncing = Boolean(overview?.all?.syncing);
  const anyFolderSyncing = Boolean(overview?.folders?.some((job) => job.syncing));

  if (discoverySyncing) {
    showSyncBanner(t('sync.scanning'), 'sync');
  } else if (allSyncing) {
    const { completed = 0, total = 0 } = overview.all;
    showSyncBanner(t('sync.syncingAll', { completed, total }), 'sync');
  } else if (overviewMode && anyFolderSyncing) {
    const count = state.folders.filter((item) => item.sync?.syncing).length ||
      overview.folders.filter((job) => job.syncing).length;
    showSyncBanner(t('sync.indexingMany', { count }), 'sync');
  } else if (activeJob?.syncing) {
    showSyncBanner(
      t('sync.indexingFolder', { name: folder?.name || t('folder.fallback') }),
      'sync',
    );
  } else if (activeJob?.state === 'error' && activeJob.error) {
    els.syncBanner.classList.remove('hidden');
    els.syncBanner.classList.add('error');
    els.syncBanner.innerHTML = `${ic('alert')}<span class="sync-text">${escapeHtml(t('sync.failed', { error: activeJob.error }))}</span><button class="mini-btn" type="button" data-sync-retry>${escapeHtml(t('sync.retry'))}</button>`;
  } else if (overview?.all?.error) {
    els.syncBanner.classList.remove('hidden');
    els.syncBanner.classList.add('error');
    els.syncBanner.innerHTML = `${ic('alert')}<span class="sync-text">${escapeHtml(t('sync.allFailed', { error: overview.all.error }))}</span><button class="mini-btn" type="button" data-sync-retry>${escapeHtml(t('sync.retry'))}</button>`;
  } else {
    hideSyncBanner();
  }

  const refreshBusy = overviewMode
    ? Boolean(allSyncing || anyFolderSyncing || discoverySyncing)
    : Boolean(activeJob?.syncing);
  els.syncAllBtn.classList.toggle('spinning', allSyncing);
  els.refreshBtn.classList.toggle('spinning', refreshBusy);
  els.refreshBtn.disabled = refreshBusy;
  els.syncAllBtn.disabled = allSyncing || discoverySyncing;
}

async function loadFiles({ silent = false } = {}) {
  const seq = ++state.loadSeq;
  const overviewMode = state.activeFolderId === OVERVIEW_ID;
  const term = state.search.trim();
  state.loading = true;
  if (!silent) renderContent();

  if (overviewMode && !term) {
    try {
      const data = await api('/api/overview');
      if (seq !== state.loadSeq) return;
      state.folders = data.folders || [];
      state.sync = data.sync || state.sync;
      state.files = [];
      state.fileMap = new Map();
      state.total = 0;
      state.page = 1;
      state.totalPages = 1;
      state.loading = false;
      renderSidebar();
      updateHeader();
      renderContent();
      renderPagination();
      updateSyncUI();
      startPollingIfNeeded();
    } catch (error) {
      if (seq !== state.loadSeq) return;
      state.loading = false;
      if (error.status === 401) return;
      renderContentError(error);
      toast(error.message, 'error');
    }
    return;
  }

  const folder = activeFolder();
  if (!folder && !(overviewMode && term)) return;
  try {
    let data;
    if (term && (state.searchScope === 'all' || overviewMode)) {
      const query = new URLSearchParams({
        q: term,
        sort: state.sort,
        order: state.order,
        page: String(state.page),
        limit: String(state.limit),
      });
      data = await api(`/api/search?${query.toString()}`);
    } else {
      const query = new URLSearchParams({
        sort: state.sort,
        order: state.order,
        page: String(state.page),
        limit: String(state.limit),
      });
      if (term) query.set('search', term);
      data = await api(`/api/folders/${encodeURIComponent(folder.id)}/files?${query.toString()}`);
      if (seq !== state.loadSeq) return;
      if (data.folder) {
        const index = state.folders.findIndex((item) => item.id === folder.id);
        if (index >= 0) state.folders[index] = { ...state.folders[index], ...data.folder };
        state.activeSync = data.sync || data.folder?.sync || state.activeSync;
      }
    }
    if (seq !== state.loadSeq) return;
    state.files = data.items || [];
    state.fileMap = new Map(state.files.map((file) => [file.key, file]));
    state.total = Number(data.total || 0);
    state.page = Number(data.page || 1);
    state.totalPages = Number(data.totalPages || 1);
    state.loading = false;
    renderContent();
    renderPagination();
    updateHeader();
    updateSyncUI();
    renderSidebar();
    startPollingIfNeeded();
  } catch (error) {
    if (seq !== state.loadSeq) return;
    state.loading = false;
    state.files = [];
    state.fileMap = new Map();
    if (error.status === 401) return;
    renderContentError(error);
    toast(error.message, 'error');
  }
}

function startPollingIfNeeded() {
  const overview = state.sync;
  const activeSyncing = Boolean(
    state.activeSync?.syncing || activeFolder()?.sync?.syncing,
  );
  const anySyncing = Boolean(
    activeSyncing ||
      overview?.syncing ||
      overview?.discovery?.state === 'syncing' ||
      overview?.all?.syncing ||
      overview?.folders?.some((folder) => folder.syncing) ||
      state.folders.some((folder) => folder.sync?.syncing),
  );
  if (anySyncing && !state.syncPolling) {
    pollSync();
  }
}

async function pollSync() {
  if (state.syncPolling) return;
  state.syncPolling = true;
  let wasActiveSyncing = Boolean(
    state.activeSync?.syncing || activeFolder()?.sync?.syncing,
  );
  try {
    while (true) {
      await sleep(1500);
      if (els.driveShell.classList.contains('hidden')) return;
      let overview;
      try {
        overview = await api('/api/sync');
      } catch (error) {
        if (error.status === 401) return;
        await sleep(2000);
        continue;
      }
      state.sync = overview;
      try {
        const data = await api('/api/folders');
        state.folders = data.folders || state.folders;
        state.sync = data.sync || overview;
        const active = activeFolder();
        if (active?.sync) state.activeSync = active.sync;
        renderSidebar();
        updateHeader();
        if (state.activeFolderId === OVERVIEW_ID) renderContent();
      } catch {
        // Keep polling even if a folder refresh momentarily fails.
      }
      updateSyncUI();
      const activeJob = overview.folders?.find((job) => job.folderId === state.activeFolderId);
      const activeSyncing = Boolean(activeJob?.syncing || activeFolder()?.sync?.syncing);
      const anySyncing = Boolean(
        overview.syncing ||
          overview.discovery?.state === 'syncing' ||
          overview.all?.syncing ||
          overview.folders?.some((job) => job.syncing),
      );
      if (wasActiveSyncing && !activeSyncing) {
        await loadFiles({ silent: true });
      }
      wasActiveSyncing = activeSyncing;
      if (!anySyncing) {
        await loadFiles({ silent: true }).catch(() => {});
        break;
      }
    }
  } finally {
    state.syncPolling = false;
    updateSyncUI();
  }
}

// ---------------------------------------------------------------------------
// File rendering
// ---------------------------------------------------------------------------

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

function fileRawUrl(file) {
  return `/api/files/${encodeURIComponent(file.folderId)}/${encodeURIComponent(file.id)}/raw`;
}

function fileDownloadUrl(file) {
  return `/api/files/${encodeURIComponent(file.folderId)}/${encodeURIComponent(file.id)}/download`;
}

function canShowThumbnail(file) {
  return (
    !file.isProtected &&
    file.kind === 'image' &&
    PREVIEWABLE_IMAGE_EXTS.has(String(file.ext || '').toLowerCase())
  );
}

function renderSkeleton() {
  const cards = Array.from({ length: 8 }, () => `
    <div class="skeleton-card">
      <div class="skeleton-preview"></div>
      <div class="skeleton-lines">
        <div class="skeleton-line"></div>
        <div class="skeleton-line short"></div>
      </div>
    </div>
  `).join('');
  return `<div class="skeleton-grid">${cards}</div>`;
}

function folderSortTimestamp(folder) {
  const value = folder.updatedAt || folder.lastIndexedAt || folder.createdAt;
  const time = value ? new Date(value).getTime() : 0;
  return Number.isFinite(time) ? time : 0;
}

function sortFolderItems(folders, statsMap) {
  const direction = state.order === 'desc' ? -1 : 1;
  const byName = (a, b) =>
    String(a.name || '').localeCompare(String(b.name || ''), getLanguage(), {
      sensitivity: 'base',
      numeric: true,
    });
  return [...folders].sort((a, b) => {
    let diff = 0;
    if (state.sort === 'date') {
      diff = folderSortTimestamp(a) - folderSortTimestamp(b);
    } else if (state.sort === 'size') {
      const sizeA = Number(statsMap.get(a.id)?.size ?? a.totalSize ?? 0);
      const sizeB = Number(statsMap.get(b.id)?.size ?? b.totalSize ?? 0);
      diff = sizeA - sizeB;
    } else {
      diff = byName(a, b);
    }
    if (diff === 0) diff = byName(a, b);
    return diff * direction;
  });
}

function renderFolderCollection(folders, { label, showPath = false } = {}) {
  const statsMap = folderDirectStats();
  const orderedFolders = sortFolderItems(folders, statsMap);
  const cards = orderedFolders
    .map((folder) => {
      const syncing = Boolean(folder.sync?.syncing);
      const stats = statsMap.get(folder.id) || {
        files: Number(folder.fileCount || 0),
        size: Number(folder.totalSize || 0),
        subfolders: 0,
      };
      const metaParts = [];
      if (showPath) {
        const path = folderAncestors(folder)
          .slice(0, -1)
          .map((item) => item.name)
          .join(' / ');
        if (path) metaParts.push(path);
      }
      metaParts.push(fileCount(stats.files));
      metaParts.push(formatBytes(stats.size));
      if (stats.subfolders) metaParts.push(subfolderCount(stats.subfolders));
      return `
        <button type="button" class="subfolder-card" data-open-folder="${escapeHtml(folder.id)}" title="${escapeHtml(folder.name)}">
          <span class="folder-icon" style="--hue:${folderHue(folder)}">${ic(folder.kind === 'home' ? 'home' : 'folder')}</span>
          <span class="subfolder-info">
            <span class="subfolder-name">${escapeHtml(folder.name)}</span>
            <span class="subfolder-meta">${escapeHtml(metaParts.join(' · '))}</span>
          </span>
          ${syncing ? '<span class="spinner"></span>' : ''}
          <span class="folder-open-icon">${ic('chevronRight')}</span>
        </button>
      `;
    })
    .join('');
  const viewClass = state.view === 'list' ? 'subfolder-list' : 'subfolder-grid';
  return `
    <section class="subfolder-section">
      <div class="section-label">${escapeHtml(label)}</div>
      <div class="${viewClass}">${cards}</div>
    </section>
  `;
}

function renderSubfoldersSection(folders) {
  return renderFolderCollection(folders, {
    label: t('subfolders.label', { count: folders.length }),
  });
}

function renderContent() {
  const overviewMode = state.activeFolderId === OVERVIEW_ID;
  const term = state.search.trim();
  if (overviewMode && !term) {
    renderOverviewContent();
    return;
  }
  const folder = activeFolder();
  const searchingAll = Boolean(term && (state.searchScope === 'all' || overviewMode));
  const activeSyncing = Boolean(state.activeSync?.syncing || folder?.sync?.syncing);
  const searching = Boolean(term);
  const childFolders = folder && !searching ? directSubfolders(folder.id) : [];
  const subfoldersHtml = childFolders.length ? renderSubfoldersSection(childFolders) : '';
  const folderMatches = searching ? searchFolderMatches() : [];
  const folderResultsHtml = folderMatches.length && state.page === 1
    ? renderFolderCollection(folderMatches, {
        label: t('search.foldersLabel', { count: folderMatches.length }),
        showPath: searchingAll,
      })
    : '';

  if (state.loading && state.files.length === 0) {
    els.contentArea.innerHTML = `
      ${subfoldersHtml}${folderResultsHtml}
      <div class="loading-inline"><span class="spinner"></span><span>${escapeHtml(activeSyncing ? t('content.loadingIndexing') : t('content.loadingFiles'))}</span></div>
      ${renderSkeleton()}
    `;
    return;
  }

  if (state.loading && state.files.length > 0) {
    // Keep the current list visible while refreshing to avoid flicker.
  }

  if (!state.files.length) {
    if (activeSyncing) {
      els.contentArea.innerHTML = `
        ${subfoldersHtml}
        <div class="loading-inline"><span class="spinner"></span><span>${escapeHtml(t('content.indexingWait', { name: folder?.name || t('folder.fallback') }))}</span></div>
        ${renderSkeleton()}
      `;
      return;
    }
    const activeError = state.activeSync?.error || folder?.sync?.error || folder?.lastError;
    if (activeError && !searching) {
      els.contentArea.innerHTML = `
        ${subfoldersHtml}
        <div class="empty-state">
          <span class="empty-icon" style="color:var(--danger);background:var(--danger-soft);border-color:transparent">${ic('alert')}</span>
          <h2>${escapeHtml(t('content.syncFailedTitle'))}</h2>
          <p>${escapeHtml(activeError)}</p>
          <button class="primary-btn" type="button" data-sync-retry>${ic('refresh')} ${escapeHtml(t('content.retrySync'))}</button>
        </div>
      `;
      return;
    }
    if (searching) {
      const noMatchBody = searchingAll
        ? t('content.noMatchAll', { term })
        : t('content.noMatchFolder', { term, folder: folder?.name || '' });
      if (folderMatches.length) {
        els.contentArea.innerHTML = `
          ${folderResultsHtml}
          <div class="empty-state compact">
            <span class="empty-icon">${ic('search')}</span>
            <h2>${escapeHtml(t('content.noMatchTitle'))}</h2>
            <p>${escapeHtml(noMatchBody)}</p>
          </div>
        `;
      } else {
        els.contentArea.innerHTML = `
          <div class="empty-state">
            <span class="empty-icon">${ic('search')}</span>
            <h2>${escapeHtml(t('content.noMatchTitle'))}</h2>
            <p>${escapeHtml(noMatchBody)}</p>
          </div>
        `;
      }
      return;
    }
    if (childFolders.length) {
      els.contentArea.innerHTML = `
        ${subfoldersHtml}
        <div class="empty-state compact">
          <span class="empty-icon">${ic('file')}</span>
          <h2>${escapeHtml(t('content.noFilesSubfolderTitle'))}</h2>
          <p>${escapeHtml(t('content.noFilesSubfolderBody'))}</p>
          <button class="primary-btn" type="button" data-empty-upload>${ic('upload')} ${escapeHtml(t('content.uploadFile'))}</button>
        </div>
      `;
      return;
    }
    els.contentArea.innerHTML = `
      <div class="empty-state">
        <span class="empty-icon">${ic('folder')}</span>
        <h2>${escapeHtml(t('content.emptyTitle'))}</h2>
        <p>${escapeHtml(t('content.emptyBody', { name: folder?.name || t('folder.fallback') }))}</p>
        <button class="primary-btn" type="button" data-empty-upload>${ic('upload')} ${escapeHtml(t('content.uploadFile'))}</button>
      </div>
    `;
    return;
  }

  if (state.view === 'list') {
    els.contentArea.innerHTML = `${folderResultsHtml}${subfoldersHtml}<div class="files-list ${state.selectionMode ? 'is-selecting' : ''}">${state.files.map(renderListRow).join('')}</div>`;
  } else {
    els.contentArea.innerHTML = `${folderResultsHtml}${subfoldersHtml}<div class="files-grid ${state.selectionMode ? 'is-selecting' : ''}">${state.files.map(renderCard).join('')}</div>`;
  }
}

function overviewViewClass() {
  return state.view === 'list'
    ? 'folder-overview-list subfolder-list'
    : 'folder-overview-grid subfolder-grid';
}

function renderOverviewContent() {
  const folders = state.folders;
  const topFolders = topLevelFolders(folders);
  if (state.loading && !folders.length) {
    const skeletons = Array.from({ length: 3 }, () => `
      <div class="skeleton-folder-card">
        <div class="skeleton-folder-head">
          <div class="skeleton-line" style="width:42px;height:42px;border-radius:12px"></div>
          <div class="skeleton-lines" style="flex:1;padding:0">
            <div class="skeleton-line" style="width:34%"></div>
            <div class="skeleton-line short" style="width:22%"></div>
          </div>
        </div>
      </div>
    `).join('');
    els.contentArea.innerHTML = `
      <div class="loading-inline"><span class="spinner"></span><span>${escapeHtml(t('content.loadingFolders'))}</span></div>
      <div class="${overviewViewClass()}">${skeletons}</div>
    `;
    return;
  }
  if (!topFolders.length) {
    els.contentArea.innerHTML = `
      <div class="empty-state">
        <span class="empty-icon">${ic('folder')}</span>
        <h2>${escapeHtml(t('content.noFoldersTitle'))}</h2>
        <p>${escapeHtml(t('content.noFoldersBody'))}</p>
        <button class="primary-btn" type="button" data-empty-new-folder>${ic('plus')} ${escapeHtml(t('content.createFolder'))}</button>
      </div>
    `;
    return;
  }
  const statsMap = overviewFolderStats();
  const visibleFolders = topFolders.filter((folder) => {
    const stats = statsMap.get(folder.id) || { files: 0, subfolders: 0, items: 0 };
    if (state.folderFilter === 'files') return stats.files > 0;
    if (state.folderFilter === 'subfolders') return stats.subfolders > 0;
    if (state.folderFilter === 'empty') return stats.items === 0;
    return true;
  });
  if (!visibleFolders.length) {
    els.contentArea.innerHTML = `
      <div class="empty-state">
        <span class="empty-icon">${ic('search')}</span>
        <h2>${escapeHtml(t('content.noFilterFoldersTitle'))}</h2>
        <p>${escapeHtml(t('content.noFilterFoldersBody'))}</p>
        <button class="primary-btn" type="button" data-reset-folder-filter>${ic('refresh')} ${escapeHtml(t('filter.reset'))}</button>
      </div>
    `;
    return;
  }
  els.contentArea.innerHTML = `<div class="${overviewViewClass()}">${visibleFolders
    .map((folder) => renderFolderCard(folder, statsMap.get(folder.id)))
    .join('')}</div>`;
}

function renderFolderCard(folder, stats) {
  const isHome = folder.kind === 'home';
  const syncing = Boolean(folder.sync?.syncing);
  const error = !syncing ? folder.sync?.error || folder.lastError : null;
  const fileTotal = stats?.files ?? Number(folder.fileCount || 0);
  const sizeTotal = stats?.size ?? Number(folder.totalSize || 0);
  const subfolderTotal = stats?.subfolders ?? 0;
  const metaParts = [fileCount(fileTotal), formatBytes(sizeTotal)];
  if (subfolderTotal > 0) metaParts.push(subfolderCount(subfolderTotal));
  const errorBody = error
    ? `<div class="folder-card-error">${ic('alert')}<span>${escapeHtml(error)}</span><button class="mini-btn" type="button" data-overview-sync="${escapeHtml(folder.id)}">${ic('refresh')} ${escapeHtml(t('sync.retry'))}</button></div>`
    : '';
  return `
    <div class="folder-overview-entry">
      <button type="button" class="subfolder-card" data-open-folder="${escapeHtml(folder.id)}" title="${escapeHtml(folder.name)}">
        <span class="folder-icon" style="--hue:${folderHue(folder)}">${ic(isHome ? 'home' : 'folder')}</span>
        <span class="subfolder-info">
          <span class="subfolder-name folder-name-with-badge"><span class="folder-card-name-text">${escapeHtml(folder.name)}</span>${isHome ? '<span class="folder-badge">HOME</span>' : ''}</span>
          <span class="subfolder-meta">${escapeHtml(metaParts.join(' · '))}</span>
        </span>
        ${syncing ? `<span class="spinner" aria-label="${escapeHtml(t('sidebar.syncingAria'))}"></span>` : ''}
        <span class="folder-open-icon">${ic('chevronRight')}</span>
      </button>
      ${errorBody}
    </div>
  `;
}

function folderTag(file) {
  const showFolder =
    state.activeFolderId === OVERVIEW_ID || (state.search && state.searchScope === 'all');
  if (!(showFolder && file.folderName)) return '';
  return `<span class="file-folder-tag">${ic('folder')} ${escapeHtml(file.folderName)}</span>`;
}

function fileSelectionControl(file, { row = false } = {}) {
  if (!state.selectionMode) return '';
  const selected = state.selectedFiles.has(file.key);
  const label = escapeHtml(t('select.aria', { name: file.name }));
  return `<label class="file-select-box ${row ? 'row-select-box' : ''} ${selected ? 'is-checked' : ''}" title="${label}"><input type="checkbox" data-select-file="${escapeHtml(file.key)}" ${selected ? 'checked' : ''} aria-label="${label}" /><span class="file-select-visual">${ic('check')}</span></label>`;
}

function renderCard(file) {
  const icon = kindIcon(file);
  const badge = file.ext || (file.isProtected ? 'ENCRYPTED' : file.kind || 'file');
  const thumb = canShowThumbnail(file)
    ? `<img src="${fileRawUrl(file)}" alt="" loading="lazy" decoding="async" />`
    : '';
  const safeName = escapeHtml(file.name);
  const selected = state.selectedFiles.has(file.key);
  return `
    <article class="file-card ${selected ? 'is-selected' : ''}" data-file-key="${escapeHtml(file.key)}" tabindex="0" aria-label="${escapeHtml(t('content.previewAria', { name: file.name }))}">
      ${fileSelectionControl(file)}
      <div class="file-preview kind-${escapeHtml(file.kind || 'file')}">
        <span class="file-glyph">${ic(icon)}</span>
        ${thumb}
        <span class="file-ext-badge">${escapeHtml(String(badge).slice(0, 10).toUpperCase())}</span>
        ${file.isProtected ? `<span class="protected-badge" title="${escapeHtml(t('content.protectedTitle'))}">${ic('lock')}</span>` : ''}
      </div>
      <div class="file-info">
        <div class="file-name" title="${safeName}">${safeName}</div>
        <div class="file-sub">${formatBytes(file.size)} <span>·</span> ${formatDate(file.createdAt)}</div>
        ${folderTag(file)}
      </div>
      <div class="card-actions">
        <button class="icon-chip" type="button" data-action="share" title="${escapeHtml(t('action.share'))}" aria-label="${escapeHtml(t('action.share'))} ${safeName}">${ic('share')}</button>
        <button class="icon-chip" type="button" data-action="download" title="${escapeHtml(t('action.download'))}" aria-label="${escapeHtml(t('action.download'))} ${safeName}">${ic('download')}</button>
        <button class="icon-chip" type="button" data-action="move" title="${escapeHtml(t('action.move'))}" aria-label="${escapeHtml(t('action.move'))} ${safeName}">${ic('move')}</button>
        <button class="icon-chip" type="button" data-action="rename" title="${escapeHtml(t('action.rename'))}" aria-label="${escapeHtml(t('action.rename'))} ${safeName}">${ic('edit')}</button>
        <button class="icon-chip danger" type="button" data-action="delete" title="${escapeHtml(t('action.delete'))}" aria-label="${escapeHtml(t('action.delete'))} ${safeName}">${ic('trash')}</button>
      </div>
    </article>
  `;
}

function renderListRow(file) {
  const icon = kindIcon(file);
  const safeName = escapeHtml(file.name);
  const selected = state.selectedFiles.has(file.key);
  return `
    <div class="file-row ${selected ? 'is-selected' : ''}" data-file-key="${escapeHtml(file.key)}" tabindex="0" aria-label="${escapeHtml(t('content.previewAria', { name: file.name }))}">
      ${fileSelectionControl(file, { row: true })}
      <div class="row-icon kind-${escapeHtml(file.kind || 'file')}">${ic(icon)}</div>
      <div class="row-main">
        <div class="row-name" title="${safeName}">${safeName}</div>
        <div class="row-meta">
          <span class="row-size-mobile">${formatBytes(file.size)}</span>
          <span class="row-date-mobile">${formatDate(file.createdAt)}</span>
          ${(state.activeFolderId === OVERVIEW_ID || (state.search && state.searchScope === 'all')) && file.folderName ? `<span class="file-folder-tag">${ic('folder')} ${escapeHtml(file.folderName)}</span>` : ''}
          ${file.isProtected ? `<span class="file-folder-tag">${ic('lock')} ${escapeHtml(t('content.encryptedBadge'))}</span>` : ''}
        </div>
      </div>
      <div class="row-size">${formatBytes(file.size)}</div>
      <div class="row-date">${formatDate(file.createdAt)}</div>
      <div class="row-actions">
        <button class="icon-btn share-row-btn" type="button" data-action="share" title="${escapeHtml(t('action.share'))}" aria-label="${escapeHtml(t('action.share'))} ${safeName}">${ic('share')}</button>
        <button class="icon-btn" type="button" data-action="download" title="${escapeHtml(t('action.download'))}" aria-label="${escapeHtml(t('action.download'))} ${safeName}">${ic('download')}</button>
        <button class="icon-btn move-row-btn" type="button" data-action="move" title="${escapeHtml(t('action.move'))}" aria-label="${escapeHtml(t('action.move'))} ${safeName}">${ic('move')}</button>
        <button class="icon-btn rename-row-btn" type="button" data-action="rename" title="${escapeHtml(t('action.rename'))}" aria-label="${escapeHtml(t('action.rename'))} ${safeName}">${ic('edit')}</button>
        <button class="icon-btn danger delete-row-btn" type="button" data-action="delete" title="${escapeHtml(t('action.delete'))}" aria-label="${escapeHtml(t('action.delete'))} ${safeName}">${ic('trash')}</button>
      </div>
    </div>
  `;
}

function renderContentError(error) {
  els.contentArea.innerHTML = `
    <div class="empty-state">
      <span class="empty-icon" style="color:var(--danger);background:var(--danger-soft);border-color:transparent">${ic('alert')}</span>
      <h2>${escapeHtml(t('content.loadErrorTitle'))}</h2>
      <p>${escapeHtml(error.message || t('content.loadErrorBody'))}</p>
      <button class="secondary-btn" type="button" data-retry-load>${ic('refresh')} ${escapeHtml(t('action.retry'))}</button>
    </div>
  `;
}

function renderPagination() {
  if (state.totalPages <= 1) {
    els.pagination.classList.add('hidden');
    els.pagination.innerHTML = '';
    return;
  }
  els.pagination.classList.remove('hidden');
  els.pagination.innerHTML = `
    <button class="secondary-btn" type="button" id="page-prev" ${state.page <= 1 ? 'disabled' : ''}>${ic('chevronLeft')} ${escapeHtml(t('content.prev'))}</button>
    <span>${escapeHtml(t('content.pagination', { page: state.page, pages: state.totalPages, files: state.total }))}</span>
    <button class="secondary-btn" type="button" id="page-next" ${state.page >= state.totalPages ? 'disabled' : ''}>${escapeHtml(t('content.next'))} ${ic('chevronRight')}</button>
  `;
  $('#page-prev')?.addEventListener('click', () => changePage(state.page - 1));
  $('#page-next')?.addEventListener('click', () => changePage(state.page + 1));
}

function changePage(page) {
  if (page < 1 || page > state.totalPages || page === state.page) return;
  state.page = page;
  els.contentArea.scrollTop = 0;
  loadFiles();
}

function downloadFile(file) {
  const anchor = document.createElement('a');
  anchor.href = fileDownloadUrl(file);
  anchor.download = file.name || 'file';
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

function selectionEntry(file) {
  return { key: file.key, folderId: file.folderId, id: file.id, name: file.name };
}

function updateSelectionUI() {
  if (!els.selectionBar) return;
  const overviewMode = state.activeFolderId === OVERVIEW_ID && !state.search.trim();
  const active = state.selectionMode && !overviewMode;
  els.selectionBar.classList.toggle('hidden', !active);
  if (!active) return;
  const count = state.selectedFiles.size;
  els.selectionCount.textContent = t('select.count', { count });
  els.selectClearBtn.classList.toggle('hidden', count === 0);
  els.selectionDownloadBtn.disabled = count === 0;
  els.selectionDownloadBtn.innerHTML = `${ic('download')} <span>${escapeHtml(t('select.download', { count }))}</span>`;
}

function clearSelectionState() {
  state.selectionMode = false;
  state.selectedFiles.clear();
}

function exitSelectionMode({ render = true } = {}) {
  clearSelectionState();
  updateHeader();
  updateSelectionUI();
  if (render) renderContent();
}

function syncSelectionClasses(item, checked) {
  if (!item) return;
  item.classList.toggle('is-selected', checked);
  const box = item.querySelector('.file-select-box');
  if (box) box.classList.toggle('is-checked', checked);
  const input = item.querySelector('input[data-select-file]');
  if (input) input.checked = checked;
}

function toggleFileSelection(file, item) {
  if (!file) return;
  const checked = !state.selectedFiles.has(file.key);
  if (checked) state.selectedFiles.set(file.key, selectionEntry(file));
  else state.selectedFiles.delete(file.key);
  syncSelectionClasses(item, checked);
  updateSelectionUI();
}

function downloadSelectedArchive() {
  const items = [...state.selectedFiles.values()].map(({ folderId, id }) => ({ folderId, id }));
  if (!items.length) return;
  let frame = document.getElementById('archive-download-frame');
  if (!frame) {
    frame = document.createElement('iframe');
    frame.id = 'archive-download-frame';
    frame.name = 'archive-download-frame';
    frame.hidden = true;
    frame.style.display = 'none';
    document.body.appendChild(frame);
  }
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = '/api/downloads/archive';
  form.target = frame.name;
  form.style.display = 'none';
  const input = document.createElement('input');
  input.type = 'hidden';
  input.name = 'items';
  input.value = JSON.stringify(items);
  form.appendChild(input);
  document.body.appendChild(form);
  form.submit();
  form.remove();
  toast(t('select.toast', { count: items.length }), 'info');
  exitSelectionMode();
}

function handleFileAction(action, file) {
  if (!file) return;
  if (action === 'download') {
    downloadFile(file);
  } else if (action === 'move') {
    openMoveFileModal(file);
  } else if (action === 'rename') {
    openRenameFileModal(file);
  } else if (action === 'delete') {
    openDeleteFileModal(file);
  } else if (action === 'share') {
    openShareFileModal(file);
  }
}

async function copyText(value) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    // Fall back to execCommand below.
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = value;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const copied = document.execCommand('copy');
    textarea.remove();
    return copied;
  } catch {
    return false;
  }
}

function backupErrorMessage(error) {
  const key = {
    INVALID_BACKUP: 'backup.errInvalid',
    BACKUP_VERSION_UNSUPPORTED: 'backup.errVersion',
    BACKUP_TOO_LARGE: 'backup.errTooLarge',
    FILE_TOO_LARGE: 'backup.errTooLarge',
    BACKUP_FILE_REQUIRED: 'backup.errRequired',
  }[error?.code];
  return key ? t(key) : error?.message || t('modal.failed');
}

async function downloadBackupFile(button) {
  const original = button.innerHTML;
  button.disabled = true;
  button.innerHTML = `<span class="spinner"></span> ${escapeHtml(t('backup.downloading'))}`;
  try {
    const response = await fetch('/api/backup/download', {
      credentials: 'same-origin',
      cache: 'no-store',
    });
    if (!response.ok) {
      let payload = null;
      try {
        payload = await response.json();
      } catch {
        // Non-JSON error response.
      }
      const error = new ApiError(
        payload?.error || t('api.failed', { status: response.status }),
        payload?.code || 'ERROR',
        response.status,
      );
      if (response.status === 401) handleSessionExpired();
      throw error;
    }
    const blob = await response.blob();
    const disposition = response.headers.get('content-disposition') || '';
    const match = /filename="?([^";]+)"?/i.exec(disposition);
    const filename = match ? match[1] : 'telegram-drive-backup.tdbackup';
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(t('backup.downloaded'), 'success');
  } catch (error) {
    toast(t('backup.downloadFailed'), 'error');
  } finally {
    if (button.isConnected) {
      button.disabled = false;
      button.innerHTML = original;
    }
  }
}

async function uploadBackupFile(file) {
  if (!file) throw new ApiError(t('backup.errRequired'), 'BACKUP_FILE_REQUIRED', 400);
  const form = new FormData();
  form.append('file', file, file.name || 'backup.tdbackup');
  try {
    return await api('/api/backup/restore', { method: 'POST', body: form });
  } catch (error) {
    throw new ApiError(backupErrorMessage(error), error.code, error.status);
  }
}

async function waitForBackupRestart(previousInstanceId) {
  for (let attempt = 0; attempt < 75; attempt += 1) {
    await sleep(800);
    try {
      const response = await fetch('/api/health', { cache: 'no-store' });
      if (response.ok) {
        const health = await response.json();
        if (!previousInstanceId || health.instanceId !== previousInstanceId) {
          window.location.reload();
          return;
        }
      }
    } catch {
      // The server is restarting.
    }
  }
  const timeout = $('#backup-restart-timeout');
  if (timeout) timeout.classList.remove('hidden');
}

function showBackupRestarting(previousInstanceId = null) {
  closeModal();
  state.sessionExpired = false;
  showScreen('auth');
  els.authContent.innerHTML = `
    <h1 class="auth-title">${t('backup.restartingTitle')}</h1>
    <p class="auth-subtitle">${t('backup.restartingWait')}</p>
    <div class="loading-inline"><span class="spinner large"></span><span>${t('backup.restarting')}</span></div>
    <p id="backup-restart-timeout" class="hint hidden">${t('backup.restartTimeout')}</p>
  `;
  waitForBackupRestart(previousInstanceId);
}

function requestBackupImport(file) {
  openConfirmModal({
    title: t('backup.confirmImportTitle'),
    message: t('backup.confirmImportMessage'),
    confirmLabel: t('backup.confirmImportAction'),
    danger: true,
    iconName: 'alert',
    onConfirm: async () => {
      const result = await uploadBackupFile(file);
      showBackupRestarting(result?.instanceId || null);
    },
  });
}

async function openSettingsModal() {
  closeSidebar();
  try {
    state.status = await api('/api/status');
  } catch {
    // Keep the cached status when the refresh fails.
  }
  const status = state.status || {};
  const me = status.telegram?.me || null;
  const demo = Boolean(status.demo);
  const authorized = Boolean(status.telegram?.authorized);
  const fullName = me
    ? [me.firstName, me.lastName].filter(Boolean).join(' ') || me.username || 'Telegram'
    : '';
  const initials = fullName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] || '')
    .join('')
    .toUpperCase() || 'T';
  const stats = status.stats || {};
  const kinds = Array.isArray(stats.kinds) ? stats.kinds : [];
  const totalSize = Number(stats.totalSize || 0);
  const kindRows = kinds
    .map((item) => {
      const pct = totalSize > 0 ? Math.round((Number(item.size || 0) / totalSize) * 100) : 0;
      return `
        <div class="settings-kind-row">
          <span class="settings-kind-name">${ic(kindIcon({ kind: item.kind }))} ${escapeHtml(item.kind)}</span>
          <span class="settings-kind-size">${escapeHtml(fileCount(Number(item.files || 0)))} · ${formatBytes(item.size)}</span>
          <div class="settings-kind-bar"><span style="width:${Math.max(pct, item.size > 0 ? 2 : 0)}%"></span></div>
        </div>
      `;
    })
    .join('');
  openModalContainer(`
    <div class="modal-card wide settings-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-head">
        <div class="modal-icon">${ic('settings')}</div>
        <div class="modal-title-wrap">
          <h2 class="modal-title" id="modal-title">${escapeHtml(t('settings.title'))}</h2>
        </div>
        <button class="icon-btn" type="button" data-modal-close aria-label="${escapeHtml(t('action.close'))}">${ic('close')}</button>
      </div>
      <div class="modal-body settings-body">
        <section class="settings-section">
          <h3 class="settings-section-title">${escapeHtml(t('settings.securityTitle'))}</h3>
          <form id="change-password-form" class="form-stack" novalidate>
            <div class="form-field">
              <label for="settings-current-password">${escapeHtml(t('settings.currentPassword'))}</label>
              <input id="settings-current-password" class="input" type="password" autocomplete="current-password" />
            </div>
            <div class="settings-two-col">
              <div class="form-field">
                <label for="settings-new-password">${escapeHtml(t('settings.newPassword'))}</label>
                <input id="settings-new-password" class="input" type="password" autocomplete="new-password" />
              </div>
              <div class="form-field">
                <label for="settings-confirm-password">${escapeHtml(t('setup.repeatLabel'))}</label>
                <input id="settings-confirm-password" class="input" type="password" autocomplete="new-password" />
              </div>
            </div>
            <div id="settings-password-error" class="form-error hidden"></div>
            <div class="settings-actions-row">
              <button class="primary-btn" type="submit" id="change-password-submit">${ic('key')} ${escapeHtml(t('action.save'))}</button>
              <button class="secondary-btn" type="button" id="logout-others-btn">${ic('logout')} ${escapeHtml(t('settings.logoutOthers'))}</button>
            </div>
          </form>
        </section>
        <section class="settings-section">
          <h3 class="settings-section-title">${escapeHtml(t('settings.appearanceTitle'))}</h3>
          <div class="settings-grid-2">
            <div class="form-field">
              <span class="settings-field-label">${escapeHtml(t('sidebar.themeTitle'))}</span>
              <div class="settings-segmented">
                <button class="settings-choice ${state.theme === 'dark' ? 'active' : ''}" type="button" data-settings-theme="dark">${ic('moon')} ${escapeHtml(t('settings.themeDark'))}</button>
                <button class="settings-choice ${state.theme === 'light' ? 'active' : ''}" type="button" data-settings-theme="light">${ic('sun')} ${escapeHtml(t('settings.themeLight'))}</button>
              </div>
            </div>
            <div class="form-field">
              <label for="settings-language-select">${escapeHtml(t('language.label'))}</label>
              <select id="settings-language-select" class="select">${languageOptionsHtml(getLanguage())}</select>
            </div>
            <div class="form-field">
              <label for="settings-view-select">${escapeHtml(t('settings.defaultView'))}</label>
              <select id="settings-view-select" class="select">
                <option value="grid" ${state.view === 'grid' ? 'selected' : ''}>${escapeHtml(t('header.viewGrid'))}</option>
                <option value="list" ${state.view === 'list' ? 'selected' : ''}>${escapeHtml(t('header.viewList'))}</option>
              </select>
            </div>
          </div>
        </section>
        <section class="settings-section">
          <h3 class="settings-section-title">${escapeHtml(t('settings.telegramTitle'))}</h3>
          <div class="settings-account-row">
            <div class="settings-account-info">
              ${me ? `<span class="avatar">${escapeHtml(initials)}</span>` : ''}
              <span>${escapeHtml(
                me
                  ? t('settings.connectedAs', { name: fullName })
                  : t('settings.notConnected'),
              )}</span>
              ${demo ? `<span class="folder-badge">DEMO</span>` : ''}
            </div>
            <div class="settings-actions-row">
              ${authorized ? `<button class="secondary-btn" type="button" id="settings-reconnect-btn">${ic('refresh')} ${escapeHtml(t('settings.reconnect'))}</button>` : ''}
              ${authorized && !demo ? `<button class="secondary-btn" type="button" id="settings-disconnect-btn">${ic('disconnect')} ${escapeHtml(t('sidebar.disconnectTitle'))}</button>` : ''}
            </div>
          </div>
        </section>
        <section class="settings-section">
          <h3 class="settings-section-title">${escapeHtml(t('settings.dataTitle'))}</h3>
          <div class="settings-stats-grid">
            <div class="settings-stat">${t('folder.count', { count: `<strong>${Number(stats.folders || 0)}</strong>` })}</div>
            <div class="settings-stat">${t('file.count', { count: `<strong>${Number(stats.files || 0)}</strong>` })}</div>
            <div class="settings-stat">${escapeHtml(t('sidebar.statsTotal', { size: formatBytes(totalSize) }))}</div>
          </div>
          <div class="section-label">${escapeHtml(t('settings.breakdownTitle'))}</div>
          <div class="settings-breakdown">${kindRows || `<span class="hint">—</span>`}</div>
          <div class="settings-actions-row">
            <button class="secondary-btn" type="button" id="settings-backup-btn">${ic('database')} ${escapeHtml(t('sidebar.backupTitle'))}</button>
            <button class="secondary-btn" type="button" id="settings-archive-btn">${ic('archive')} ${escapeHtml(t('sidebar.archiveAllTitle'))}</button>
            <button class="secondary-btn" type="button" id="settings-sync-btn">${ic('refresh')} ${escapeHtml(t('sidebar.syncAllTitle'))}</button>
          </div>
        </section>
        <section class="settings-section">
          <h3 class="settings-section-title">${escapeHtml(t('share.existingTitle'))}</h3>
          <div id="settings-shares" class="settings-shares">
            <div class="loading-inline compact"><span class="spinner"></span></div>
          </div>
        </section>
      </div>
      <div class="modal-actions">
        <button class="secondary-btn" type="button" data-modal-close>${escapeHtml(t('action.close'))}</button>
      </div>
    </div>
  `);

  let settingsShares = [];
  const sharesEl = $('#settings-shares');
  const loadSettingsShares = async () => {
    if (!sharesEl?.isConnected) return;
    try {
      const data = await api('/api/shares');
      if (!sharesEl.isConnected) return;
      settingsShares = data.shares || [];
      sharesEl.innerHTML = settingsShares.length
        ? settingsShares.map(shareRowMarkup).join('')
        : `<p class="share-empty">${escapeHtml(t('settings.shareEmpty'))}</p>`;
    } catch (error) {
      if (!sharesEl.isConnected) return;
      sharesEl.innerHTML = `<div class="form-error">${ic('alert')}<span>${escapeHtml(error.message)}</span></div>`;
    }
  };
  sharesEl?.addEventListener('click', async (event) => {
    const row = event.target.closest('[data-share-id]');
    if (!row) return;
    const share = settingsShares.find((item) => item.id === row.dataset.shareId);
    if (!share) return;
    if (event.target.closest('[data-share-copy]')) {
      const copied = await copyText(share.url || '');
      if (copied) toast(t('share.copied'), 'success');
      return;
    }
    if (event.target.closest('[data-share-revoke]')) {
      openShareRevokeConfirm(share, loadSettingsShares);
    }
  });
  loadSettingsShares();

  $('#change-password-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const errorBox = $('#settings-password-error');
    const showError = (message) => {
      if (!errorBox) return;
      errorBox.classList.remove('hidden');
      errorBox.innerHTML = `${ic('alert')}<span>${escapeHtml(message)}</span>`;
    };
    errorBox?.classList.add('hidden');
    const currentPassword = $('#settings-current-password').value;
    const newPassword = $('#settings-new-password').value;
    const confirmPassword = $('#settings-confirm-password').value;
    if (newPassword.length < 8) {
      showError(t('setup.errShort'));
      return;
    }
    if (newPassword !== confirmPassword) {
      showError(t('setup.errMismatch'));
      return;
    }
    const button = $('#change-password-submit');
    const original = button.innerHTML;
    button.disabled = true;
    button.innerHTML = `<span class="spinner"></span> ${escapeHtml(t('action.processing'))}`;
    try {
      await api('/api/auth/password', {
        method: 'POST',
        body: { currentPassword, newPassword },
      });
      $('#change-password-form')?.reset();
      toast(t('settings.passwordUpdated'), 'success');
    } catch (error) {
      showError(
        error.code === 'INVALID_CURRENT_PASSWORD'
          ? t('settings.passwordInvalidCurrent')
          : error.message || t('modal.failed'),
      );
    } finally {
      button.disabled = false;
      button.innerHTML = original;
    }
  });

  $('#logout-others-btn')?.addEventListener('click', () => {
    openConfirmModal({
      title: t('settings.logoutOthers'),
      message: t('settings.logoutOthersConfirm'),
      confirmLabel: t('settings.logoutOthers'),
      danger: false,
      iconName: 'logout',
      onConfirm: async () => {
        await api('/api/auth/logout-others', { method: 'POST' });
        toast(t('settings.logoutOthersDone'), 'success');
      },
    });
  });

  $$('[data-settings-theme]', els.modalRoot).forEach((button) => {
    button.addEventListener('click', () => {
      setTheme(button.dataset.settingsTheme === 'light' ? 'light' : 'dark');
      $$('[data-settings-theme]', els.modalRoot).forEach((item) => {
        item.classList.toggle('active', item === button);
      });
    });
  });

  $('#settings-language-select')?.addEventListener('change', (event) => {
    if (event.target.value && setLanguage(event.target.value)) {
      window.location.reload();
    }
  });

  $('#settings-view-select')?.addEventListener('change', (event) => {
    state.view = event.target.value === 'list' ? 'list' : 'grid';
    saveLocal('view', state.view);
    updateHeader();
    renderContent();
  });

  $('#settings-reconnect-btn')?.addEventListener('click', async (event) => {
    const button = event.currentTarget;
    const original = button.innerHTML;
    button.disabled = true;
    button.innerHTML = `<span class="spinner"></span> ${escapeHtml(t('action.processing'))}`;
    try {
      const result = await api('/api/telegram/reconnect', { method: 'POST' });
      state.status = result.status || state.status;
      updateAccountBox();
      toast(t('toast.telegramConnected'), 'success');
      closeModal();
    } catch (error) {
      toast(error.message, 'error');
      button.disabled = false;
      button.innerHTML = original;
    }
  });

  $('#settings-disconnect-btn')?.addEventListener('click', () => {
    closeModal();
    els.disconnectTelegramBtn.click();
  });

  $('#settings-backup-btn')?.addEventListener('click', () => {
    openBackupModal();
  });

  $('#settings-archive-btn')?.addEventListener('click', () => {
    closeModal();
    els.archiveFoldersBtn.click();
  });

  $('#settings-sync-btn')?.addEventListener('click', () => {
    closeModal();
    els.syncAllBtn.click();
  });
}

function openBackupModal() {
  closeSidebar();
  openModalContainer(`
    <div class="modal-card backup-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-head">
        <div class="modal-icon">${ic('database')}</div>
        <div class="modal-title-wrap">
          <h2 class="modal-title" id="modal-title">${escapeHtml(t('backup.title'))}</h2>
        </div>
        <button class="icon-btn" type="button" data-modal-close aria-label="${escapeHtml(t('action.close'))}">${ic('close')}</button>
      </div>
      <div class="modal-body">
        <div class="form-stack">
          <p class="modal-message">${escapeHtml(t('backup.description'))}</p>
          <button class="primary-btn" type="button" id="backup-download-btn">${ic('download')} ${escapeHtml(t('backup.downloadButton'))}</button>
        </div>
        <div class="backup-divider"></div>
        <div class="form-stack">
          <div class="section-label">${escapeHtml(t('backup.importTitle'))}</div>
          <p class="modal-message">${escapeHtml(t('backup.importDescription'))}</p>
          <button class="secondary-btn" type="button" id="backup-import-btn">${ic('upload')} ${escapeHtml(t('backup.importButton'))}</button>
          <input id="backup-file-input" type="file" accept=".tdbackup" hidden />
        </div>
      </div>
      <div class="modal-actions">
        <button class="secondary-btn" type="button" data-modal-close>${escapeHtml(t('action.close'))}</button>
      </div>
    </div>
  `);
  $('#backup-download-btn')?.addEventListener('click', (event) => {
    downloadBackupFile(event.currentTarget);
  });
  const fileInput = $('#backup-file-input');
  $('#backup-import-btn')?.addEventListener('click', () => fileInput?.click());
  fileInput?.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    fileInput.value = '';
    if (file) requestBackupImport(file);
  });
}

function openShareRevokeConfirm(share, onRevoked) {
  const layer = document.createElement('div');
  layer.className = 'confirm-overlay';
  layer.innerHTML = `
    <div class="modal-card" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-desc">
      <div class="modal-head">
        <div class="modal-icon danger">${ic('alert')}</div>
        <div class="modal-title-wrap">
          <h2 class="modal-title" id="confirm-title">${escapeHtml(t('share.revokeConfirmTitle'))}</h2>
        </div>
        <button class="icon-btn" type="button" data-confirm-cancel aria-label="${escapeHtml(t('action.close'))}">${ic('close')}</button>
      </div>
      <div class="modal-body">
        <p class="modal-message" id="confirm-desc">${escapeHtml(t('share.revokeConfirmMessage'))}</p>
        <div id="confirm-error" class="form-error hidden"></div>
      </div>
      <div class="modal-actions">
        <button class="secondary-btn" type="button" data-confirm-cancel>${escapeHtml(t('action.cancel'))}</button>
        <button class="danger-btn" type="button" id="confirm-revoke">${escapeHtml(t('share.revoke'))}</button>
      </div>
    </div>
  `;
  els.modalRoot.appendChild(layer);
  const close = () => layer.remove();
  const cancel = () => {
    close();
    els.modalRoot.querySelector('[data-share-id="' + CSS.escape(share.id) + '"] [data-share-revoke]')?.focus();
  };
  layer.addEventListener('click', (event) => {
    if (event.target === layer) cancel();
  });
  layer.querySelectorAll('[data-confirm-cancel]').forEach((button) => button.addEventListener('click', cancel));
  const confirmButton = layer.querySelector('#confirm-revoke');
  confirmButton.focus();
  confirmButton.addEventListener('click', async () => {
    const errorBox = layer.querySelector('#confirm-error');
    errorBox.classList.add('hidden');
    errorBox.innerHTML = '';
    const original = confirmButton.innerHTML;
    confirmButton.disabled = true;
    confirmButton.innerHTML = `<span class="spinner"></span> ${escapeHtml(t('action.processing'))}`;
    try {
      await api(`/api/shares/${encodeURIComponent(share.id)}`, { method: 'DELETE' });
      close();
      toast(t('share.revoked'), 'success');
      await onRevoked();
    } catch (error) {
      errorBox.classList.remove('hidden');
      errorBox.innerHTML = `${ic('alert')}<span>${escapeHtml(error.message)}</span>`;
      confirmButton.disabled = false;
      confirmButton.innerHTML = original;
    }
  });
}

function shareRowMarkup(share) {
  const meta = [];
  if (share.hasPassword) {
    meta.push(`<span class="share-badge">${ic('lock')} ${escapeHtml(t('share.passwordBadge'))}</span>`);
  }
  if (share.expired) {
    meta.push(`<span class="share-badge danger">${escapeHtml(t('share.expired'))}</span>`);
  } else if (share.expiresAt) {
    meta.push(`<span>${escapeHtml(t('share.expiresAt', { time: formatDate(share.expiresAt, true) }))}</span>`);
  } else {
    meta.push(`<span>${escapeHtml(t('share.expiryNever'))}</span>`);
  }
  return `
    <div class="share-row ${share.expired ? 'is-expired' : ''}" data-share-id="${escapeHtml(share.id)}">
      <input class="input input-mono share-url-input" readonly value="${escapeHtml(share.url || '')}" aria-label="Share URL" />
      <div class="share-row-meta">
        ${meta.join('')}
        <span class="share-date">${escapeHtml(formatDate(share.createdAt, true))}</span>
      </div>
      <div class="share-row-actions">
        <button class="mini-btn" type="button" data-share-copy>${escapeHtml(t('share.copy'))}</button>
        ${share.url ? `<a class="mini-btn" href="${escapeHtml(share.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t('share.open'))}</a>` : ''}
        <button class="mini-btn danger" type="button" data-share-revoke>${escapeHtml(t('share.revoke'))}</button>
      </div>
    </div>
  `;
}

async function openShareFileModal(file) {
  closeModal();
  const base = `/api/files/${encodeURIComponent(file.folderId)}/${encodeURIComponent(file.id)}`;
  const expiryOptions = [
    ['', t('share.expiryNever')],
    ['3600', t('share.expiry1h')],
    ['86400', t('share.expiry24h')],
    ['604800', t('share.expiry7d')],
    ['2592000', t('share.expiry30d')],
  ];
  openModalContainer(`
    <div class="modal-card share-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-head">
        <div class="modal-icon">${ic('share')}</div>
        <div class="modal-title-wrap">
          <h2 class="modal-title" id="modal-title">${escapeHtml(t('share.title'))}</h2>
          <p class="modal-subtitle">${escapeHtml(file.name)}</p>
        </div>
        <button class="icon-btn" type="button" data-modal-close aria-label="${escapeHtml(t('action.close'))}">${ic('close')}</button>
      </div>
      <div class="modal-body">
        <form id="share-create-form" class="form-stack">
          <div class="share-form-grid">
            <div class="form-field">
              <label for="share-password">${escapeHtml(t('share.passwordOptional'))}</label>
              <input id="share-password" class="input" type="text" autocomplete="off" placeholder="${escapeHtml(t('share.passwordPlaceholder'))}" />
            </div>
            <div class="form-field">
              <label for="share-expiry">${escapeHtml(t('share.expiryLabel'))}</label>
              <select id="share-expiry" class="select">
                ${expiryOptions.map(([value, label]) => `<option value="${value}">${escapeHtml(label)}</option>`).join('')}
              </select>
            </div>
          </div>
          <p class="hint">${escapeHtml(t('share.hint'))}</p>
          <div id="share-create-error" class="form-error hidden"></div>
          <button class="primary-btn" type="submit" id="share-create-submit">${ic('share')} ${escapeHtml(t('share.createButton'))}</button>
        </form>
        <div id="share-created-box" class="share-result hidden">
          <div class="share-result-label">${escapeHtml(t('share.created'))}</div>
          <div class="share-result-row">
            <input id="share-created-url" class="input input-mono" readonly />
            <button class="secondary-btn" type="button" id="share-copy-created">${escapeHtml(t('share.copy'))}</button>
          </div>
        </div>
        <div class="share-existing">
          <div class="section-label">${escapeHtml(t('share.existingTitle'))}</div>
          <div id="share-list"></div>
        </div>
      </div>
      <div class="modal-actions">
        <button class="secondary-btn" type="button" data-modal-close>${escapeHtml(t('action.close'))}</button>
      </div>
    </div>
  `);

  let currentShares = [];
  const listEl = $('#share-list');

  const loadShares = async () => {
    if (!listEl || !listEl.isConnected) return;
    listEl.innerHTML = `<div class="loading-inline compact"><span class="spinner"></span></div>`;
    try {
      const data = await api(`${base}/shares`);
      if (!listEl.isConnected) return;
      currentShares = data.shares || [];
      listEl.innerHTML = currentShares.length
        ? currentShares.map(shareRowMarkup).join('')
        : `<p class="share-empty">${escapeHtml(t('share.empty'))}</p>`;
    } catch (error) {
      if (!listEl.isConnected) return;
      listEl.innerHTML = `<div class="form-error">${ic('alert')}<span>${escapeHtml(error.message)}</span></div>`;
    }
  };

  listEl?.addEventListener('click', async (event) => {
    const row = event.target.closest('[data-share-id]');
    if (!row) return;
    const share = currentShares.find((item) => item.id === row.dataset.shareId);
    if (!share) return;
    if (event.target.closest('[data-share-copy]')) {
      const copied = await copyText(share.url || '');
      if (copied) toast(t('share.copied'), 'success');
      return;
    }
    const revokeButton = event.target.closest('[data-share-revoke]');
    if (revokeButton) {
      openShareRevokeConfirm(share, loadShares);
    }
  });

  $('#share-copy-created')?.addEventListener('click', async () => {
    const input = $('#share-created-url');
    if (!input) return;
    input.select();
    const copied = await copyText(input.value || '');
    if (copied) toast(t('share.copied'), 'success');
  });

  $('#share-created-url')?.addEventListener('focus', (event) => event.target.select());

  $('#share-create-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const errorBox = $('#share-create-error');
    errorBox.classList.add('hidden');
    errorBox.innerHTML = '';
    const password = $('#share-password').value;
    const expiryValue = $('#share-expiry').value;
    const button = $('#share-create-submit');
    const original = button.innerHTML;
    button.disabled = true;
    button.innerHTML = `<span class="spinner"></span> ${escapeHtml(t('share.creating'))}`;
    try {
      const data = await api(`${base}/share`, {
        method: 'POST',
        body: {
          password: password || null,
          expiresInSeconds: expiryValue ? Number(expiryValue) : null,
        },
      });
      if (data.share?.url) {
        const box = $('#share-created-box');
        box?.classList.remove('hidden');
        const input = $('#share-created-url');
        if (input) input.value = data.share.url;
        const passwordInput = $('#share-password');
        if (passwordInput) passwordInput.value = '';
        const createdBox = $('#share-created-box');
        createdBox?.scrollIntoView({ block: 'nearest' });
      }
      toast(t('share.created'), 'success');
      await loadShares();
    } catch (error) {
      errorBox.classList.remove('hidden');
      errorBox.innerHTML = `${ic('alert')}<span>${escapeHtml(error.message)}</span>`;
    } finally {
      button.disabled = false;
      button.innerHTML = original;
    }
  });

  await loadShares();
}

// ---------------------------------------------------------------------------
// Modals and preview
// ---------------------------------------------------------------------------

function closeModal() {
  els.modalRoot.classList.add('hidden');
  els.modalRoot.innerHTML = '';
}

function openModalContainer(html) {
  els.modalRoot.innerHTML = html;
  els.modalRoot.classList.remove('hidden');
  els.modalRoot.onclick = (event) => {
    if (event.target === els.modalRoot) closeModal();
  };
  $$('[data-modal-close]', els.modalRoot).forEach((button) => {
    button.addEventListener('click', closeModal);
  });
}

function openPromptModal({
  title,
  subtitle = '',
  label,
  initialValue = '',
  placeholder = '',
  confirmLabel = t('action.save'),
  iconName = 'edit',
  danger = false,
  onSubmit,
}) {
  openModalContainer(`
    <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-head">
        <div class="modal-icon ${danger ? 'danger' : ''}">${ic(iconName)}</div>
        <div class="modal-title-wrap">
          <h2 class="modal-title" id="modal-title">${escapeHtml(title)}</h2>
          ${subtitle ? `<p class="modal-subtitle">${escapeHtml(subtitle)}</p>` : ''}
        </div>
        <button class="icon-btn" type="button" data-modal-close aria-label="${escapeHtml(t('action.close'))}">${ic('close')}</button>
      </div>
      <form id="prompt-form">
        <div class="modal-body">
          <div class="form-stack">
            <div class="form-field">
              <label for="modal-input">${escapeHtml(label)}</label>
              <input id="modal-input" class="input" type="text" autocomplete="off" value="${escapeHtml(initialValue)}" placeholder="${escapeHtml(placeholder)}" />
            </div>
            <div id="modal-error" class="form-error hidden"></div>
          </div>
        </div>
        <div class="modal-actions">
          <button class="secondary-btn" type="button" data-modal-close>${escapeHtml(t('action.cancel'))}</button>
          <button class="primary-btn ${danger ? 'danger-btn' : ''}" type="submit" id="modal-submit">${escapeHtml(confirmLabel)}</button>
        </div>
      </form>
    </div>
  `);
  const input = $('#modal-input');
  input?.focus();
  input?.select();
  $('#prompt-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearModalError();
    const value = $('#modal-input').value.trim();
    if (!value) {
      showModalError(t('modal.emptyName'));
      return;
    }
    const button = $('#modal-submit');
    const original = button.innerHTML;
    button.disabled = true;
    button.innerHTML = `<span class="spinner"></span> ${escapeHtml(t('action.processing'))}`;
    try {
      await onSubmit(value);
      closeModal();
    } catch (error) {
      showModalError(error.message || t('modal.failed'));
      button.disabled = false;
      button.innerHTML = original;
    }
  });
}

function openConfirmModal({ title, message, confirmLabel = t('action.continue'), danger = true, iconName = 'alert', onConfirm }) {
  openModalContainer(`
    <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-head">
        <div class="modal-icon ${danger ? 'danger' : ''}">${ic(iconName)}</div>
        <div class="modal-title-wrap">
          <h2 class="modal-title" id="modal-title">${escapeHtml(title)}</h2>
        </div>
        <button class="icon-btn" type="button" data-modal-close aria-label="${escapeHtml(t('action.close'))}">${ic('close')}</button>
      </div>
      <div class="modal-body">
        <p class="modal-message">${escapeHtml(message)}</p>
        <div id="modal-error" class="form-error hidden"></div>
      </div>
      <div class="modal-actions">
        <button class="secondary-btn" type="button" data-modal-close>${escapeHtml(t('action.cancel'))}</button>
        <button class="${danger ? 'danger-btn' : 'primary-btn'}" type="button" id="modal-confirm">${escapeHtml(confirmLabel)}</button>
      </div>
    </div>
  `);
  $('#modal-confirm')?.addEventListener('click', async () => {
    clearModalError();
    const button = $('#modal-confirm');
    const original = button.innerHTML;
    button.disabled = true;
    button.innerHTML = `<span class="spinner"></span> ${escapeHtml(t('action.processing'))}`;
    try {
      await onConfirm();
      closeModal();
    } catch (error) {
      showModalError(error.message || t('modal.failed'));
      button.disabled = false;
      button.innerHTML = original;
    }
  });
}

function showModalError(message) {
  const box = $('#modal-error');
  if (!box) return;
  box.classList.remove('hidden');
  box.innerHTML = `${ic('alert')}<span>${escapeHtml(message)}</span>`;
}

function clearModalError() {
  const box = $('#modal-error');
  if (!box) return;
  box.classList.add('hidden');
  box.innerHTML = '';
}

function openRenameFileModal(file) {
  closeModal();
  openPromptModal({
    title: t('rename.title'),
    subtitle: file.name,
    label: t('rename.label'),
    initialValue: file.name,
    confirmLabel: t('rename.confirm'),
    iconName: 'edit',
    onSubmit: async (value) => {
      if (value.length > 255 || /[\\/]/.test(value)) {
        throw new Error(t('rename.invalid'));
      }
      await api(`/api/files/${encodeURIComponent(file.folderId)}/${encodeURIComponent(file.id)}`, {
        method: 'PATCH',
        body: { name: value },
      });
      toast(t('rename.success'), 'success');
      await loadFiles({ silent: true });
    },
  });
}

function openDeleteFileModal(file) {
  closeModal();
  openConfirmModal({
    title: t('deleteFile.title'),
    message: t('deleteFile.message', {
      name: file.name,
      folder: file.folderName || activeFolder()?.name || '',
    }),
    confirmLabel: t('deleteFile.confirm'),
    danger: true,
    iconName: 'trash',
    onConfirm: async () => {
      await api(`/api/files/${encodeURIComponent(file.folderId)}/${encodeURIComponent(file.id)}`, {
        method: 'DELETE',
      });
      toast(t('deleteFile.success'), 'success');
      await refreshFolders();
      await loadFiles({ silent: true });
    },
  });
}

function openNewFolderModal(presetParentId = undefined) {
  const active = activeFolder();
  const selectedParent =
    presetParentId !== undefined ? (presetParentId || '') : (active ? active.id : '');
  const parentFolder = state.folders.find((folder) => folder.id === selectedParent) || null;
  openModalContainer(`
    <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-head">
        <div class="modal-icon">${ic('folder')}</div>
        <div class="modal-title-wrap">
          <h2 class="modal-title" id="modal-title">${escapeHtml(t('newFolder.title'))}</h2>
          <p class="modal-subtitle">${escapeHtml(parentFolder ? t('newFolder.subtitleParent', { name: parentFolder.name }) : t('newFolder.subtitleRoot'))}</p>
        </div>
        <button class="icon-btn" type="button" data-modal-close aria-label="${escapeHtml(t('action.close'))}">${ic('close')}</button>
      </div>
      <form id="new-folder-form">
        <div class="modal-body">
          <div class="form-stack">
            <div class="form-field">
              <label for="new-folder-name">${escapeHtml(t('newFolder.nameLabel'))}</label>
              <input id="new-folder-name" class="input" type="text" autocomplete="off" placeholder="${escapeHtml(t('newFolder.namePlaceholder'))}" />
            </div>
            <div class="form-field">
              <label for="new-folder-parent">${escapeHtml(t('newFolder.locationLabel'))}</label>
              <select id="new-folder-parent" class="select">${folderTreeOptions(selectedParent)}</select>
              <span class="hint">${escapeHtml(t('newFolder.hint'))}</span>
            </div>
            <div id="modal-error" class="form-error hidden"></div>
          </div>
        </div>
        <div class="modal-actions">
          <button class="secondary-btn" type="button" data-modal-close>${escapeHtml(t('action.cancel'))}</button>
          <button class="primary-btn" type="submit" id="new-folder-submit">${ic('plus')} ${escapeHtml(t('newFolder.submit'))}</button>
        </div>
      </form>
    </div>
  `);
  const nameInput = $('#new-folder-name');
  nameInput?.focus();
  $('#new-folder-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearModalError();
    const name = $('#new-folder-name').value.trim();
    const parentId = $('#new-folder-parent').value || null;
    if (!name) {
      showModalError(t('newFolder.errEmpty'));
      return;
    }
    if (name.length > 100) {
      showModalError(t('newFolder.errLong'));
      return;
    }
    const button = $('#new-folder-submit');
    const original = button.innerHTML;
    button.disabled = true;
    button.innerHTML = `<span class="spinner"></span> ${escapeHtml(t('newFolder.creating'))}`;
    try {
      const data = await api('/api/folders', {
        method: 'POST',
        body: { name, parentId },
      });
      closeModal();
      toast(t('newFolder.success', { name }), 'success');
      state.activeFolderId = data.folder.id;
      state.search = '';
      state.page = 1;
      els.searchInput.value = '';
      saveLocal('active_folder', state.activeFolderId);
      await refreshFolders();
      await loadFiles();
      startPollingIfNeeded();
    } catch (error) {
      showModalError(error.message || t('newFolder.failed'));
      button.disabled = false;
      button.innerHTML = original;
    }
  });
}

function openRenameFolderModal() {
  const folder = activeFolder();
  if (!folder || folder.kind === 'home') return;
  openPromptModal({
    title: t('renameFolder.title'),
    subtitle: folder.name,
    label: t('rename.label'),
    initialValue: folder.name,
    confirmLabel: t('rename.confirm'),
    iconName: 'edit',
    onSubmit: async (value) => {
      if (value.length > 100) {
        throw new Error(t('newFolder.errLong'));
      }
      await api(`/api/folders/${encodeURIComponent(folder.id)}`, {
        method: 'PATCH',
        body: { name: value },
      });
      toast(t('renameFolder.success'), 'success');
      await refreshFolders();
      renderContent();
    },
  });
}

function movePickerEntries({ includeRoot = false, excludeIds = new Set() } = {}) {
  const folders = state.folders;
  const known = new Set(folders.map((folder) => folder.id));
  const children = new Map();
  for (const folder of folders) {
    const parentKey =
      folder.parentId && known.has(folder.parentId) ? folder.parentId : '__root__';
    if (!children.has(parentKey)) children.set(parentKey, []);
    children.get(parentKey).push(folder);
  }
  const entries = [];
  if (includeRoot) {
    entries.push({
      id: '',
      name: t('newFolder.rootOption'),
      path: t('newFolder.subtitleRoot'),
      hue: 205,
      icon: 'grid',
    });
  }
  const walk = (parentKey, seen) => {
    for (const folder of children.get(parentKey) || []) {
      if (seen.has(folder.id)) continue;
      seen.add(folder.id);
      if (!excludeIds.has(folder.id)) {
        const path = folderPathLabel(folder);
        entries.push({
          id: folder.id,
          name: folder.name,
          path: path !== folder.name ? path : '',
          hue: folderHue(folder),
          icon: folder.kind === 'home' ? 'home' : 'folder',
        });
      }
      walk(folder.id, seen);
    }
  };
  walk('__root__', new Set());
  return entries;
}

function movePickerHtml(entries, selectedId) {
  if (!entries.length) {
    return `<div class="move-picker-empty">${escapeHtml(t('move.noDestination'))}</div>`;
  }
  const cards = entries
    .map((entry) => {
      const selected = entry.id === selectedId;
      return `
        <button type="button" class="move-picker-card ${selected ? 'is-selected' : ''}" data-move-target="${escapeHtml(entry.id)}" role="option" aria-selected="${selected ? 'true' : 'false'}" title="${escapeHtml(entry.path || entry.name)}">
          <span class="folder-icon" style="--hue:${entry.hue}">${ic(entry.icon)}</span>
          <span class="move-picker-info">
            <span class="move-picker-name">${escapeHtml(entry.name)}</span>
            ${entry.path ? `<span class="move-picker-path">${escapeHtml(entry.path)}</span>` : ''}
          </span>
          <span class="move-picker-check" aria-hidden="true">${ic('check')}</span>
        </button>
      `;
    })
    .join('');
  return `<div class="move-picker-grid" id="move-picker-grid" role="listbox" aria-label="${escapeHtml(t('newFolder.locationLabel'))}">${cards}</div>`;
}

function bindMovePicker(initialSelectedId, onSelect) {
  let selectedId = initialSelectedId;
  const picker = $('#move-picker-grid');
  picker?.addEventListener('click', (event) => {
    const card = event.target.closest('[data-move-target]');
    if (!card) return;
    selectedId = card.dataset.moveTarget;
    $$('.move-picker-card', picker).forEach((item) => {
      const active = item.dataset.moveTarget === selectedId;
      item.classList.toggle('is-selected', active);
      item.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    clearModalError();
    onSelect?.(selectedId);
  });
  const focusTarget =
    picker?.querySelector('.move-picker-card.is-selected') ||
    picker?.querySelector('.move-picker-card');
  focusTarget?.focus();
  return {
    getSelectedId: () => selectedId,
  };
}

function openMoveFolderModal() {
  const folder = activeFolder();
  if (!folder || folder.kind === 'home') return;
  const selectedParent = folder.parentId && folder.parentId !== OVERVIEW_ID ? folder.parentId : '';
  const excluded = folderDescendantIds(folder.id);
  const entries = movePickerEntries({ includeRoot: true, excludeIds: excluded });
  openModalContainer(`
    <div class="modal-card move-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-head">
        <div class="modal-icon">${ic('move')}</div>
        <div class="modal-title-wrap">
          <h2 class="modal-title" id="modal-title">${escapeHtml(t('moveFolder.title'))}</h2>
          <p class="modal-subtitle">${escapeHtml(folder.name)}</p>
        </div>
        <button class="icon-btn" type="button" data-modal-close aria-label="${escapeHtml(t('action.close'))}">${ic('close')}</button>
      </div>
      <form id="move-folder-form">
        <div class="modal-body">
          <div class="form-stack">
            <div class="form-field">
              <label>${escapeHtml(t('newFolder.locationLabel'))}</label>
              ${movePickerHtml(entries, selectedParent)}
            </div>
            <div id="modal-error" class="form-error hidden"></div>
          </div>
        </div>
        <div class="modal-actions">
          <button class="secondary-btn" type="button" data-modal-close>${escapeHtml(t('action.cancel'))}</button>
          <button class="primary-btn" type="submit" id="move-folder-submit">${ic('move')} ${escapeHtml(t('action.move'))}</button>
        </div>
      </form>
    </div>
  `);
  const picker = bindMovePicker(selectedParent);
  $('#move-folder-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearModalError();
    const parentId = picker.getSelectedId() || null;
    const button = $('#move-folder-submit');
    const original = button.innerHTML;
    button.disabled = true;
    button.innerHTML = `<span class="spinner"></span> ${escapeHtml(t('action.processing'))}`;
    try {
      await api(`/api/folders/${encodeURIComponent(folder.id)}/move`, {
        method: 'POST',
        body: { parentId },
      });
      closeModal();
      toast(t('move.success'), 'success');
      await refreshFolders();
      renderContent();
    } catch (error) {
      showModalError(error.message || t('modal.failed'));
      button.disabled = false;
      button.innerHTML = original;
    }
  });
}

function openMoveFileModal(file) {
  if (!file) return;
  const entries = movePickerEntries({
    includeRoot: false,
    excludeIds: new Set([file.folderId]),
  });
  openModalContainer(`
    <div class="modal-card move-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-head">
        <div class="modal-icon">${ic('move')}</div>
        <div class="modal-title-wrap">
          <h2 class="modal-title" id="modal-title">${escapeHtml(t('moveFile.title'))}</h2>
          <p class="modal-subtitle">${escapeHtml(file.name)}</p>
        </div>
        <button class="icon-btn" type="button" data-modal-close aria-label="${escapeHtml(t('action.close'))}">${ic('close')}</button>
      </div>
      <form id="move-file-form">
        <div class="modal-body">
          <div class="form-stack">
            <div class="form-field">
              <label>${escapeHtml(t('newFolder.locationLabel'))}</label>
              ${movePickerHtml(entries, null)}
            </div>
            <div id="modal-error" class="form-error hidden"></div>
          </div>
        </div>
        <div class="modal-actions">
          <button class="secondary-btn" type="button" data-modal-close>${escapeHtml(t('action.cancel'))}</button>
          <button class="primary-btn" type="submit" id="move-file-submit" ${entries.length ? '' : 'disabled'}>${ic('move')} ${escapeHtml(t('action.move'))}</button>
        </div>
      </form>
    </div>
  `);
  const submit = $('#move-file-submit');
  const picker = bindMovePicker(null, (selectedId) => {
    if (submit) submit.disabled = selectedId === null;
  });
  if (submit) submit.disabled = true;
  $('#move-file-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearModalError();
    const destinationFolderId = picker.getSelectedId();
    if (!destinationFolderId) {
      showModalError(t('move.errSelect'));
      return;
    }
    if (destinationFolderId === file.folderId) {
      showModalError(t('move.errSame'));
      return;
    }
    const button = $('#move-file-submit');
    const original = button.innerHTML;
    button.disabled = true;
    button.innerHTML = `<span class="spinner"></span> ${escapeHtml(t('action.processing'))}`;
    try {
      await api(
        `/api/files/${encodeURIComponent(file.folderId)}/${encodeURIComponent(file.id)}/move`,
        { method: 'POST', body: { destinationFolderId } },
      );
      closeModal();
      toast(t('move.success'), 'success');
      if (state.selectionMode) clearSelectionState();
      updateHeader();
      updateSelectionUI();
      await refreshFolders();
      await loadFiles({ silent: true });
    } catch (error) {
      showModalError(error.message || t('modal.failed'));
      button.disabled = false;
      button.innerHTML = original;
    }
  });
}

function openDeleteFolderModal() {
  const folder = activeFolder();
  if (!folder || folder.kind === 'home') return;
  const parent = parentFolderOf(folder);
  openConfirmModal({
    title: t('deleteFolder.title'),
    message: t(
      directSubfolders(folder.id).length
        ? 'deleteFolder.messageChildren'
        : 'deleteFolder.message',
      { name: folder.name },
    ),
    confirmLabel: t('deleteFolder.confirm'),
    danger: true,
    iconName: 'trash',
    onConfirm: async () => {
      await api(`/api/folders/${encodeURIComponent(folder.id)}`, { method: 'DELETE' });
      toast(t('deleteFolder.success', { name: folder.name }), 'success');
      clearSelectionState();
      state.activeFolderId = parent ? parent.id : OVERVIEW_ID;
      state.search = '';
      els.searchInput.value = '';
      state.page = 1;
      saveLocal('active_folder', state.activeFolderId);
      await refreshFolders();
      await loadFiles();
    },
  });
}

function previewFallbackHtml(file, title, description) {
  return `
    <div class="preview-fallback">
      <span class="file-glyph kind-${escapeHtml(file.kind || 'file')}">${ic(kindIcon(file))}</span>
      <h3>${escapeHtml(title)}</h3>
      <p>${escapeHtml(description)}</p>
      <button class="primary-btn" type="button" data-preview-download>${ic('download')} ${escapeHtml(t('preview.download'))}</button>
    </div>
  `;
}

function shouldUsePdfFallback() {
  if (typeof navigator === 'undefined') return false;
  if (navigator.pdfViewerEnabled === false) return true;
  const userAgent = navigator.userAgent || '';
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(userAgent)) return true;
  try {
    return window.matchMedia('(max-width: 900px)').matches;
  } catch {
    return false;
  }
}

function previewPdfFallbackHtml(file, rawUrl) {
  return `
    <div class="preview-fallback preview-pdf-fallback">
      <span class="file-glyph kind-pdf">${ic('pdf')}</span>
      <h3>${escapeHtml(t('preview.pdfMobileTitle'))}</h3>
      <p>${escapeHtml(t('preview.pdfMobileBody'))}</p>
      <div class="preview-pdf-actions">
        <a class="primary-btn" href="${rawUrl}" target="_blank" rel="noopener">${ic('external')} ${escapeHtml(t('preview.openPdf'))}</a>
        <button class="secondary-btn" type="button" data-preview-download>${ic('download')} ${escapeHtml(t('preview.download'))}</button>
      </div>
    </div>
  `;
}

function openPreview(file) {
  const rawUrl = fileRawUrl(file);
  const ext = String(file.ext || '').toLowerCase();
  const mime = String(file.mimeType || '').toLowerCase();
  const locked = file.isProtected || file.kind === 'protected';
  let bodyHtml;

  if (locked) {
    bodyHtml = previewFallbackHtml(
      file,
      t('preview.lockedTitle'),
      t('preview.lockedBody'),
    );
  } else if (file.kind === 'image' && PREVIEWABLE_IMAGE_EXTS.has(ext)) {
    bodyHtml = `<div class="preview-stage"><img class="preview-image" src="${rawUrl}" alt="${escapeHtml(file.name)}" /></div>`;
  } else if (file.kind === 'video') {
    bodyHtml = `<div class="preview-stage"><video class="preview-video" controls preload="metadata" src="${rawUrl}"></video></div>`;
  } else if (file.kind === 'audio') {
    bodyHtml = `<div class="preview-stage"><audio class="preview-audio" controls src="${rawUrl}"></audio></div>`;
  } else if (file.kind === 'pdf') {
    bodyHtml = shouldUsePdfFallback()
      ? previewPdfFallbackHtml(file, rawUrl)
      : `<div class="preview-stage"><iframe class="preview-pdf" src="${rawUrl}" title="${escapeHtml(file.name)}"></iframe></div>`;
  } else if (
    file.kind === 'text' ||
    mime.startsWith('text/') ||
    mime === 'application/json' ||
    mime === 'application/xml' ||
    TEXT_LIKE_EXTS.has(ext)
  ) {
    if (file.size > 2 * 1024 * 1024) {
      bodyHtml = previewFallbackHtml(
        file,
        t('preview.tooLargeTitle'),
        t('preview.tooLargeBody'),
      );
    } else {
      bodyHtml = `<div class="preview-stage"><pre class="preview-text" id="preview-text">${escapeHtml(t('preview.loadingText'))}</pre></div>`;
    }
  } else {
    bodyHtml = previewFallbackHtml(
      file,
      t('preview.unavailableTitle'),
      t('preview.unavailableBody'),
    );
  }

  openModalContainer(`
    <div class="modal-card wide preview-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-head">
        <div class="modal-icon kind-${escapeHtml(file.kind || 'file')}">${ic(kindIcon(file))}</div>
        <div class="modal-title-wrap">
          <h2 class="modal-title" id="modal-title">${escapeHtml(file.name)}</h2>
          <p class="modal-subtitle">
            ${formatBytes(file.size)} · ${formatDate(file.createdAt, true)}${file.folderName ? ` · ${escapeHtml(file.folderName)}` : ''}
          </p>
        </div>
        <div class="modal-head-actions">
          <button class="icon-btn" type="button" data-preview-share title="${escapeHtml(t('action.share'))}">${ic('share')}</button>
          <button class="icon-btn" type="button" data-preview-download title="${escapeHtml(t('action.download'))}">${ic('download')}</button>
          <button class="icon-btn" type="button" data-preview-move title="${escapeHtml(t('action.move'))}">${ic('move')}</button>
          <button class="icon-btn" type="button" data-preview-rename title="${escapeHtml(t('action.rename'))}">${ic('edit')}</button>
          <button class="icon-btn" type="button" data-preview-delete title="${escapeHtml(t('action.delete'))}">${ic('trash')}</button>
          <button class="icon-btn" type="button" data-modal-close title="${escapeHtml(t('action.close'))}">${ic('close')}</button>
        </div>
      </div>
      <div class="modal-body">${bodyHtml}</div>
    </div>
  `);

  $$('[data-preview-download]', els.modalRoot).forEach((button) => {
    button.addEventListener('click', () => downloadFile(file));
  });
  $('[data-preview-share]', els.modalRoot)?.addEventListener('click', () => openShareFileModal(file));
  $('[data-preview-move]', els.modalRoot)?.addEventListener('click', () => openMoveFileModal(file));
  $('[data-preview-rename]', els.modalRoot)?.addEventListener('click', () => openRenameFileModal(file));
  $('[data-preview-delete]', els.modalRoot)?.addEventListener('click', () => openDeleteFileModal(file));

  const textTarget = $('#preview-text');
  if (textTarget) {
    fetch(rawUrl, { credentials: 'same-origin' })
      .then(async (response) => {
        if (!response.ok) throw new Error(t('preview.loadFailed'));
        return response.text();
      })
      .then((text) => {
        if (!$('#preview-text')) return;
        $('#preview-text').textContent = text.slice(0, 400_000);
      })
      .catch((error) => {
        if (!$('#preview-text')) return;
        $('#preview-text').textContent = error.message || t('preview.loadFailed');
      });
  }
}

// ---------------------------------------------------------------------------
// Uploads
// ---------------------------------------------------------------------------

function showUploadDrawer({ expand = false } = {}) {
  if (expand) state.uploadDrawerMinimized = false;
  if (!state.uploadDrawerMinimized) els.uploadDrawer.classList.remove('hidden');
  if (!els.uploadDrawer.querySelector('.upload-list')) {
    els.uploadDrawer.innerHTML = `
      <div class="upload-drawer-head">
        <div class="upload-drawer-heading">
          <span id="upload-drawer-title">${escapeHtml(t('upload.drawerTitle'))}</span>
          <span id="upload-summary" class="upload-summary"></span>
        </div>
        <div class="upload-drawer-head-actions">
          <button class="mini-btn upload-minimize-btn" type="button" data-minimize-upload title="${escapeHtml(t('upload.minimize'))}" aria-label="${escapeHtml(t('upload.minimize'))}">${ic('minimize')}</button>
          <button class="mini-btn" type="button" data-close-upload>${escapeHtml(t('action.close'))}</button>
        </div>
      </div>
      <div class="upload-list" id="upload-list"></div>
    `;
  }
  updateUploadMiniButton();
}

function updateUploadMiniButton() {
  if (!els.uploadMiniBtn) return;
  const summary = state.uploadSummary;
  if (!state.uploadDrawerMinimized || !summary) {
    els.uploadMiniBtn.classList.add('hidden');
    return;
  }
  const active = summary.completed < summary.total;
  const failed = summary.failed > 0;
  els.uploadMiniBtn.classList.remove('hidden');
  els.uploadMiniBtn.innerHTML = `
    <span class="upload-mini-icon">${active ? '<span class="spinner"></span>' : ic(failed ? 'alert' : 'check')}</span>
    <span class="upload-mini-badge">${summary.completed}/${summary.total}</span>
  `;
  const label = t('upload.progressLabel', {
    completed: summary.completed,
    total: summary.total,
  });
  els.uploadMiniBtn.title = label;
  els.uploadMiniBtn.setAttribute('aria-label', label);
}

function minimizeUploadDrawer() {
  if (!els.uploadDrawer.querySelector('.upload-list') || !state.uploadSummary) return;
  state.uploadDrawerMinimized = true;
  if (state.uploadDrawerTimer) {
    clearTimeout(state.uploadDrawerTimer);
    state.uploadDrawerTimer = null;
  }
  els.uploadDrawer.classList.add('hidden');
  updateUploadMiniButton();
}

function expandUploadDrawer() {
  if (!els.uploadDrawer.querySelector('.upload-list')) return;
  if (state.uploadDrawerTimer) {
    clearTimeout(state.uploadDrawerTimer);
    state.uploadDrawerTimer = null;
  }
  state.uploadDrawerMinimized = false;
  els.uploadDrawer.classList.remove('hidden');
  updateUploadMiniButton();
}

function updateUploadSummary({ total = 0, completed = 0, success = 0, failed = 0 } = {}) {
  state.uploadSummary = { total, completed, success, failed };
  const summary = $('#upload-summary');
  if (summary) {
    summary.textContent = t('upload.summary', { total, completed, success, failed });
  }
  updateUploadMiniButton();
}

function hideUploadDrawer() {
  if (state.uploadDrawerTimer) {
    clearTimeout(state.uploadDrawerTimer);
    state.uploadDrawerTimer = null;
  }
  state.uploadDrawerMinimized = false;
  state.uploadSummary = null;
  els.uploadDrawer.classList.add('hidden');
  els.uploadDrawer.innerHTML = '';
  els.uploadMiniBtn.classList.add('hidden');
}

function createUploadItem(name) {
  showUploadDrawer();
  const list = $('#upload-list');
  const item = document.createElement('div');
  item.className = 'upload-item';
  item.innerHTML = `
    <div class="upload-item-top">
      <span class="upload-item-name">${escapeHtml(name)}</span>
      <span class="upload-item-status">${escapeHtml(t('upload.waiting'))}</span>
    </div>
    <div class="progress-track"><div class="progress-fill"></div></div>
    <div class="upload-item-bytes"></div>
  `;
  list.appendChild(item);
  const status = item.querySelector('.upload-item-status');
  const fill = item.querySelector('.progress-fill');
  const bytes = item.querySelector('.upload-item-bytes');
  let totalBytes = 0;
  let uploadedBytes = 0;
  const renderBytes = () => {
    bytes.textContent = totalBytes
      ? `${formatBytes(uploadedBytes)} / ${formatBytes(totalBytes)}`
      : '';
  };
  return {
    setProgress(ratio, label = '', uploaded = null, total = null) {
      if (Number.isFinite(total) && total > 0) totalBytes = total;
      if (Number.isFinite(uploaded) && uploaded >= 0) {
        uploadedBytes = totalBytes ? Math.min(totalBytes, uploaded) : uploaded;
      }
      const pct = Math.round(Math.max(0, Math.min(1, ratio)) * 100);
      fill.style.width = `${pct}%`;
      status.textContent = label ? `${label} · ${pct}%` : `${pct}%`;
      renderBytes();
    },
    setStatus(text, mode = '') {
      status.textContent = text;
      item.classList.toggle('done', mode === 'done');
      item.classList.toggle('error', mode === 'error');
      if (mode === 'done') {
        fill.style.width = '100%';
        if (totalBytes) {
          uploadedBytes = totalBytes;
          renderBytes();
        }
      }
    },
  };
}

function createUploadId() {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
  } catch {
    // Fall back to a random client id when randomUUID is unavailable.
  }
  return `u-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

function uploadOne(file, folderId, itemApi) {
  return new Promise((resolve, reject) => {
    const uploadId = createUploadId();
    let finished = false;
    let pollTimer = null;
    let stallTimer = null;
    let serverPhaseActive = false;

    const clearStallTimer = () => {
      if (stallTimer) clearTimeout(stallTimer);
      stallTimer = null;
    };

    const stopProgress = () => {
      finished = true;
      if (pollTimer) clearTimeout(pollTimer);
      pollTimer = null;
      clearStallTimer();
    };

    const xhr = new XMLHttpRequest();

    const armStallTimer = () => {
      if (finished || serverPhaseActive) return;
      clearStallTimer();
      stallTimer = setTimeout(() => {
        if (finished || serverPhaseActive) return;
        stopProgress();
        try {
          xhr.abort();
        } catch {
          // Ignore abort errors; the upload is reported as stalled.
        }
        reject(new ApiError(t('upload.stalled'), 'UPLOAD_STALLED', 0));
      }, 90_000);
    };

    const pollProgress = async () => {
      if (finished) return;
      try {
        const response = await fetch(
          `/api/uploads/${encodeURIComponent(uploadId)}/progress`,
          { credentials: 'same-origin' },
        );
        if (response.status === 401) {
          stopProgress();
          handleSessionExpired();
          reject(new ApiError(t('upload.sessionExpired'), 'UNAUTHORIZED', 401));
          return;
        }
        if (response.ok) {
          const data = await response.json();
          if (finished) return;
          if (!serverPhaseActive) armStallTimer();
          if (data.phase === 'telegram' || data.phase === 'finalizing' || data.phase === 'done') {
            serverPhaseActive = true;
            clearStallTimer();
            const ratio = Math.min(0.99, Math.max(0, Number(data.ratio) || 0));
            itemApi.setProgress(
              ratio,
              t(data.phase === 'finalizing' ? 'upload.phaseFinalizing' : 'upload.phaseTelegram'),
              Number(data.uploaded) || 0,
              Number(data.total) || Number(file.size || 0),
            );
          }
        }
      } catch {
        // Transient progress poll failure; keep upload running.
      }
      if (!finished) pollTimer = setTimeout(pollProgress, 450);
    };

    xhr.open('POST', `/api/folders/${encodeURIComponent(folderId)}/upload`);
    xhr.withCredentials = true;
    xhr.setRequestHeader('X-Upload-Id', uploadId);
    const fileSize = Number(file.size || 0);
    itemApi.setProgress(0, t('upload.phaseSending'), 0, fileSize);
    armStallTimer();
    xhr.upload.onprogress = (event) => {
      if (finished || serverPhaseActive) return;
      armStallTimer();
      if (!event.lengthComputable) return;
      const ratio = event.loaded / event.total;
      itemApi.setProgress(
        Math.min(0.99, ratio),
        ratio >= 0.995 ? t('upload.phaseWaiting') : t('upload.phaseSending'),
        Math.round(ratio * fileSize),
        fileSize,
      );
    };
    xhr.onerror = () => {
      stopProgress();
      reject(new ApiError(t('upload.networkError'), 'NETWORK', 0));
    };
    xhr.onabort = () => {
      stopProgress();
      reject(new ApiError(t('upload.aborted'), 'ABORTED', 0));
    };
    xhr.onload = () => {
      stopProgress();
      let payload = null;
      try {
        payload = JSON.parse(xhr.responseText);
      } catch {
        payload = null;
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(payload?.file || null);
      } else if (xhr.status === 401) {
        handleSessionExpired();
        reject(new ApiError(t('upload.sessionExpired'), 'UNAUTHORIZED', 401));
      } else {
        reject(
          new ApiError(
            payload?.error || t('upload.httpFailed', { status: xhr.status }),
            payload?.code || 'UPLOAD_FAILED',
            xhr.status,
          ),
        );
      }
    };
    pollTimer = setTimeout(pollProgress, 350);
    const form = new FormData();
    form.append('file', file, file.name);
    xhr.send(form);
  });
}

function uploadOneChunked(file, folderId, itemApi) {
  return new Promise((resolve, reject) => {
    const uploadId = createUploadId();
    const fileSize = Number(file.size || 0);
    const totalChunks = Math.max(1, Math.ceil(fileSize / UPLOAD_CHUNK_SIZE));
    const encodedName = encodeURIComponent(file.name || 'file');
    const encodedType = encodeURIComponent(file.type || 'application/octet-stream');
    let nextIndex = 0;
    let currentXhr = null;
    let finished = false;
    let pollTimer = null;
    let stallTimer = null;
    let serverPhaseActive = false;
    let progressSeen = false;

    const clearStallTimer = () => {
      if (stallTimer) clearTimeout(stallTimer);
      stallTimer = null;
    };

    const stopProgress = () => {
      finished = true;
      if (pollTimer) clearTimeout(pollTimer);
      pollTimer = null;
      clearStallTimer();
    };

    const fail = (error) => {
      if (finished) return;
      stopProgress();
      reject(error);
    };

    const succeed = (uploadedFile) => {
      if (finished) return;
      stopProgress();
      resolve(uploadedFile);
    };

    const armStallTimer = () => {
      if (finished || serverPhaseActive) return;
      clearStallTimer();
      stallTimer = setTimeout(() => {
        if (finished || serverPhaseActive) return;
        const error = new ApiError(t('upload.stalled'), 'UPLOAD_STALLED', 0);
        try {
          currentXhr?.abort();
        } catch {
          // Ignore abort errors; the upload is reported as stalled.
        }
        fail(error);
      }, 90_000);
    };

    const pollProgress = async () => {
      if (finished) return;
      try {
        const response = await fetch(
          `/api/uploads/${encodeURIComponent(uploadId)}/progress`,
          { credentials: 'same-origin' },
        );
        if (response.status === 401) {
          stopProgress();
          handleSessionExpired();
          reject(new ApiError(t('upload.sessionExpired'), 'UNAUTHORIZED', 401));
          return;
        }
        if (response.status === 404 && progressSeen) {
          fail(new ApiError(t('upload.sessionExpired'), 'UPLOAD_SESSION_NOT_FOUND', 404));
          return;
        }
        if (response.ok) {
          const data = await response.json();
          if (finished) return;
          progressSeen = true;
          if (!serverPhaseActive) armStallTimer();
          if (data.phase === 'telegram' || data.phase === 'finalizing' || data.phase === 'done') {
            serverPhaseActive = true;
            clearStallTimer();
            const ratio = Math.min(0.99, Math.max(0, Number(data.ratio) || 0));
            itemApi.setProgress(
              data.phase === 'done' ? 1 : ratio,
              t(data.phase === 'finalizing' ? 'upload.phaseFinalizing' : 'upload.phaseTelegram'),
              Number(data.uploaded) || 0,
              Number(data.total) || fileSize,
            );
          }
          if (data.phase === 'done') {
            succeed(data.result || null);
            return;
          }
          if (data.phase === 'error') {
            fail(
              new ApiError(
                data.error || t('upload.defaultError'),
                data.code || 'UPLOAD_FAILED',
                0,
              ),
            );
            return;
          }
        }
      } catch {
        // Transient progress poll failure; keep the upload running.
      }
      if (!finished) pollTimer = setTimeout(pollProgress, 450);
    };

    const sendChunk = () => {
      if (finished || nextIndex >= totalChunks) return;
      const index = nextIndex;
      const start = index * UPLOAD_CHUNK_SIZE;
      const end = Math.min(fileSize, start + UPLOAD_CHUNK_SIZE);
      const blob = file.slice(start, end);
      const xhr = new XMLHttpRequest();
      currentXhr = xhr;
      xhr.open('POST', `/api/folders/${encodeURIComponent(folderId)}/upload/chunk`);
      xhr.withCredentials = true;
      xhr.setRequestHeader('X-Upload-Id', uploadId);
      xhr.setRequestHeader('X-Chunk-Index', String(index));
      xhr.setRequestHeader('X-Chunk-Count', String(totalChunks));
      xhr.setRequestHeader('X-File-Size', String(fileSize));
      xhr.setRequestHeader('X-File-Name', encodedName);
      xhr.setRequestHeader('X-File-Type', encodedType);
      armStallTimer();
      xhr.upload.onprogress = (event) => {
        if (finished || serverPhaseActive) return;
        armStallTimer();
        if (!event.lengthComputable) return;
        const chunkUploaded = Math.round((event.loaded / event.total) * blob.size);
        const uploaded = Math.min(fileSize, start + chunkUploaded);
        const ratio = fileSize ? uploaded / fileSize : 1;
        itemApi.setProgress(
          Math.min(0.99, ratio),
          ratio >= 0.995 ? t('upload.phaseWaiting') : t('upload.phaseSending'),
          uploaded,
          fileSize,
        );
      };
      xhr.onerror = () => fail(new ApiError(t('upload.networkError'), 'NETWORK', 0));
      xhr.onabort = () => fail(new ApiError(t('upload.aborted'), 'ABORTED', 0));
      xhr.onload = () => {
        if (finished) return;
        let payload = null;
        try {
          payload = JSON.parse(xhr.responseText);
        } catch {
          payload = null;
        }
        if (xhr.status >= 200 && xhr.status < 300) {
          nextIndex = index + 1;
          if (index >= totalChunks - 1) {
            itemApi.setProgress(0.99, t('upload.phaseWaiting'), fileSize, fileSize);
            return;
          }
          sendChunk();
          return;
        }
        if (xhr.status === 401) {
          handleSessionExpired();
          fail(new ApiError(t('upload.sessionExpired'), 'UNAUTHORIZED', 401));
          return;
        }
        fail(
          new ApiError(
            payload?.error || t('upload.httpFailed', { status: xhr.status }),
            payload?.code || 'UPLOAD_FAILED',
            xhr.status,
          ),
        );
      };
      const form = new FormData();
      form.append('file', blob, `chunk-${index}.part`);
      xhr.send(form);
    };

    pollTimer = setTimeout(pollProgress, 450);
    sendChunk();
  });
}

async function handleUploadFiles(fileList) {
  const files = [...fileList].filter((file) => file && file.name);
  if (!files.length) return;
  const folder = activeFolder();
  if (!folder) {
    toast(t('upload.openFolderFirst'), 'info');
    return;
  }
  if (state.uploadDrawerTimer) {
    clearTimeout(state.uploadDrawerTimer);
    state.uploadDrawerTimer = null;
  }
  showUploadDrawer({ expand: true });
  updateUploadSummary({ total: files.length, completed: 0, success: 0, failed: 0 });
  let successCount = 0;
  let completedCount = 0;
  const errors = [];
  for (const file of files) {
    const itemApi = createUploadItem(file.name);
    itemApi.setStatus(t('upload.uploading'));
    try {
      const uploader =
        Number(file.size || 0) > UPLOAD_CHUNK_THRESHOLD ? uploadOneChunked : uploadOne;
      await uploader(file, folder.id, itemApi);
      itemApi.setStatus(t('upload.done'), 'done');
      successCount += 1;
    } catch (error) {
      itemApi.setStatus(error.message || t('upload.failed'), 'error');
      errors.push({ name: file.name, message: error.message || t('upload.defaultError') });
      completedCount += 1;
      updateUploadSummary({
        total: files.length,
        completed: completedCount,
        success: successCount,
        failed: errors.length,
      });
      if (error.status === 401) break;
      continue;
    }
    completedCount += 1;
    updateUploadSummary({
      total: files.length,
      completed: completedCount,
      success: successCount,
      failed: errors.length,
    });
  }
  if (successCount > 0) {
    toast(t('upload.successToast', { count: successCount, folder: folder.name }), 'success');
    await refreshFolders();
    await loadFiles({ silent: true });
  }
  if (errors.length > 0) {
    toast(t('upload.errorsToast', { count: errors.length, error: errors[0].message }), 'error');
  }
  state.uploadDrawerTimer = setTimeout(() => {
    if (state.uploadDrawerMinimized) return;
    hideUploadDrawer();
  }, errors.length ? 8000 : 4500);
}

// ---------------------------------------------------------------------------
// Sync actions
// ---------------------------------------------------------------------------

function openFolder(folderId, { closeMobile = true } = {}) {
  const id = String(folderId);
  if (closeMobile) closeSidebar();
  if (id === state.activeFolderId) {
    if (id === OVERVIEW_ID && state.search.trim()) {
      state.search = '';
      els.searchInput.value = '';
      state.page = 1;
      updateHeader();
      renderContent();
      loadFiles();
    }
    return;
  }
  const target = state.folders.find((folder) => folder.id === id);
  if (target) {
    let expanded = false;
    for (const ancestor of folderAncestors(target)) {
      if (state.collapsedFolders.delete(ancestor.id)) expanded = true;
    }
    if (expanded) saveCollapsedFolders();
  }
  state.activeFolderId = id;
  clearSelectionState();
  state.page = 1;
  state.search = '';
  state.activeSync = null;
  els.searchInput.value = '';
  saveLocal('active_folder', id);
  state.files = [];
  state.fileMap = new Map();
  state.total = 0;
  state.totalPages = 1;
  renderSidebar();
  updateHeader();
  renderContent();
  loadFiles();
}

async function syncFolderById(folderId) {
  try {
    const data = await api(`/api/folders/${encodeURIComponent(folderId)}/sync`, { method: 'POST' });
    if (String(folderId) === state.activeFolderId) {
      state.activeSync = data.sync || { syncing: true };
    }
    updateSyncUI();
    startPollingIfNeeded();
    await loadFiles({ silent: true });
  } catch (error) {
    toast(error.message, 'error');
    updateSyncUI();
  }
}

async function syncActiveFolder() {
  if (state.activeFolderId === OVERVIEW_ID) {
    return syncAllFolders();
  }
  const folder = activeFolder();
  if (!folder) return;
  await syncFolderById(folder.id);
}

async function syncAllFolders() {
  try {
    toast(t('sync.startingAll'), 'info');
    const overview = await api('/api/sync', { method: 'POST' });
    state.sync = overview;
    updateSyncUI();
    startPollingIfNeeded();
    await loadFiles({ silent: true });
  } catch (error) {
    toast(error.message, 'error');
  }
}

// ---------------------------------------------------------------------------
// Event wiring
// ---------------------------------------------------------------------------

function bindEvents() {
  els.settingsBtn.addEventListener('click', openSettingsModal);
  els.backupBtn.addEventListener('click', openBackupModal);

  els.themeToggleBtn.addEventListener('click', () => {
    setTheme(state.theme === 'light' ? 'dark' : 'light');
  });

  els.logoutBtn.addEventListener('click', () => {
    openConfirmModal({
      title: t('logout.title'),
      message: t('logout.message'),
      confirmLabel: t('logout.confirm'),
      danger: false,
      iconName: 'logout',
      onConfirm: async () => {
        await api('/api/auth/logout', { method: 'POST' });
        window.location.reload();
      },
    });
  });

  els.disconnectTelegramBtn.addEventListener('click', () => {
    openConfirmModal({
      title: t('disconnect.title'),
      message: t('disconnect.message'),
      confirmLabel: t('disconnect.confirm'),
      danger: true,
      iconName: 'disconnect',
      onConfirm: async () => {
        const result = await api('/api/telegram/logout', { method: 'POST' });
        state.status = result.status;
        state.folders = [];
        state.files = [];
        state.discoveryRequested = false;
        hideUploadDrawer();
        showTelegramConnect(result.telegram);
      },
    });
  });

  els.archiveFoldersBtn.addEventListener('click', () => {
    openConfirmModal({
      title: t('archive.title'),
      message: t('archive.message'),
      confirmLabel: t('archive.confirm'),
      danger: false,
      iconName: 'archive',
      onConfirm: async () => {
        const result = await api('/api/folders/archive', { method: 'POST' });
        if (result.archived > 0) {
          toast(t('archive.success', { count: result.archived }), 'success');
        } else if (result.total === 0) {
          toast(t('archive.empty'), 'info');
        } else {
          toast(t('archive.none'), 'error');
        }
        if (result.skipped > 0) {
          toast(t('archive.skipped', { count: result.skipped }), 'error');
        }
      },
    });
  });

  els.newFolderBtn.addEventListener('click', () => {
    closeSidebar();
    openNewFolderModal();
  });

  els.newFolderInlineBtn.addEventListener('click', () => {
    const folder = activeFolder();
    openNewFolderModal(folder ? folder.id : '');
  });

  els.menuBtn.addEventListener('click', openSidebar);
  els.sidebarCloseBtn.addEventListener('click', closeSidebar);
  els.sidebarOverlay.addEventListener('click', closeSidebar);

  els.folderNav.addEventListener('click', (event) => {
    const toggle = event.target.closest('[data-toggle-folder]');
    if (toggle) {
      event.stopPropagation();
      const id = toggle.dataset.toggleFolder;
      if (state.collapsedFolders.has(id)) state.collapsedFolders.delete(id);
      else state.collapsedFolders.add(id);
      saveCollapsedFolders();
      renderSidebar();
      return;
    }
    const button = event.target.closest('[data-folder-id]');
    if (!button) return;
    openFolder(button.dataset.folderId);
  });

  els.backToFoldersBtn.addEventListener('click', () => {
    const folder = activeFolder();
    const parent = parentFolderOf(folder);
    openFolder(parent ? parent.id : OVERVIEW_ID, { closeMobile: false });
  });

  els.folderBreadcrumb.addEventListener('click', (event) => {
    if (event.target.closest('[data-breadcrumb-overview]')) {
      openFolder(OVERVIEW_ID, { closeMobile: false });
      return;
    }
    const crumb = event.target.closest('[data-breadcrumb-folder]');
    if (crumb) openFolder(crumb.dataset.breadcrumbFolder, { closeMobile: false });
  });

  els.deleteFolderBtn.addEventListener('click', openDeleteFolderModal);
  els.renameFolderBtn.addEventListener('click', openRenameFolderModal);
  els.moveFolderBtn.addEventListener('click', openMoveFolderModal);

  let searchTimer = null;
  els.searchInput.addEventListener('input', () => {
    // Capture the query immediately so an unrelated header refresh while the
    // debounce timer is pending cannot reset the field back to the old query.
    if (state.selectionMode) exitSelectionMode({ render: false });
    state.search = els.searchInput.value.trim();
    state.page = 1;
    if (searchTimer) clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      loadFiles();
    }, 250);
  });
  els.searchInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      if (state.selectionMode) exitSelectionMode({ render: false });
      if (searchTimer) clearTimeout(searchTimer);
      state.search = els.searchInput.value.trim();
      state.page = 1;
      loadFiles();
    } else if (event.key === 'Escape') {
      if (state.selectionMode) exitSelectionMode({ render: false });
      els.searchInput.value = '';
      state.search = '';
      state.page = 1;
      loadFiles();
    }
  });

  els.searchScopeBtn.addEventListener('click', () => {
    if (state.selectionMode) exitSelectionMode({ render: false });
    state.searchScope = state.searchScope === 'all' ? 'folder' : 'all';
    saveLocal('search_scope', state.searchScope);
    updateHeader();
    if (state.search) {
      state.page = 1;
      loadFiles();
    }
  });

  els.selectBtn.addEventListener('click', () => {
    if (state.selectionMode) {
      exitSelectionMode();
      return;
    }
    state.selectionMode = true;
    state.selectedFiles.clear();
    updateHeader();
    updateSelectionUI();
    renderContent();
  });

  els.selectAllBtn.addEventListener('click', () => {
    if (!state.selectionMode) return;
    for (const file of state.files) {
      if (file?.key) state.selectedFiles.set(file.key, selectionEntry(file));
    }
    renderContent();
    updateSelectionUI();
  });

  els.selectClearBtn.addEventListener('click', () => {
    if (!state.selectionMode) return;
    state.selectedFiles.clear();
    renderContent();
    updateSelectionUI();
  });

  els.selectionDownloadBtn.addEventListener('click', downloadSelectedArchive);

  els.folderFilterSelect.addEventListener('change', () => {
    state.folderFilter = els.folderFilterSelect.value;
    saveLocal('folder_filter', state.folderFilter);
    renderContent();
  });

  els.sortSelect.addEventListener('change', () => {
    state.sort = els.sortSelect.value;
    saveLocal('sort', state.sort);
    state.page = 1;
    loadFiles();
  });

  els.sortOrderBtn.addEventListener('click', () => {
    state.order = state.order === 'asc' ? 'desc' : 'asc';
    saveLocal('order', state.order);
    updateHeader();
    state.page = 1;
    loadFiles();
  });

  els.viewToggleBtn.addEventListener('click', () => {
    state.view = state.view === 'grid' ? 'list' : 'grid';
    saveLocal('view', state.view);
    updateHeader();
    renderContent();
  });

  els.refreshBtn.addEventListener('click', syncActiveFolder);
  els.syncAllBtn.addEventListener('click', syncAllFolders);

  els.syncBanner.addEventListener('click', (event) => {
    if (event.target.closest('[data-sync-retry]')) syncActiveFolder();
  });

  els.uploadBtn.addEventListener('click', () => {
    if (!activeFolder()) return;
    els.fileInput.click();
  });
  els.fileInput.addEventListener('change', () => {
    const files = [...els.fileInput.files];
    els.fileInput.value = '';
    handleUploadFiles(files);
  });

  els.contentArea.addEventListener('click', (event) => {
    if (event.target.closest('.file-select-box')) {
      event.stopPropagation();
      return;
    }
    if (event.target.closest('[data-reset-folder-filter]')) {
      state.folderFilter = 'all';
      saveLocal('folder_filter', state.folderFilter);
      els.folderFilterSelect.value = 'all';
      renderContent();
      return;
    }
    if (event.target.closest('[data-empty-upload]')) {
      els.fileInput.click();
      return;
    }
    if (event.target.closest('[data-empty-new-folder]')) {
      openNewFolderModal();
      return;
    }
    if (event.target.closest('[data-retry-load]')) {
      loadFiles();
      return;
    }
    if (event.target.closest('[data-sync-retry]')) {
      syncActiveFolder();
      return;
    }
    const overviewSync = event.target.closest('[data-overview-sync]');
    if (overviewSync) {
      event.stopPropagation();
      syncFolderById(overviewSync.dataset.overviewSync);
      return;
    }
    const openFolderEl = event.target.closest('[data-open-folder]');
    if (openFolderEl) {
      openFolder(openFolderEl.dataset.openFolder);
      return;
    }
    const actionEl = event.target.closest('[data-action]');
    const item = event.target.closest('[data-file-key]');
    if (item) {
      const file = state.fileMap.get(item.dataset.fileKey);
      if (actionEl) {
        event.stopPropagation();
        handleFileAction(actionEl.dataset.action, file);
      } else if (file && state.selectionMode) {
        toggleFileSelection(file, item);
      } else if (file) {
        openPreview(file);
      }
    }
  });

  els.contentArea.addEventListener('change', (event) => {
    const input = event.target.closest('input[data-select-file]');
    if (!input) return;
    const item = input.closest('[data-file-key]');
    const file = state.fileMap.get(input.dataset.selectFile);
    if (!file) return;
    if (input.checked) state.selectedFiles.set(file.key, selectionEntry(file));
    else state.selectedFiles.delete(file.key);
    syncSelectionClasses(item, input.checked);
    updateSelectionUI();
  });

  els.contentArea.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    if (event.target.closest('button, a, input, textarea, select')) return;
    const item = event.target.closest('[data-file-key]');
    if (!item) return;
    event.preventDefault();
    const file = state.fileMap.get(item.dataset.fileKey);
    if (!file) return;
    if (state.selectionMode) toggleFileSelection(file, item);
    else openPreview(file);
  });

  els.contentArea.addEventListener(
    'error',
    (event) => {
      const target = event.target;
      if (target instanceof HTMLImageElement && target.closest('.file-preview')) {
        target.closest('.file-preview').classList.add('image-failed');
      }
    },
    true,
  );

  els.uploadDrawer.addEventListener('click', (event) => {
    if (event.target.closest('[data-close-upload]')) hideUploadDrawer();
    else if (event.target.closest('[data-minimize-upload]')) minimizeUploadDrawer();
  });

  els.uploadMiniBtn.addEventListener('click', expandUploadDrawer);

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      const confirmLayer = els.modalRoot.querySelector('.confirm-overlay');
      if (confirmLayer) {
        confirmLayer.remove();
        return;
      }
      if (!els.modalRoot.classList.contains('hidden')) {
        closeModal();
        return;
      }
      if (state.selectionMode) {
        exitSelectionMode();
        return;
      }
      if (els.sidebar.classList.contains('open')) closeSidebar();
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      if (!els.driveShell.classList.contains('hidden')) {
        event.preventDefault();
        els.searchInput.focus();
        els.searchInput.select();
      }
    }
  });

  // Drag and drop upload
  let dragDepth = 0;
  const hasFiles = (event) => [...(event.dataTransfer?.types || [])].includes('Files');
  const showDrop = () => {
    const folder = activeFolder();
    els.dropTargetLabel.textContent = folder ? t('drop.target', { name: folder.name }) : '';
    els.dropOverlay.classList.remove('hidden');
    els.contentArea.classList.add('dragging');
  };
  const hideDrop = () => {
    dragDepth = 0;
    els.dropOverlay.classList.add('hidden');
    els.contentArea.classList.remove('dragging');
  };
  els.driveShell.addEventListener('dragenter', (event) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    dragDepth += 1;
    showDrop();
  });
  els.driveShell.addEventListener('dragover', (event) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  });
  els.driveShell.addEventListener('dragleave', (event) => {
    if (!hasFiles(event)) return;
    dragDepth -= 1;
    if (dragDepth <= 0) hideDrop();
  });
  els.driveShell.addEventListener('drop', (event) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    hideDrop();
    const files = [...(event.dataTransfer?.files || [])];
    if (files.length) handleUploadFiles(files);
  });
}

function openSidebar() {
  els.sidebar.classList.add('open');
  els.sidebarOverlay.classList.remove('hidden');
}

function closeSidebar() {
  els.sidebar.classList.remove('open');
  els.sidebarOverlay.classList.add('hidden');
}

async function init() {
  cacheElements();
  initLanguage();
  setTheme(state.theme);
  bindEvents();
  showScreen('boot');
  try {
    const auth = await api('/api/auth/status');
    state.auth = auth;
    if (auth.requiresSetup) {
      showSetup();
    } else if (!auth.authenticated) {
      showLogin();
    } else {
      await bootDrive();
    }
  } catch (error) {
    showScreen('auth');
    els.authContent.innerHTML = `
      <h1 class="auth-title">${t('init.errorTitle')}</h1>
      <p class="auth-subtitle">${escapeHtml(error.message || t('init.errorDefault'))}</p>
      <button class="primary-btn btn-block" type="button" id="retry-init">${ic('refresh')} ${t('init.reload')}</button>
    `;
    $('#retry-init')?.addEventListener('click', () => window.location.reload());
  }
}

init();
