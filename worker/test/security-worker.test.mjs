import test from 'node:test';
import assert from 'node:assert/strict';

import { createWorker } from '../src/index.js';
import { readConfig } from '../src/config.js';
import { buildDb, env, post, workersAiText, makeDb, trackingDb } from './helpers.mjs';
import { enforceRateLimit, pruneRateLimits, retentionCutoffDay } from '../src/rate-limit.js';

const ORIGIN = 'https://qaziumerasim-byte.github.io';

const ADVISOR = {
  answer: ['Deterministic-friendly answer.'],
  segments: [{ title: 'Segment', detail: 'Detail', why: 'Why' }],
  questions: ['Question?'],
  assumptions: ['Assumption.'],
  limitations: ['Not a recommendation.']
};

const TRUTH = {
  code: 'NEGOTIATE',
  label: 'Negotiate',
  summary: 'Proceed with documents.',
  confidence: 'medium',
  claims: [],
  flags: [],
  questions: ['Registration book?'],
  negotiation: ['Conditional offer.'],
  limitations: ['Not a fraud determination.']
};

const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

function workerWith(fetchImpl, now) {
  return createWorker({ fetchImpl, now: now || (() => new Date('2026-12-05T10:00:00.000Z')) });
}

/* ---------- RATE_LIMIT_SALT is mandatory ---------- */

test('missing RATE_LIMIT_SALT fails closed and never touches the counter store', async () => {
  let prepared = 0;
  const db = {
    prepare() {
      prepared += 1;
      return defaultStub();
    }
  };
  const worker = workerWith(async () => { throw new Error('must not call AI'); });
  const response = await post(worker, '/api/advisor', { brief: {}, messages: [] }, env({ DB: db, RATE_LIMIT_SALT: '' }));
  assert.equal(response.status, 503);
  const body = await response.json();
  assert.equal(body.error.code, 'RATE_LIMIT_UNAVAILABLE');
  assert.equal(prepared, 0, 'the salt must be checked before any D1 write');
  assert.ok(!/salt/i.test(body.error.message), 'the message must not mention the secret');
  assert.ok(!body.error.message.includes('qua-rate-v1'), 'no fallback salt may leak');
});

test('a short RATE_LIMIT_SALT is rejected as invalid configuration', async () => {
  const worker = workerWith(async () => { throw new Error('must not call AI'); });
  const response = await post(worker, '/api/advisor', { brief: {}, messages: [] }, env({ RATE_LIMIT_SALT: 'short' }));
  assert.equal(response.status, 503);
  assert.equal((await response.json()).error.code, 'RATE_LIMIT_UNAVAILABLE');
});

test('a valid RATE_LIMIT_SALT still meters requests', async () => {
  const environment = env({ RATE_LIMIT_SALT: 'a'.repeat(32), AI: { run: async () => workersAiText(ADVISOR) } });
  const worker = workerWith(async () => { throw new Error('must not call AI'); });
  const ok = await post(worker, '/api/advisor', { brief: {}, messages: [] }, environment);
  assert.equal(ok.status, 200);

  const full = await post(worker, '/api/advisor', { brief: {}, messages: [] }, env({ DB: makeDb(500), RATE_LIMIT_SALT: 'a'.repeat(32), AI: { run: async () => workersAiText(ADVISOR) } }));
  assert.equal(full.status, 429);
});

/* ---------- 30-day retention ---------- */

test('retention: the cutoff is exactly 30 UTC days back', () => {
  assert.equal(retentionCutoffDay(new Date('2026-12-05T10:00:00.000Z'), 30), '2026-11-05');
});

test('retention: the cutoff ignores the time of day and crosses month and year boundaries', () => {
  assert.equal(retentionCutoffDay(new Date('2026-12-05T00:00:01.000Z'), 30), '2026-11-05');
  assert.equal(retentionCutoffDay(new Date('2026-12-05T23:59:59.000Z'), 30), '2026-11-05');
  assert.equal(retentionCutoffDay(new Date('2026-01-15T12:00:00.000Z'), 30), '2025-12-16');
  assert.equal(retentionCutoffDay(new Date('2026-03-01T12:00:00.000Z'), 30), '2026-01-30');
});

test('retention: pruning uses a strict comparison so the cutoff day and today survive', async () => {
  const db = buildDb();
  const result = await pruneRateLimits(db, new Date('2026-12-05T03:17:00.000Z'), 30);
  assert.equal(result.cutoff, '2026-11-05');
  assert.equal(db.deletes.length, 1);
  assert.equal(db.deletes[0].sql, 'DELETE FROM rate_limits WHERE day < ?');
  assert.deepEqual(db.deletes[0].args, ['2026-11-05']);
  assert.ok(!db.deletes[0].sql.includes('<='), 'a <= comparison could delete the boundary day');
  assert.equal(result.deleted, 3);
});

