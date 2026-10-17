/**
 * Nocturne Lab sign-ups → Google Sheet.
 * Paste into Extensions → Apps Script of the Sheet, then Deploy → New deployment → Web app
 * (Execute as: Me · Who has access: Anyone). Copy the web-app URL into public/config.js.
 */
const SHEET_NAME = 'Sign-ups';
const HEADERS = ['timestamp', 'full_name', 'phone', 'email'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.website) return reply_({ ok: true }); // honeypot filled in → bot

  const name = clean_(p.full_name).slice(0, 100);
  const phone = clean_(p.phone).slice(0, 24);
  const email = clean_(p.email).toLowerCase().slice(0, 160);
  const digits = phone.replace(/\D/g, '');
  if (name.length < 2 || digits.length < 7 || digits.length > 15 || !/^[+\d\s()\-.]+$/.test(phone) || !EMAIL_RE.test(email)) {
    return reply_({ ok: false });
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(HEADERS);
      sheet.setFrozenRows(1);
      sheet.getRange('A:D').setNumberFormat('@'); // plain text, so "+91 …" is never read as a formula/number
    }
    const last = sheet.getLastRow();
    const seen = last > 1
      ? sheet.getRange(2, 4, last - 1, 1).getValues().map(function (r) { return String(r[0]).replace(/^'/, '').toLowerCase(); })
      : [];
    if (seen.indexOf(email) === -1) {
      sheet.appendRow([new Date().toISOString(), guard_(name), phone, guard_(email)]);
    }
  } finally {
    lock.releaseLock();
  }
  return reply_({ ok: true });
}

function doGet() { return reply_({ ok: true, service: 'nocturne-lab-signups' }); }

function clean_(v) { return String(v == null ? '' : v).replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim(); }
// stop spreadsheet apps treating a cell as a formula when the CSV is opened
function guard_(s) { return /^[=+\-@]/.test(s) ? "'" + s : s; }
function reply_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }
