/* Public runtime configuration for the QUA AI gateway.
   Everything here is public and shipped to every visitor: never put an API key,
   a Turnstile secret or any other credential in this file.

   turnstileSiteKey is the PUBLIC Turnstile site key. Leave it empty while the
   Worker has no TURNSTILE_SECRET_KEY. Set both together, or AI requests will be
   refused by the Worker while this page shows no human-check widget. */
window.QUA_AI_CONFIG = {
  workerUrl: 'https://qua-ai.qaziumerasim.workers.dev',
  turnstileSiteKey: '0x4AAAAAAGitC3A8DxB3MtZ2'
};
