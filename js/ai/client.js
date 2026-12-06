/* Browser client for the QUA Worker. Only public configuration lives here. */

import { AI_CONFIG, aiConfigured } from '../config.js';

export class AIError extends Error {
  constructor(code, message, status) {
    super(message);
    this.name = 'AIError';
    this.code = code;
    this.status = status || 0;
  }
}

async function request(path, payload, options = {}) {
  if (!aiConfigured()) {
    throw new AIError('AI_NOT_CONFIGURED', 'The AI backend is not connected.');
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), options.timeout || 25000);

  try {
    const response = await fetch(AI_CONFIG.workerUrl.replace(/\/$/, '') + path, {
      method: 'POST',
      mode: 'cors',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal
    });

    let body = null;
    try { body = await response.json(); } catch (error) { body = null; }

    if (!response.ok || !body || body.ok === false) {
      const code = body && body.error && body.error.code ? body.error.code : 'AI_HTTP_' + response.status;
      const message = body && body.error && body.error.message
        ? body.error.message
        : 'The AI service returned an error.';
      throw new AIError(code, message, response.status);
    }
    return body;
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new AIError('AI_TIMEOUT', 'The AI service took too long to respond.');
    }
    if (error instanceof AIError) throw error;
    throw new AIError('AI_NETWORK', 'The AI service could not be reached.');
  } finally {
    window.clearTimeout(timeout);
  }
}

export function askAdvisor(payload) {
  return request('/api/advisor', payload);
}

export function askTruth(payload) {
  return request('/api/truth', payload);
}

export function askMarket(payload) {
  return request('/api/market', payload);
}

export function askVision(payload) {
  return request('/api/vision', payload, { timeout: 30000 });
}

export function health() {
  if (!aiConfigured()) return Promise.resolve({ ok: false, mode: 'disabled' });
  return fetch(AI_CONFIG.workerUrl.replace(/\/$/, '') + '/api/health', { mode: 'cors' })
    .then((response) => response.json())
    .catch(() => ({ ok: false, mode: 'offline' }));
}

export function isRateLimited(error) {
  return error instanceof AIError && (error.code === 'RATE_LIMITED' || error.code === 'AI_RATE_LIMIT');
}

export function isAiDisabled(error) {
  return error instanceof AIError && (error.code === 'AI_DISABLED' || error.code === 'AI_NOT_CONFIGURED');
}

/* The Worker verifies Turnstile server-side. These codes mean the request was
   refused before any provider call and should fall back to deterministic output. */
export function isTurnstileProblem(error) {
  return error instanceof AIError && (
    error.code === 'TURNSTILE_REQUIRED' ||
    error.code === 'TURNSTILE_FAILED' ||
    error.code === 'TURNSTILE_UNAVAILABLE'
  );
}

export { aiConfigured };
