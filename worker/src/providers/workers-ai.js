import { ProviderError } from '../errors.js';
import { withTimeout } from './json.js';

export async function callWorkersAi(env, config, input) {
  if (!config.hasWorkersAi) {
    throw new ProviderError('workers-ai', 'NOT_CONFIGURED', 'Workers AI is not bound.');
  }
  let result;
  try {
    result = await withTimeout(
      env.AI.run(config.workersAiModel, {
        messages: [
          { role: 'system', content: input.system },
          { role: 'user', content: input.user }
        ],
        max_tokens: input.maxTokens || 1400,
        temperature: input.temperature == null ? 0.3 : input.temperature
      }),
      config.timeoutMs,
      'workers-ai'
    );
  } catch (error) {
    if (error instanceof ProviderError) throw error;
    const message = String(error && error.message || '');
    if (/rate|quota|limit|neuron/i.test(message)) {
      throw new ProviderError('workers-ai', 'RATE_LIMIT', 'Workers AI quota reached.');
    }
    throw new ProviderError('workers-ai', 'ERROR', 'Workers AI returned an error.');
  }
  const text = typeof result === 'string'
    ? result
    : result && (result.response || result.text || (result.result && result.result.response));
  if (!text || typeof text !== 'string') {
    throw new ProviderError('workers-ai', 'EMPTY_RESPONSE', 'Workers AI returned no text.');
  }
  return text;
}
