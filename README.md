# Nocturne Lab — website

Pages: **Home · About · Events · Gallery · Contact** (+ `/admin` for the sign-up CSV).
Plain HTML/CSS/JS front end, one tiny Express server for the sign-up form.

## Run it

```bash
npm install
npm start          # http://localhost:3000
```

## Sign-ups → CSV

The "Sign up for updates" form (home page bottom, plus a pop-up from the nav, events and contact page) posts
`Full name · Contact number · Email` to `POST /api/subscribe`, which appends a row to `data/subscribers.csv`
(duplicate emails are ignored, cells that could run as spreadsheet formulas are neutralised).

To export: open **/admin**, paste the admin token, click **Download CSV**.
Or `curl -H "x-admin-token: <token>" http://localhost:3000/api/export.csv -o signups.csv`.

- Token: set the `ADMIN_TOKEN` environment variable. If it is not set, one is generated on first run and saved in `data/admin-token.txt`.
- If the site is hosted somewhere with no backend (plain static hosting), the form falls back to saving in the visitor's own browser only —
  use the Node server in production so every sign-up reaches you.

## Edit content

| What | Where |
| --- | --- |
| Events (home carousel + Events page) | `public/data/events.json` — the four entries are **placeholders** (no dates/venues yet). Add `"date": "2026-12-05"`, `"venue"`, `"city"`, `"ticketUrl"` and they update everywhere. |
| About / Contact copy | `public/about.html`, `public/contact.html` |
| Reels shown on About + Gallery | `public/data/media.json` and `public/assets/video/` |
| Colours / type | CSS variables at the top of `public/css/style.css` |

## Assets

- `public/assets/logo/` — chrome wordmark, black + white wordmarks, circular mark (trimmed from the supplied files).
- `public/assets/video/clip-01…06.mp4` + `public/assets/poster/` — the six brand reels, compressed (~5 MB total, originals ~135 MB).
  Re-run `npm run optimize` to rebuild them from `~/Downloads` (uses the bundled ffmpeg).
- The three `VIDEO-2026-*` phone clips are screen-recordings of another site, so they are not used on the site.
- `npm run logos` re-trims the logos and regenerates favicon / social image.

## Go live on nocturnelab.in

The domain is registered at Hostinger (nameservers currently `*.dns-parking.com`). The site needs a Node host so sign-ups can be stored:

1. **Host** — pick one:
   - *Render*: push this folder to a GitHub repo → Render → New → Blueprint → select the repo (`render.yaml` is included; it adds a 1 GB disk for `data/` and generates `ADMIN_TOKEN`).
   - *Any Docker host / VPS*: `docker build -t nocturne-lab . && docker run -d -p 80:3000 -e ADMIN_TOKEN=... -v nocturne-data:/app/data nocturne-lab`
   - Variables: `ADMIN_TOKEN` (required in production), optional `PORT`, `DATA_DIR`.
2. **Domain** — add `nocturnelab.in` and `www.nocturnelab.in` as custom domains in the host, then in Hostinger → Domains → DNS records, add the records the host shows (usually an `A`/`ALIAS` for the root and a `CNAME` for `www`). HTTPS is issued automatically.
3. **Check** — open `https://nocturnelab.in/healthz` (should say `ok`), submit a test sign-up, then download the CSV from `/admin`.

Health check: `/healthz`. Search engines: `robots.txt` and `sitemap.xml` are in `public/`.
