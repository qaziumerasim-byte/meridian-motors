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
- **OLX Pakistan** — `/cars_c84` only. OLX addresses makes and models by internal
  IDs (Honda is `make_eq_cars-honda` while Toyota is `make_eq_toyota`, and models
  look like `model_eq_cars-honda-10_and_city`), and city filters need geo IDs.
  None of these can be derived from a name the reader types, and an unrecognised
  filter value makes OLX show an empty results page. So the link carries no
  filters and every filter is listed for the reader to set on OLX instead.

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
