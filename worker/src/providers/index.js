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
    try {
      const data = validated(text, validate);
      return { provider: 'workers-ai', data };
    } catch (e) {
      /* Vision models sometimes answer in prose instead of JSON. Keep the
         answer usable as a cautious summary rather than failing the request. */
      return { provider: 'workers-ai', data: {
        summary: String(text).slice(0, 800),
        observations: [],
        cannotAssess: ['The model did not return structured findings.'],
        questions: [],
        limitations: ['This is a photo-based observation, not an inspection. Verify in person.']
      } };
    }
  } catch (error) {
    throw new ProviderError(
      'workers-ai',
      (error && error.code) || 'WORKERS_AI_ERROR',
      'Workers AI could not answer.'
    );
  }
}
