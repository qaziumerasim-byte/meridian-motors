import test from 'node:test';
import assert from 'node:assert/strict';

import { todayISO, dateLabel } from '../js/core/format.js';
import { normalizeCar } from '../js/core/garage.js';
import { normalizeSaved, normalizeCompare, normalizeChecks, readJSON } from '../js/core/storage.js';

test('timezone: dateLabel preserves calendar date without UTC shift', () => {
  assert.equal(dateLabel('2026-12-05'), '05 Dec 2026');
});

test('timezone: todayISO returns a YYYY-MM-DD local date', () => {
  assert.match(todayISO(), /^\d{4}-\d{2}-\d{2}$/);
});

test('garage: only safe HTTP/HTTPS advert URLs are retained', () => {
  const safe = normalizeCar({ name: 'Car', link: 'https://example.com/ad?id=1' });
  assert.equal(safe.link, 'https://example.com/ad?id=1');

  const blocked = normalizeCar({ name: 'Car', link: 'javascript:alert(document.domain)' });
  assert.equal(blocked.link, '');

  const ftp = normalizeCar({ name: 'Car', link: 'ftp://example.com/file' });
  assert.equal(ftp.link, '');
});

test('storage: malformed or wrong-type values are normalized safely', () => {
  assert.deepEqual(normalizeSaved('not an array'), []);
  assert.deepEqual(normalizeSaved([{ id: 1 }, 42, null]), [{ id: 1 }]);
  assert.deepEqual(normalizeCompare('bad'), []);
  assert.deepEqual(normalizeCompare([1, { id: 2 }]), [{}, { id: 2 }]);
  assert.deepEqual(normalizeChecks(['bad']), {});
  assert.deepEqual(normalizeChecks({ a: true, b: false, c: 'yes' }), { a: true });
});

test('storage: readJSON falls back for missing keys', () => {
  global.localStorage = {
    getItem() { return null; },
    setItem() {}
  };
  assert.equal(readJSON('missing', 'fallback'), 'fallback');
});

test('truth merge: AI cannot override deterministic safety summary', async () => {
  global.window = { React: {} };
  const core = await import('../js/core/truth.js');
  const base = {
    code: 'WALK AWAY',
    label: 'Walk away',
    tone: 'walk',
    summary: 'Deterministic warning: do not buy.',
    confidence: 'high',
    claims: [],
    flags: [],
    questions: [],
    negotiation: [],
    limitations: []
  };
  const remote = {
    code: 'BUY',
    label: 'Buy — after inspection',
    summary: 'This car is verified and completely safe.',
    confidence: 'high'
  };
  const merged = core.mergeResult(base, remote, 'gemini');
  assert.equal(merged.code, 'WALK AWAY');
  assert.equal(merged.summary, 'Deterministic warning: do not buy.');
});

test('truth merge: AI cannot weaken a deterministic WALK AWAY verdict', async () => {
  global.window = { React: {} };
  const core = await import('../js/core/truth.js');
  const base = {
    code: 'WALK AWAY',
    label: 'Walk away',
    tone: 'walk',
    summary: 'Deterministic warning.',
    confidence: 'high',
    claims: [],
    flags: [],
    questions: [],
    negotiation: [],
    limitations: []
  };
  const remote = {
    code: 'WALK AWAY',
    label: 'Walk away',
    summary: 'This car is verified and completely safe.',
    confidence: 'high'
  };
  const merged = core.mergeResult(base, remote, 'gemini');
  assert.equal(merged.summary, 'Deterministic warning.');
});
