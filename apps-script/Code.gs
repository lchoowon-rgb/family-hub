/**
 * 우리가족 대시보드 – 가족 공용 저장소 (구글 시트)
 * 1) 아래 FAMILY_KEY 를 가족만 아는 코드로 바꾸세요.
 * 2) 배포 → 새 배포 → 웹 앱 / 실행: 나 / 액세스: 모든 사용자
 */
const FAMILY_KEY = '여기에-가족-비밀코드';
const SHEET_NAME = 'data';

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(['key', 'value', 'updatedAt', 'by', 'deleted']);
    sh.setFrozenRows(1);
    sh.getRange('A:B').setNumberFormat('@'); // 글자 그대로 저장
  }
  return sh;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  const p = e.parameter || {};
  if (p.k !== FAMILY_KEY) return json_({ ok: false, error: 'key' });
  const since = Number(p.since || 0);
  const rows = sheet_().getDataRange().getValues();
  const items = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (Number(r[2]) > since) items.push({ k: String(r[0]), v: String(r[1]), t: Number(r[2]), d: r[4] === true || r[4] === 'TRUE' });
  }
  return json_({ ok: true, items: items, now: Date.now() });
}

function doPost(e) {
  let body;
  try { body = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'bad json' }); }
  if (body.k !== FAMILY_KEY) return json_({ ok: false, error: 'key' });
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = sheet_();
    const data = sh.getDataRange().getValues();
    const index = {};
    for (let i = 1; i < data.length; i++) index[String(data[i][0])] = i + 1;
    let t = Date.now();
    (body.ops || []).forEach(function (op) {
      if (!op || !op.k) return;
      t++;
      const row = [String(op.k), op.del ? '' : JSON.stringify(op.v), t, op.by || '', !!op.del];
      if (index[op.k]) sh.getRange(index[op.k], 1, 1, 5).setValues([row]);
      else { sh.appendRow(row); index[op.k] = sh.getLastRow(); }
    });
    return json_({ ok: true, now: t });
  } finally {
    lock.releaseLock();
  }
}
