/**
 * Google Apps Script Web App for St. Antony the Abbot Church, Elamthottam
 * Allows authorized parish maintainers (with NEWS_ADMIN_SECRET) to insert
 * validated news rows into Google Sheet Row 2 WITHOUT granting anyone direct
 * Google Sheet edit permission.
 *
 * Setup:
 * 1. Open your Google Sheet -> Extensions -> Apps Script.
 * 2. Paste this file into Code.gs and save.
 * 3. (REQUIRED) Go to Project Settings -> Script properties and add:
 *      NEWS_ADMIN_SECRET = <strong random secret passcode>
 *    NOTE: Requests are rejected (fail-closed) until NEWS_ADMIN_SECRET is set.
 * 4. Click Deploy -> New deployment -> Web app:
 *      Execute as: Me
 *      Who has access: Anyone
 * 5. Copy the Web App URL (https://script.google.com/macros/s/.../exec)
 *    and paste it into news-admin.html -> "Direct Publish Settings".
 */

var HEADERS = [
  'titleEn',
  'summaryEn',
  'category',
  'date',
  'image',
  'link',
  'pinned',
  'titleMl',
  'summaryMl'
];

var ALLOWED_CATEGORIES = {
  liturgy: true,
  feasts: true,
  media: true
};

function ensureHeaders(sheet) {
  var lastCol = sheet.getLastColumn();
  var firstRow = lastCol > 0 ? sheet.getRange(1, 1, 1, HEADERS.length).getValues()[0] : [];
  if (!firstRow[0]) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
  }
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

/**
 * Constant-time string comparison to avoid timing leaks on passcode checks.
 */
function secretsMatch(a, b) {
  var sa = String(a || '');
  var sb = String(b || '');
  if (!sa || !sb || sa.length !== sb.length) return false;
  var diff = 0;
  for (var i = 0; i < sa.length; i++) {
    diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Trim, cap length, and neutralize Google Sheets formula injection (=, +, -, @).
 */
function safeSheetCell(val, maxLen) {
  var s = String(val || '').replace(/[\r\n\t]+/g, ' ').trim();
  if (maxLen && s.length > maxLen) s = s.slice(0, maxLen);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function isSafeHttpOrPageUrl(val) {
  var s = String(val || '').trim();
  if (!s) return true;
  return /^(https?:\/\/\S+|mailto:\S+|tel:[+0-9\s-]+|#[a-zA-Z0-9_-]+|\/?[a-zA-Z0-9_./-]+\.html(?:[?#]\S*)?)$/i.test(s);
}

function isSafeImageUrl(val) {
  var s = String(val || '').trim();
  if (!s) return true;
  return /^https?:\/\/\S+$/i.test(s);
}

function doPost(e) {
  try {
    var payload = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var expectedSecret = PropertiesService.getScriptProperties().getProperty('NEWS_ADMIN_SECRET');

    // Fail-closed: require NEWS_ADMIN_SECRET to be configured server-side
    if (!expectedSecret) {
      return jsonResponse({
        ok: false,
        error: 'Server misconfigured: set NEWS_ADMIN_SECRET in Apps Script Project Settings -> Script properties.'
      });
    }
    if (!secretsMatch(payload.secret, expectedSecret)) {
      return jsonResponse({ ok: false, error: 'Unauthorized: invalid passcode.' });
    }

    var titleEn = safeSheetCell(payload.titleEn, 200);
    var summaryEn = safeSheetCell(payload.summaryEn, 1200);
    if (!titleEn || !summaryEn) {
      return jsonResponse({ ok: false, error: 'titleEn and summaryEn are required.' });
    }

    var rawCat = String(payload.category || 'liturgy').trim().toLowerCase();
    var category = ALLOWED_CATEGORIES[rawCat] ? rawCat : 'liturgy';

    var rawImage = String(payload.image || '').trim();
    if (!isSafeImageUrl(rawImage)) {
      return jsonResponse({ ok: false, error: 'Image URL must start with https:// or http://.' });
    }

    var rawLink = String(payload.link || '').trim();
    if (!isSafeHttpOrPageUrl(rawLink)) {
      return jsonResponse({ ok: false, error: 'Related link must be a valid https://, http://, mailto:, tel:, or .html URL.' });
    }

    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    ensureHeaders(sheet);

    var rowValues = [
      titleEn,
      summaryEn,
      category,
      safeSheetCell(payload.date, 80),
      safeSheetCell(rawImage, 500),
      safeSheetCell(rawLink, 500),
      payload.pinned === true || String(payload.pinned).toLowerCase() === 'true' ? 'true' : 'false',
      safeSheetCell(payload.titleMl, 240),
      safeSheetCell(payload.summaryMl, 1500)
    ];

    sheet.insertRowAfter(1);
    sheet.getRange(2, 1, 1, HEADERS.length).setValues([rowValues]);

    return jsonResponse({ ok: true, insertedAtRow: 2, headers: HEADERS });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}
