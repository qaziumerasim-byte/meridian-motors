# QUA AI gateway

The static site on GitHub Pages keeps working with no AI. This Worker adds four AI routes plus a public health check:

| Route | Method | Purpose |
| --- | --- | --- |
| `/api/health` | GET | Public capability check. No secrets, no database needed. |
| `/api/advisor` | POST | Buying brief. Cloudflare Workers AI only (free tier). |
| `/api/truth` | POST | Seller-claim analysis. Cloudflare Workers AI only (free tier). |
| `/api/market` | POST | Explains a user-supplied comparable sample. Cloudflare Workers AI only. |
| `/api/vision` | POST | Visible-condition observations from 1–3 photos. Workers AI vision model (free). |

The browser never receives an API key. The Worker sends only redacted text and consented photos to Cloudflare Workers AI on the free tier.

## What it does not do

- It does not fetch PakWheels or OLX, host listings, scrape prices or claim a live market.
- It does not store prompts, photos, responses, names, CNICs or raw IPs.
- It does not certify a car, detect hidden mechanical faults or replace an inspection.
- It does not guarantee Workers AI availability. If it fails, the browser keeps its deterministic tools.

## 1. Install and test locally

```bash
cd worker
npm install
npm test
```

The tests use mocks and need no Cloudflare account, API key or network.

## 2. Create the rate-limit database

```bash
npx wrangler login
npx wrangler d1 create qua-rate-limits
```

Copy the printed `database_id` into `wrangler.toml`, then apply the schema:

```bash
npx wrangler d1 execute qua-rate-limits --remote --file=schema.sql
```

The table only holds `day`, a salted SHA-256 bucket (`ip:<hash>` or `global`), a count and a timestamp. It never holds an IP or a prompt.

For local development:

```bash
npx wrangler d1 execute qua-rate-limits --local --file=schema.sql
```

## 3. Set secrets

Use `wrangler secret` — never put keys in `wrangler.toml`, the repository or chat:

```bash
npx wrangler secret put RATE_LIMIT_SALT
```

`GEMINI_API_KEY` is no longer used (Gemini disabled by zero-cost policy). Do not
set it for new deployments; an existing value is ignored and never exposed.

`RATE_LIMIT_SALT` is **required** and must be at least 16 characters of random data (32+ recommended). It makes the stored IP hashes non-reversible without the secret. There is no built-in fallback: if it is missing or shorter than 16 characters, every AI route fails closed with `503 RATE_LIMIT_UNAVAILABLE` and no provider is called. Generate one with `openssl rand -base64 32` and pipe it directly into `wrangler secret put` without printing it.

Optional variables in `wrangler.toml`:

| Variable | Default | Meaning |
| --- | --- | --- |
| `AI_ENABLED` | `false` | Master switch. Set `true` only after the D1 schema is applied. |
| `AI_KILL_SWITCH` | `false` | `true` overrides `AI_ENABLED` and turns every AI route off. |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Current verified model. Confirm free-tier availability for your account in Google AI Studio before enabling. |
| `WORKERS_AI_MODEL` | `@cf/meta/llama-3.1-8b-instruct-fast` | Text fallback only. |
| `RATE_LIMIT_PER_IP` | `12` | AI requests per hashed IP per UTC day. |
| `RATE_LIMIT_GLOBAL` | `120` | All AI requests per UTC day. Keeps the free quota bounded. |
| `RATE_LIMIT_PRE_PER_IP` | `30` | Cheap per-IP cap charged on every request **before** Turnstile. Never a shared bucket, so it cannot exhaust the global AI quota. |
| `AI_TIMEOUT_MS` | `15000` | Provider timeout. |
| `VISION_MAX_BYTES` | `8000000` | Maximum vision request body. |
| `RATE_LIMIT_RETENTION_DAYS` | `30` | Rate-limit rows older than this are deleted by the daily Cron Trigger. |
| `ALLOWED_ORIGINS` | GitHub Pages + localhost | Comma-separated exact origins. No wildcards. |

