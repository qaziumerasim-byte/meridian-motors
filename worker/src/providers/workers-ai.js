import { ProviderError } from '../errors.js';
import { withTimeout } from './json.js';

export async function callWorkersAi(env, config, input) {
  if (!config.hasWorkersAi) {
    throw new ProviderError('workers-ai', 'NOT_CONFIGURED', 'Workers AI is not bound.');
  }
  /* Vision requests use a free image-capable model; text requests use the text
     model. No paid-only model is ever selected. */
  const model = input.vision ? config.workersAiVisionModel : config.workersAiModel;
  /* Build the user message. Vision models accept OpenAI-style content parts
     with image_url entries; text models accept a plain string. */
  let userContent = input.user;
  if (input.images && input.images.length) {
    userContent = [{ type: 'text', text: input.user }];
    input.images.forEach((image) => {
      userContent.push({
        type: 'image_url',
        image_url: { url: 'data:' + image.mimeType + ';base64,' + image.data }
      });
    });
  }
  let result;
  try {
    result = await withTimeout(
      env.AI.run(model, {
        messages: [
          { role: 'system', content: input.system },
          { role: 'user', content: userContent }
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
  /* The binding returns `response` as a string for some models and as an
     already-parsed JSON object for others, so both shapes must be accepted.
     An empty string or object still counts as no answer. */
  const raw = typeof result === 'string'
    ? result
    : result && (result.response || result.text || (result.result && result.result.response));
  const text = raw && typeof raw === 'object'
    ? (Object.keys(raw).length ? JSON.stringify(raw) : '')
    : raw;
  if (!text || typeof text !== 'string') {
    throw new ProviderError('workers-ai', 'EMPTY_RESPONSE', 'Workers AI returned no text.');
  }
  return text;
}
