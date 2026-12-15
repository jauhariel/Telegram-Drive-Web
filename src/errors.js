export class HttpError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
  }
}

export function normalizeTelegramError(error) {
  const raw =
    error?.errorMessage ||
    error?.message ||
    (typeof error === 'string' ? error : '') ||
    'Telegram request failed';

  const code = String(raw).split(/[:\s]/)[0];

  if (code === 'SESSION_PASSWORD_NEEDED') {
    return new HttpError(409, 'PASSWORD_REQUIRED', 'This account has two-step verification enabled.');
  }
  if (code === 'PHONE_CODE_INVALID') {
    return new HttpError(400, 'PHONE_CODE_INVALID', 'The Telegram login code is incorrect.');
  }
  if (code === 'PHONE_CODE_EXPIRED' || code === 'PHONE_CODE_EMPTY') {
    return new HttpError(400, 'PHONE_CODE_EXPIRED', 'The login code expired. Request a new code.');
  }
  if (code === 'PASSWORD_HASH_INVALID') {
    return new HttpError(401, 'INVALID_PASSWORD', 'The two-step verification password is incorrect.');
  }
  if (code === 'PHONE_NUMBER_INVALID') {
    return new HttpError(400, 'PHONE_NUMBER_INVALID', 'Enter a valid phone number in international format.');
  }
  if (code === 'PHONE_NUMBER_BANNED' || code === 'USER_DEACTIVATED_BAN') {
    return new HttpError(403, 'ACCOUNT_UNAVAILABLE', 'Telegram refused this account for the login flow.');
  }
  if (code === 'AUTH_KEY_DUPLICATED') {
    return new HttpError(
      401,
      'SESSION_INVALID',
      'Telegram mengakhiri sesi ini karena terdeteksi dipakai dari beberapa koneksi sekaligus. Hubungkan ulang akun Telegram.',
    );
  }
  if (
    code === 'AUTH_KEY_UNREGISTERED' ||
    code === 'SESSION_REVOKED' ||
    code === 'SESSION_EXPIRED' ||
    code === 'AUTH_KEY_INVALID'
  ) {
    return new HttpError(401, 'SESSION_INVALID', 'The Telegram session is no longer valid. Connect again.');
  }
  if (code.startsWith('FLOOD_WAIT_')) {
    const seconds = Number.parseInt(code.slice('FLOOD_WAIT_'.length), 10);
    return new HttpError(
      429,
      'FLOOD_WAIT',
      `Telegram rate limit reached. Try again in ${Number.isFinite(seconds) ? seconds : 'a few'} seconds.`,
    );
  }
  if (code.startsWith('CHAT_WRITE_FORBIDDEN') || code === 'CHAT_ADMIN_REQUIRED') {
    return new HttpError(403, 'CHAT_FORBIDDEN', 'Your Telegram account cannot modify this channel.');
  }
  if (code === 'CHANNEL_PRIVATE' || code === 'CHANNEL_INVALID' || code === 'PEER_ID_INVALID') {
    return new HttpError(409, 'FOLDER_UNAVAILABLE', 'This folder is unavailable in your Telegram dialogs.');
  }
  if (code === 'CHAT_TITLE_EMPTY') {
    return new HttpError(400, 'INVALID_NAME', 'Folder name cannot be empty.');
  }
  if (code === 'CHAT_ABOUT_TOO_LONG') {
    return new HttpError(400, 'INVALID_NAME', 'Folder name is too long.');
  }
  if (code === 'MESSAGE_ID_INVALID') {
    return new HttpError(404, 'FILE_NOT_FOUND', 'The file message no longer exists.');
  }
  if (code === 'FILE_REFERENCE_EXPIRED') {
    return new HttpError(409, 'FILE_REFERENCE_EXPIRED', 'Telegram file reference expired. Refresh the folder and retry.');
  }
  if (code === 'EMAIL_REQUIRED' || code === 'EMAIL_SETUP_REQUIRED' || code === 'EMAIL_CODE_REQUIRED') {
    return new HttpError(
      409,
      'EMAIL_REQUIRED',
      'Telegram requested email verification for this login. Sign in once with the desktop app or official client first, then connect again.',
    );
  }
  if (/timed out|ECONNREFUSED|ECONNRESET|ENOTFOUND|EAI_AGAIN|socket|connection.*(?:lost|closed|failed)/i.test(raw)) {
    return new HttpError(
      503,
      'TELEGRAM_UNREACHABLE',
      'Tidak dapat terhubung ke Telegram. Periksa koneksi server, atau atur TELEGRAM_TRANSPORT=websocket / TELEGRAM_PROXY_URL di .env lalu coba lagi.',
    );
  }
  const message = String(error?.message || raw).replace(/\s+/g, ' ').slice(0, 300);
  return new HttpError(502, 'TELEGRAM_ERROR', message || 'Telegram request failed');
}
