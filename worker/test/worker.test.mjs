import test from 'node:test';
import assert from 'node:assert/strict';

import { createWorker } from '../src/index.js';
import { workersAiText, workersAiResponse, env, makeDb, post } from './helpers.mjs';

const ORIGIN = 'https://qaziumerasim-byte.github.io';
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

function workerWith(fetchImpl, now) {
  return createWorker({
    fetchImpl,
    now: now || (() => new Date('2026-12-05T10:00:00.000Z'))
  });
}

async function postWith(worker, path, body, environment, extraHeaders) {
  return post(worker, path, body, environment, extraHeaders);
}

const ADVISOR = {
  answer: ['A small sedan fits the brief.', 'Inspect the car before paying.'],
  segments: [{ title: 'Small sedan', detail: 'A practical segment.', why: 'Fits the budget.' }],
  questions: ['What is the service history?'],
  assumptions: ['Budget ceiling: Rs 50 lakh.'],
  limitations: ['Not a vehicle recommendation.']
};

const TRUTH = {
  code: 'NEGOTIATE',
  label: 'Negotiate after inspection',
  summary: 'Proceed only with documents and a mechanic.',
  confidence: 'medium',
  claims: [{ claim: 'First owner', verify: 'Check the registration book.', risk: 'medium' }],
  flags: [{ label: 'Single-owner claim', advice: 'Verify the transfer history.', severity: 'medium' }],
  questions: ['Can I see the registration book?'],
  negotiation: ['Make the offer conditional on inspection.'],
  limitations: ['Not a fraud determination.']
};

const MARKET = {
  narrative: 'Three comparables suggest a narrow sample. The asking price is above the median.',
  flags: ['Small sample of three cars.']
};

const VISION = {
  summary: 'The front-left panel shows a possible paint mismatch in this photo.',
  observations: [{ area: 'Front-left panel', finding: 'Possible paint shade difference.', basis: 'Lower left of image.', confidence: 'medium' }],
  cannotAssess: ['Mechanical condition'],
  questions: ['Was this panel repainted?'],
  limitations: ['A photo is not an inspection.']
};

test('health is public, reports capability and does not require D1', async () => {
  const worker = workerWith(async () => { throw new Error('must not call AI'); });
  const response = await worker.fetch(new Request('https://qua-ai.example/api/health', {
    headers: { Origin: ORIGIN }
  }), env({ DB: undefined }));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), ORIGIN);
  const body = await response.json();
  assert.equal(body.ok, true);
  assert.equal(body.ai.enabled, true);
  assert.equal(body.ai.workersAi, true);
  assert.equal(body.storage.rateLimitStore, false);
  assert.equal(body.limits.perIpPerDay, 12);
});

test('untrusted origins are refused', async () => {
  const worker = workerWith(async () => { throw new Error('must not call AI'); });
  const response = await worker.fetch(new Request('https://qua-ai.example/api/health', {
    headers: { Origin: 'https://attacker.example' }
  }), env());
  assert.equal(response.status, 403);
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), null);
  const body = await response.json();
  assert.equal(body.error.code, 'ORIGIN_NOT_ALLOWED');
});

test('CORS preflight succeeds for an allowed origin', async () => {
  const worker = workerWith(async () => { throw new Error('must not call AI'); });
  const response = await worker.fetch(new Request('https://qua-ai.example/api/advisor', {
    method: 'OPTIONS',
    headers: { Origin: ORIGIN }
  }), env());
  assert.equal(response.status, 204);
  assert.equal(response.headers.get('Access-Control-Allow-Methods'), 'GET, POST, OPTIONS');
});

test('the kill switch stops all AI routes before any provider call', async () => {
  let called = false;
  const worker = workerWith(async () => { called = true; throw new Error('no'); });
  const response = await post(worker, '/api/advisor', { brief: {}, messages: [] }, env({ AI_ENABLED: 'false' }));
  assert.equal(response.status, 503);
  const body = await response.json();
  assert.equal(body.error.code, 'AI_DISABLED');
  assert.equal(called, false);
});

test('missing D1 fails closed instead of allowing unmetered AI', async () => {
  const worker = workerWith(async () => { throw new Error('must not call AI'); });
  const response = await post(worker, '/api/advisor', { brief: {}, messages: [] }, env({ DB: undefined }));
  assert.equal(response.status, 503);
  assert.equal((await response.json()).error.code, 'RATE_LIMIT_UNAVAILABLE');
});

test('daily quota returns 429 and a Retry-After header', async () => {
  const worker = workerWith(async () => { throw new Error('must not call AI'); });
  const response = await post(worker, '/api/advisor', { brief: {}, messages: [] }, env({ DB: makeDb(500) }));
  assert.equal(response.status, 429);
  assert.ok(Number(response.headers.get('Retry-After')) > 0);
  assert.equal((await response.json()).error.code, 'RATE_LIMITED');
});