test('retention: a missing D1 binding is skipped instead of throwing', async () => {
  const result = await pruneRateLimits(undefined, new Date(), 30);
  assert.equal(result.skipped, true);
  assert.equal(result.deleted, 0);
});

test('retention: the scheduled handler prunes with the configured window', async () => {
  const db = buildDb();
  const worker = createWorker();
  await worker.scheduled(
    { scheduledTime: Date.parse('2026-12-05T03:17:00.000Z') },
    env({ DB: db, AI_ENABLED: 'false', RATE_LIMIT_RETENTION_DAYS: '30' }),
    { waitUntil() {} }
  );
  assert.equal(db.deletes.length, 1);
  assert.deepEqual(db.deletes[0].args, ['2026-11-05']);
});

/* ---------- Turnstile ---------- */

test('turnstile: a token minted for another action is rejected', async () => {
  const fetchImpl = async () => new Response(JSON.stringify({ success: true, action: 'truth' }), { status: 200 });
  const worker = workerWith(fetchImpl);
  const response = await post(worker, '/api/advisor', {
    brief: {}, messages: [], turnstileToken: 'token'
  }, env({ TURNSTILE_SECRET_KEY: 'secret' }));
  assert.equal(response.status, 403);
  assert.equal((await response.json()).error.code, 'TURNSTILE_FAILED');
});

test('turnstile: a matching action is accepted and the provider is called once', async () => {
  let providerCalls = 0;
  const seen = [];
  const fetchImpl = async (url) => {
    const href = String(url);
    seen.push(href);
    if (href.includes('siteverify')) {
      return new Response(JSON.stringify({ success: true, action: 'truth' }), { status: 200 });
    }
    return new Response('{}', { status: 200 });
  };
  const environment = env({
    TURNSTILE_SECRET_KEY: 'secret',
    AI: { run: async () => { providerCalls += 1; return workersAiText(TRUTH); } }
  });
  const worker = workerWith(fetchImpl);
  const response = await post(worker, '/api/truth', {
    details: { make: 'Honda' },
    claims: 'First owner.',
    turnstileToken: 'token'
  }, environment);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.data.code, 'NEGOTIATE');
  assert.equal(seen.filter((href) => href.includes('siteverify')).length, 1);
  assert.equal(providerCalls, 1);
});

test('turnstile: an unreachable verifier fails closed with 503 and no detail', async () => {
  const worker = workerWith(async () => { throw new Error('network down'); });
  const response = await post(worker, '/api/advisor', {
    brief: {}, messages: [], turnstileToken: 'token'
  }, env({ TURNSTILE_SECRET_KEY: 'secret' }));
  assert.equal(response.status, 503);
  const body = await response.json();
  assert.equal(body.error.code, 'TURNSTILE_UNAVAILABLE');
  assert.ok(!body.error.message.includes('network down'));
});

test('turnstile: consent is checked before any external verification call', async () => {
  let calls = 0;
  const worker = workerWith(async () => { calls += 1; return new Response('{}', { status: 200 }); });
  const response = await post(worker, '/api/vision', {
    consent: false,
    images: [{ mimeType: 'image/png', data: PNG }]
  }, env({ TURNSTILE_SECRET_KEY: 'secret' }));
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error.code, 'CONSENT_REQUIRED');
  assert.equal(calls, 0, 'an unconsented photo must not trigger any outbound request');
});

test('budget: a request without a token never charges the shared AI budget', async () => {
  const db = trackingDb();
  const worker = workerWith(async () => new Response('{}', { status: 200 }));
  const response = await post(worker, '/api/advisor', { brief: {}, messages: [] }, env({ DB: db, TURNSTILE_SECRET_KEY: 'secret' }));
  assert.equal(response.status, 403);
  const buckets = [...db.buckets.keys()];
  assert.equal(buckets.length, 1, 'only the cheap pre-limit may be charged');
  assert.match(buckets[0], /^pre:ip:/);
  assert.ok(!buckets.includes('global'), 'token-less traffic must not touch the global budget');
  assert.ok(!buckets.some((bucket) => bucket.startsWith('ip:')), 'the per-IP AI budget must not be charged either');
});

