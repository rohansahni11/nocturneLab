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

## Go live for free (recommended): Cloudflare Pages + Google Sheet

No server needed. The site is static (`public/`), and sign-ups are appended to a Google Sheet.

**A. Sign-ups → Google Sheet**
1. Create a Google Sheet (e.g. "Nocturne Lab sign-ups").
2. *Extensions → Apps Script* → replace the code with `google-apps-script/Code.gs` → Save.
3. *Deploy → New deployment → Web app* · Execute as **Me** · Who has access **Anyone** → Deploy → authorise → copy the **Web app URL**.
4. Paste that URL into `public/config.js` (`signupEndpoint`), commit and push.
5. Export any time: Sheet → *File → Download → Comma-separated values (.csv)*.

**B. Host the site**
1. [Cloudflare](https://dash.cloudflare.com) (free) → *Workers & Pages → Create → Pages → Connect to Git* → pick the repo.
2. Build command: *(none)* · Build output directory: `public` → Deploy.
3. *Custom domains → Set up a domain* → `nocturnelab.in` (and `www`). Cloudflare asks you to switch the domain's nameservers to the two it gives you; do that at Hostinger (*Domains → nocturnelab.in → Nameservers*). HTTPS is automatic.

## Alternative: paid Node server (Render, ~$7/mo)

Keeps sign-ups on the server (`data/subscribers.csv`, `/admin` CSV download) and needs a persistent disk, so it is on Render's paid Starter plan.
`render.yaml` is included: push to GitHub → Render → New → Blueprint → Apply, then add `nocturnelab.in` under *Settings → Custom Domains* and the DNS records Render shows.
Leave `signupEndpoint` empty in `public/config.js` for this mode. Health check: `/healthz`.