## 4. Deploy

```bash
npx wrangler deploy
```

Then set the public Worker URL in the static site in `js/ai-config.js` (loaded before `js/app.js`; no inline script, so the CSP needs no `'unsafe-inline'`):

```js
window.QUA_AI_CONFIG = {
  workerUrl: 'https://qua-ai.<your-subdomain>.workers.dev',
  turnstileSiteKey: ''
};
```

Do not put a key or a Turnstile secret there; both values are public.

Check the deployed gateway:

```bash
curl https://qua-ai.<your-subdomain>.workers.dev/api/health
```

`ai.enabled` must be `true`, `ai.workersAi` must be `true`, and `storage.rateLimitStore` must be `true` before the AI buttons can succeed. `ai.gemini` is always `false` under the zero-cost policy. `AI_ENABLED=false` is a safe default, not a bug.

## 4a. Turnstile (required before AI is enabled for the public)

The browser already renders the widget on Advisor, Truth Test, Market Intelligence and Vision, sends the token as `turnstileToken`, and resets it after each request. The Worker verifies every token with Cloudflare Siteverify **before** any provider call, so a client-side pass proves nothing on its own.

Set both halves together. If the secret is set but the site key is empty, the UI shows no widget and every AI request is refused; if the site key is set but the secret is missing, the Worker cannot verify.

1. Cloudflare dashboard → **Turnstile** → *Add widget*.
2. Hostnames: `qaziumerasim-byte.github.io` (and `localhost` only if you test locally).
3. Widget mode: **Managed**. Pre-clearance and “invisible” modes are not needed.
4. Copy the **Site Key** (public) into `js/ai-config.js` → `turnstileSiteKey`.
5. Copy the **Secret Key** (private) into the Worker without printing it:

```bash
cd worker
npx wrangler secret put TURNSTILE_SECRET_KEY
```

6. Redeploy the Worker, then confirm `https://qua-ai.<subdomain>.workers.dev/api/health` reports `ai.turnstile: true`.
7. Optional hardening in the dashboard: restrict the widget to the exact hostnames above and enable **Pre-clearance** only if you later add a Cloudflare-proxied domain.

What the Worker enforces: missing token → `403 TURNSTILE_REQUIRED`; invalid, expired or already-used token → `403 TURNSTILE_FAILED` (Cloudflare reports reuse as `timeout-or-duplicate`, so tokens are single-use); verifier unreachable or timed out after 8 s → `503 TURNSTILE_UNAVAILABLE`, and the AI call does not run. Tokens minted for one action (`advisor`, `truth`, `market`, `vision`) are rejected on another route. Cloudflare’s error codes are never returned to the browser.

## 5. Free-tier reality

As of the QUA 2.0 build, the intended stack fits a **Rs 0/month** budget only at low volume:

- Cloudflare Workers free: 100,000 requests/day and a small daily CPU allowance. External fetch wait time is not CPU time, but large vision requests and JSON validation do use CPU.
- Cloudflare D1 free: more than enough for daily counters.
- Workers AI free: 10,000 neurons/day on the Workers FREE plan. Exceeding it returns an error; it never bills. The Worker caps the whole deployment at `RATE_LIMIT_GLOBAL` (60/day by default) with a safety margin far below the free allocation.
- Gemini is disabled by zero-cost policy. No Gemini key is used or required.

If traffic grows, AI is the first feature that will exceed Rs 0. The site must continue to work with `workerUrl` empty; every AI view already has a deterministic fallback.

Vision is the most CPU-sensitive route. The browser re-encodes each photo to a 1280px JPEG at 0.76 quality and the Worker checks only the image header, but parsing and forwarding three photos can still approach or exceed the free Workers CPU allowance. If Vision times out on the free plan, keep AI disabled, use one photo at a time, or move the Worker to a paid plan. Text routes are much lighter.

Cloudflare Workers AI processes requests on Cloudflare's edge. If that is unacceptable, leave `workerUrl` empty; every AI view keeps its deterministic fallback.