test('advisor validates input, redacts contact data and returns sanitised provider output', async () => {
  const captured = [];
  const environment = env({
    AI: { run: async (model, input) => { captured.push({ model, input }); return workersAiText(ADVISOR); } }
  });
  const worker = workerWith(async () => { throw new Error('must not call AI'); });
  const response = await post(worker, '/api/advisor', {
    brief: {
      budgetMin: '2500000', budgetMax: '5000000', city: 'karachi', family: '5',
      language: 'Roman Urdu', priorities: ['Reliability', 'Fuel economy', 'Invented priority']
    },
    messages: [
      { role: 'user', content: 'Call 03001234567, CNIC 42101-1234567-1, email me at ali@example.com' }
    ]
  }, environment);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.ok, true);
  assert.equal(body.mode, 'workers-ai');
  assert.equal(body.data.language, 'Roman Urdu');
  assert.ok(body.data.limitations.some((line) => /no listings/i.test(line)));
  assert.equal(captured.length, 1);
  const sent = captured[0].input.messages[1].content;
  assert.ok(!sent.includes('03001234567'));
  assert.ok(!sent.includes('42101-1234567-1'));
  assert.ok(!sent.includes('ali@example.com'));
  assert.ok(sent.includes('[PHONE]'));
  assert.ok(sent.includes('[CNIC]'));
  assert.ok(sent.includes('[EMAIL]'));
  assert.ok(sent.includes('Roman Urdu'));
});

test('Workers AI failure returns a safe 502 and does not leak provider detail', async () => {
  const worker = workerWith(async () => { throw new Error('must not call AI'); });
  const environment = env({
    AI: { run: async () => { throw new Error('network down'); } }
  });
  const response = await post(worker, '/api/advisor', { brief: {}, messages: [] }, environment);
  assert.equal(response.status, 502);
  const body = await response.json();
  assert.equal(body.error.code, 'AI_UNAVAILABLE');
  assert.ok(!body.error.message.includes('network down'));
});

test('Workers AI object-shaped responses are accepted, not treated as empty', async () => {
  const worker = workerWith(async () => { throw new Error('must not call AI'); });
  const environment = env({
    AI: { run: async () => workersAiResponse(ADVISOR) }
  });
  const response = await post(worker, '/api/advisor', {
    brief: { budgetMax: '5000000', language: 'English' },
    messages: []
  }, environment);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.mode, 'workers-ai');
  assert.equal(body.data.answer.length, ADVISOR.answer.length);
});

test('truth rejects empty input before calling the provider', async () => {
  const worker = workerWith(async () => { throw new Error('must not call AI'); });
  const response = await post(worker, '/api/truth', { details: {}, claims: '' });
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error.code, 'EMPTY_INPUT');
});

test('truth sanitises a low-confidence verdict and appends hard limits', async () => {
  const environment = env({
    AI: { run: async () => workersAiText(TRUTH) }
  });
  const worker = workerWith(async () => { throw new Error('must not call AI'); });
  const response = await post(worker, '/api/truth', {
    details: { make: 'Honda', model: 'City', year: '2019', price: '4200000', mileage: '48000' },
    claims: 'First owner, accident-free. Token required. Call 03001234567.',
    inspection: 'Minor oil seep.'
  }, environment);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.data.code, 'NEGOTIATE');
  assert.equal(body.data.confidence, 'medium');
  assert.ok(body.data.limitations.some((line) => /not a vehicle inspection/i.test(line)));
});

test('market refuses fewer than three comparables and recomputes statistics for the model', async () => {
  const noEvidence = workerWith(async () => { throw new Error('must not call AI'); });
  const refused = await post(noEvidence, '/api/market', {
    asking: '4800000',
    comparables: [{ price: '4200000' }, { price: '4400000' }]
  });
  assert.equal(refused.status, 422);
  assert.equal((await refused.json()).error.code, 'INSUFFICIENT_EVIDENCE');

  const captured = [];
  const environment = env({
    AI: { run: async (model, input) => { captured.push(input); return workersAiText(MARKET); } }
  });
  const worker = workerWith(async () => { throw new Error('must not call AI'); });
  const response = await post(worker, '/api/market', {
    asking: '4800000',
    comparables: [
      { price: '4000000', year: '2019', mileage: '50000' },
      { price: '4200000', year: '2019', mileage: '46000' },
      { price: '4600000', year: '2020', mileage: '38000' }
    ]
  }, environment);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.data.stats.count, 3);
  assert.equal(body.data.stats.median, 4200000);
  const promptText = captured[0].messages[1].content;
  assert.ok(promptText.includes('4200000'));
});

