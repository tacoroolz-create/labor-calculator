/**
 * Anonymous work culture survey backend.
 * Bound to a Google Sheet with two tabs: "Codes" and "Responses".
 * Deploy: Deploy > New deployment > Web app > Execute as: Me, Access: Anyone.
 *
 * Anonymity design: the access code is verified and burned in the Codes sheet,
 * but is never written to the Responses sheet, and neither sheet stores a
 * time-of-day or IP. Codes are marked used without a timestamp so submission
 * order cannot be matched to code order.
 */

const CODES_SHEET = 'Codes';
const RESPONSES_SHEET = 'Responses';

// Must match the field names in survey.html.
const FIELDS = [
  'tenure', 'shift', 'role',
  'workload_reasonable', 'workload_sustainable', 'staffing', 'breaks',
  'toxic', 'respect', 'respect_mgmt', 'favoritism', 'safe_to_speak', 'heard',
  'harassment', 'safety_priority', 'training', 'tools', 'clear_expectations',
  'comms', 'fair_scheduling', 'recognition', 'growth', 'pride', 'recommend', 'stay',
  'posMost', 'posLeast', 'negMost', 'negLeast',
  'keep', 'change', 'anything'
];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000); // ponytail: script-wide lock; fine at warehouse scale
  try {
    const data = JSON.parse(e.postData.contents);

    if (data.website) return json({ ok: false, error: 'Rejected.' });        // honeypot
    if (Number(data.elapsedSec) < 20) {
      return json({ ok: false, error: 'That was too fast — please take a moment to answer.' });
    }

    const code = String(data.code || '').trim().toUpperCase();
    if (!code) return json({ ok: false, error: 'Please enter your access code.' });

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const codes = ss.getSheetByName(CODES_SHEET);
    const rows = codes.getRange(2, 1, Math.max(codes.getLastRow() - 1, 1), 2).getValues();

    const i = rows.findIndex(r => String(r[0]).trim().toUpperCase() === code);
    if (i === -1) return json({ ok: false, error: 'That code was not recognized.' });
    if (String(rows[i][1]).toUpperCase() === 'USED') {
      return json({ ok: false, error: 'That code has already been used.' });
    }
    codes.getRange(i + 2, 2).setValue('USED');

    const sheet = ss.getSheetByName(RESPONSES_SHEET);
    if (sheet.getLastRow() === 0) sheet.appendRow(['date'].concat(FIELDS));

    // Date only — no time of day, so responses can't be ordered against code use.
    const date = Utilities.formatDate(new Date(), ss.getSpreadsheetTimeZone(), 'yyyy-MM-dd');
    sheet.appendRow([date].concat(FIELDS.map(f => trim(data[f]))));

    return json({ ok: true });
  } catch (err) {
    return json({ ok: false, error: 'Server error: ' + err.message });
  } finally {
    lock.releaseLock();
  }
}

function trim(v) {
  return String(v == null ? '' : v).slice(0, 5000);
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/** Run once from the editor to fill the Codes tab. Change the count as needed. */
function generateCodes() {
  const COUNT = 120;
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no I/O/0/1
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CODES_SHEET);
  const seen = {};
  const out = [];
  while (out.length < COUNT) {
    let c = '';
    for (let i = 0; i < 8; i++) {
      c += chars[Math.floor(Math.random() * chars.length)];
      if (i === 3) c += '-';
    }
    if (!seen[c]) { seen[c] = 1; out.push([c, '']); }
  }
  sheet.clear();
  sheet.appendRow(['code', 'status']);
  sheet.getRange(2, 1, out.length, 2).setValues(out);
}

/** Sanity check: run from the editor, reads the log. */
function testSubmit_() {
  const codes = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CODES_SHEET);
  const code = codes.getRange(2, 1).getValue();
  const body = { postData: { contents: JSON.stringify({ code: code, elapsedSec: 60, toxic: '3' }) } };
  const first = JSON.parse(doPost(body).getContent());
  const second = JSON.parse(doPost(body).getContent());
  const bad = JSON.parse(doPost({ postData: { contents: '{"code":"NOPE","elapsedSec":60}' } }).getContent());
  if (!first.ok) throw new Error('first submit should succeed: ' + first.error);
  if (second.ok) throw new Error('reused code should be rejected');
  if (bad.ok) throw new Error('unknown code should be rejected');
  Logger.log('OK — delete the test row from Responses and reset that code.');
}
