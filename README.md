# Form 4 PDF Generator (Static Website)

This is a **plain HTML/CSS/JS** website that collects Form 4 data and generates a **filled-in PDF** directly in the user’s browser.

There is **no backend**. Nothing is uploaded anywhere.

## Hosting: GitHub Pages

**This project is meant to be deployed on GitHub Pages** (static site from this repo).

1. Push the repository to GitHub.
2. Open the repo on GitHub → **Settings** → **Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch** (commonly **`main`**) and use the **root** (`/`) so `index.html` is the site entry (not `/docs` unless you moved the site there on purpose).
4. After GitHub finishes publishing, use the site URL GitHub shows (typically `https://<user>.github.io/<repo>/`) for normal links, **Embed** snippets, and `https://` iframes.

Custom domains follow the normal GitHub Pages DNS/docs flow.

### Iframe embeds: is GitHub Pages the one blocking?

**For this repo’s live Pages URL** ([`https://shawnmcpeek.github.io/form4/`](https://shawnmcpeek.github.io/form4/)), `curl -I` shows **no** `X-Frame-Options` and **no** `Content-Security-Policy` header (so nothing like `frame-ancestors 'none'` coming from that response). In practice that means **your GitHub Pages deployment is not the usual “my site forbids being framed” culprit**—if an iframe is blank or blocked, look first at the **parent website’s** rules (`frame-src`, CSP, etc.).

Re-check after any hosting/DNS/proxy change (use your own `https://<user>.github.io/<repo>/` if different):

```bash
curl -sI "https://shawnmcpeek.github.io/form4/" | grep -iE 'x-frame-options|content-security-policy|frame-ancestors' || echo "No common frame-blocking headers in this response."
```

You still **cannot** set arbitrary response headers from this static repo alone on vanilla GitHub Pages; if you ever *need* an explicit `frame-ancestors` allowlist, that requires a host/proxy layer that can inject headers.

## What it does

- Shows a simple form UI
- Loads the fillable PDF template at `assets/templates/form4.pdf`
- Writes your inputs into the PDF’s form fields (and optional coordinate-drawn text if configured)
- Produces a **downloadable PDF** (filled + flattened)
- Optional **bulk CSV** import: one row per candidate → ZIP of PDFs (in the browser)
- **Embed**: copy an `<iframe>` snippet from the page, or load the app with **`?embed=1`** for a denser layout inside the frame

## How it works (simple)

- The site uses [`pdf-lib`](https://github.com/Hopding/pdf-lib) in the browser.
- `js/pdf/fieldMap.js` contains:
  - The path to the PDF template (`PDF_TEMPLATE_PATH`)
  - The mapping of input names → PDF field names (`FIELD_MAP`)
  - The coordinates for fields that must be drawn on the page (`COORDINATE_FIELDS`)
- `js/pdf/fillForm4.js` loads the template, fills fields, draws coordinate text, then flattens the form.

## Bulk CSV (ZIP of PDFs)

1. Open the site over `http://localhost` (not `file://`).
2. In **Bulk (CSV)**, click **Download sample CSV** — headers match the HTML form field names (`firstName`, `lastName`, …).
3. Fill one row per person, choose the file, then **Generate ZIP of PDFs**.

Rows missing required values are skipped (see `validateBulkRequiredRow` in `js/bulk/csvRowToFormData.js`).

If your friend’s spreadsheet uses different column titles, add mappings in `js/bulk/csvRowToFormData.js` → `CSV_COLUMN_ALIASES` (external header string → internal key).

The page loads [JSZip](https://stuk.github.io/jszip/) from a CDN (same idea as `pdf-lib`).

## Embed on another site

1. Deploy the site on **GitHub Pages** so you have a stable **HTTPS** URL (see **Hosting: GitHub Pages** above).
2. On the **normal** (non-embed) page, open **Embed on your site** and click **Copy embed code**.
3. Paste the `<iframe>…</iframe>` into the other site’s HTML (if their security headers allow iframes).

The snippet points at the same URL with **`?embed=1`**, which turns on a **tighter layout** (less padding, simpler background; bulk CSV stays available). Hosts can change the iframe **`height`** (for example `1200`–`1400`) so users do not have to scroll excessively inside the frame. The **Embed on your site** section on the full page lists practical host tips (HTTPS, width, height, framing blocks).

## Run it locally (correct way)

Do **not** open `index.html` by double-clicking (that uses `file://` and breaks PDF loading).

From this folder, start a local web server.

- **Easiest (VS Code / Cursor)**: use the **Live Server** extension and click **Go Live** (works on all OSes).

Or use one of these copy/paste commands.

### Linux

```bash
python3 -m http.server 5173
```

Then open:

- `http://localhost:5173/`

### macOS

```bash
python3 -m http.server 5173
```

Then open:

- `http://localhost:5173/`

### Windows (PowerShell)

If you have Python installed:

```powershell
py -m http.server 5173
```

Then open:

- `http://localhost:5173/`

### Windows (no Python) — Node.js option

If you already have Node.js installed:

```powershell
npx --yes http-server -p 5173
```

Then open:

- `http://localhost:5173/`

### Alternate (any OS) — PHP option

If you have PHP installed:

```bash
php -S localhost:5173
```

Then open:

- `http://localhost:5173/`

## Add it to a website (KISS)

You have two easy options.

### Option A: Host it as its own page/folder (recommended)

1. Copy these folders/files to your web host:
   - `index.html`
   - `css/`
   - `js/`
   - `assets/` (this includes the required `assets/templates/form4.pdf`)
2. Put them in a folder like:
   - `/form4/` on your site
3. Visit:
   - `https://your-site.com/form4/`

That’s it.

### Option B: Merge into an existing site

1. Copy `css/`, `js/`, and `assets/` into your site’s static/public folder.
2. Copy the contents of `index.html` into a page on your site (or keep it as a standalone page).
3. Make sure the PDF template is reachable at the same URL path used here:
   - `./assets/templates/form4.pdf`

If you change the location of the PDF, update:

- `js/pdf/fieldMap.js` → `PDF_TEMPLATE_PATH`

## Notes

- The generated PDF filename is created in `js/app.js` (`buildFilename()`).
- This project currently loads `pdf-lib` from a CDN in `index.html`. If a host blocks external scripts, you can vendor `pdf-lib` locally and update the script tag.

## Discover PDF field names (preview PDF)

When you swap in a new fillable PDF, you need the **exact AcroForm field names** that `pdf-lib` uses (usually the `/T` partial name, e.g. `Text-TI-eR-G9G8`).

1. Install Python dependency once:
   - **Linux / macOS**: `pip3 install --user pypdf`
   - **Windows (PowerShell)**: `py -m pip install --user pypdf`
2. Run (defaults: read `assets/templates/form4.pdf`, write preview + JSON):

```bash
python3 scripts/fill_pdf_field_names.py
```

Windows (PowerShell):

```powershell
py scripts/fill_pdf_field_names.py
```

Or point at any template:

```bash
python3 scripts/fill_pdf_field_names.py path/to/template.pdf path/to/out-preview.pdf path/to/out-manifest.json
```

Windows (PowerShell):

```powershell
py scripts/fill_pdf_field_names.py path\\to\\template.pdf path\\to\\out-preview.pdf path\\to\\out-manifest.json
```

Outputs:

- A PDF where **each text field contains its own name** (what you put in `FIELD_MAP` in `js/pdf/fieldMap.js`).
- A JSON list of `partialName` values for quick reference.

Checkboxes are **checked** in the preview so you can see which widget is which; use the same partial name in code (`form.getCheckBox('CheckBox-…')`).

After you confirm which PDF box is which, keep `assets/mapping/form4_semantic_map.json` and `js/pdf/fieldMap.js` in agreement (the site reads `FIELD_MAP` from the JS file). For layout order, see `assets/mapping/form4_fields_geometry.json` (exported by `scripts/export_field_geometry.py`). The legacy Knights template (before the 4 10/20 fillable) is saved as `assets/templates/form4-legacy.pdf` if you copied it during upgrade.

