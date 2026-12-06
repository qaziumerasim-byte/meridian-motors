/* Shared helpers for the Worker test files. No network, no Cloudflare account. */

export const ORIGIN = 'https://qaziumerasim-byte.github.io';
export const TEST_SALT = 'test-salt-0123456789abcdef';

export function makeDb(start = 0) {
  let count = start;
  return {
    prepare() {
      return {
        bind() {
          return {
            async first() {
              count += 1;
              return { count };
            }
          };
        }
      };
    }
  };
}

/* Records DELETE statements so retention tests can assert the exact SQL and
   cutoff value that would run against D1. */
export function buildDb(changes = 3) {
  const deletes = [];
  return {
    deletes,
    prepare(sql) {
      return {
        bind(...args) {
          deletes.push({ sql, args });
          return {
            async run() {
              return { meta: { changes } };
            }
          };
        }
      };
    }
  };
}

/* Emulates D1's per-bucket counter so tests can assert exactly which budget
   buckets a request charged (pre:ip:…, ip:…, global). */
export function trackingDb(initial = {}) {
  const buckets = new Map(Object.entries(initial));
  const calls = [];
  return {
    buckets,
    calls,
    prepare(sql) {
      return {
        bind(day, bucket, updatedAt) {
          calls.push({ sql, day, bucket, updatedAt });
          return {
            async first() {
              const count = (buckets.get(bucket) || 0) + 1;
              buckets.set(bucket, count);
              return { count };
            }
          };
        }
      };
    }
  };
}

export function env(overrides = {}) {
  return Object.assign({
    AI_ENABLED: 'true',
    DB: makeDb(),
    ALLOWED_ORIGINS: ORIGIN,
    RATE_LIMIT_SALT: TEST_SALT,
    RATE_LIMIT_PER_IP: '12',
    RATE_LIMIT_GLOBAL: '120',
    AI_TIMEOUT_MS: '5000',
    /* Workers AI is the only provider; provide a binding by default so routes
       can run in tests. Override per test as needed. */
    AI: { run: async () => ({ response: '{}' }) }
  }, overrides);
}

/* Legacy helper kept for compatibility; Workers AI is now the only provider. */
export function geminiResponse(data) {
  return new Response(JSON.stringify({
    candidates: [{ content: { parts: [{ text: JSON.stringify(data) }] } }]
  }), { status: 200, headers: { 'Content-Type': 'application/json' } });
}

/* Emulates a Workers AI binding response. */
export function workersAiResponse(data) {
  return { response: data };
}

export function workersAiText(data) {
  return { response: JSON.stringify(data) };
}

export async function post(worker, path, body, environment = env(), extraHeaders = {}) {
  return worker.fetch(new Request('https://qua-ai.example' + path, {
    method: 'POST',
    headers: Object.assign({
      'Content-Type': 'application/json',
      Origin: ORIGIN,
      'CF-Connecting-IP': '203.0.113.10'
    }, extraHeaders),
    body: typeof body === 'string' ? body : JSON.stringify(body)
  }), environment);
}