test('budget: an invalid token never charges the shared AI budget', async () => {
  const db = trackingDb();
  const worker = workerWith(async () => new Response(JSON.stringify({ success: false }), { status: 200 }));
  const response = await post(worker, '/api/truth', {
    details: { make: 'Honda' }, claims: 'First owner.', turnstileToken: 'bad'
  }, env({ DB: db, TURNSTILE_SECRET_KEY: 'secret' }));
  assert.equal(response.status, 403);
  assert.ok(!db.buckets.has('global'));
  assert.ok(![...db.buckets.keys()].some((bucket) => bucket.startsWith('ip:')));
});

test('budget: a verified request charges per-IP and global exactly once', async () => {
  const db = trackingDb();
  const fetchImpl = async (url) => (String(url).includes('siteverify')
    ? new Response(JSON.stringify({ success: true, action: 'advisor' }), { status: 200 })
    : new Response('{}', { status: 200 }));
  const environment = env({ DB: db, TURNSTILE_SECRET_KEY: 'secret', AI: { run: async () => workersAiText(ADVISOR) } });
  const worker = workerWith(fetchImpl);
  const response = await post(worker, '/api/advisor', {
    brief: { budgetMax: '5000000' }, messages: [], turnstileToken: 'good'
  }, environment);
  assert.equal(response.status, 200);
  assert.equal(db.buckets.get('global'), 1);
  const ipCharges = [...db.buckets.keys()].filter((bucket) => bucket.startsWith('ip:'));
  assert.equal(ipCharges.length, 1);
  assert.equal(db.buckets.get(ipCharges[0]), 1);
  assert.equal(db.buckets.size, 3, 'one pre-limit, one per-IP and one global charge');
});

/* A request with no edge or proxy IP header: the Worker must refuse it rather
   than hash every such request into one shared bucket. */
function unidentifiedRequest(path, body) {
  return new Request('https://qua-ai.example' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: ORIGIN },
    body: JSON.stringify(body)
  });
}

test('budget: an exhausted global budget returns 429 and never calls the provider', async () => {
  /* Seeded above the limit, so the next global bump is rejected. The pre-limit is
     raised so it cannot mask the shared-budget branch. */
  const db = trackingDb({ global: 120 });
  let providerCalls = 0;
  const fetchImpl = async (url) => {
    if (String(url).includes('siteverify')) {
      return new Response(JSON.stringify({ success: true, action: 'advisor' }), { status: 200 });
    }
    return new Response('{}', { status: 200 });
  };
  const environment = env({
    DB: db, TURNSTILE_SECRET_KEY: 'secret', RATE_LIMIT_PRE_PER_IP: '500', RATE_LIMIT_GLOBAL: '120',
    AI: { run: async () => { providerCalls += 1; return workersAiText(ADVISOR); } }
  });
  const worker = workerWith(fetchImpl);
  const response = await post(worker, '/api/advisor', {
    brief: { budgetMax: '5000000' }, messages: [], turnstileToken: 'good'
  }, environment);

  assert.equal(response.status, 429);
  assert.equal((await response.json()).error.code, 'RATE_LIMITED');
  assert.ok(Number(response.headers.get('Retry-After')) > 0);
  assert.equal(providerCalls, 0, 'the provider must not be called once the shared budget is exhausted');
  assert.equal(db.buckets.get('global'), 121);
});

test('budget: an exhausted per-IP budget returns 429 on the next verified request', async () => {
  const db = trackingDb();
  let providerCalls = 0;
  const fetchImpl = async (url) => {
    if (String(url).includes('siteverify')) {
      return new Response(JSON.stringify({ success: true }), { status: 200 });
    }
    return new Response('{}', { status: 200 });
  };
  const worker = workerWith(fetchImpl);
  const environment = env({
    DB: db, TURNSTILE_SECRET_KEY: 'secret', RATE_LIMIT_PER_IP: '1', RATE_LIMIT_PRE_PER_IP: '30',
    AI: { run: async () => { providerCalls += 1; return workersAiText(ADVISOR); } }
  });

  const first = await post(worker, '/api/advisor', { brief: { budgetMax: '5000000' }, messages: [], turnstileToken: 'one' }, environment);
  assert.equal(first.status, 200);

  const second = await post(worker, '/api/advisor', { brief: { budgetMax: '5000000' }, messages: [], turnstileToken: 'two' }, environment);
  assert.equal(second.status, 429);
  assert.equal((await second.json()).error.code, 'RATE_LIMITED');
  assert.equal(providerCalls, 1, 'the second request is rejected before the provider');
});

