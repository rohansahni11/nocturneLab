const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const compression = require('compression');

// Storage: Postgres when DATABASE_URL is set (production), otherwise a CSV file in data/ (local dev).
const DATABASE_URL = process.env.DATABASE_URL;
// Origins allowed to call the API from a browser (the static site), comma separated. e.g. https://nocturnelab.in,https://www.nocturnelab.in
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);

const PORT = process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const CSV_FILE = path.join(DATA_DIR, 'subscribers.csv');
const TOKEN_FILE = path.join(DATA_DIR, 'admin-token.txt');
const HEADER = 'timestamp,full_name,phone,email\n';

fs.mkdirSync(DATA_DIR, { recursive: true });

// Admin token: env var wins; otherwise generate one once and keep it in data/admin-token.txt
let ADMIN_TOKEN = process.env.ADMIN_TOKEN;
if (!ADMIN_TOKEN) {
  if (fs.existsSync(TOKEN_FILE)) ADMIN_TOKEN = fs.readFileSync(TOKEN_FILE, 'utf8').trim();
  else {
    ADMIN_TOKEN = crypto.randomBytes(9).toString('base64url');
    fs.writeFileSync(TOKEN_FILE, ADMIN_TOKEN + '\n', { mode: 0o600 });
  }
}

// ---- CSV helpers -------------------------------------------------------
// Prefix cells that start with = + - @ so Excel/Sheets never run them as formulas.
// A plain phone number such as "+91 98765 43210" is safe and must stay untouched.
const PLAIN_PHONE = /^\+?[\d\s().-]+$/;
function csvCell(v, { phone = false } = {}) {
  let s = String(v ?? '').replace(/[\r\n]+/g, ' ').trim();
  if (/^[=+\-@\t]/.test(s) && !(phone && PLAIN_PHONE.test(s))) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
}
const toRow = (r) => [csvCell(r.timestamp), csvCell(r.full_name), csvCell(r.phone, { phone: true }), csvCell(r.email)].join(',') + '\n';

// ---- storage -----------------------------------------------------------
// store.add(row) -> true if stored, false if the email was already there
// store.csv() -> full export as CSV text, store.count() -> number of sign-ups
let store;
if (DATABASE_URL) {
  const { Pool } = require('pg');
  const pool = new Pool({
    connectionString: DATABASE_URL,
    ssl: /localhost|127\.0\.0\.1/.test(DATABASE_URL) ? false : { rejectUnauthorized: false },
    max: 5,
  });
  store = {
    async init() {
      await pool.query(`CREATE TABLE IF NOT EXISTS subscribers (
        id BIGSERIAL PRIMARY KEY,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        full_name TEXT NOT NULL,
        phone TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE)`);
    },
    async add(r) {
      const q = await pool.query('INSERT INTO subscribers (full_name, phone, email) VALUES ($1,$2,$3) ON CONFLICT (email) DO NOTHING', [r.full_name, r.phone, r.email]);
      return q.rowCount === 1;
    },
    async csv() {
      const q = await pool.query('SELECT created_at, full_name, phone, email FROM subscribers ORDER BY id');
      return HEADER + q.rows.map((r) => toRow({ timestamp: r.created_at.toISOString(), ...r })).join('');
    },
    async count() { return Number((await pool.query('SELECT count(*) FROM subscribers')).rows[0].count); },
  };
} else {
  if (!fs.existsSync(CSV_FILE)) fs.writeFileSync(CSV_FILE, HEADER);
  // Email index for de-duplication, rebuilt from the CSV on boot.
  const seen = new Set();
  for (const line of fs.readFileSync(CSV_FILE, 'utf8').split('\n').slice(1)) {
    const m = /,"((?:[^"]|"")*)"\s*$/.exec(line);
    if (m) seen.add(m[1].replace(/""/g, '"').replace(/^'/, '').toLowerCase());
  }
  store = {
    async init() {},
    async add(r) {
      if (seen.has(r.email)) return false;
      fs.appendFileSync(CSV_FILE, toRow({ timestamp: new Date().toISOString(), ...r }));
      seen.add(r.email);
      return true;
    },
    async csv() { return fs.readFileSync(CSV_FILE, 'utf8'); },
    async count() { return seen.size; },
  };
}

