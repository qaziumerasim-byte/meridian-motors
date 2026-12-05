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
  return {
    aiEnabled: String(env.AI_ENABLED) === 'true' && String(env.AI_KILL_SWITCH) !== 'true',
    killSwitch: String(env.AI_KILL_SWITCH) === 'true',
    geminiKey: env.GEMINI_API_KEY || '',
    geminiModel: String(env.GEMINI_MODEL || 'gemini-2.5-flash-lite'),
    workersAiModel: String(env.WORKERS_AI_MODEL || '@cf/meta/llama-3.1-8b-instruct-fast'),
    hasWorkersAi: Boolean(env.AI && typeof env.AI.run === 'function'),
    allowedOrigins: origins,
    perIpLimit: integer(env.RATE_LIMIT_PER_IP, 12, 1, 200),
    globalLimit: integer(env.RATE_LIMIT_GLOBAL, 120, 1, 5000),
    timeoutMs: integer(env.AI_TIMEOUT_MS, 15000, 3000, 30000),
    visionMaxBytes: integer(env.VISION_MAX_BYTES, 8000000, 1000000, 12000000),
    textMaxBytes: 64000,
    rateSalt: env.RATE_LIMIT_SALT || 'qua-rate-v1',
    version: '2.0.0'
  };
}
