# QUA

**Your journey to the right car starts here.**

QUA is a free car discovery platform for Pakistan. It is **not** a dealership and
**does not host vehicle listings**. The reader sets a budget and a few
requirements; QUA turns them into filtered searches on external marketplaces
(PakWheels and OLX Pakistan) and gets out of the way.

Static site: no build step, no backend, no dependencies to install. It runs
directly from GitHub Pages.

## What it does

| Feature | Where |
|---|---|
| Smart Car Finder → prepared PakWheels / OLX searches | `#` (home) |
| Saved searches (localStorage) | Home, below the finder |
| Manual comparison of up to four cars | `#compare` |
| Car budget calculator (on-road cost + financing) | `#budget` |
| Inspection and buying checklist | `#checklist` |
| Fraud awareness and safety guidance | `#safety` |
| Light and dark themes | Header toggle |

## What it deliberately does not do

- No inventory, listings, prices, mileages, seller names or availability.
- No vehicle specification database. The comparison table is filled in by the
  reader from the advert, the documents, or a test drive.
- No scraping. Links are constructed from the reader's inputs using each
  marketplace's own search URL format.
- No accounts, no tracking, no analytics, no contact forms.

## Files

```
index.html      page shell, metadata, theme boot script
styles.css      design system, light and dark themes
qua-data.js     filter options, city slugs, URL builders, checklist/safety copy
app.js          React components and hash router
assets/         brand visuals (created for QUA) and the favicon
sitemap.xml     the one indexed URL
.nojekyll       serve files verbatim on GitHub Pages
google54c0c91718d6db2c.html   Search Console verification — do not rename
```

React 18.3.1 and ReactDOM are loaded from cdnjs; components are written with
`React.createElement`, so no JSX toolchain is needed.

## How the marketplace links are built

`qua-data.js` holds the only URL logic:

- **PakWheels** — path segments `ct_<city>/mk_<make>/md_<model>/`, with
  `pr_from`, `pr_to`, `yr_from`, `yr_to` and `ml_to` query parameters. These
  names come from PakWheels' own search form.
- **OLX Pakistan** — `/<city>_<geoID>/cars_c84/q-<make>-<model>` with a single
  `filter` parameter holding comma-separated filters: `make_eq_<id>`,
  `price_min_`, `price_max_`, `price_between_<min>_to_<max>`, `year_min_`,
  `year_max_`, `year_between_<from>_to_<to>`, `mileage_max_` and
  `transmission_eq_automatic|manual`.

  The city geo IDs and the 50 make IDs are copied from OLX's own location links
  and make filter; OLX rejects a value it does not recognise by returning zero
  cars, so QUA only writes an ID it holds and leaves everything else (an unknown
  make, a model with no make, fuel, body type) on the “set these on the site”
  list. A make + model pair becomes OLX's free-text `/q-` path segment rather than
  a guessed catalogue ID. Fuel and body type have no working link filter
  (`body_type_eq_sedan` returns zero cars and `fuel_eq_hybrid` is ignored), so
  they are never sent.

Every result screen shows what was carried in the link and what still needs
setting on the site, plus a copyable plain-text brief. QUA never implies that a
marketplace search is live inventory.

## Local development

```bash
python3 -m http.server 3000     # then open http://localhost:3000
```

No install, no build. Any static file server works.

## Deployment

GitHub Pages serves this repository root. To publish, the changes must reach
`main`:

1. Merge the working branch into `main`.
2. Pages rebuilds automatically; the site lives at
   `https://qaziumerasim-byte.github.io/meridian-motors/`.

`google54c0c91718d6db2c.html` must stay at the repository root, byte for byte.
It verifies the Search Console property for that URL.

## Backup

The pre-QUA site is preserved on the branch `legacy/meridian-motors` (commit
`73fafd7`) and as a ZIP in `backups/meridian-motors-legacy-2026-12-04.zip`.
That ZIP is a working file and is not part of the deployed site.

## Photography

Images in `assets/` were generated for QUA and are used as brand visuals. They
do not depict any specific car offered for sale, and no photograph is presented
as a listing.

## Trademarks

PakWheels and OLX Pakistan are independent third-party marketplaces. QUA is not
affiliated with, endorsed by, or partnered with either of them.
