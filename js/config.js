/* Public runtime configuration. Never put an API key or a Turnstile secret here.
   Overridden by js/ai-config.js before js/app.js loads:
   window.QUA_AI_CONFIG = { workerUrl: 'https://qua-ai.example.workers.dev', turnstileSiteKey: '' };
*/
export const AI_CONFIG = Object.assign({
  workerUrl: '',
  turnstileSiteKey: '',
  mode: 'auto'
}, window.QUA_AI_CONFIG || {});

export function aiConfigured() {
  return Boolean(AI_CONFIG.workerUrl);
}
