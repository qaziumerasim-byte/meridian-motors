const DEFAULT_ORIGINS = [
  'https://qaziumerasim-byte.github.io',
  'http://localhost:3000',
  'http://127.0.0.1:3000'
];

function integer(value, fallback, min, max) {
  const n = Number.parseInt(value, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(Math.max(n, min), max);
}

function list(value, fallback) {
  const parts = String(value || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  return parts.length ? parts : fallback;
}

export function readConfig(env = {}) {
  const origins = list(env.ALLOWED_ORIGINS, DEFAULT_ORIGINS).map((origin) => origin.replace(/\/$/, ''));
  const perIpLimit = integer(env.RATE_LIMIT_PER_IP, 12, 1, 200);
  const globalLimit = integer(env.RATE_LIMIT_GLOBAL, 120, 1, 5000);
  /* The pre-limit must never bind before the AI per-IP limit, otherwise a valid
     deployment would refuse good requests from an IP far below its allowance. */
  const preLimitPerIp = Math.max(integer(env.RATE_LIMIT_PRE_PER_IP, 30, 12, 500), perIpLimit);
  return {
    aiEnabled: String(env.AI_ENABLED) === 'true' && String(env.AI_KILL_SWITCH) !== 'true',
    killSwitch: String(env.AI_KILL_SWITCH) === 'true',
    /* Gemini is disabled as a production provider (zero-cost policy). The key,
       if present, is retained but never used and never exposed. */
    geminiKey: env.GEMINI_API_KEY || '',
    geminiDisabled: true,
    turnstileSecret: env.TURNSTILE_SECRET_KEY || '',
    geminiModel: String(env.GEMINI_MODEL || 'gemini-3.5-flash-lite'),
    workersAiModel: String(env.WORKERS_AI_MODEL || '@cf/meta/llama-3.1-8b-instruct-fast'),
    workersAiVisionModel: String(env.WORKERS_AI_VISION_MODEL || '@cf/meta/llama-3.2-11b-vision-instruct'),
    hasWorkersAi: Boolean(env.AI && typeof env.AI.run === 'function'),
    allowedOrigins: origins,
    perIpLimit,
    globalLimit,
    /* Cheap per-IP cap applied to every request, before Turnstile. It keeps
       token-less traffic from writing unbounded rows or spamming Siteverify,
       and it is never a shared bucket, so it cannot exhaust the AI budget. */
    preLimitPerIp,
    timeoutMs: integer(env.AI_TIMEOUT_MS, 15000, 3000, 30000),
    visionMaxBytes: integer(env.VISION_MAX_BYTES, 8000000, 1000000, 12000000),
    textMaxBytes: 64000,
    /* No fallback: a missing or short salt makes IP hashes guessable, so
       enforceRateLimit fails closed instead of silently weakening privacy. */
    rateSalt: String(env.RATE_LIMIT_SALT || ''),
    rateSaltMinLength: 16,
    retentionDays: integer(env.RATE_LIMIT_RETENTION_DAYS, 30, 7, 365),
    version: '2.0.0'
  };
}
