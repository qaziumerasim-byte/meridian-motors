# QUA 2.0

**Buy with clarity.** A buyer-assistance platform for Pakistan, not a dealership
and not a listing site.

QUA turns a buyer's requirements into filtered PakWheels and OLX searches, shows
the real cost of ownership, tests a seller's claims, describes a user-supplied
comparable sample, and reviews visible photo concerns. The marketplaces hold the
cars; QUA prepares the decision.

The site is a static GitHub Pages project with no build step. It runs directly
from the repository root. Optional AI routes live in `worker/` and stay off until
an owner configures them.

## Routes

| Hash | Feature |
|---|---|
| `#` | Cinematic home, Smart Car Finder, saved searches, ownership teaser |
| `#find` | Search builder and PakWheels / OLX links |
| `#ownership` | Ownership Lab: on-road, monthly, depreciation, affordability |
| `#budget` | Backward-compatible alias of `#ownership` |
| `#garage` | Personal Garage: vehicles, comparisons, searches, plan, inspection log |
| `#intelligence` | Trilingual advisor (English, Roman Urdu, Urdu) |
| `#truth` | Seller-claim analysis with cautious BUY / NEGOTIATE / WALK AWAY |
| `#market` | Market Intelligence using only the buyer's comparables |
| `#vision` | Consent-gated visible-condition review of up to three photos |
| `#compare` | Manual comparison of up to four cars |
| `#checklist` | 41-point inspection checklist, saved locally |
| `#safety` | Fraud and buying-safety guidance |
| `#about` | Product principles |
| `#privacy` | Data and AI privacy statement |

Unknown hashes show a 404 with links back to the Finder.

## Files

```
index.html                 shell, metadata, theme boot, module entry
styles/tokens.css          design tokens, dark and light themes
styles/base.css            reset, typography, layout, accessibility
styles/components.css      navigation, cards, forms, tables, controls
styles/pages.css           page compositions and responsive rules
js/app.js                  hash router, header, drawer, footer, local state
js/config.js               public runtime config (never a secret)
js/ai/client.js            Worker fetch wrapper and typed errors
js/core/                   pure logic: finder, ownership, market, truth, garage
js/ui/                     React primitives, icons and SVG charts
js/views/                  one module per route
qua-data.js                untouched marketplace URL engine and legacy copy
worker/                    optional Cloudflare Worker AI gateway
tests/urls.test.js         permanent 1.0.0 URL contract
tests/core.test.mjs        ownership, market, truth, garage, advisor tests
tests/fixtures/            frozen 1.0.0 baselines
assets/                    brand photography and favicon
sitemap.xml                the one canonical URL
google54c0c91718d6db2c.html  Search Console verification — do not rename
.nojekyll                  serve files verbatim on GitHub Pages
```

React 18.3.1 and ReactDOM are loaded from cdnjs. Components use
`React.createElement`; there is no JSX toolchain and no bundler.

## What is local, what is optional

- Saved searches, Garage vehicles, comparisons, checklist ticks, purchase plan
  and theme are stored in `localStorage` on the user's device.
- No account, analytics, tracking pixel, contact form or server copy of user data.
- The AI views work without a Worker: they use deterministic rules, maths and
  checklists. `js/config.js` leaves `workerUrl` empty by default.
- When a Worker is configured, text is redacted and photos require explicit
  consent. See `worker/README.md` for secrets, D1, quotas and deployment.

## Marketplace URL contract

`qua-data.js` remains the source of truth for URL generation:

- **PakWheels** — `ct_<city>/mk_<make>/md_<model>/` with `pr_from`, `pr_to`,
  `yr_from`, `yr_to`, `ml_to`.
- **OLX** — `/<city>_<geoID>/cars_c84/q-<make>-<model>` with one `filter`
  parameter: `make_eq_<id>`, price/year/mileage ranges and transmission.
  Unknown makes, fuel and body type are listed as filters to set on the site.

`tests/urls.test.js` extracts the live `pendingFor()` implementation from
`js/core/finder.js` and checks 14,256 PakWheels and 15 OLX cases against the
frozen `qua-1.0.0` baseline. Do not edit the fixtures to make a change pass.

## Local development

```bash
python3 -m http.server 3000
# open http://localhost:3000
```

Unit tests need Node 20+:

```bash
node --test tests/urls.test.js tests/core.test.mjs
cd worker && npm test
```

The frontend does not need `npm install`. The Worker tests use mocks and need no
Cloudflare account or API key.

## AI gateway

The Worker exposes `/api/health`, `/api/advisor`, `/api/truth`, `/api/market` and
`/api/vision`. Cloudflare Workers AI is the only provider (zero-cost policy);
there is no paid fallback, and the browser always keeps a deterministic
fallback. AI is disabled by default; set `AI_ENABLED=true` only after creating
the D1 rate-limit table.

Follow `worker/README.md`. Never put a key in `index.html`, `js/config.js`, a
commit, or chat. Use `wrangler secret put`.

## Deployment

GitHub Pages serves the repository root. To publish, the changes must reach
`main`; this branch is intentionally not merged or deployed. Pages rebuilds
automatically.

`google54c0c91718d6db2c.html` must stay at the repository root, byte for byte.
It verifies the Search Console property.

## Compatibility and backup

- Every 1.0.0 hash route still resolves; `#budget` aliases the Ownership Lab.
- The pre-QUA site is preserved on `legacy/meridian-motors` (`73fafd7`) and the
  approved 1.0.0 state is tagged `qua-1.0.0`.
- Backups remain working files in `backups/` and are not deployed.

## Photography and trademarks

Photography in `assets/` was created for QUA as brand imagery. It does not depict
a specific car for sale and is not presented as a listing.

PakWheels and OLX Pakistan are independent third-party marketplaces. QUA is not
affiliated with, endorsed by, or partnered with either of them.
