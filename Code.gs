/**
 * Iron Sharpens – shared request board (Google Apps Script web app).
 * Paste this into Extensions > Apps Script of a Google Sheet, then deploy as a web app
 * (Execute as: Me, Who has access: Anyone). The app reads and writes through it.
 *
 * Sheet "Requests": id | created | title | details | author | status
 *   - Change status by hand to New, Planned, In progress or Done. Delete a row to remove a request.
 * Sheet "Votes": id | voter | vote | updated   (vote is 1 or -1; one row per phone per request)
 */

const MAX_REQUESTS_PER_DAY = 5;   // per phone, to keep out spam

function sheet_(name, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.appendRow(headers); sh.setFrozenRows(1); }
  return sh;
}
const requestsSheet_ = () => sheet_('Requests', ['id', 'created', 'title', 'details', 'author', 'status', 'voter']);
const votesSheet_ = () => sheet_('Votes', ['id', 'voter', 'vote', 'updated']);
const json_ = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
const clean_ = (s, n) => String(s || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);

function doGet(e) {
  try {
    const voter = clean_(e.parameter.voter, 40);
    return json_({ ok: true, requests: list_(voter) });
  } catch (err) { return json_({ ok: false, error: String(err) }); }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const b = JSON.parse(e.postData.contents || '{}');
    const voter = clean_(b.voter, 40);
    if (!voter) return json_({ ok: false, error: 'Missing device id' });

    if (b.action === 'add') {
      const title = clean_(b.title, 140), details = clean_(b.details, 1000), author = clean_(b.author, 30);
      if (title.length < 5) return json_({ ok: false, error: 'Please write a short sentence' });
      const sh = requestsSheet_(), rows = sh.getDataRange().getValues().slice(1);
      const since = Date.now() - 24 * 3600 * 1000;
      if (rows.filter(r => r[6] === voter && new Date(r[1]).getTime() > since).length >= MAX_REQUESTS_PER_DAY)
        return json_({ ok: false, error: 'You can post up to ' + MAX_REQUESTS_PER_DAY + ' ideas a day' });
      const id = Utilities.getUuid().slice(0, 8);
      sh.appendRow([id, new Date(), title, details, author, 'New', voter]);
      upsertVote_(id, voter, 1);                       // your own idea starts with your yes vote
      return json_({ ok: true, id: id });
    }

    if (b.action === 'vote') {
      const id = clean_(b.id, 20), vote = Number(b.vote);
      if (![1, -1, 0].includes(vote)) return json_({ ok: false, error: 'Bad vote' });
      upsertVote_(id, voter, vote);
      return json_({ ok: true });
    }
    return json_({ ok: false, error: 'Unknown action' });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally { lock.releaseLock(); }
}

function upsertVote_(id, voter, vote) {
  const sh = votesSheet_(), rows = sh.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === id && rows[i][1] === voter) {
      if (vote === 0) sh.deleteRow(i + 1); else sh.getRange(i + 1, 3, 1, 2).setValues([[vote, new Date()]]);
      return;
    }
  }
  if (vote !== 0) sh.appendRow([id, voter, vote, new Date()]);
}

function list_(voter) {
  const reqs = requestsSheet_().getDataRange().getValues().slice(1).filter(r => r[0] && r[2]);
  const votes = votesSheet_().getDataRange().getValues().slice(1);
  const tally = {};
  votes.forEach(v => {
    const t = (tally[v[0]] = tally[v[0]] || { yes: 0, no: 0, mine: 0 });
    if (Number(v[2]) === 1) t.yes++; else if (Number(v[2]) === -1) t.no++;
    if (v[1] === voter) t.mine = Number(v[2]);
  });
  return reqs.map(r => {
    const t = tally[r[0]] || { yes: 0, no: 0, mine: 0 };
    return { id: String(r[0]), created: r[1] instanceof Date ? r[1].toISOString() : String(r[1]), title: r[2], details: r[3], author: r[4], status: r[5] || 'New', yes: t.yes, no: t.no, mine: t.mine };
  });
}