// ---- validation --------------------------------------------------------
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
function validate(b) {
  const full_name = String(b.full_name || '').trim().replace(/\s+/g, ' ');
  const phone = String(b.phone || '').trim();
  const email = String(b.email || '').trim().toLowerCase();
  const errors = {};
  if (full_name.length < 2 || full_name.length > 100) errors.full_name = 'Please enter your full name.';
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15 || !/^[+\d\s()\-.]+$/.test(phone)) errors.phone = 'Please enter a valid contact number.';
  if (!EMAIL_RE.test(email) || email.length > 160) errors.email = 'Please enter a valid email address.';
  return { errors, value: { full_name, phone, email } };
}

// ---- tiny in-memory rate limit (per IP) --------------------------------
const hits = new Map();
function rateLimit(req, res, next) {
  const now = Date.now();
  const ip = req.ip;
  const list = (hits.get(ip) || []).filter((t) => now - t < 60_000);
  if (list.length >= 8) return res.status(429).json({ ok: false, message: 'Too many attempts. Please try again in a minute.' });
  list.push(now);
  hits.set(ip, list);
  next();
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1); // behind Render/Railway/nginx: use the real client IP for rate limiting
app.use(compression());
app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  });
  if (req.path.startsWith('/admin') || req.path.startsWith('/api/')) res.set('X-Robots-Tag', 'noindex, nofollow');
  next();
});
app.get('/healthz', (req, res) => res.type('text').send('ok'));

// CORS: only the listed site origins may call the API from a browser.
app.use('/api', (req, res, next) => {
  const origin = req.get('origin');
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    res.set({ 'Access-Control-Allow-Origin': origin, 'Vary': 'Origin', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, x-admin-token', 'Access-Control-Max-Age': '600' });
  }
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});
app.use(express.json({ limit: '10kb' }));

app.post('/api/subscribe', rateLimit, async (req, res) => {
  try {
    const { errors, value } = validate(req.body || {});
    if (Object.keys(errors).length) return res.status(400).json({ ok: false, errors });
    if (req.body.website) return res.json({ ok: true }); // honeypot: pretend success to bots
    const added = await store.add(value);
    res.json(added ? { ok: true } : { ok: true, duplicate: true });
  } catch (e) {
    console.error('subscribe failed', e);
    res.status(500).json({ ok: false, message: 'Server error' });
  }
});

function requireAdmin(req, res, next) {
  const given = req.get('x-admin-token') || req.query.token || '';
  const a = Buffer.from(String(given));
  const b = Buffer.from(ADMIN_TOKEN);
  if (a.length === b.length && crypto.timingSafeEqual(a, b)) return next();
  res.status(401).json({ ok: false, message: 'Unauthorized' });
}

app.get('/api/export.csv', requireAdmin, async (req, res) => {
  const body = await store.csv();
  res.set({
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': `attachment; filename="nocturne-lab-subscribers-${new Date().toISOString().slice(0, 10)}.csv"`,
    'Cache-Control': 'no-store',
  });
  res.send('﻿' + body); // BOM so Excel reads UTF-8 names correctly
});

app.get('/api/subscribers/count', requireAdmin, async (req, res) => res.json({ count: await store.count() }));

// Media is cached for a week; code/markup/data always revalidate so edits show up immediately.
// Media page is archived (see archive/media.html): send its old addresses home for now
app.get(['/media', '/media.html', '/gallery', '/gallery.html'], (req, res) => res.redirect(302, '/'));
app.use(express.static(path.join(__dirname, 'public'), {
  extensions: ['html'],
  setHeaders(res, file) {
    const long = /\/assets\/.*\.(mp4|jpg|webp|png)$/i.test(file);
    res.setHeader('Cache-Control', long ? 'public, max-age=604800' : 'no-cache');
  },
}));
app.use((req, res) => res.status(404).sendFile(path.join(__dirname, 'public', '404.html')));

store.init().then(() => app.listen(PORT, '0.0.0.0', (err) => {
  if (err) { // Express 5 hands listen errors (e.g. port already in use) to this callback
    console.error(err.code === 'EADDRINUSE' ? `\n  Port ${PORT} is already in use. Stop the other server, or run: PORT=3001 npm start\n` : err);
    process.exit(1);
  }
  console.log(`\n  Nocturne Lab running → http://localhost:${PORT}`);
  console.log(`  Admin / CSV export  → http://localhost:${PORT}/admin`);
  console.log(`  Admin token         → ${process.env.ADMIN_TOKEN ? '(from ADMIN_TOKEN env)' : TOKEN_FILE}`);
  console.log(`  Sign-ups stored in  → ${DATABASE_URL ? 'Postgres' : CSV_FILE}\n`);
})).catch((e) => { console.error('Could not start storage:', e); process.exit(1); });