test('vision requires consent and validates image magic bytes', async () => {
  const worker = workerWith(async () => { throw new Error('must not call AI'); });
  const noConsent = await post(worker, '/api/vision', {
    consent: false,
    images: [{ mimeType: 'image/png', data: PNG }]
  });
  assert.equal(noConsent.status, 400);
  assert.equal((await noConsent.json()).error.code, 'CONSENT_REQUIRED');

  const wrongType = await post(worker, '/api/vision', {
    consent: true,
    images: [{ mimeType: 'image/jpeg', data: PNG }]
  });
  assert.equal(wrongType.status, 400);
  assert.equal((await wrongType.json()).error.code, 'BAD_IMAGE_TYPE');
});

test('vision returns sanitised observations and caps confidence at medium', async () => {
  const environment = env({
    AI: { run: async () => workersAiText(Object.assign({}, VISION, {
      observations: [Object.assign({}, VISION.observations[0], { confidence: 'high' })]
    })) }
  });
  const worker = workerWith(async () => { throw new Error('must not call AI'); });
  const response = await post(worker, '/api/vision', {
    consent: true,
    context: 'Front-left panel. Call 03001234567.',
    images: [{ mimeType: 'image/png', data: PNG }]
  }, environment);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.mode, 'workers-ai');
  assert.equal(body.data.observations[0].confidence, 'medium');
  assert.ok(body.data.limitations.some((line) => /hidden mechanical faults/i.test(line)));
  assert.equal(body.meta.photos, 1);
});

test('non-JSON content type and malformed bodies are rejected', async () => {
  const worker = workerWith(async () => { throw new Error('must not call AI'); });
  const wrongType = await worker.fetch(new Request('https://qua-ai.example/api/advisor', {
    method: 'POST',
    headers: { Origin: ORIGIN, 'Content-Type': 'text/plain', 'CF-Connecting-IP': '203.0.113.10' },
    body: '{}'
  }), env());
  assert.equal(wrongType.status, 415);

  const malformed = await post(worker, '/api/advisor', '{not json');
  assert.equal(malformed.status, 400);
  assert.equal((await malformed.json()).error.code, 'BAD_JSON');
});

test('turnstile is enforced server-side when configured', async () => {
  const environment = env({ TURNSTILE_SECRET_KEY: 'secret', AI: { run: async () => workersAiText(ADVISOR) } });
  const worker = workerWith(async () => new Response(JSON.stringify({ success: false }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
  const missing = await post(worker, '/api/advisor', { brief: {}, messages: [] }, environment);
  assert.equal(missing.status, 403);
  assert.equal((await missing.json()).error.code, 'TURNSTILE_REQUIRED');

  const badTokenWorker = workerWith(async (url) => {
    if (String(url).includes('siteverify')) {
      return new Response(JSON.stringify({ success: false }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    return new Response('{}', { status: 200 });
  });
  const bad = await post(badTokenWorker, '/api/advisor', { brief: {}, messages: [], turnstileToken: 'bad' }, environment);
  assert.equal(bad.status, 403);
  assert.equal((await bad.json()).error.code, 'TURNSTILE_FAILED');
});

test('Workers AI is the only provider and uses no API key in the URL', async () => {
  const captured = [];
  const environment = env({
    AI: { run: async (model, input) => { captured.push({ model, input }); return workersAiText(ADVISOR); } }
  });
  const worker = workerWith(async () => { throw new Error('must not call AI'); });
  const response = await post(worker, '/api/advisor', { brief: { budgetMax: '5000000' }, messages: [] }, environment);
  assert.equal(response.status, 200);
  assert.equal(captured.length, 1);
  assert.ok(!String(captured[0].model).includes('test-key'));
});

test('Workers AI timeout returns 502', async () => {
  const worker = workerWith(async () => { throw new Error('must not call AI'); });
  const environment = env({
    AI_TIMEOUT_MS: '50',
    AI: { run: async () => new Promise(() => {}) }
  });
  const response = await post(worker, '/api/advisor', { brief: { budgetMax: '5000000' }, messages: [] }, environment);
  assert.equal(response.status, 502);
});

test('expired Turnstile tokens are rejected server-side', async () => {
  const fetchImpl = async () => new Response(JSON.stringify({ success: false, 'error-codes': ['timeout-or-duplicate'] }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  });
  const worker = workerWith(fetchImpl);
  const response = await post(worker, '/api/advisor', {
    brief: {}, messages: [], turnstileToken: 'expired-token'
  }, env({ TURNSTILE_SECRET_KEY: 'secret' }));
  assert.equal(response.status, 403);
  assert.equal((await response.json()).error.code, 'TURNSTILE_FAILED');
});