test('unknown client IP fails closed before any D1 write', async () => {
  let prepared = 0;
  const db = trackingDb();
  const guardedDb = {
    prepare(sql) {
      prepared += 1;
      return db.prepare(sql);
    }
  };
  const worker = workerWith(async () => { throw new Error('must not call AI'); });
  const response = await worker.fetch(unidentifiedRequest('/api/advisor', { brief: {}, messages: [] }), env({ DB: guardedDb }));

  assert.equal(response.status, 503);
  const body = await response.json();
  assert.equal(body.error.code, 'RATE_LIMIT_UNAVAILABLE');
  assert.equal(prepared, 0, 'no counter may be written for an unidentified connection');
  assert.ok(!/unknown/i.test(body.error.message), 'the message must not describe the header state');
});

test('unknown client IP is refused by the shared budget too', async () => {
  const db = trackingDb();
  await assert.rejects(
    () => enforceRateLimit(
      { DB: db },
      readConfig({ RATE_LIMIT_SALT: 'a'.repeat(32) }),
      unidentifiedRequest('/api/advisor', {}),
      new Date('2026-12-05T10:00:00.000Z')
    ),
    (error) => error.status === 503 && error.code === 'RATE_LIMIT_UNAVAILABLE'
  );
  assert.equal(db.calls.length, 0);
});

test('config: the pre-limit can never sit below the per-IP AI limit', () => {
  assert.equal(readConfig({}).preLimitPerIp, 30);
  assert.equal(readConfig({ RATE_LIMIT_PER_IP: '50', RATE_LIMIT_PRE_PER_IP: '12' }).preLimitPerIp, 50);
  assert.equal(readConfig({ RATE_LIMIT_PER_IP: '200' }).preLimitPerIp, 200);
  assert.equal(readConfig({ RATE_LIMIT_PER_IP: '50', RATE_LIMIT_PRE_PER_IP: '80' }).preLimitPerIp, 80);
  assert.equal(readConfig({ RATE_LIMIT_PER_IP: 'nonsense', RATE_LIMIT_PRE_PER_IP: 'junk' }).preLimitPerIp, 30);
});

test('config: a clamped pre-limit still lets verified traffic reach the token check', async () => {
  const db = trackingDb();
  const worker = workerWith(async () => new Response('{}', { status: 200 }));
  const environment = env({
    DB: db, TURNSTILE_SECRET_KEY: 'secret', RATE_LIMIT_PER_IP: '50', RATE_LIMIT_PRE_PER_IP: '12'
  });
  let last = null;
  for (let index = 0; index < 15; index += 1) {
    last = await post(worker, '/api/advisor', { brief: {}, messages: [] }, environment);
  }
  assert.equal(last.status, 403, 'the raised per-IP limit lifts the pre-limit instead of a 429');
});

test('pre-limit: token-less traffic is capped per IP with no shared bucket', async () => {
  const db = trackingDb();
  const worker = workerWith(async () => new Response('{}', { status: 200 }));
  const environment = env({ DB: db, TURNSTILE_SECRET_KEY: 'secret', RATE_LIMIT_PRE_PER_IP: '12' });
  let last = null;
  for (let index = 0; index < 13; index += 1) {
    last = await post(worker, '/api/advisor', { brief: {}, messages: [] }, environment);
  }
  assert.equal(last.status, 429);
  assert.equal((await last.json()).error.code, 'RATE_LIMITED');
  assert.ok(Number(last.headers.get('Retry-After')) > 0);
  assert.ok(![...db.buckets.keys()].some((bucket) => bucket === 'global' || bucket.startsWith('pre:global')));

  /* A different connection is untouched: the pre-limit is never shared. */
  const other = await post(worker, '/api/advisor', { brief: {}, messages: [] }, environment, { 'CF-Connecting-IP': '198.51.100.7' });
  assert.equal(other.status, 403, 'a second IP still reaches the token check rather than a 429');
});

test('turnstile: an oversized token is rejected before the verifier is contacted', async () => {
  let calls = 0;
  const worker = workerWith(async () => { calls += 1; return new Response('{}', { status: 200 }); });
  const response = await post(worker, '/api/market', {
    asking: '4500000',
    comparables: [],
    turnstileToken: 'x'.repeat(3000)
  }, env({ TURNSTILE_SECRET_KEY: 'secret' }));
  assert.equal(response.status, 403);
  assert.equal((await response.json()).error.code, 'TURNSTILE_REQUIRED');
  assert.equal(calls, 0);
});

/* Keeps the shared helper honest without importing the sibling test file. */
function defaultStub() {
  return { bind() { return { async first() { return { count: 1 }; } }; } };
}
