/* Public runtime configuration. Never put an API key here.
   Override before loading js/app.js:
   window.QUA_AI_CONFIG = { workerUrl: 'https://qua-ai.example.workers.dev' };
*/
export const AI_CONFIG = Object.assign({
  workerUrl: '',
  mode: 'auto'
}, window.QUA_AI_CONFIG || {});

export function aiConfigured() {
  return Boolean(AI_CONFIG.workerUrl);
}
