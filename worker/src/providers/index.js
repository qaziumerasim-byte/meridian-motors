import { ProviderError } from '../errors.js';
import { callWorkersAi } from './workers-ai.js';
import { parseModelJson } from './json.js';

function validated(text, validate) {
  const parsed = parseModelJson(text);
  return validate ? validate(parsed) : parsed;
}

/* QUA uses Cloudflare Workers AI only. Gemini and any other provider that could
   create paid usage are disabled by policy; there is no automatic fallback to a
   paid service. If Workers AI is unavailable or fails, the request fails closed
   and the browser keeps its deterministic tools. */
export async function generateText(env, config, input, deps = {}, validate) {
  if (!config.hasWorkersAi) {
    throw new ProviderError('gateway', 'NO_PROVIDER', 'No free AI provider is configured.');
  }
  try {
    const text = await callWorkersAi(env, config, input);
    return { provider: 'workers-ai', data: validated(text, validate) };
  } catch (error) {
    throw new ProviderError(
      'workers-ai',
      (error && error.code) || 'WORKERS_AI_ERROR',
      'Workers AI could not answer.'
    );
  }
}

export async function generateVision(env, config, input, deps = {}, validate) {
  if (!config.hasWorkersAi) {
    throw new ProviderError('gateway', 'NO_PROVIDER', 'No free AI provider is configured.');
  }
  try {
    const text = await callWorkersAi(env, config, Object.assign({}, input, { vision: true }));
    return { provider: 'workers-ai', data: validated(text, validate) };
  } catch (error) {
    throw new ProviderError(
      'workers-ai',
      (error && error.code) || 'WORKERS_AI_ERROR',
      'Workers AI could not answer.'
    );
  }
}
