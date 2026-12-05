import { ProviderError } from '../errors.js';
import { callGemini } from './gemini.js';
import { callWorkersAi } from './workers-ai.js';
import { parseModelJson } from './json.js';

function validated(text, validate) {
  const parsed = parseModelJson(text);
  return validate ? validate(parsed) : parsed;
}

export async function generateText(env, config, input, deps = {}, validate) {
  const failures = [];

  if (config.geminiKey) {
    try {
      const text = await callGemini(config, input, deps);
      return { provider: 'gemini', data: validated(text, validate) };
    } catch (error) {
      failures.push(error && error.code || 'GEMINI_ERROR');
    }
  }

  if (config.hasWorkersAi) {
    try {
      const text = await callWorkersAi(env, config, input);
      return { provider: 'workers-ai', data: validated(text, validate) };
    } catch (error) {
      failures.push(error && error.code || 'WORKERS_AI_ERROR');
    }
  }

  throw new ProviderError(
    'gateway',
    'ALL_PROVIDERS_FAILED',
    'No AI provider could answer.' + (failures.length ? ' (' + failures.join(', ') + ')' : '')
  );
}

export async function generateVision(config, input, deps = {}, validate) {
  const text = await callGemini(config, input, deps);
  return { provider: 'gemini', data: validated(text, validate) };
}
