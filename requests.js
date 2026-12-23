/* Iron Sharpens – shared feature requests and voting.
   Loaded only when the Requests page is opened. Talks to a Google Apps Script web app
   (see apps-script/Code.gs) that stores requests and votes in a Google Sheet. */
'use strict';

// Paste the Apps Script web app URL here after deploying it (ends in /exec).
const REQUESTS_URL = '';

const Requests = (() => {
  let list = null, err = '', busy = false;
  const voter = () => (S.voterId = S.voterId || ('v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10)));
  const cacheKey = 'ironSharpens.requests';

  async function load() {
    if (!REQUESTS_URL) { err = 'not-set'; return; }
    busy = true; err = '';
    try {
      const r = await fetch(`${REQUESTS_URL}?action=list&voter=${encodeURIComponent(voter())}`);
      const j = await r.json();
      if (!j.ok) throw new Error(j.error || 'Server error');
      list = j.requests; try { localStorage.setItem(cacheKey, JSON.stringify(list)); } catch {}
    } catch (e) {
      err = 'offline';
      try { list = list || JSON.parse(localStorage.getItem(cacheKey)); } catch {}
    }
    busy = false; save();
  }
  async function post(body) {
    const r = await fetch(REQUESTS_URL, { method: 'POST', body: JSON.stringify({ ...body, voter: voter() }) });   // text/plain: no preflight
    const j = await r.json();
    if (!j.ok) throw new Error(j.error || 'Server error');
    return j;
  }

  const score = q => q.yes - q.no;
  const updateCard = () => `<div class="card"><div class="row"><div class="grow"><b>App version</b> <span class="muted">${App.APP_VERSION}</span>
      <div class="muted" style="font-size:12px">Requests that are marked Done arrive in new versions. Tap Update to get the latest now.</div></div>
      <button class="btn primary" data-rq="update">Update</button></div></div>`;
  function render() {
    if (list === null && !err && !busy) { load().then(refresh); }
    let h = `<div class="card"><div class="row"><h2 class="grow">Ideas &amp; requests</h2><button class="btn small" data-rq="back">Done</button></div>
      <p class="muted">Suggest a change to Iron Sharpens, and vote on what others have asked for. The most popular rise to the top.</p>
      <textarea id="rqTitle" placeholder="Your idea, in a sentence" style="min-height:54px" maxlength="140"></textarea>
      <textarea id="rqDetails" placeholder="Details (optional)" style="min-height:54px;margin-top:6px" maxlength="1000"></textarea>
      <div class="row" style="margin-top:6px"><label class="switch grow"><input type="checkbox" id="rqName" checked> Show my first name${S.profile.name ? ` (${esc(S.profile.name.split(' ')[0])})` : ''}</label>
      <button class="btn accent" data-rq="add">Submit</button></div></div>`;
    if (err === 'not-set') return h + updateCard() + `<div class="card"><p><b>The request board isn't connected yet.</b></p><p class="muted">The app owner needs to deploy the Google Sheet script and paste its link into requests.js.</p></div>`;
    if (err === 'offline') h += `<div class="banner">Can't reach the request board right now${list ? '; showing the last copy' : ''}.</div>`;
    if (busy && !list) return h + `<div class="card muted">Loading requests…</div>`;
    const sorted = (list || []).slice().sort((a, b) => (a.status === 'Done') - (b.status === 'Done') || score(b) - score(a) || b.yes - a.yes || (b.created || '').localeCompare(a.created || ''));
    h += `<div class="card">${sorted.length ? '' : '<p class="muted">No requests yet. Be the first.</p>'}`;
    sorted.forEach((q, i) => {
      h += `<div class="rq ${q.status === 'Done' ? 'done' : ''}">
        <div class="rank">${i + 1}</div>
        <div class="grow"><div class="nm">${esc(q.title)} ${q.status && q.status !== 'New' ? `<span class="chip ${q.status === 'Done' ? 'ok' : 'warn'}">${esc(q.status)}</span>` : ''}</div>
          ${q.details ? `<div class="sub">${esc(q.details)}</div>` : ''}
          <div class="sub">${q.author ? 'from ' + esc(q.author) + ' · ' : ''}${q.created ? esc(String(q.created).slice(0, 10)) : ''} · <b>${score(q) > 0 ? '+' : ''}${score(q)}</b> (${q.yes} yes, ${q.no} no)</div></div>
        <div class="votes"><button class="${q.mine === 1 ? 'on y' : ''}" data-vote="${esc(q.id)}" data-v="1" aria-label="Vote yes">👍 ${q.yes}</button>
          <button class="${q.mine === -1 ? 'on n' : ''}" data-vote="${esc(q.id)}" data-v="-1" aria-label="Vote no">👎 ${q.no}</button></div></div>`;
    });
    return h + `</div><p class="muted" style="font-size:12px;text-align:center">One vote per phone per request. Tap your vote again to take it back.</p>` + updateCard();
  }
  const refresh = () => { if (App.view.tab === 'requests') $('#app').innerHTML = render(); };

  $('#app').addEventListener('click', async e => {
    if (App.view.tab !== 'requests') return;
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.rq === 'back') { App.view.tab = 'settings'; return App.render(); }
    if (b.dataset.rq === 'update') { b.disabled = true; b.textContent = 'Updating…'; return App.forceUpdate(); }
    if (b.dataset.rq === 'add') {
      const title = $('#rqTitle').value.trim(), details = $('#rqDetails').value.trim();
      if (title.length < 5) { toast('Write a short sentence first'); return; }
      b.disabled = true;
      try {
        await post({ action: 'add', title, details, author: $('#rqName').checked ? (S.profile.name || '').split(' ')[0] : '' });
        toast('Thanks! Your idea is posted'); await load();
      } catch (x) { toast(x.message === 'Failed to fetch' ? 'Can\'t reach the request board' : x.message); }
      return refresh();
    }
    if (b.dataset.vote) {
      const q = (list || []).find(x => String(x.id) === b.dataset.vote); if (!q) return;
      const v = Number(b.dataset.v), next = q.mine === v ? 0 : v;
      // update on screen right away, then confirm with the server
      if (q.mine === 1) q.yes--; if (q.mine === -1) q.no--;
      if (next === 1) q.yes++; if (next === -1) q.no++;
      q.mine = next; refresh();
      try { await post({ action: 'vote', id: q.id, vote: next }); }
      catch { toast('Vote not saved: can\'t reach the request board'); await load(); refresh(); }
    }
  });

  return { render, reload: () => { list = null; err = ''; } };
})();
