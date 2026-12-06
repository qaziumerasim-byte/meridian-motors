import { readConfig } from './config.js';
import { publicError } from './errors.js';
import { corsHeaders, json, originAllowed, requestId } from './http.js';
import { enforcePreLimit, enforceRateLimit, pruneRateLimits } from './rate-limit.js';
import { handleAdvisor, handleMarket, handleTruth, handleVision, healthPayload } from './routes.js';

const ROUTES = {
  '/api/advisor': handleAdvisor,
  '/api/truth': handleTruth,
  '/api/market': handleMarket,
  '/api/vision': handleVision
};

export function createWorker(options = {}) {
  const deps = {
    fetchImpl: options.fetchImpl || fetch,
    now: options.now || (() => new Date())
  };

  return {
    async fetch(request, env) {
      const config = readConfig(env);
      const id = requestId(request);
      const url = new URL(request.url);
      const origin = request.headers.get('Origin');
      const cors = corsHeaders(origin, config.allowedOrigins, url.origin);
      const headers = Object.assign({ 'X-Request-Id': id }, cors);

      if (!originAllowed(origin, config.allowedOrigins, url.origin)) {
        return json({
          ok: false,
          error: { code: 'ORIGIN_NOT_ALLOWED', message: 'This origin is not allowed to use the QUA AI gateway.' },
          requestId: id
        }, 403, { 'X-Request-Id': id });
      }

      if (request.method === 'OPTIONS') {
        return new Response(null, { status: 204, headers });
      }

      try {
        if (url.pathname === '/api/health') {
          if (request.method !== 'GET') {
            return json({ ok: false, error: { code: 'METHOD_NOT_ALLOWED', message: 'Use GET for health.' }, requestId: id }, 405, headers);
          }
          return json(Object.assign(healthPayload(config, env), { requestId: id }), 200, headers);
        }

        const handler = ROUTES[url.pathname];
        if (!handler) {
          return json({ ok: false, error: { code: 'NOT_FOUND', message: 'Unknown API route.' }, requestId: id }, 404, headers);
        }
        if (request.method !== 'POST') {
          return json({ ok: false, error: { code: 'METHOD_NOT_ALLOWED', message: 'Use POST for this endpoint.' }, requestId: id }, 405, headers);
        }
        if (!config.aiEnabled) {
          return json({
            ok: false,
            error: {
              code: 'AI_DISABLED',
              message: 'QUA AI is switched off. The deterministic tools remain available.'
            },
            requestId: id
          }, 503, headers);
        }

        /* Every request is capped per IP, but the shared AI budget is charged by
           the handler only after Turnstile verification succeeds. Token-less or
           invalid-token traffic therefore cannot exhaust the global quota. */
        await enforcePreLimit(env, config, request, deps.now());
        const result = await handler(request, env, config, Object.assign({}, deps, {
          charge: () => enforceRateLimit(env, config, request, deps.now())
        }));
        return json({
          ok: true,
          mode: result.mode,
          data: result.data,
          meta: Object.assign({ requestId: id }, result.meta || {})
        }, 200, headers);
      } catch (error) {
        const failure = publicError(error);
        const errorHeaders = Object.assign({}, headers);
        if (failure.retryAfter) errorHeaders['Retry-After'] = String(failure.retryAfter);
        if (failure.status >= 500) {
          console.warn('qua_ai_error', failure.code, id);
        }
        return json({
          ok: false,
          error: { code: failure.code, message: failure.message },
          requestId: id
        }, failure.status, errorHeaders);
      }
    },

    /* Daily Cron Trigger: delete rate-limit rows older than the retention
       window. The cutoff is strict, so today's counters are never touched. */
    async scheduled(event, env, ctx) {
      const config = readConfig(env);
      try {
        const result = await pruneRateLimits(env && env.DB, new Date(event && event.scheduledTime), config.retentionDays);
        console.log('qua_retention_pruned', result.cutoff, result.deleted);
      } catch (error) {
        /* No row data, cutoff value or D1 detail is logged. */
        console.warn('qua_retention_failed', (error && error.name) || 'Error');
      }
    }
  };
}

export default createWorker();
