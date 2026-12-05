# QUA AI gateway

The static site on GitHub Pages keeps working with no AI. This Worker adds four AI routes plus a public health check:

| Route | Method | Purpose |
| --- | --- | --- |
| `/api/health` | GET | Public capability check. No secrets, no database needed. |
| `/api/advisor` | POST | Buying brief. Gemini first, Workers AI text fallback. |
| `/api/truth` | POST | Seller-claim analysis. Gemini first, Workers AI text fallback. |
| `/api/market` | POST | Explains a user-supplied comparable sample. Gemini first, Workers AI fallback. |
| `/api/vision` | POST | Visible-condition observations from 1–3 photos. Gemini only. |

The browser never receives an API key. The Worker sends only redacted text to Gemini; photos are sent only after the user ticks consent.

## What it does not do

- It does not fetch PakWheels or OLX, host listings, scrape prices or claim a live market.
- It does not store prompts, photos, responses, names, CNICs or raw IPs.
- It does not certify a car, detect hidden mechanical faults or replace an inspection.
- It does not guarantee Gemini or Workers AI availability. If both fail, the browser keeps its deterministic tools.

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
npx wrangler secret put GEMINI_API_KEY
npx wrangler secret put RATE_LIMIT_SALT
```

`RATE_LIMIT_SALT` can be any long random string. It makes the stored IP hashes non-reversible without the secret.

Optional variables in `wrangler.toml`:

| Variable | Default | Meaning |
| --- | --- | --- |
| `AI_ENABLED` | `false` | Master switch. Set `true` only after the D1 schema is applied. |
| `AI_KILL_SWITCH` | `false` | `true` overrides `AI_ENABLED` and turns every AI route off. |
| `GEMINI_MODEL` | `gemini-2.5-flash-lite` | Verify the exact free-tier model id in Google AI Studio before enabling. |
| `WORKERS_AI_MODEL` | `@cf/meta/llama-3.1-8b-instruct-fast` | Text fallback only. |
| `RATE_LIMIT_PER_IP` | `12` | AI requests per hashed IP per UTC day. |
| `RATE_LIMIT_GLOBAL` | `120` | All AI requests per UTC day. Keeps the free quota bounded. |
| `AI_TIMEOUT_MS` | `15000` | Provider timeout. |
| `VISION_MAX_BYTES` | `8000000` | Maximum vision request body. |
| `ALLOWED_ORIGINS` | GitHub Pages + localhost | Comma-separated exact origins. No wildcards. |

## 4. Deploy

```bash
npx wrangler deploy
```

Then add the public Worker URL to the static site **outside** the module:

```html
<script>
  window.QUA_AI_CONFIG = { workerUrl: 'https://qua-ai.<your-subdomain>.workers.dev' };
</script>
```

Place it before `<script type="module" src="js/app.js"></script>`. Do not put a key there; this value is public.

Check the deployed gateway:

```bash
curl https://qua-ai.<your-subdomain>.workers.dev/api/health
```

`ai.enabled` must be `true`, `ai.gemini` must be `true`, and `storage.rateLimitStore` must be `true` before the AI buttons can succeed. `AI_ENABLED=false` is a safe default, not a bug.

## 5. Free-tier reality

As of the QUA 2.0 build, the intended stack fits a **Rs 0/month** budget only at low volume:

- Cloudflare Workers free: 100,000 requests/day and a small daily CPU allowance. External fetch wait time is not CPU time, but large vision requests and JSON validation do use CPU.
- Cloudflare D1 free: more than enough for daily counters.
- Workers AI free: 10,000 neurons/day. This is a text fallback, not a guarantee.
- Gemini free tier: request limits vary by model and account. Verify the current limit in Google AI Studio. The Worker caps the whole deployment at `RATE_LIMIT_GLOBAL` (120/day by default), which is deliberately below most free daily quotas so a traffic spike does not create a bill.

If traffic grows, AI is the first feature that will exceed Rs 0. The site must continue to work with `workerUrl` empty; every AI view already has a deterministic fallback.

Vision is the most CPU-sensitive route. The browser re-encodes each photo to a 1280px JPEG at 0.76 quality and the Worker checks only the image header, but parsing and forwarding three photos can still approach or exceed the free Workers CPU allowance. If Vision times out on the free plan, keep AI disabled, use one photo at a time, or move the Worker to a paid plan. Text routes are much lighter.

Gemini's free tier may use submitted content to improve Google products. The UI says this before consent. If that is unacceptable, leave `workerUrl` empty or use a paid Gemini plan with different data terms.

## 6. Abuse and privacy controls

- Exact-origin CORS. Requests without an `Origin` are allowed for `curl`/tests but are still counted.
- Daily per-IP and global limits, stored as salted hashes in D1.
- Fail closed if D1 is missing: AI returns `503` instead of running unmetered.
- Body and image limits, JSON content-type checks and image magic-byte checks.
- Text redaction for CNIC, phone, email and account-like strings before the provider call.
- No request-body logging. Only a request id and error code are logged for 5xx failures.
- `Cache-Control: no-store` on every response.
- Kill switch via `AI_KILL_SWITCH` or by setting `AI_ENABLED=false`.
- Photos are re-encoded in the browser to strip EXIF before upload and are held in memory only. They are never written to D1, R2 or logs.

Turnstile is not enabled because the current static client has no Turnstile widget. Rate limits, exact-origin CORS, body limits and the kill switch are the abuse controls in this build. If you enable Cloudflare Turnstile later, add server verification before the provider call and do not trust a client-only token.
