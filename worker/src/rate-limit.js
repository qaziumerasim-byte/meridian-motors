import { ApiError } from './errors.js';
import { clientIp, dayKey, secondsToUtcMidnight, sha256Hex } from './http.js';

const DAY_MS = 86400000;

async function bump(db, day, bucket, nowIso) {
  const row = await db
    .prepare(
      'INSERT INTO rate_limits (day, bucket, count, updated_at) VALUES (?, ?, 1, ?) ' +
      'ON CONFLICT(day, bucket) DO UPDATE SET count = count + 1, updated_at = excluded.updated_at ' +
      'RETURNING count'
    )
    .bind(day, bucket, nowIso)
    .first();
  return row && Number(row.count) ? Number(row.count) : 0;
}

/* A request whose connection cannot be identified must never share a bucket with
   every other unidentified request. Fail closed before any D1 write. */
function requireClientIp(request) {
  const ip = clientIp(request);
  if (!ip || ip === 'unknown') {
    throw new ApiError(
      503,
      'RATE_LIMIT_UNAVAILABLE',
      'The AI gateway could not identify this connection. Try again shortly.'
    );
  }
  return ip;
}

/* A missing or weak salt would make the stored IP hashes reversible by
   enumeration, so refuse to run rather than quietly degrade privacy.
   The message never mentions the variable, its value or its length. */
function requireSalt(config) {
  const salt = String((config && config.rateSalt) || '');
  const minLength = Number(config && config.rateSaltMinLength) || 16;
  if (salt.length < minLength) {
    throw new ApiError(
      503,
      'RATE_LIMIT_UNAVAILABLE',
      'The AI gateway is not correctly configured. Try again shortly.'
    );
  }
  return salt;
}

/* Cheap first gate for every AI request, charged before Turnstile is checked.
   It is deliberately per-IP only: a shared pre-limit bucket would let token-less
   traffic exhaust the quota for everyone, which is the bug this replaces. */
export async function enforcePreLimit(env, config, request, now) {
  if (!env || !env.DB || typeof env.DB.prepare !== 'function') {
    throw new ApiError(503, 'RATE_LIMIT_UNAVAILABLE', 'The AI gateway is not configured with its rate-limit store.');
  }
  const salt = requireSalt(config);
  const ip = requireClientIp(request);
  const date = now || new Date();
  const day = dayKey(date);
  const ipHash = await sha256Hex(salt + '|' + ip);
  let count;
  try {
    count = await bump(env.DB, day, 'pre:ip:' + ipHash, date.toISOString());
  } catch (error) {
    throw new ApiError(503, 'RATE_LIMIT_UNAVAILABLE', 'The AI gateway could not check its request limit. Try again shortly.');
  }
  if (count > config.preLimitPerIp) {
    throw new ApiError(
      429,
      'RATE_LIMITED',
      'Too many AI requests from this connection today. Deterministic tools still work. Try again after midnight UTC.',
      secondsToUtcMidnight(date)
    );
  }
  return { count };
}

/* The shared AI budget. The handler calls this only after a successful Turnstile
   verification, so an invalid or missing token never consumes global quota. */
export async function enforceRateLimit(env, config, request, now) {
  if (!env || !env.DB || typeof env.DB.prepare !== 'function') {
    throw new ApiError(503, 'RATE_LIMIT_UNAVAILABLE', 'The AI gateway is not configured with its rate-limit store.');
  }
  const salt = requireSalt(config);
  const ip = requireClientIp(request);
  const date = now || new Date();
  const day = dayKey(date);
  const ipHash = await sha256Hex(salt + '|' + ip);
  let ipCount;
  let globalCount;
  try {
    /* The per-IP write happens first. If the shared write then fails, this
       request returns 503 having spent one per-IP unit: it fails closed and
       never under-counts the shared budget. Accepted, documented trade-off. */
    ipCount = await bump(env.DB, day, 'ip:' + ipHash, date.toISOString());
    globalCount = await bump(env.DB, day, 'global', date.toISOString());
  } catch (error) {
    throw new ApiError(503, 'RATE_LIMIT_UNAVAILABLE', 'The AI gateway could not check its daily limit. Try again shortly.');
  }
  if (ipCount > config.perIpLimit || globalCount > config.globalLimit) {
    throw new ApiError(
      429,
      'RATE_LIMITED',
      'The daily AI allowance for this connection is used up. Deterministic tools still work. Try again after midnight UTC.',
      secondsToUtcMidnight(date)
    );
  }
  return { ipCount, globalCount };
}

/* The oldest day that is still inside the retention window. Rows are keyed by
   UTC day, and the cutoff is computed from the UTC calendar day so a cleanup
   run at any hour of the day is stable. */
export function retentionCutoffDay(now, retentionDays) {
  const date = now instanceof Date ? now : new Date(now == null ? Date.now() : now);
  const days = Number.isFinite(Number(retentionDays)) && Number(retentionDays) > 0 ? Number(retentionDays) : 30;
  const startOfDay = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  return dayKey(new Date(startOfDay - days * DAY_MS));
}

/* Strictly-less-than keeps the cutoff day itself and every newer day, so the
   cleanup can never delete the counters that are still in use today. */
export async function pruneRateLimits(db, now, retentionDays) {
  if (!db || typeof db.prepare !== 'function') {
    return { skipped: true, cutoff: null, deleted: 0 };
  }
  const cutoff = retentionCutoffDay(now, retentionDays);
  const result = await db.prepare('DELETE FROM rate_limits WHERE day < ?').bind(cutoff).run();
  const changes = result && result.meta && Number(result.meta.changes);
  return { skipped: false, cutoff, deleted: Number.isFinite(changes) ? changes : 0 };
}
