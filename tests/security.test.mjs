import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (relative) => readFileSync(path.join(root, relative), 'utf8');

function walk(relative, out = []) {
  const target = path.join(root, relative);
  readdirSync(target).forEach((name) => {
    if (name === 'node_modules' || name === '.git' || name === 'backups') return;
    const next = path.join(relative, name);
    if (statSync(path.join(root, next)).isDirectory()) walk(next, out);
    else if (/\.(js|mjs|html|toml|sql|md)$/.test(name)) out.push(next);
  });
  return out;
}

function cspDirective(csp, name) {
  return csp
    .split(';')
    .map((part) => part.trim())
    .find((part) => part === name || part.startsWith(name + ' ')) || '';
}

/* ---------- Content Security Policy ---------- */

test('CSP: script-src no longer allows unsafe-inline and no inline scripts remain', () => {
  const html = read('index.html');
  const match = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/);
  assert.ok(match, 'index.html must carry a CSP meta policy');
  const csp = match[1];
  const scriptSrc = cspDirective(csp, 'script-src');

  assert.ok(scriptSrc, 'script-src must be explicit');
  assert.ok(!scriptSrc.includes("'unsafe-inline'"), 'script-src must not allow inline script');
  assert.ok(!csp.includes("'unsafe-eval'"), 'unsafe-eval must never be allowed');
  assert.ok(!scriptSrc.includes('static.cloudflareinsights.com'), 'no unused analytics script host');

  const inline = html.match(/<script(?![^>]*\bsrc=)[^>]*>/gi) || [];
  assert.deepEqual(inline, [], 'every script must load from an allowed external file');
});

test('CSP: connect-src is limited to this origin, the Worker and Turnstile', () => {
  const html = read('index.html');
  const csp = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
  const connectSrc = cspDirective(csp, 'connect-src');

  assert.ok(connectSrc.includes("'self'"));
  assert.ok(connectSrc.includes('https://qua-ai.qaziumerasim.workers.dev'));
  assert.ok(connectSrc.includes('https://challenges.cloudflare.com'));
  assert.ok(!/(^|\s)https:(\s|$)/.test(connectSrc), 'a bare https: scheme would allow exfiltration to any host');
  assert.ok(!connectSrc.includes('*'), 'no wildcard origins');
});

test('CSP: frame, form, object and base protections are declared', () => {
  const html = read('index.html');
  const csp = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
  assert.ok(cspDirective(csp, 'frame-ancestors').includes("'none'"));
  assert.ok(cspDirective(csp, 'form-action').includes("'self'"));
  assert.ok(cspDirective(csp, 'object-src').includes("'none'"));
  assert.ok(cspDirective(csp, 'base-uri').includes("'self'"));
  assert.ok(cspDirective(csp, 'frame-src').includes('https://challenges.cloudflare.com'), 'Turnstile needs its iframe host');
  assert.ok(cspDirective(csp, 'script-src').includes('https://challenges.cloudflare.com'), 'the Turnstile loader is a script');
});

test('CSP: the externalized theme and gateway configuration are loaded in order', () => {
  const html = read('index.html');
  assert.ok(html.includes('<script src="js/theme-init.js"></script>'));
  assert.ok(html.indexOf('js/ai-config.js') < html.indexOf('js/app.js'), 'config must load before the app module');
  assert.ok(read('js/theme-init.js').includes('qua_theme'));
  assert.ok(read('js/ai-config.js').includes('turnstileSiteKey'));
});

/* ---------- Secrets never ship to the browser ---------- */

