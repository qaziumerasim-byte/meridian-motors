import { ProviderError } from '../errors.js';

export function parseModelJson(value) {
  let text = String(value == null ? '' : value).trim();
  text = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end <= start) {
    throw new ProviderError('ai', 'INVALID_JSON', 'The model did not return a JSON object.');
  }
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch (error) {
    throw new ProviderError('ai', 'INVALID_JSON', 'The model returned malformed JSON.');
  }
}

export function withTimeout(promise, ms, provider) {
  let timer;
  const timeout = new Promise((resolve, reject) => {
    timer = setTimeout(() => {
      reject(new ProviderError(provider, 'TIMEOUT', 'The AI provider timed out.'));
    }, ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}
