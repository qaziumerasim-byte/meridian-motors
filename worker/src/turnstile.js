import { ApiError } from './errors.js';

const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const VERIFY_TIMEOUT_MS = 8000;

/* Server-side verification only. A token is accepted once by Cloudflare, so a
   replayed token fails with `timeout-or-duplicate`; expiry is enforced by
   Cloudflare too. Failures never surface Cloudflare's error codes. */
export async function verifyTurnstile(config, token, ip, fetchImpl, expectedAction) {
  if (!config.turnstileSecret) return true;
  const value = String(token || '');
  if (!value || value.length > 2048) {
    throw new ApiError(403, 'TURNSTILE_REQUIRED', 'A Turnstile verification token is required.');
  }

  const fetcher = fetchImpl || fetch;
  const form = new FormData();
  form.append('secret', config.turnstileSecret);
  form.append('response', value);
  if (ip && ip !== 'unknown') form.append('remoteip', ip);

  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), VERIFY_TIMEOUT_MS) : null;
  let response;
  try {
    response = await fetcher(SITEVERIFY, {
      method: 'POST',
      body: form,
      signal: controller ? controller.signal : undefined
    });
  } catch (error) {
    throw new ApiError(503, 'TURNSTILE_UNAVAILABLE', 'Turnstile could not be verified. Try again shortly.');
  } finally {
    if (timer) clearTimeout(timer);
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch (error) {
    payload = null;
  }

  if (!response.ok || !payload || payload.success !== true) {
    throw new ApiError(403, 'TURNSTILE_FAILED', 'Turnstile verification failed. Reload the page and try again.');
  }

  /* When the widget declares an action, it must match this endpoint, so a token
     minted for one surface cannot be replayed against another. */
  if (expectedAction && payload.action && payload.action !== expectedAction) {
    throw new ApiError(403, 'TURNSTILE_FAILED', 'Turnstile verification failed. Reload the page and try again.');
  }

  return true;
}