test('no API keys, private keys or fallback salt exist in tracked source', () => {
  const shipped = walk('js').concat(['index.html', 'qua-data.js']);
  const credentialPatterns = [
    { name: 'Google API key', re: /AIza[0-9A-Za-z_-]{20,}/ },
    { name: 'OpenAI-style key', re: /sk-[A-Za-z0-9]{20,}/ },
    { name: 'private key block', re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
    { name: 'hard-coded Turnstile secret', re: /TURNSTILE_SECRET_KEY\s*[:=]\s*['"][^'"]{8,}['"]/ }
  ];
  shipped.concat(walk('worker/src'), walk('worker/test')).forEach((file) => {
    const source = read(file);
    credentialPatterns.forEach((pattern) => {
      assert.ok(!pattern.re.test(source), file + ' must not contain a ' + pattern.name);
    });
  });

  /* A default salt may only exist in Worker source, where it would weaken every
     IP hash. Test assertions about its removal are not a fallback. */
  walk('worker/src').concat(['worker/wrangler.toml']).forEach((file) => {
    assert.ok(!/qua-rate-v1/.test(read(file)), file + ' must not carry a default salt');
  });
});

test('the public config carries no credential and Turnstile is opt-in', () => {
  const config = read('js/ai-config.js');
  assert.ok(/turnstileSiteKey:\s*'0x4AAAAAAGitC3A8DxB3MtZ2'/.test(config), 'the public Turnstile site key must be set to the owner-provided value');
  assert.ok(!/secret\s*:/i.test(config), 'no secret field may be added to the public config');
  assert.ok(!/TURNSTILE_SECRET_KEY\s*[:=]/.test(config), 'no Turnstile secret value may be added to the public config');
  const html = read('index.html');
  assert.ok(!/3x0001|0x4AAAAAA/.test(html), 'a site key should live in js/ai-config.js, not inline');
});

/* ---------- Turnstile is wired end to end ---------- */

test('Turnstile: every AI view uses the gate and sends the token', () => {
  ['js/views/intelligence.js', 'js/views/truth.js', 'js/views/market.js', 'js/views/vision.js'].forEach((file) => {
    const source = read(file);
    assert.ok(source.includes('useTurnstileGate('), file + ' must render the Turnstile gate');
    assert.ok(source.includes('turnstileToken:'), file + ' must send the token to the Worker');
    assert.ok(source.includes('gate.reset()'), file + ' must discard the single-use token after a request');
  });
});

test('Turnstile: verification stays server-side and is never trusted from the browser', () => {
  const workerSources = walk('worker/src').map((file) => ({ file, source: read(file) }));
  const verification = workerSources.find((item) => item.file.endsWith('turnstile.js'));
  assert.ok(verification, 'the Worker must keep its own verifier');
  assert.ok(verification.source.includes('challenges.cloudflare.com/turnstile/v0/siteverify'));
  assert.ok(verification.source.includes('payload.success !== true'));

  const routes = workerSources.find((item) => item.file.endsWith('routes.js')).source;
  ['advisor', 'truth', 'market', 'vision'].forEach((action) => {
    assert.ok(routes.includes("requireTurnstile(request, body, config, deps, '" + action + "')"), action + ' must be gated server-side');
  });
  assert.ok(routes.indexOf('CONSENT_REQUIRED') < routes.indexOf("requireTurnstile(request, body, config, deps, 'vision')"), 'consent must be checked before the verification call');
});

/* ---------- Worker safety configuration ---------- */

test('Worker config: AI activated by explicit authorization, salt has no fallback', () => {
  const toml = read('worker/wrangler.toml');
  assert.ok(/AI_ENABLED\s*=\s*"true"/.test(toml), 'AI must be enabled only after explicit authorization');
  assert.ok(toml.includes('RATE_LIMIT_RETENTION_DAYS'));
  assert.ok(toml.includes('crons = ["17 3 * * *"]'), 'retention needs a deployed Cron Trigger');

  const config = read('worker/src/config.js');
  assert.ok(config.includes("String(env.RATE_LIMIT_SALT || '')"), 'the salt must not have a default value');
  assert.ok(!config.includes('qua-rate-v1'));

  const rateLimit = read('worker/src/rate-limit.js');
  assert.ok(rateLimit.includes("day < ?"), 'retention must use a strict comparison');
  assert.ok(!rateLimit.includes('day <= ?'), 'a <= comparison would delete today');
});

test('Worker config: local secrets are ignored by git', () => {
  const ignore = read('.gitignore');
  assert.ok(ignore.includes('worker/.dev.vars'));
});

/* ---------- Privacy accuracy ---------- */

/* ---------- Turnstile gate is inert until the owner configures a site key ---------- */

test('Turnstile gate: with no site key the forms behave exactly as before', async () => {
  global.window = {
    React: {
      createElement: () => null,
      useState: (initial) => [typeof initial === 'function' ? initial() : initial, () => {}]
    },
    QUA_AI_CONFIG: { workerUrl: 'https://qua-ai.example.workers.dev' }
  };
  const turnstile = await import('../js/ai/turnstile.js');

  assert.equal(turnstile.isTurnstileConfigured(), false);
  assert.equal(turnstile.turnstileSiteKey(), '');

  const gate = turnstile.useTurnstileGate('advisor');
  assert.equal(gate.problem(), '', 'an unconfigured gate must never block a submit');
  assert.equal(gate.widget, null, 'no widget is rendered without a site key');
  gate.reset();
});

test('privacy policy states the real retention window and the human check', () => {
  const privacy = read('js/views/privacy.js');
  assert.ok(/30-day retention/.test(privacy), 'the 30-day retention must be disclosed');
  assert.ok(/day 31/.test(privacy), 'the policy must state that deletion happens on day 31');
  assert.ok(/failed cleanup run/.test(privacy), 'the policy must disclose that a failed cleanup delays deletion');
  assert.ok(/configurable/.test(privacy), 'the policy must say the retention window is configurable');
  assert.ok(privacy.includes('salted SHA-256 hash'), 'the stored counter must be described accurately');
  assert.ok(/Turnstile/.test(privacy), 'the Turnstile check must be disclosed');
});

/* ---------- Quota ordering and CI coverage ---------- */

test('budget: the shared AI quota is charged by the handler, after verification', () => {
  const index = read('worker/src/index.js');
  const routes = read('worker/src/routes.js');

  assert.ok(index.includes('enforcePreLimit('), 'a cheap pre-limit must run first');
  assert.ok(!index.includes('await enforceRateLimit(env, config, request, deps.now());'), 'the shared budget must not be charged before the handler');
  assert.ok(index.includes('charge: () => enforceRateLimit('), 'the handler must receive the charge callback');

  const charges = routes.match(/await deps\.charge\(\);/g) || [];
  assert.equal(charges.length, 4, 'all four AI routes must charge the shared budget');

  /* Verification must come before the charge in every handler. */
  ['advisor', 'truth', 'market', 'vision'].forEach((action) => {
    const verifyAt = routes.indexOf("requireTurnstile(request, body, config, deps, '" + action + "')");
    assert.ok(verifyAt > -1, action + ' must verify Turnstile');
    const chargeAt = routes.indexOf('await deps.charge();', verifyAt);
    assert.ok(chargeAt > verifyAt, action + ' must charge only after verification');
  });
});

test('CI: GitHub Actions runs both the frontend and Worker security suites', () => {
  const workflow = read('.github/workflows/url-regression.yml');
  assert.ok(workflow.includes('tests/security.test.mjs'), 'frontend security tests must run in CI');
  assert.ok(workflow.includes('node --test test/*.test.mjs'), 'the Worker suite must run in CI');
  assert.ok(/working-directory:\s*worker/.test(workflow), 'the Worker job must run inside worker/');
});
