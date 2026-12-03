# Nocturne Lab — website

Pages: **Home · About · Events · Contact** (the Media page is archived in `archive/media.html`) (+ `/admin` for the sign-up CSV).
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
| Reels shown on About + Media | `public/data/media.json` and `public/assets/video/` |
| Colours / type | CSS variables at the top of `public/css/style.css` |

## Assets

- `public/assets/logo/` — chrome wordmark, black + white wordmarks, circular mark (trimmed from the supplied files).
- `public/assets/video/clip-01…06.mp4` + `public/assets/poster/` — the six brand reels, compressed (~5 MB total, originals ~135 MB).
  Re-run `npm run optimize` to rebuild them from `~/Downloads` (uses the bundled ffmpeg).
- The three `VIDEO-2026-*` phone clips are screen-recordings of another site, so they are not used on the site.
- `npm run logos` re-trims the logos and regenerates favicon / social image.

## Free option: Cloudflare Pages + Google Sheet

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

## Hosting: Cloudflare Pages (site) + Render (sign-up API + Postgres)

The website is static and served by Cloudflare Pages; sign-ups go to a small Node API on Render that stores them in managed Postgres.

1. **Push to GitHub** (private repo is fine).
2. **API:** Render → New → Blueprint → pick the repo → Apply (`render.yaml` creates `nocturne-lab-api` + `nocturne-lab-db`). Then *nocturne-lab-api → Settings → Custom Domains* → `api.nocturnelab.in`. Copy the generated `ADMIN_TOKEN` from *Environment* and keep it in a password manager.
3. **Site:** Cloudflare → *Workers & Pages → Create → Pages → Connect to Git* → build command *(none)*, output directory `public`. Add custom domains `nocturnelab.in` and `www`.
4. **DNS:** move the domain's nameservers to Cloudflare (at the registrar), then add the `api` CNAME that Render shows (set it to *DNS only*, grey cloud).
5. In `public/config.js` set `apiBase: 'https://api.nocturnelab.in'`, commit, push. The site redeploys itself.
6. Download sign-ups any time at `https://nocturnelab.in/admin` (paste the token), and also keep an occasional CSV backup.

Env vars on the API: `DATABASE_URL` (set by the Blueprint), `ADMIN_TOKEN`, `ALLOWED_ORIGINS` (the site origins allowed to call the API). With no `DATABASE_URL` the server stores a CSV in `data/` (local use). Health check: `/healthz`.

## Alternative: free, Cloudflare Pages + Google Sheet (see the section above)