## 6. Abuse and privacy controls

- Exact-origin CORS. Requests without an `Origin` are allowed for `curl`/tests but are still counted.
- A cheap per-IP pre-limit on every request, plus the daily per-IP and global AI limits, all stored as salted hashes in D1. `RATE_LIMIT_PRE_PER_IP` is clamped up to `RATE_LIMIT_PER_IP`, so the cheap gate can never bind before a user's real allowance.
- A request whose connection IP cannot be determined fails closed with `503` before any counter is written, so unidentified traffic never shares a bucket.
- The shared global AI budget is charged only after Turnstile verification succeeds, so missing or invalid tokens cannot exhaust it for everyone.
- A mandatory `RATE_LIMIT_SALT` (16+ characters): a missing or weak salt returns `503` instead of writing guessable hashes.
- Turnstile verification on every AI route when configured, before any provider call.
- Fail closed if D1 is missing: AI returns `503` instead of running unmetered.
- Body and image limits, JSON content-type checks and image magic-byte checks.
- Text redaction for CNIC, phone, email and account-like strings before the provider call.
- No request-body logging. Only a request id and error code are logged for 5xx failures.
- `Cache-Control: no-store` on every response.
- Kill switch via `AI_KILL_SWITCH` or by setting `AI_ENABLED=false`.
- Photos are re-encoded in the browser to strip EXIF before upload and are held in memory only. They are never written to D1, R2 or logs.

## 7. Data retention and the cleanup Cron

`wrangler.toml` registers `crons = ["17 3 * * *"]` (03:17 UTC daily). The scheduled handler runs:

```sql
DELETE FROM rate_limits WHERE day < ?   -- ? = today (UTC) minus RATE_LIMIT_RETENTION_DAYS
```

The comparison is strict, so the cutoff day and every newer day survive, including the current day; the `idx_rate_limits_day` index serves the delete. Consequence: a day's rows are removed on the 31st day after that UTC day ends, which is what the Privacy & AI page states. A failed run only logs `qua_retention_failed` and is retried the next day, so deletion can be delayed beyond day 31; the page says so. A failed prune logs `qua_retention_failed` and never touches request handling. The Privacy & AI page states the 30-day window.

Changing the schedule requires a redeploy (`npx wrangler deploy`); the Cron Trigger is a deployed resource, not a dashboard-only setting. Verify with `npx wrangler deployments list` and `npx wrangler tail` while triggering a run in the dashboard (**Workers → qua-ai → Triggers**).

## 8. Hosting headers (cannot be set from this repository)

GitHub Pages serves static files only, so response headers cannot be set here. The CSP in `index.html` is delivered as a `<meta>` policy, and browsers ignore `frame-ancestors` in a meta policy. To get clickjacking protection, HSTS and `X-Content-Type-Options` on the document, put Cloudflare (or another proxy) in front of the site and add:

```
Content-Security-Policy: frame-ancestors 'none'
Strict-Transport-Security: max-age=31536000; includeSubDomains
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=()
```

## 8a. Accepted partial-charge trade-off

Inside one AI request the per-IP budget row is written before the shared `global` row. If the second write fails, the request returns `503 RATE_LIMIT_UNAVAILABLE` after having spent one per-IP unit. This is deliberate: the alternative (recording the shared budget first) could admit a provider call that the shared budget never counted. The asymmetry is one unit, only on a D1 error, and it never under-counts the shared budget.

## 9. Reporting a security issue

Report privately through the repository’s **Security → Report a vulnerability** flow rather than a public issue. Include the request id from the response (`meta.requestId`) and the UTC time; never include a real API key, Turnstile secret or another person’s data. Confirmed incidents are contained by setting `AI_KILL_SWITCH=true` (or `AI_ENABLED=false`), rotating `GEMINI_API_KEY` and `TURNSTILE_SECRET_KEY`, and reviewing `wrangler tail` plus Cloudflare audit logs. Do not test against production with destructive tools.
