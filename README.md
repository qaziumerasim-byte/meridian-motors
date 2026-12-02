# Meridian Motors (concept marketplace)

Static site: no build step, no backend. Features unchanged from the preview: search, 12 filters, sorting, detail pages, compare (3 cars), favourites and recently viewed (browser localStorage), contact form validation.

## Files
- `index.html` page shell (loads React 18.3.1 from cdnjs and Google Fonts)
- `app.js` all components and the 57-car inventory (`RAW` block)
- `styles.css` design
- `images.js` photo map (**currently empty: no photographs are included or verified**)
- `check-images.html` tests every URL in images.js in your browser
- `images/` folder for photos you host yourself
- `netlify.toml` Netlify settings

## Deploy to Netlify (free)
1. Unzip. Keep `index.html` at the top level of the folder.
2. Go to https://app.netlify.com/drop and drag the whole folder in. You get a live URL.
3. Or: push the folder to GitHub, then Netlify > Add new site > Import from Git; leave build command empty, publish directory `.`.

## Adding photographs (fastest: commons-finder.html)
Open `commons-finder.html` (locally or on your Netlify site). Choose a model, search Wikimedia Commons, check the picture, and click Front/Rear/Side/Interior on the right photos. Licence and author are filled in automatically from Commons. Press Export, replace `images.js` with the download, redeploy.

## Adding photographs manually
1. Open `images.js`. Each model has four slots: front, rear, side, interior, plus `credit`.
2. Value is `images/file.jpg` (a photo you saved in `images/`, most reliable) or an https URL.
3. Prefer photos you have rights to: Wikimedia Commons (check the licence and give credit), or manufacturer press sites that allow reuse. Many manufacturer and news sites block hotlinking, so download and host the file in `images/`.
4. A model key like `"Toyota|Corolla Altis"` applies to all its variants; use `"Brand|Model|Variant|Year"` for a one-off photo.
5. Open `check-images.html` locally or on the live site to see which URLs load. Also look at each picture: a loading URL can still be the wrong car or year.
6. Any empty or failing slot shows a plain "Photograph not available" panel.

## Data notes
Prices are estimates and sample listings, except five Honda listings with a source link. Specifications are sample values. Edit `RAW` in `app.js` (brand|model|variant|year|price in Lakh|body|fuel|transmission|cc|hp|km|colour|status O/I/D|featured|source key).
