import { config } from './config.js';
import { hashPassword, randomToken, sha256, verifyPassword } from './crypto.js';
import { turnstilePublicConfig, verifyTurnstile } from './turnstile.js';

function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

export const COOKIE_NAME = 'tdw_session';
const PASSWORD_SETTING = 'admin_password_hash';

function parseCookies(header) {
  const cookies = {};
  for (const part of String(header || '').split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    const key = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (!key) continue;
    try {
      cookies[key] = decodeURIComponent(value);
    } catch {
      cookies[key] = value;
    }
  }
  return cookies;
}

function resolveSecure(req) {
  if (typeof config.cookieSecure === 'boolean') return config.cookieSecure;
  return Boolean(req.secure);
}

function createAppSession(req, res, store) {
  const token = randomToken(32);
  const expiresAt = Math.floor(Date.now() / 1000) + config.sessionDays * 86400;
  store.createSession(sha256(token), expiresAt);
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: resolveSecure(req),
    path: '/',
    maxAge: config.sessionDays * 86400 * 1000,
  });
  return token;
}

export function getSessionFromRequest(req, store) {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[COOKIE_NAME];
  if (!token || token.length > 256) return null;
  const tokenHash = sha256(token);
  const session = store.getSession(tokenHash);
  if (!session) return null;
  return { token, tokenHash, session };
}

export function hasAdminPassword(store) {
  return Boolean(store.getSetting(PASSWORD_SETTING));
}

export function requireAuth(store) {
  return (req, res, next) => {
    const active = getSessionFromRequest(req, store);
    if (!active) {
      return res.status(401).json({ error: 'Authentication required', code: 'UNAUTHORIZED' });
    }
    req.auth = active;
    return next();
  };
}

/**
 * Reject cross-site state-changing requests. SameSite cookies already block
 * most of these; checking Origin additionally protects when a reverse proxy
 * or browser policy is relaxed.
 */
export function sameOriginGuard(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.get('origin');
  if (!origin || origin === 'null') return next();
  const expected = config.publicUrl || `${req.protocol}://${req.get('host')}`;
  if (origin !== expected) {
    return res.status(403).json({ error: 'Cross-origin request refused', code: 'BAD_ORIGIN' });
  }
  return next();
}

const loginAttempts = new Map();

function pruneAttempts(now) {
  if (loginAttempts.size < 200) return;
  for (const [key, entry] of loginAttempts) {
    if (entry.resetAt <= now) loginAttempts.delete(key);
  }
}

function loginBlocked(ip) {
  const now = Date.now();
  pruneAttempts(now);
  const entry = loginAttempts.get(ip);
  if (!entry) return false;
  if (entry.resetAt <= now) {
    loginAttempts.delete(ip);
    return false;
  }
  return entry.count >= 10;
}

function recordLoginFailure(ip) {
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const entry = loginAttempts.get(ip);
  if (!entry || entry.resetAt <= now) {
    loginAttempts.set(ip, { count: 1, resetAt: now + windowMs });
  } else {
    entry.count += 1;
  }
}

function clearLoginFailures(ip) {
  loginAttempts.delete(ip);
}

export function registerAuthRoutes(app, store) {
  app.get('/api/auth/status', (req, res) => {
    const requiresSetup = !hasAdminPassword(store);
    const active = requiresSetup ? null : getSessionFromRequest(req, store);
    res.json({
      requiresSetup,
      authenticated: Boolean(active),
      demoMode: config.demoMode,
      version: config.version,
      turnstile: turnstilePublicConfig(config),
    });
  });

  app.post(
    '/api/auth/setup',
    asyncRoute(async (req, res) => {
      if (hasAdminPassword(store)) {
        return res.status(409).json({
          error: 'Admin password is already configured',
          code: 'ALREADY_CONFIGURED',
        });
      }
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      if (password.length < 8) {
        return res.status(400).json({
          error: 'Use a password with at least 8 characters',
          code: 'PASSWORD_TOO_SHORT',
        });
      }
      if (password.length > 256) {
        return res.status(400).json({ error: 'Password is too long', code: 'PASSWORD_TOO_LONG' });
      }
      await verifyTurnstile({
        token: req.body?.turnstileToken,
        remoteIp: req.ip || req.socket?.remoteAddress,
        appConfig: config,
      });
      store.setSetting(PASSWORD_SETTING, hashPassword(password));
      createAppSession(req, res, store);
      return res.json({ ok: true });
    }),
  );

  app.post(
    '/api/auth/login',
    asyncRoute(async (req, res) => {
      const stored = store.getSetting(PASSWORD_SETTING);
      if (!stored) {
        return res.status(409).json({
          error: 'Initial setup has not been completed',
          code: 'SETUP_REQUIRED',
        });
      }
      const ip = req.ip || req.socket?.remoteAddress || 'unknown';
      if (loginBlocked(ip)) {
        return res.status(429).json({
          error: 'Too many login attempts. Try again later.',
          code: 'RATE_LIMITED',
        });
      }
      await verifyTurnstile({
        token: req.body?.turnstileToken,
        remoteIp: ip,
        appConfig: config,
      });
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      if (!verifyPassword(password, stored)) {
        recordLoginFailure(ip);
        await new Promise((resolve) => setTimeout(resolve, 250));
        return res.status(401).json({ error: 'Incorrect password', code: 'INVALID_PASSWORD' });
      }
      clearLoginFailures(ip);
      createAppSession(req, res, store);
      return res.json({ ok: true });
    }),
  );

  app.post('/api/auth/logout', (req, res) => {
    const active = getSessionFromRequest(req, store);
    if (active) store.deleteSession(active.tokenHash);
    res.clearCookie(COOKIE_NAME, { path: '/' });
    res.json({ ok: true });
  });

  app.post(
    '/api/auth/password',
    asyncRoute(async (req, res) => {
      const active = getSessionFromRequest(req, store);
      if (!active) {
        return res.status(401).json({ error: 'Authentication required', code: 'UNAUTHORIZED' });
      }
      const stored = store.getSetting(PASSWORD_SETTING);
      const currentPassword =
        typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
      const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
      if (!stored || !verifyPassword(currentPassword, stored)) {
        return res
          .status(401)
          .json({ error: 'Current password is incorrect', code: 'INVALID_CURRENT_PASSWORD' });
      }
      if (newPassword.length < 8) {
        return res.status(400).json({
          error: 'Use a password with at least 8 characters',
          code: 'PASSWORD_TOO_SHORT',
        });
      }
      if (newPassword.length > 256) {
        return res.status(400).json({ error: 'Password is too long', code: 'PASSWORD_TOO_LONG' });
      }
      store.setSetting(PASSWORD_SETTING, hashPassword(newPassword));
      store.deleteOtherSessions(active.tokenHash);
      return res.json({ ok: true });
    }),
  );

  app.post('/api/auth/logout-others', (req, res) => {
    const active = getSessionFromRequest(req, store);
    if (!active) {
      return res.status(401).json({ error: 'Authentication required', code: 'UNAUTHORIZED' });
    }
    store.deleteOtherSessions(active.tokenHash);
    return res.json({ ok: true });
  });
}
