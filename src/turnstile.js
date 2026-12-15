import { HttpError } from './errors.js';

export function isTurnstileEnabled(appConfig) {
  return Boolean(appConfig?.turnstileSiteKey && appConfig?.turnstileSecretKey);
}

export function turnstilePublicConfig(appConfig) {
  const enabled = isTurnstileEnabled(appConfig);
  return {
    enabled,
    siteKey: enabled ? appConfig.turnstileSiteKey : null,
  };
}

/**
 * Verify a Cloudflare Turnstile token server-side. When captcha keys are not
 * configured this is a no-op; when they are configured it fails closed so a
 * verification outage or malformed token never grants access.
 */
export async function verifyTurnstile({
  token,
  remoteIp,
  appConfig,
  fetchImpl = fetch,
}) {
  if (!isTurnstileEnabled(appConfig)) return { ok: true, skipped: true };
  const value = typeof token === 'string' ? token.trim() : '';
  if (!value || value.length > 4096) {
    throw new HttpError(
      400,
      'CAPTCHA_REQUIRED',
      'Complete the Cloudflare captcha verification first.',
    );
  }
  const params = new URLSearchParams();
  params.set('secret', appConfig.turnstileSecretKey);
  params.set('response', value);
  if (remoteIp && String(remoteIp).length <= 64) params.set('remoteip', String(remoteIp));

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  timer.unref?.();
  let response;
  try {
    response = await fetchImpl(appConfig.turnstileVerifyUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params,
      signal: controller.signal,
    });
  } catch {
    throw new HttpError(
      502,
      'CAPTCHA_UNAVAILABLE',
      'Could not verify the captcha right now. Please try again.',
    );
  } finally {
    clearTimeout(timer);
  }
  let result = null;
  try {
    result = await response.json();
  } catch {
    // Treated as a verification failure below.
  }
  if (!response.ok) {
    throw new HttpError(
      502,
      'CAPTCHA_UNAVAILABLE',
      'Could not verify the captcha right now. Please try again.',
    );
  }
  if (!result || result.success !== true) {
    throw new HttpError(400, 'CAPTCHA_FAILED', 'Captcha verification failed. Please try again.');
  }
  return { ok: true };
}
