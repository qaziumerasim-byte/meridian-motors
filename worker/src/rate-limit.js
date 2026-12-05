import { ApiError } from './errors.js';
import { clientIp, dayKey, secondsToUtcMidnight, sha256Hex } from './http.js';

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

export async function enforceRateLimit(env, config, request, now) {
  if (!env || !env.DB || typeof env.DB.prepare !== 'function') {
    throw new ApiError(503, 'RATE_LIMIT_UNAVAILABLE', 'The AI gateway is not configured with its rate-limit store.');
  }
  const date = now || new Date();
  const day = dayKey(date);
  const ipHash = await sha256Hex(config.rateSalt + '|' + clientIp(request));
  let ipCount;
  let globalCount;
  try {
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
