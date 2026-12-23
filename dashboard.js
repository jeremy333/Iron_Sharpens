/* Iron Sharpens – dashboard. Loaded only when the Dashboard tab is opened.
   Uses the core app's globals (S, view, scheduled, met, ...). */
'use strict';

const Dash = (() => {
  const P = () => (S.period = S.period || { mode: 'month', day: 1, weeks: 4, anchor: todayISO() });

  /* ---- period math: calendar month, monthly from day N (e.g. Growth Ring meeting), or every N weeks ---- */
  function periodFor(d) {
    const p = P();
    if (p.mode === 'day') {
      const n = Math.min(28, Math.max(1, Number(p.day) || 1)), x = parse(d);
      let st = new Date(x.getFullYear(), x.getMonth(), n);
      if (x < st) st = new Date(x.getFullYear(), x.getMonth() - 1, n);
      const nx = new Date(st.getFullYear(), st.getMonth() + 1, n);
      return { start: iso(st), end: addDays(iso(nx), -1) };
    }
    if (p.mode === 'weeks') {
      const len = Math.max(1, Number(p.weeks) || 4) * 7, a = p.anchor || todayISO();
      const k = Math.floor(dayDiff(a, d) / len), st = addDays(a, k * len);
      return { start: st, end: addDays(st, len - 1) };
    }
    return { start: d.slice(0, 8) + '01', end: endOfMonth(d) };
  }
  const label = pr => (P().mode === 'month' ? monthName(pr.start.slice(0, 7)) : `${nice(pr.start)} – ${nice(pr.end)}`);
  const daysOf = pr => { const out = [], t = todayISO(); for (let d = pr.start; d <= pr.end; d = addDays(d, 1)) out.push(d); return out.filter(d => !S.startDate || d >= S.startDate); };
  const over = d => d < todayISO() || !!(S.final && S.final[d]);           // a day whose result counts

  function stats(pr) {
    const days = daysOf(pr), t = todayISO();
    const st = { made: 0, missed: 0, madeUp: 0, open: 0, perfect: 0, mins: 0, saved: 0, sent: 0, byF: {}, byH: {}, heat: {}, missList: [] };
    for (const d of days) {
      if (d > t) { st.heat[d] = null; continue; }
      if (S.log[d]) st.saved++;
      if (S.sent[d]) st.sent++;
      let tot = 0, ok = 0;
      for (const h of S.habits) {
        if (!scheduled(h, d)) continue;
        const m = met(h, S.log[d]?.[h.id], d) === true, mu = !m && madeUp(h, d);
        const H = (st.byH[h.id] = st.byH[h.id] || { h, sched: 0, made: 0, missed: 0, madeUp: 0 });
        const F = (st.byF[fOf(h)] = st.byF[fOf(h)] || { t: 0, ok: 0 });
        tot++; H.sched++; F.t++;
        if (m || mu) { ok++; st.made++; H.made++; F.ok++; st.mins += minutesFor(h, d); if (mu) { st.madeUp++; H.madeUp++; } }
        else if (over(d)) { st.missed++; H.missed++; if (!rolled(h, d)) st.missList.push({ h, d }); }
        else st.open++;
      }
      st.heat[d] = tot ? ok / tot : null;
      if (tot && ok === tot && over(d)) st.perfect++;
    }
    return st;
  }
  function streaks() {
    let cur = 0, best = 0, run = 0, d = todayISO();
    const full = x => { let t = 0, o = 0; for (const h of S.habits) if (scheduled(h, x)) { t++; if (met(h, S.log[x]?.[h.id], x) === true || madeUp(h, x)) o++; } return t > 0 && o === t; };
    if (!full(d)) d = addDays(d, -1);                                      // today still in progress
    for (let x = d; !S.startDate || x >= S.startDate; x = addDays(x, -1)) { if (full(x)) cur++; else break; if (cur > 400) break; }
    const first = S.startDate || Object.keys(S.log).sort()[0] || todayISO();
    for (let x = first; x <= todayISO(); x = addDays(x, 1)) { if (full(x)) { run++; best = Math.max(best, run); } else if (x < todayISO()) run = 0; }
    return { cur, best };
  }

  /* ---- view ---- */
  const pct = (a, b) => (b ? Math.round(a / b * 100) : 0);
  const card = (big, lbl, sub, tone) => `<div class="mcard ${tone || ''}"><div class="big">${big}</div><div class="lbl">${lbl}</div>${sub ? `<div class="sub">${sub}</div>` : ''}</div>`;

  function render() {
    const v = App.view;
    v.dash = v.dash || todayISO();
    const pr = periodFor(v.dash), st = stats(pr), sk = streaks(), p = P();
    const isCur = todayISO() >= pr.start && todayISO() <= pr.end;
    let html = `<div class="card dash-head"><div class="datebar">
        <button class="btn" data-dash="prev" aria-label="Previous period">◀</button>
        <div class="d">${label(pr)}<div class="sumline">${p.mode === 'month' ? 'Calendar month' : p.mode === 'day' ? `Growth Ring cycle (from the ${ord(p.day)})` : `Every ${p.weeks} weeks`}${isCur ? ' · current' : ''}</div></div>
        <button class="btn" data-dash="next" ${isCur ? 'disabled' : ''} aria-label="Next period">▶</button></div>
        <button class="btn link small" data-dash="periodcfg">Change period</button></div>`;

    // metric cards
    const done = st.made + st.missed, rate = pct(st.made, done);
    const cards = [
      card(`${rate}%`, 'Goals made', `${st.made} of ${done}${st.open ? ` · ${st.open} open today` : ''}`, rate >= 80 ? 'good' : rate >= 60 ? '' : 'warn'),
      card(st.missed, 'Goals missed', `${st.missList.length} not rolled over${st.madeUp ? ` · ${st.madeUp} made up` : ''}`, st.missed ? 'warn' : 'good'),
      card(sk.cur, 'Day streak', `best ${sk.best} · all goals met`),
      card(st.perfect, 'Perfect days', `of ${daysOf(pr).filter(over).length} finished`),
      card(fmtMin(st.mins), 'Time invested', 'on goals you completed'),
      card(st.saved, 'Days recorded', `${st.sent} report${st.sent === 1 ? '' : 's'} sent`),
    ];
    const wt = S.habits.find(h => h.id === 'weight');
    if (wt) {
      const vals = daysOf(pr).map(d => S.log[d]?.weight?.v).filter(x => x !== undefined && x !== '');
      if (vals.length) { const ch = Math.round((vals[vals.length - 1] - vals[0]) * 10) / 10;
        cards.push(card(`${ch > 0 ? '+' : ''}${ch} ${esc(wt.unit || 'lb')}`, 'Weight change', `${vals[0]} → ${vals[vals.length - 1]}${glideOn(wt) ? ` · target ${tgt(wt, todayISO())} today` : ''}`, (wt.cmp === 'ge' ? ch >= 0 : ch <= 0) ? 'good' : 'warn')); }
    }
    const bk = S.habits.find(h => h.kind === 'book');
    if (bk) {
      const pages = daysOf(pr).reduce((n, d) => n + (Number(S.log[d]?.[bk.id]?.v) || 0), 0);
      const fin = books(bk).filter(b => b.end && b.end >= pr.start && b.end <= pr.end).length + (bookDone(bk, addDays(todayISO(), 1)) && bk.startDate <= pr.end ? 1 : 0);
      cards.push(card(pages, 'Pages read', `${fin} book${fin === 1 ? '' : 's'} finished`));
    }
    const bp = S.habits.find(h => h.kind === 'bp');
    if (bp) {
      const rs = daysOf(pr).map(d => S.log[d]?.[bp.id]).filter(e => e && e.v !== '' && e.v != null && e.v2 !== '' && e.v2 != null);
      if (rs.length) { const aS = Math.round(rs.reduce((a, e) => a + Number(e.v), 0) / rs.length), aD = Math.round(rs.reduce((a, e) => a + Number(e.v2), 0) / rs.length);
        const ok = (!bp.target || aS <= bp.target) && (!bp.target2 || aD <= bp.target2);
        cards.push(card(`${aS}/${aD}`, 'Avg blood pressure', `${rs.length} reading${rs.length > 1 ? 's' : ''}${bp.target ? ` · goal ≤${bp.target}/${bp.target2 || '–'}` : ''}`, ok ? 'good' : 'warn')); }
    }
    const mv = S.habits.find(h => h.kind === 'moral');
    if (mv && st.byH[mv.id]) { const H = st.byH[mv.id]; cards.push(card(`${H.made}/${H.made + H.missed}`, 'Moral victories', H.missed ? `${H.missed} setback${H.missed > 1 ? 's' : ''}` : 'no setbacks', H.missed ? '' : 'good')); }
    html += `<div class="mgrid">${cards.join('')}</div>`;

    // Five F's
    html += `<div class="card"><h3 style="margin-top:2px">Five F's</h3>` + FIVE_F.map(([k, n]) => {
      const F = st.byF[k]; if (!F) return '';
      const x = pct(F.ok, F.t);
      return `<div class="frow"><span class="fname">${n}</span><div class="bar"><i style="width:${x}%"></i></div><span class="fpct">${x}%</span></div>`;
    }).join('') + `</div>`;

    // calendar heat map
    const first = parse(pr.start).getDay();
    html += `<div class="card"><h3 style="margin-top:2px">Day by day</h3><div class="heat">${DAYS.map(d => `<span class="hd">${d[0]}</span>`).join('')}`;
    for (let i = 0; i < first; i++) html += '<span></span>';
    for (let d = pr.start; d <= pr.end; d = addDays(d, 1)) {
      const x = st.heat[d], lvl = x == null || (!over(d) && x === 0) ? 'n' : x >= 1 ? 4 : x >= 0.75 ? 3 : x >= 0.5 ? 2 : x > 0 ? 1 : 0;   // today in progress stays neutral
      html += `<button class="hc l${lvl} ${d === todayISO() ? 'today' : ''}" data-dash-day="${d}" ${x == null && d > todayISO() ? 'disabled' : ''} title="${nice(d)}">${parse(d).getDate()}</button>`;
    }
    html += `</div><div class="legend"><span class="hc l0"></span>0 <span class="hc l1"></span> <span class="hc l2"></span> <span class="hc l3"></span> <span class="hc l4"></span>all · tap a day to open it</div></div>`;

    // habits
    const hs = byF(S.habits).filter(h => st.byH[h.id]);
    html += `<div class="card"><h3 style="margin-top:2px">By goal</h3>` + hs.map(h => {
      const H = st.byH[h.id], x = pct(H.made, H.made + H.missed);
      return `<div class="hrow"><div class="grow"><div class="nm">${esc(h.kind === 'book' ? 'Reading' : h.name)}</div><div class="bar"><i style="width:${x}%"></i></div></div>
        <div class="hnum"><b>${H.made}</b>/${H.made + H.missed}${H.madeUp ? `<div class="muted">${H.madeUp} made up</div>` : ''}${H.missed ? `<div class="miss">${H.missed} missed</div>` : ''}</div></div>`;
    }).join('') + `</div>`;

    // missed, with roll-over
    const ml = st.missList.slice().sort((a, b) => b.d.localeCompare(a.d));
    const pending = (S.makeups || []).filter(m => !m.done && m.to >= todayISO());
    html += `<div class="card"><div class="row"><h3 class="grow" style="margin:2px 0">Missed goals</h3>
      ${ml.length > 1 ? '<button class="btn small accent" data-dash="rollall">Roll over all</button>' : ''}</div>
      <p class="muted">Roll a missed goal to a later day to make it up. Making it up counts it as made.</p>`;
    html += ml.slice(0, v.dashAll ? 999 : 12).map(({ h, d }) => `<div class="list-item"><div class="grow"><b>${esc(h.name)}</b><div class="muted">${nice(d)}</div></div>
      <button class="btn small" data-roll="${h.id}|${d}">Roll over</button></div>`).join('') || '<p class="muted">Nothing missed. Well done.</p>';
    if (ml.length > 12 && !v.dashAll) html += `<button class="btn link small" data-dash="all">Show all ${ml.length}</button>`;
    if (pending.length) html += `<h3>Scheduled make-ups</h3>` + pending.sort((a, b) => a.to.localeCompare(b.to)).map(m => {
      const h = S.habits.find(x => x.id === m.h); return h ? `<div class="muted">${nice(m.to)}: ${esc(h.name)} (from ${nice(m.from)})</div>` : '';
    }).join('');
    html += `</div>`;
    return html;
  }
  const ord = n => { n = Number(n); return n + (['th', 'st', 'nd', 'rd'][(n % 100 > 10 && n % 100 < 14) ? 0 : n % 10] || 'th'); };

  /* ---- roll-over ---- */
  function addMakeup(hId, from, to) { (S.makeups = S.makeups || []).push({ id: uid(), h: hId, from, to, done: false }); }
  function rollModal(items, pr) {
    const t = todayISO(), def = items.length === 1 ? t : t;
    const left = []; for (let d = t; d <= pr.end; d = addDays(d, 1)) left.push(d);
    modal(`<h2>Roll over ${items.length === 1 ? esc(items[0].h.name) : items.length + ' missed goals'}</h2>
      <p class="muted">${items.length === 1 ? `Missed ${nice(items[0].d)}.` : 'Pick one day, or spread them over the rest of this period.'}</p>
      <label class="field">Make up on<input type="date" id="rDate" value="${def}" min="${t}"></label>
      <div class="actions">${items.length > 1 && left.length > 1 ? `<button class="btn" data-m="spread">Spread over ${left.length} days</button>` : '<button class="btn" data-m="x">Cancel</button>'}
      <button class="btn primary" data-m="ok">Roll over</button></div>
      ${items.length > 1 ? '<button class="btn link small" data-m="x" style="margin-top:6px">Cancel</button>' : ''}`);
    $('#modal').onclick = e => {
      const m = e.target.closest('[data-m]'); if (!m) return;
      if (m.dataset.m === 'ok') { const to = $('#rDate').value || t; items.forEach(i => addMakeup(i.h.id, i.d, to)); toast(`Added to ${nice(to)}`); }
      if (m.dataset.m === 'spread') { items.forEach((i, k) => addMakeup(i.h.id, i.d, left[k % left.length])); toast(`Spread over ${left.length} days`); }
      if (m.dataset.m !== 'x') { save(); render2(); }
      closeModal();
    };
  }
  function periodModal() {
    const p = { ...P() };
    const draw = () => {
      modal(`<h2>Dashboard period</h2>
        <div class="seg"><button class="${p.mode === 'month' ? 'on' : ''}" data-pm="month">Calendar month</button><button class="${p.mode === 'day' ? 'on' : ''}" data-pm="day">Day of month</button><button class="${p.mode === 'weeks' ? 'on' : ''}" data-pm="weeks">Every N weeks</button></div>
        ${p.mode === 'day' ? `<label class="field">Each period starts on day (1–28), e.g. your Growth Ring meeting day<input type="number" id="pDay" min="1" max="28" value="${esc(p.day || 1)}"></label>` : ''}
        ${p.mode === 'weeks' ? `<div class="row wrap goals"><label class="field">Weeks per period<input type="number" id="pWeeks" min="1" max="12" value="${esc(p.weeks || 4)}"></label>
          <label class="field">A period starts on (e.g. a meeting date)<input type="date" id="pAnchor" value="${esc(p.anchor || todayISO())}"></label></div>` : ''}
        <p class="muted">Use "Day of month" or "Every N weeks" to line your dashboard up with your Growth Ring meetings.</p>
        <div class="actions"><button class="btn" data-m="x">Cancel</button><button class="btn primary" data-m="ok">Save</button></div>`);
    };
    const grab = () => { if ($('#pDay')) p.day = Number($('#pDay').value) || 1; if ($('#pWeeks')) p.weeks = Number($('#pWeeks').value) || 4; if ($('#pAnchor')) p.anchor = $('#pAnchor').value || todayISO(); };
    draw();
    $('#modal').onclick = e => {
      const pm = e.target.closest('[data-pm]'); if (pm) { grab(); p.mode = pm.dataset.pm; return draw(); }
      const m = e.target.closest('[data-m]'); if (!m) return;
      if (m.dataset.m === 'ok') { grab(); S.period = p; App.view.dash = todayISO(); save(); render2(); }
      closeModal();
    };
  }
  const render2 = () => { $('#app').innerHTML = render(); };

  $('#app').addEventListener('click', e => {
    if (App.view.tab !== 'dash') return;
    const b = e.target.closest('button'); if (!b) return;
    const ds = b.dataset, v = App.view, pr = periodFor(v.dash || todayISO());
    if (ds.dash === 'prev') { v.dash = addDays(pr.start, -1); v.dashAll = false; return render2(); }
    if (ds.dash === 'next') { v.dash = addDays(pr.end, 1); v.dashAll = false; return render2(); }
    if (ds.dash === 'periodcfg') return periodModal();
    if (ds.dash === 'all') { v.dashAll = true; return render2(); }
    if (ds.dash === 'rollall') return rollModal(stats(pr).missList, pr);
    if (ds.roll) { const [hId, d] = ds.roll.split('|'); return rollModal([{ h: S.habits.find(h => h.id === hId), d }], pr); }
    if (ds.dashDay) { v.tab = 'today'; v.date = ds.dashDay; v.draft = null; return App.render(); }
  });

  return { render, periodFor, stats };
})();
