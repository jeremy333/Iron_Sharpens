/* Iron Sharpens – core app (daily use). Setup wizard + workout library live in
   setup.js / workouts.js and are only loaded when setup or routine editing runs. */
'use strict';

const KEY = 'ironSharpens.v1';
const APP_VERSION = '2026.12.25';
/* Force the newest version: refresh the offline copy and the browser cache, then reload */
/* Box color: green = answered and on goal, red = answered but off goal, amber = still counting up today */
const boxClass = (m, growing) => (m === true ? 'ok' : m === false ? (growing ? 'prog' : 'bad') : '');
async function forceUpdate() {
  toast('Updating…');
  try {
    const files = ['./', 'index.html', 'app.js', 'styles.css', 'setup.js', 'workouts.js', 'dashboard.js', 'requests.js', 'exercises.js', 'manifest.json', 'sw.js'];
    await Promise.all(files.map(f => fetch(f, { cache: 'reload' }).catch(() => {})));
    if ('caches' in window) for (const k of await caches.keys()) await caches.delete(k);
    if ('serviceWorker' in navigator) for (const r of await navigator.serviceWorker.getRegistrations()) await r.update().catch(() => {});
  } catch {}
  location.reload();
}
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => 'h' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const todayISO = () => iso(new Date());
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
const weekStart = s => { const d = parse(s); d.setDate(d.getDate() - d.getDay()); return iso(d); };
const nice = s => parse(s).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });

const EDIT_DAYS = 7;                                       // days back you can still save/edit
const editable = d => d <= todayISO() && d >= addDays(todayISO(), -EDIT_DAYS);
const incomplete = d => !S.log[d] && !editable(d) && d < todayISO();   // never saved, window closed

let S = load();
let view = { tab: 'today', date: todayISO(), draft: null, dirty: false };

function blank() {
  return { profile: { name: '', age: '' }, habits: [], partners: [], facilitator: { name: '', email: '' }, prayers: [], blocks: [], groupBy: 'f', prayerOpen: false, routine: { on: false, pool: [], weeks: {} },
    log: {}, sent: {}, setupDone: false, lastBackup: null };
}
function load() {
  let st; try { st = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY)) || {}); } catch { st = blank(); }
  st.habits.forEach(h => { if (h.id === 'weight' && h.track === undefined) { h.track = true; h.prefill = 'last'; } });
  return st;
}
function save() { localStorage.setItem(KEY, JSON.stringify(S)); }

/* Install as an app (Chrome/Edge offer a prompt once the site qualifies) */
let installEvt = null;
const isInstalled = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (S.setupDone && !view.inSetup) render(); });
window.addEventListener('appinstalled', () => { installEvt = null; toast('Installed'); render(); });
function doInstall() {
  if (installEvt) { installEvt.prompt(); installEvt.userChoice.finally(() => { installEvt = null; render(); }); return; }
  view.tab = 'settings'; render();
  setTimeout(() => document.getElementById('installCard')?.scrollIntoView({ behavior: 'smooth' }), 50);
}
/* Check whether a newer version is on the site */
let updState = '';                              // '', 'checking', 'current', 'available:<ver>', 'offline'
async function checkUpdate() {
  updState = 'checking'; render();
  try {
    const txt = await (await fetch('app.js?check=' + Date.now(), { cache: 'no-store' })).text();
    const v = (txt.match(/APP_VERSION = '([^']+)'/) || [])[1];
    updState = v && v !== APP_VERSION ? 'available:' + v : 'current';
  } catch { updState = 'offline'; }
  render();
}
function versionRow() {
  const st = updState;
  const msg = st === 'checking' ? 'Checking…' : st === 'current' ? '✓ You have the latest version' : st === 'offline' ? "Can't check right now. Are you online?"
    : st.startsWith('available:') ? `<b style="color:var(--forest)">New version ${esc(st.slice(10))} is ready</b>` : '';
  return `<div class="row" style="margin-top:6px"><div class="grow"><b>Version</b> <span class="muted">${APP_VERSION}</span>${msg ? `<div style="font-size:13px">${msg}</div>` : ''}</div>
    ${st.startsWith('available:') ? '<button class="btn primary" data-act="doupdate">Update now</button>' : `<button class="btn" data-act="checkupdate" ${st === 'checking' ? 'disabled' : ''}>Check for updates</button>`}</div>`;
}
function installCard() {
  if (isInstalled()) return `<div class="card" id="installCard"><h2>App</h2><p class="muted" style="margin:0">Running as an installed app.</p>${versionRow()}</div>`;
  return `<div class="card" id="installCard"><h2>Install</h2>${versionRow()}
    ${installEvt ? `<button class="btn primary big" data-install="1">Install as a full app</button><p class="muted">Gets its own icon and window, and works offline.</p>` : ''}
    <h3>Phone</h3><p class="muted">Android (Chrome): menu ⋮ → <b>Install app</b> or <b>Add to Home screen</b>. iPhone (Safari): Share → <b>Add to Home Screen</b>.</p>
    <h3>Desktop: full app</h3><p class="muted">Chrome or Edge: click the install icon at the right end of the address bar, or menu ⋮ → <b>Cast, save, and share</b> → <b>Install page as app</b>. It opens in its own window like a program.</p>
    <h3>Desktop: browser link</h3><p class="muted">Bookmark this page (Ctrl+D), or in Chrome use menu ⋮ → <b>Cast, save, and share</b> → <b>Create shortcut</b> and leave "Open as window" unchecked. It opens in a normal browser tab.</p>
    <p class="muted" style="font-size:12px">Menu names vary a little by browser version.</p></div>`;
}

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 2200);
}
function modal(html) { const m = $('#modal'); m.innerHTML = `<div class="box">${html}</div>`; m.hidden = false; return m; }
function closeModal() { $('#modal').hidden = true; $('#modal').innerHTML = ''; }

/* ---------- lazy loading of setup ---------- */
const loaded = {};
function loadScript(src) {
  if (loaded[src]) return loaded[src];
  return (loaded[src] = new Promise((ok, fail) => {
    const s = document.createElement('script'); s.src = src; s.onload = ok;
    s.onerror = () => { delete loaded[src]; fail(new Error('Could not load ' + src)); };
    document.body.appendChild(s);
  }));
}
function runSetup(mode) {
  if (view.dirty && !confirm('You have unsaved changes. Leave without saving?')) return;
  view.inSetup = true;
  $('#app').innerHTML = '<div class="card muted">Loading setup…</div>';
  $('#tabs').hidden = true;
  loadScript('workouts.js').then(() => loadScript('setup.js'))
    .then(() => Setup.run(mode))
    .catch(e => { $('#app').innerHTML = `<div class="card">${esc(e.message)}. Check your connection and try again.</div>`; });
}
function finishSetup(tab) { view = { inSetup: false, tab: tab || 'today', date: todayISO(), draft: null, dirty: false }; render(); }

/* ---------- habit logic ---------- */
const isWeekly = h => h.kind === 'weekly';
const isNum = h => h.kind === 'number' || h.kind === 'book';
const ALL = [0, 1, 2, 3, 4, 5, 6];
/* Symbiz Five F's, always in this order */
const FIVE_F = [['faith', 'Faith'], ['family', 'Family'], ['friends', 'Friends'], ['fitness', 'Fitness'], ['finance', 'Finance']];
const F_DEFAULT = { quiet: 'faith', prayer: 'faith', moral: 'faith', book: 'faith', family: 'family', phone: 'family', brother: 'friends',
  exercise: 'fitness', meds: 'fitness', weight: 'fitness', calories: 'fitness', water: 'fitness', sleep: 'fitness', think: 'finance', budget: 'finance', giving: 'finance' };
const fOf = h => h.f || F_DEFAULT[h.id] || (h.kind === 'exercise' ? 'fitness' : 'faith');
const byF = list => FIVE_F.flatMap(([k]) => list.filter(h => fOf(h) === k));
function fSelect(h, attr) {
  return `<select ${attr}>${FIVE_F.map(([k, n]) => `<option value="${k}" ${fOf(h) === k ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
}
/* Which weekdays an item lands on. "Times per week" spreads N days evenly across the allowed days. */
function planDays(h) {
  const allowed = (h.days && h.days.length ? h.days : ALL).slice().sort();
  if (h.sched !== 'perweek') return allowed;
  const wk = allowed.filter(x => x).concat(allowed.includes(0) ? [0] : []);   // Monday-first, so 3x = Mon/Wed/Fri
  const L = wk.length, n = Math.max(1, Math.min(h.perWeek || 3, L)), out = [];
  for (let i = 0; i < n; i++) out.push(wk[Math.floor(i * L / n + (L / n - 1) / 2)]);
  return [...new Set(out)].sort();
}
/* Book goals: pages per reading day = pages left / reading days left before the finish date.
   One book habit can run book after book (e.g. one a month); finished books move to h.history. */
const books = h => [...(h.history || []), { title: h.name, pages: h.pages, startPage: h.startPage, due: h.due, start: h.startDate || '0000-01-01', end: null }];
const bookAt = (h, d) => books(h).find(b => d >= b.start && (!b.end || d <= b.end)) || null;
function pagesBefore(h, d) {
  const b = bookAt(h, d); if (!b) return 0;
  let n = Number(b.startPage) || 0;
  for (const [day, e] of Object.entries(S.log)) if (day >= b.start && day < d && e[h.id]) n += Number(e[h.id].v) || 0;
  return n;
}
const bookDone = (h, d) => { const b = bookAt(h, d); return !!(b && b.pages) && pagesBefore(h, d) >= Number(b.pages); };
function bookTarget(h, d) {
  const b = bookAt(h, d); if (!b) return 0;
  const left = Math.max(0, (Number(b.pages) || 0) - pagesBefore(h, d)), pd = planDays(h);
  let days = 0;
  for (let x = d; x <= (b.due || d) && days < 400; x = addDays(x, 1)) if (pd.includes(parse(x).getDay())) days++;
  return Math.ceil(left / Math.max(1, days));
}
function endOfMonth(d) { const x = parse(d); return iso(new Date(x.getFullYear(), x.getMonth() + 1, 0)); }
function newBookModal(h) {
  const t = todayISO(), due = parse(t).getDate() > 20 ? endOfMonth(addDays(endOfMonth(t), 1)) : endOfMonth(t);
  modal(`<h2>Start next book</h2><p class="muted">"${esc(h.name)}" moves to your finished list.</p>
    <label class="field">Book title<input type="text" id="nbTitle"></label>
    <div class="row"><label class="field grow">Total pages<input type="number" id="nbPages"></label>
    <label class="field grow">Finish by<input type="date" id="nbDue" value="${due}"></label></div>
    <div class="actions"><button class="btn" data-m="x">Cancel</button><button class="btn primary" data-m="ok">Start</button></div>`);
  $('#modal').onclick = ev => {
    const b = ev.target.closest('[data-m]'); if (!b) return;
    if (b.dataset.m === 'ok') {
      const title = $('#nbTitle').value.trim(), pages = Number($('#nbPages').value), dueV = $('#nbDue').value;
      if (!title || !pages || !dueV) { toast('Enter title, pages and finish date'); return; }
      const loggedToday = S.log[t]?.[h.id]?.v;
      const start = loggedToday ? addDays(t, 1) : t;              // today's pages stay with the old book
      h.history = h.history || [];
      h.history.push({ title: h.name, pages: h.pages, startPage: h.startPage, due: h.due, start: h.startDate || '0000-01-01', end: addDays(start, -1) });
      Object.assign(h, { name: title, pages, startPage: 0, due: dueV, startDate: start });
      save(); toast('New book started'); render();
    }
    closeModal();
  };
}
/* Glide path (e.g. weight): from the starting value on the start date to the target on the target date,
   the daily target moves a little each day and is what "Yes, made all goals" fills in. */
const dayDiff = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
const glideOn = h => !!(h.goalDate && h.startValue !== '' && h.startValue != null && h.target !== '' && h.target != null);
function glide(h, d) {
  const st = h.glideStart || h.startDate || todayISO(), total = Math.max(1, dayDiff(st, h.goalDate));
  const f = Math.min(1, Math.max(0, dayDiff(st, d) / total));
  return Math.round((Number(h.startValue) + (Number(h.target) - Number(h.startValue)) * f) * 10) / 10;
}
function perWeek(h) { return Math.round(Math.abs(Number(h.startValue) - Number(h.target)) / Math.max(1, dayDiff(h.glideStart || todayISO(), h.goalDate)) * 7 * 10) / 10; }
const tgt = (h, d) => (h.kind === 'book' ? bookTarget(h, d) : glideOn(h) ? glide(h, d) : h.target);
/* "Track" numbers (e.g. weight): done when entered; the target is a goal to work toward.
   Auto-fill uses the last entry (or the starting value) instead of the target. */
function lastValue(h, d) {
  const days = Object.keys(S.log).filter(x => x < d && S.log[x][h.id] && S.log[x][h.id].v !== '' && S.log[x][h.id].v != null).sort();
  return days.length ? Number(S.log[days[days.length - 1]][h.id].v) : (h.startValue !== '' && h.startValue != null ? Number(h.startValue) : null);
}
function fillValue(h, d) {
  if (glideOn(h)) return glide(h, d);
  if (h.prefill === 'last') { const v = lastValue(h, d); if (v != null) return v; }
  return hasTgt(h, d) ? Number(tgt(h, d)) : null;
}
function toGo(h, v) {
  if (!hasTgt(h) || v == null || v === '') return '';
  const diff = Math.round((h.cmp === 'ge' ? h.target - v : v - h.target) * 10) / 10;
  return diff <= 0 ? 'target reached' : `${diff} ${h.unit || ''} to go`.replace('  ', ' ');
}
const hasTgt = (h, d) => { const t = tgt(h, d); return t !== '' && t != null; };
function minutesFor(h, d) {
  if (h.kind === 'book') return Math.round(bookTarget(h, d) * (Number(h.minPerPage) || 2));
  if (h.kind === 'exercise') { const w = workoutFor(d); if (w && w.min) return w.min; }
  return Number(h.minutes) || 0;
}
/* +1 button for counted things (water, meals, ...) */
const isCounter = h => isNum(h) && h.kind !== 'book' && (h.counter ?? ['water', 'meals'].includes(h.id));
const fmtMin = m => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ' ' + (m % 60) + ' m' : ''}` : `${m} m`);
function scheduled(h, d) {                       // counts toward the day's score
  if (isWeekly(h)) return parse(d).getDay() === (h.dueDay ?? 6) && !doneThisWeek(h, d, true);
  if (h.kind === 'book' && (!bookAt(h, d) || bookDone(h, d))) return false;
  return planDays(h).includes(parse(d).getDay());
}
function doneThisWeek(h, d, excludeDay) {
  const ws = weekStart(d);
  for (let i = 0; i < 7; i++) {
    const day = addDays(ws, i);
    if (excludeDay && day === d) continue;
    if (S.log[day]?.[h.id]?.v === true) return day;
  }
  return null;
}
/* Blood pressure: two readings, systolic (e.v) and diastolic (e.v2); met when both are at or under goal */
const isBP = h => h.kind === 'bp';
const bpSet = x => x !== undefined && x !== '' && x !== null;
function lastBP(h, d) {
  const days = Object.keys(S.log).filter(x => x < d && bpSet(S.log[x][h.id]?.v) && bpSet(S.log[x][h.id]?.v2)).sort();
  const e = days.length ? S.log[days[days.length - 1]][h.id] : null;
  return e ? `${e.v}/${e.v2}` : '';
}
function met(h, e, d) {
  if (isBP(h)) {
    if (!e || !bpSet(e.v) || !bpSet(e.v2)) return null;
    const okS = !bpSet(h.target) || Number(e.v) <= Number(h.target), okD = !bpSet(h.target2) || Number(e.v2) <= Number(h.target2);
    return okS && okD;
  }
  if (!e || e.v === undefined || e.v === '' || e.v === null) return null;
  if (isNum(h)) {
    d = d || todayISO();
    if ((h.track && !glideOn(h)) || !hasTgt(h, d)) return true;
    return h.kind === 'book' || h.cmp === 'ge' ? Number(e.v) >= Number(tgt(h, d)) : Number(e.v) <= Number(tgt(h, d));
  }
  return e.v === true;
}
/* Make-ups: a missed goal rolled to a later date; doing it there counts the original as made up */
const madeUp = (h, d) => (S.makeups || []).some(m => m.h === h.id && m.from === d && m.done);
const rolled = (h, d) => (S.makeups || []).some(m => m.h === h.id && m.from === d);
function missed(h, d, entries) {
  if (!scheduled(h, d)) return false;
  const m = met(h, (entries || S.log[d] || {})[h.id], d);
  if (m === false) return true;
  return m === null && (d < todayISO() || !!(S.final && S.final[d]));
}
function dayTime(d, entries) {
  entries = entries || S.log[d] || {};
  let total = 0, left = 0;
  for (const h of S.habits) {
    if (!scheduled(h, d)) continue;
    const m = minutesFor(h, d); total += m;
    if (met(h, entries[h.id], d) !== true) left += m;
  }
  return { total, left };
}
function dayScore(d, entries) {
  entries = entries || S.log[d] || {};
  let total = 0, done = 0;
  for (const h of S.habits) {
    if (!scheduled(h, d)) continue;
    total++; if (met(h, entries[h.id], d) === true) done++;
  }
  return { total, done };
}

/* ---------- exercise routine ---------- */
function exerciseHabit() { return S.habits.find(h => h.kind === 'exercise'); }
function planWeek(ws, force) {
  const r = S.routine, ex = exerciseHabit();
  if (!r.on || !r.pool.length || !ex) return null;
  if (r.weeks[ws] && !force) return r.weeks[ws];
  const days = planDays(ex);
  const order = r.pool.map((_, i) => i).sort(() => Math.random() - 0.5);
  const plan = {}; let k = 0, last = -1;
  for (const day of days) {
    let idx = order[k % order.length];
    if (idx === last && order.length > 1) { k++; idx = order[k % order.length]; }
    plan[day] = idx; last = idx; k++;
  }
  r.weeks[ws] = plan;
  const keep = Object.keys(r.weeks).sort().slice(-6);        // keep the file small
  r.weeks = Object.fromEntries(keep.map(w => [w, r.weeks[w]]));
  save();
  return plan;
}
function workoutFor(d) {
  const plan = planWeek(weekStart(d));
  if (!plan) return null;
  const idx = plan[parse(d).getDay()];
  return idx === undefined ? null : S.routine.pool[idx];
}
/* how-to drawings for the suggested workouts (exercises.js); everyday ones like walking and jogging have none */
const PIC_WORKOUTS = ['Full-body strength', 'Upper-body strength', 'Lower-body strength', 'Bodyweight circuit', 'Resistance band workout', 'Chair & wall strength',
  'Work-day strength (carry/lift)', 'Core & back', 'Stretch / yoga', 'Balance training', 'Mobility flow', 'Rowing machine'];
const hasPics = (h, d) => { const w = h.kind === 'exercise' && scheduled(h, d) && workoutFor(d); return !!w && PIC_WORKOUTS.includes(w.name); };

/* ---------- time blocks ---------- */
const blockOf = h => (S.blocks || []).find(b => b.id === h.block) || null;
const sortedBlocks = () => (S.blocks || []).slice().sort((a, b) => (a.start || '').localeCompare(b.start || ''));
function fmtTime(t) { if (!t) return ''; const [H, M] = t.split(':').map(Number); return `${(H % 12) || 12}:${String(M).padStart(2, '0')} ${H < 12 ? 'AM' : 'PM'}`; }
function blockModal(b) {
  const isNew = !b;
  b = b ? { ...b } : { id: uid(), name: '', start: '06:00' };
  const inBlock = new Set(S.habits.filter(h => h.block === b.id).map(h => h.id));
  modal(`<h2>${isNew ? 'New time block' : 'Edit time block'}</h2>
    <div class="row"><label class="field grow">Name<input type="text" id="bName" value="${esc(b.name)}" placeholder="e.g. Morning"></label>
    <label class="field" style="width:130px">Starts<input type="time" id="bStart" value="${esc(b.start)}"></label></div>
    <p class="muted" style="margin-bottom:2px">Items in this block (they run in this order, using each one's time length):</p>
    ${byF(S.habits).map(h => `<label class="pick ${inBlock.has(h.id) ? 'on' : ''}"><input type="checkbox" data-bh="${h.id}" ${inBlock.has(h.id) ? 'checked' : ''}>
      <div><b>${esc(h.name)}</b><div class="desc">${Number(h.minutes) ? fmtMin(Number(h.minutes)) : 'no time set'}${blockOf(h) && h.block !== b.id ? ` · now in ${esc(blockOf(h).name)}` : ''}</div></div></label>`).join('')}
    <div class="actions">${isNew ? '<button class="btn" data-m="x">Cancel</button>' : '<button class="btn" data-m="del" style="color:var(--no)">Delete</button>'}<button class="btn primary" data-m="ok">Save</button></div>`);
  $('#modal').onchange = ev => { const c = ev.target.closest('[data-bh]'); if (c) c.closest('.pick').classList.toggle('on', c.checked); };
  $('#modal').onclick = ev => {
    const m = ev.target.closest('[data-m]'); if (!m) return;
    if (m.dataset.m === 'del') { if (!confirm('Delete this block? Its items stay.')) return; S.blocks = S.blocks.filter(x => x.id !== b.id); S.habits.forEach(h => { if (h.block === b.id) delete h.block; }); }
    if (m.dataset.m === 'ok') {
      b.name = $('#bName').value.trim(); b.start = $('#bStart').value || '06:00';
      if (!b.name) { toast('Name the block'); return; }
      document.querySelectorAll('#modal [data-bh]').forEach(c => { const h = S.habits.find(x => x.id === c.dataset.bh); if (c.checked) h.block = b.id; else if (h.block === b.id) delete h.block; });
      S.blocks = (S.blocks || []).filter(x => x.id !== b.id).concat(b);
      if (isNew) S.groupBy = 'block';
    }
    if (m.dataset.m !== 'x') { save(); render(); }
    closeModal();
  };
}

/* ---------- day order: time blocks plus single items placed between them ---------- */
/* S.layout lists the day in order: 'b:<block id>' for a block, 'h:<habit id>' for a single item on its own.
   Items not in a block and not placed in the day go under Anytime at the end. */
function timeline() {
  const ok = t => t.startsWith('b:') ? (S.blocks || []).some(b => 'b:' + b.id === t)
    : S.habits.some(h => 'h:' + h.id === t && !blockOf(h));
  const lay = (S.layout || []).filter((t, i, a) => ok(t) && a.indexOf(t) === i);
  for (const b of sortedBlocks()) if (!lay.includes('b:' + b.id)) lay.push('b:' + b.id);
  return lay;
}
const looseIds = () => new Set(timeline().filter(t => t.startsWith('h:')).map(t => t.slice(2)));

/* ---------- drag to reorder items within, between and outside time blocks ---------- */
function sortHTML() {
  const row = h => `<div class="srow" data-h="${h.id}"><button class="grip" aria-label="Drag ${esc(h.name)}">⠿</button><span class="grow">${esc(h.name)}</span>
    <span class="muted">${Number(h.minutes) ? fmtMin(Number(h.minutes)) : ''}</span></div>`;
  const loose = looseIds();
  let list = `<div class="sdiv" data-top>Start of day</div>`;
  for (const t of timeline()) {
    if (t.startsWith('b:')) {
      const b = S.blocks.find(x => 'b:' + x.id === t);
      list += `<div class="fhead" data-b="${b.id}"><span>${esc(b.name)} <span class="muted">${fmtTime(b.start)}</span></span></div>`
        + S.habits.filter(h => h.block === b.id).map(row).join('') + `<div class="sdiv" data-bend>end of ${esc(b.name)}</div>`;
    } else list += row(S.habits.find(h => 'h:' + h.id === t));
  }
  list += `<div class="fhead" data-any><span>Anytime</span></div>` + S.habits.filter(h => !blockOf(h) && !loose.has(h.id)).map(row).join('');
  return `<div class="card"><p class="muted" style="margin:0">Hold ⠿ and drag. Drop an item <b>inside a block</b> to join it, or <b>between blocks</b> (after an "end of" line) to keep it on its own at that point in the day. Changes save as you go.</p>
    <div id="sortList">${list}</div></div>
    <div class="actionbar" style="grid-template-columns:1fr"><button class="btn primary" style="flex:1" data-act="sortdone">Done</button></div>`;
}
function saveSort(list) {
  let mode = 'loose', block = ''; const order = [], lay = [];
  for (const el of list.children) {
    const d = el.dataset;
    if (d.top !== undefined || d.bend !== undefined) { mode = 'loose'; continue; }
    if (d.any !== undefined) { mode = 'any'; continue; }
    if (d.b !== undefined) { mode = 'block'; block = d.b; lay.push('b:' + block); continue; }
    const h = S.habits.find(x => x.id === d.h); if (!h) continue;
    if (mode === 'block') h.block = block; else { delete h.block; if (mode === 'loose') lay.push('h:' + h.id); }
    order.push(h);
  }
  if (order.length === S.habits.length) S.habits = order;
  S.layout = lay; save();
}
/* The row floats with the finger and a green line shows where it will land; the row itself only moves on release. */
function startDrag(e, row) {
  const list = row.parentElement, line = document.createElement('div'); line.className = 'dropline';
  const pid = e.pointerId, y0 = e.clientY + scrollY, top0 = row.offsetTop;
  let y = e.clientY, moved = false, raf;
  row.classList.add('dragging');
  const place = () => {
    const items = [...list.children].filter(el => el !== row && el !== line);
    // first header stays on top, so nothing can land above it
    const before = items.slice(1).find(el => { const b = el.getBoundingClientRect(); return y < b.top + b.height / 2; }) || null;
    if (line.nextSibling !== before || !line.parentElement) list.insertBefore(line, before);
    const max = list.offsetTop + list.offsetHeight - row.offsetHeight - top0, min = list.offsetTop - top0;
    row.style.transform = `translateY(${Math.max(min, Math.min(max, y + scrollY - y0))}px)`;
  };
  const tick = () => {                                   // scroll the page when the finger nears an edge
    const v = y < 120 ? -7 : y > innerHeight - 170 ? 7 : 0;
    if (moved && v) { scrollBy(0, v); place(); }
    raf = requestAnimationFrame(tick);
  };
  const move = ev => { if (ev.pointerId !== pid) return; y = ev.clientY; if (!moved && Math.abs(y + scrollY - y0) < 4) return; moved = true; place(); };
  const end = ev => {
    if (ev.pointerId !== pid) return;
    cancelAnimationFrame(raf);
    document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', end); document.removeEventListener('pointercancel', end);
    row.classList.remove('dragging'); row.style.transform = '';
    if (moved && ev.type === 'pointerup' && line.parentElement) { list.insertBefore(row, line); line.remove(); saveSort(list); } else line.remove();
  };
  document.addEventListener('pointermove', move); document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
  raf = requestAnimationFrame(tick);
}

/* ---------- prayer list (private: never in reports) ---------- */
function prayerListHTML() {
  const list = S.prayers || [], open = list.filter(p => !p.answered), done = list.filter(p => p.answered).slice(-5).reverse();
  return `<div class="cfg" style="margin:0 0 6px">
    ${open.map(p => `<div class="list-item"><div class="grow">${esc(p.text)}<div class="muted" style="font-size:12px">since ${nice(p.added)}</div></div>
      <button class="btn small" data-pans="${p.id}">Answered</button><button class="btn link small" data-nedit="p:${p.id}">edit</button><button class="btn link small" data-pdel="${p.id}">✕</button></div>`).join('') || '<p class="muted">No requests yet.</p>'}
    <div class="row" style="margin-top:6px"><input type="text" id="prayNew" class="grow" placeholder="Add a request or name"><button class="btn small accent" data-act="prayadd">Add</button></div>
    ${done.length ? `<p class="muted" style="margin:8px 0 2px">Recently answered</p>` + done.map(p => `<div class="muted" style="font-size:13px">✓ ${esc(p.text)} (${nice(p.answered)}) <button class="btn link small" data-nedit="p:${p.id}">edit</button></div>`).join('') : ''}
    <div class="row" style="margin-top:6px"><span class="grow muted" style="font-size:12px">Private: never included in reports.</span><button class="btn small" data-export="prayers">Export</button></div></div>`;
}

/* ---------- book notes (private: never in reports) ---------- */
function bookNotesHTML(b) {
  const notes = (S.bookNotes || []).filter(n => n.book === b.title);
  return `<div class="cfg" style="margin:0 0 6px">
    <textarea id="bnText" placeholder="A thought, quote or takeaway from ${esc(b.title)}" style="min-height:64px"></textarea>
    <div class="row" style="margin-top:6px"><input type="number" id="bnPage" placeholder="Page" style="width:90px"><span class="grow"></span>
      ${notes.length ? `<button class="btn small" data-export="book" data-book="${esc(b.title)}">Export</button>` : ''}<button class="btn small accent" data-act="bnadd" data-book="${esc(b.title)}">Add note</button></div>
    ${notes.slice().reverse().map(n => `<div class="list-item"><div class="grow"><div style="white-space:pre-wrap">${esc(n.text)}</div><div class="muted" style="font-size:12px">${n.page ? 'p. ' + esc(n.page) + ' · ' : ''}${nice(n.date)}</div></div><button class="btn link small" data-nedit="b:${n.id}">edit</button><button class="btn link small" data-bndel="${n.id}">✕</button></div>`).join('')}
    <p class="muted" style="font-size:12px;margin-top:6px">Private: book notes are never included in reports.</p></div>`;
}
/* ---------- think-time notes: add as many thoughts as you like each day (private) ---------- */
function thinkNotesHTML(d) {
  const notes = (S.thinkNotes || []).filter(n => n.date === d);
  const earlier = (S.thinkNotes || []).filter(n => n.date < d).length;
  return `<div class="cfg" style="margin:0 0 6px">
    <textarea id="tnText" placeholder="A thought, idea, decision or question from your think time" style="min-height:64px"></textarea>
    <div class="row" style="margin-top:6px"><span class="grow muted" style="font-size:12px">${nice(d)}</span>
      ${(S.thinkNotes || []).length ? '<button class="btn small" data-export="think">Export</button>' : ''}<button class="btn small accent" data-act="tnadd">Add note</button></div>
    ${notes.map(n => `<div class="list-item"><div class="grow"><div style="white-space:pre-wrap">${esc(n.text)}</div></div><button class="btn link small" data-nedit="t:${n.id}">edit</button><button class="btn link small" data-tndel="${n.id}">✕</button></div>`).join('')}
    ${earlier ? `<p class="muted" style="font-size:12px;margin-top:6px">${earlier} note${earlier > 1 ? 's' : ''} from earlier days: see History → Notes, lists &amp; readings, or use ◀ at the top.</p>` : ''}
    <p class="muted" style="font-size:12px;margin-top:4px">Private: think-time notes are never included in reports.</p></div>`;
}
/* ---------- edit any note; export lists as text files ---------- */
const NOTE_SETS = { p: 'prayers', b: 'bookNotes', t: 'thinkNotes' };
function editNote(ref) {
  const [k, id] = ref.split(':'), list = S[NOTE_SETS[k]] || [], n = list.find(x => x.id === id); if (!n) return;
  modal(`<h2>Edit ${k === 'p' ? 'prayer request' : k === 'b' ? 'book note' : 'think-time note'}</h2>
    <textarea id="neText" style="min-height:110px">${esc(n.text)}</textarea>
    ${k === 'b' ? `<label class="field">Page<input type="number" id="nePage" value="${esc(n.page || '')}"></label>` : ''}
    ${k === 'p' ? `<p><label class="switch"><input type="checkbox" id="neAns" ${n.answered ? 'checked' : ''}> Answered</label></p>` : ''}
    <div class="actions"><button class="btn" data-m="del" style="color:var(--no)">Delete</button><button class="btn primary" data-m="ok">Save</button></div>
    <button class="btn link small" data-m="x" style="margin-top:6px">Cancel</button>`);
  setTimeout(() => $('#neText')?.focus(), 50);
  $('#modal').onclick = e => {
    const b = e.target.closest('[data-m]'); if (!b) return;
    if (b.dataset.m === 'ok') {
      const v = $('#neText').value.trim(); if (!v) { toast('Note is empty'); return; }
      n.text = v; if (k === 'b') n.page = $('#nePage').value;
      if (k === 'p') n.answered = $('#neAns').checked ? (n.answered || todayISO()) : null;
      save(); toast('Saved');
    }
    if (b.dataset.m === 'del') { if (!confirm('Delete this?')) return; S[NOTE_SETS[k]] = list.filter(x => x.id !== id); save(); }
    closeModal(); render();
  };
}
function prayersText() {
  const all = S.prayers || [], open = all.filter(p => !p.answered), done = all.filter(p => p.answered);
  return 'Prayer list\n\nOPEN\n' + (open.map(p => `• ${p.text} (since ${p.added})`).join('\n') || '(none)') +
    '\n\nANSWERED\n' + (done.map(p => `• ${p.text} (added ${p.added}, answered ${p.answered})`).join('\n') || '(none)');
}
function thinkText() {
  const byDay = {}; (S.thinkNotes || []).forEach(n => (byDay[n.date] = byDay[n.date] || []).push(n.text));
  return 'Think-time notes\n\n' + Object.keys(byDay).sort().reverse().map(d => `${nice(d)}\n` + byDay[d].map(t => '• ' + t).join('\n')).join('\n\n');
}
function allBooksText() {
  const titles = [...new Set((S.bookNotes || []).map(n => n.book))];
  return titles.map(bookNotesText).join('\n\n' + '-'.repeat(30) + '\n\n') || 'No book notes yet.';
}
function exportText(name, text) {
  const file = new File([text], name, { type: 'text/plain' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title: name }).catch(() => {}); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click();
  toast('Exported ' + name);
}
function doExport(kind, book) {
  const day = todayISO();
  if (kind === 'prayers') return exportText(`Prayer list ${day}.txt`, prayersText());
  if (kind === 'think') return exportText(`Think-time notes ${day}.txt`, thinkText());
  if (kind === 'book') return exportText(`${book.replace(/[^\w ]/g, '')} notes.txt`, bookNotesText(book));
  if (kind === 'books') return exportText(`Book notes ${day}.txt`, allBooksText());
  if (kind === 'readings-csv') { const f = new File([readingsCSV()], `Readings ${day}.csv`, { type: 'text/csv' });
    if (navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f], title: f.name }).catch(() => {}); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); return toast('Exported ' + f.name); }
  if (kind === 'readings-txt') return exportText(`Readings summary ${day}.txt`, readingsText());
  if (kind === 'all') return exportText(`Iron Sharpens notes ${day}.txt`, [prayersText(), 'BOOK NOTES\n\n' + allBooksText(), thinkText()].join('\n\n' + '='.repeat(30) + '\n\n'));
}
/* ---------- recorded numbers (weight, blood pressure, water, ...) for a doctor or anyone else ---------- */
const measures = () => S.habits.filter(h => h.kind === 'number' || h.kind === 'bp');
function readings(days) {
  const sel = measures().filter(h => (view.numSel || defaultSel()).includes(h.id));
  const first = days ? addDays(todayISO(), -days + 1) : '0000';
  const dates = Object.keys(S.log).filter(d => d >= first && d <= todayISO() && sel.some(h => has(h, S.log[d][h.id]))).sort();
  return { sel, dates };
}
const has = (h, e) => e && (h.kind === 'bp' ? bpSet(e.v) && bpSet(e.v2) : e.v !== '' && e.v !== undefined && e.v !== null);
const val = (h, e) => (has(h, e) ? (h.kind === 'bp' ? `${e.v}/${e.v2}` : String(e.v)) : '');
function defaultSel() {
  const m = measures(), health = m.filter(h => h.id === 'weight' || h.kind === 'bp');
  return (health.length ? health : m).map(h => h.id);
}
function readingsCSV() {
  const { sel, dates } = readings(view.numRange ?? 90);
  const head = ['Date', ...sel.flatMap(h => h.kind === 'bp' ? [`${h.name} systolic (${h.unit || 'mmHg'})`, `${h.name} diastolic (${h.unit || 'mmHg'})`] : [`${h.name}${h.unit ? ` (${h.unit})` : ''}`])];
  const q = x => /[",\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x;
  const rows = dates.map(d => [d, ...sel.flatMap(h => { const e = S.log[d][h.id]; return h.kind === 'bp' ? [has(h, e) ? e.v : '', has(h, e) ? e.v2 : ''] : [val(h, e)]; })]);
  return [head, ...rows].map(r => r.map(x => q(String(x))).join(',')).join('\n');
}
function readingsText() {
  const { sel, dates } = readings(view.numRange ?? 90);
  if (!dates.length) return 'No readings recorded in this period.';
  const L = [`${S.profile.name || ''} – recorded readings`, `${nice(dates[0])} to ${nice(dates[dates.length - 1])} (${dates.length} days with readings)`, ''];
  for (const h of sel) {
    const xs = dates.map(d => S.log[d][h.id]).filter(e => has(h, e));
    if (!xs.length) continue;
    if (h.kind === 'bp') {
      const s = xs.map(e => Number(e.v)), di = xs.map(e => Number(e.v2)), avg = a => Math.round(a.reduce((x, y) => x + y, 0) / a.length);
      L.push(`${h.name} (${h.unit || 'mmHg'}): average ${avg(s)}/${avg(di)}, lowest ${Math.min(...s)}/${Math.min(...di)}, highest ${Math.max(...s)}/${Math.max(...di)}, ${xs.length} readings`);
    } else {
      const n = xs.map(e => Number(e.v)), avg = Math.round(n.reduce((x, y) => x + y, 0) / n.length * 10) / 10;
      L.push(`${h.name}${h.unit ? ` (${h.unit})` : ''}: first ${n[0]}, latest ${n[n.length - 1]}, average ${avg}, low ${Math.min(...n)}, high ${Math.max(...n)}, ${n.length} entries`);
    }
  }
  L.push('', ['Date', ...sel.map(h => h.name)].join(' | '));
  dates.forEach(d => L.push([nice(d), ...sel.map(h => val(h, S.log[d][h.id]) || '–')].join(' | ')));
  return L.join('\n');
}
function readingsHTML(one) {
  if (one) view.numSel = [one];
  const ms = measures(); if (!ms.length) return '';
  const cur = view.numSel || defaultSel(), rng = view.numRange ?? 90;
  const { sel, dates } = readings(rng);
  return `<div class="card"><h3 style="margin:2px 0">${one ? 'Readings' : 'Recorded numbers'}</h3>
    ${one ? '' : '<p class="muted" style="margin:0 0 6px">Choose what to include, for example weight and blood pressure for your doctor.</p>'}
    <div class="row wrap" style="gap:4px 12px;${one ? 'display:none' : ''}">${ms.map(h => `<label class="switch"><input type="checkbox" data-numsel="${h.id}" ${cur.includes(h.id) ? 'checked' : ''}> ${esc(h.name)}</label>`).join('')}</div>
    <div class="seg" style="margin-top:8px">${[[30, '30 days'], [90, '90 days'], [365, '1 year'], [0, 'All']].map(([n, l]) => `<button class="${rng === n ? 'on' : ''}" data-numrange="${n}">${l}</button>`).join('')}</div>
    ${dates.length ? `<div class="rtable"><table><tr><th>Date</th>${sel.map(h => `<th>${esc(h.name)}${h.unit ? `<br><span class="muted">${esc(h.unit)}</span>` : ''}</th>`).join('')}</tr>
      ${dates.slice().reverse().slice(0, view.numAll ? 9999 : 14).map(d => `<tr><td>${nice(d)}</td>${sel.map(h => `<td>${esc(val(h, S.log[d][h.id])) || '–'}</td>`).join('')}</tr>`).join('')}</table></div>
      ${dates.length > 14 && !view.numAll ? `<button class="btn link small" data-act="numall">Show all ${dates.length} days</button>` : ''}`
      : '<p class="muted">No readings in this period.</p>'}
    <div class="row wrap" style="margin-top:8px"><button class="btn small primary" data-export="readings-csv" ${dates.length ? '' : 'disabled'}>Export spreadsheet (CSV)</button>
      <button class="btn small" data-export="readings-txt" ${dates.length ? '' : 'disabled'}>Export summary (text)</button></div>
    <p class="muted" style="font-size:12px;margin-top:4px">The spreadsheet opens in Excel or Google Sheets. The summary includes averages, lows and highs.</p></div>`;
}
/* the lists that get a button on the History card */
function noteLists() {
  const L = [], hasH = re => S.habits.some(h => re.test(h.id) || re.test(h.name));
  if (hasH(/pray/i) || (S.prayers || []).length) L.push(['prayers', 'Prayer list']);
  if (S.habits.some(h => h.kind === 'book') || (S.bookNotes || []).length) L.push(['books', 'Book notes']);
  if (hasH(/think/i) || (S.thinkNotes || []).length) L.push(['think', 'Think-time notes']);
  measures().forEach(h => L.push(['m:' + h.id, h.name]));
  return L;
}
function notesPage() {
  const ed = id => `<button class="btn link small" data-nedit="${id}">edit</button>`;
  const P = S.prayers || [], B = S.bookNotes || [], T = S.thinkNotes || [];
  const only = view.notesOnly || 'all', show = k => only === 'all' || only === k;
  const label = (noteLists().find(x => x[0] === only) || [, ''])[1];
  let h = only === 'all' ? `<div class="card"><div class="row"><h2 class="grow">Notes, lists &amp; readings</h2><button class="btn small" data-act="notesback">Done</button></div>
    <p class="muted" style="margin:0">Everything you've written, all in one place. Tap edit to correct anything.</p>
    <button class="btn primary big" style="margin-top:8px" data-export="all">Export everything</button></div>`
    : `<div class="card"><div class="row"><h2 class="grow">${esc(label)}</h2><button class="btn small" data-act="notesback">Done</button></div>
    <button class="btn link small" data-notes="all">Show all lists</button></div>`;
  if (show('prayers')) h += `<div class="card"><div class="row"><h3 class="grow" style="margin:2px 0">Prayer requests (${P.length})</h3>${P.length ? '<button class="btn small" data-export="prayers">Export</button>' : ''}</div>` +
    (P.slice().reverse().map(p => `<div class="list-item"><div class="grow">${p.answered ? '✓ ' : ''}${esc(p.text)}<div class="muted" style="font-size:12px">added ${nice(p.added)}${p.answered ? ' · answered ' + nice(p.answered) : ''}</div></div>${ed('p:' + p.id)}</div>`).join('') || '<p class="muted">None yet.</p>') + `</div>`;
  const titles = [...new Set(B.map(n => n.book))];
  if (show('books')) h += `<div class="card"><div class="row"><h3 class="grow" style="margin:2px 0">Book notes (${B.length})</h3>${B.length ? '<button class="btn small" data-export="books">Export</button>' : ''}</div>` +
    (titles.map(t => `<div class="fgroup">${esc(t)}</div>` + B.filter(n => n.book === t).map(n => `<div class="list-item"><div class="grow"><div style="white-space:pre-wrap">${esc(n.text)}</div><div class="muted" style="font-size:12px">${n.page ? 'p. ' + esc(n.page) + ' · ' : ''}${nice(n.date)}</div></div>${ed('b:' + n.id)}</div>`).join('')).join('') || '<p class="muted">None yet.</p>') + `</div>`;
  if (only === 'all' || only.startsWith('m:')) h += readingsHTML(only.startsWith('m:') ? only.slice(2) : null);
  const days = [...new Set(T.map(n => n.date))].sort().reverse();
  if (show('think')) h += `<div class="card"><div class="row"><h3 class="grow" style="margin:2px 0">Think-time notes (${T.length})</h3>${T.length ? '<button class="btn small" data-export="think">Export</button>' : ''}</div>` +
    (days.map(d => `<div class="fgroup">${nice(d)}</div>` + T.filter(n => n.date === d).map(n => `<div class="list-item"><div class="grow" style="white-space:pre-wrap">${esc(n.text)}</div>${ed('t:' + n.id)}</div>`).join('')).join('') || '<p class="muted">None yet.</p>') + `</div>`;
  return h;
}
function bookNotesText(title) {
  return `${title}: my notes\n\n` + (S.bookNotes || []).filter(n => n.book === title).map(n => `${n.page ? 'p. ' + n.page + ': ' : ''}${n.text}`).join('\n\n');
}

/* ---------- add to calendar (Google Calendar link, or an .ics file for other calendars) ---------- */
const BYDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
function calDays(hs) { return [...new Set(hs.flatMap(h => (isWeekly(h) ? [h.dueDay ?? 6] : planDays(h))))].sort(); }
function calEvent(ref) {
  const d = view.date || todayISO();
  if (ref.startsWith('b:')) {
    const b = S.blocks.find(x => x.id === ref.slice(2)), hs = S.habits.filter(h => h.block === b.id);
    const mins = Math.max(15, hs.reduce((a, h) => a + (minutesFor(h, d) || 0), 0));
    let t = 0; const lines = hs.map(h => { const m = minutesFor(h, d); const line = `${fmtTime(addMin(b.start, t))} ${h.name}${m ? ` (${fmtMin(m)})` : ''}`; t += m; return line; });
    return { title: b.name, start: b.start, mins, details: lines.join('\n'), days: calDays(hs) };
  }
  const h = S.habits.find(x => x.id === ref.slice(2)), b = blockOf(h);
  let start = h.time || '07:00';
  if (b) { let t = 0; for (const x of S.habits.filter(y => y.block === b.id)) { if (x.id === h.id) break; t += minutesFor(x, d) || 0; } start = addMin(b.start, t); }
  let details = '';
  if (h.kind === 'exercise') { const w = workoutFor(d); if (w) details = `${w.name}: ${w.desc || ''}`; }
  if (h.kind === 'book') { const bk = bookAt(h, d); if (bk) details = `${tgt(h, d)} pages of ${bk.title}`; }
  return { title: h.kind === 'book' ? `Read: ${bookAt(h, d)?.title || h.name}` : h.name, start, mins: Math.max(10, minutesFor(h, d) || 15), details, days: calDays([h]), fixed: !!b };
}
function addMin(t, m) { const [H, M] = t.split(':').map(Number), x = H * 60 + M + m; return `${String(Math.floor(x / 60) % 24).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; }
const stamp = (d, t) => d.replace(/-/g, '') + 'T' + t.replace(':', '') + '00';
function calModal(ref) {
  const ev = calEvent(ref);
  modal(`<h2>Add to calendar</h2><p><b>${esc(ev.title)}</b></p>
    <div class="row"><label class="field grow">Start date<input type="date" id="cDate" value="${view.date || todayISO()}"></label>
    <label class="field" style="width:130px">Time<input type="time" id="cTime" value="${ev.start}"></label></div>
    <p class="muted">${fmtMin(ev.mins)}${ev.details ? '<br>' + esc(ev.details).replace(/\n/g, '<br>') : ''}</p>
    <p><label class="switch"><input type="checkbox" id="cRepeat" checked> Repeat every ${ev.days.length === 7 ? 'day' : ev.days.map(x => DAYS[x]).join(', ')}</label></p>
    <div class="actions"><button class="btn" data-m="ics">Other calendar (.ics)</button><button class="btn primary" data-m="google">Google Calendar</button></div>
    <button class="btn link small" data-m="x" style="margin-top:6px">Cancel</button>`);
  $('#modal').onclick = e => {
    const m = e.target.closest('[data-m]'); if (!m) return;
    if (m.dataset.m === 'x') return closeModal();
    const d = $('#cDate').value || todayISO(), t = $('#cTime').value || ev.start, rep = $('#cRepeat').checked;
    if (ref.startsWith('h:') && !ev.fixed) { const h = S.habits.find(x => x.id === ref.slice(2)); h.time = t; save(); }
    const rule = rep ? `RRULE:FREQ=WEEKLY;BYDAY=${ev.days.map(x => BYDAY[x]).join(',')}` : '';
    let endD = d, endT = addMin(t, ev.mins); if (endT < t) endD = addDays(d, 1);
    const s0 = stamp(d, t), s1 = stamp(endD, endT), desc = (ev.details ? ev.details + '\n\n' : '') + 'From Iron Sharpens';
    if (m.dataset.m === 'google') {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      window.open(`https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(ev.title)}&dates=${s0}/${s1}&ctz=${encodeURIComponent(tz)}&details=${encodeURIComponent(desc)}${rule ? '&recur=' + encodeURIComponent(rule) : ''}`, '_blank');
    } else {
      const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Iron Sharpens//EN', 'BEGIN:VEVENT', `UID:${uid()}@ironsharpens`, `DTSTAMP:${stamp(todayISO(), '00:00')}`,
        `DTSTART:${s0}`, `DTEND:${s1}`, `SUMMARY:${ev.title.replace(/[,;]/g, ' ')}`, `DESCRIPTION:${desc.replace(/\n/g, '\\n').replace(/[,;]/g, ' ')}`, ...(rule ? [rule] : []), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = `${ev.title.replace(/[^\w -]/g, '')}.ics`; a.click();
    }
    closeModal();
  };
}

/* ---------- report ---------- */
function reportText(d) {
  const e = S.log[d] || {};
  const head = [`Iron Sharpens: ${S.profile.name || 'Daily report'} – ${nice(d)}`];
  const miss = [], done = [];
  for (const h of S.habits) {
    if (!h.share) continue;
    const on = scheduled(h, d) || (isWeekly(h) && e[h.id]);
    if (!on) continue;
    const x = e[h.id], m = met(h, x, d);
    const mark = m === true ? '✅' : m === false ? '❌' : '⬜';
    const isMiss = m !== true && scheduled(h, d);
    let txt = `${mark} ${h.name}`;
    if (isBP(h) && x && bpSet(x.v) && bpSet(x.v2)) txt += `: ${x.v}/${x.v2} ${h.unit || 'mmHg'}${bpSet(h.target) ? ` (goal ≤${h.target}/${h.target2 || '–'})` : ''}`;
    if (h.kind === 'book') { const b = bookAt(h, d); txt = `${mark} ${b.title}: ${x && x.v !== '' ? x.v : 0} pages (goal ${tgt(h, d)}) – ${pagesBefore(h, d) + (Number(x?.v) || 0)}/${b.pages}, finish by ${nice(b.due)}`; }
    else if (isNum(h) && glideOn(h) && x && x.v !== '') txt += `: ${x.v}${h.unit ? ' ' + h.unit : ''} (today's target ${tgt(h, d)}, goal ${h.target} by ${nice(h.goalDate)})`;
    else if (isNum(h) && h.track && x && x.v !== '') txt += `: ${x.v}${h.unit ? ' ' + h.unit : ''}${hasTgt(h, d) ? ` (target ${h.target}, ${toGo(h, Number(x.v))})` : ''}`;
    else if (isNum(h) && x && x.v !== '') txt += `: ${x.v}${h.unit ? ' ' + h.unit : ''}${hasTgt(h, d) ? ` (goal ${h.cmp === 'ge' ? '≥' : '≤'}${h.target})` : ''}`;
    if (h.kind === 'exercise') { const w = workoutFor(d); if (w) txt += ` (${w.name})`; }
    if (m === null && isMiss) txt += ': not done';
    if (x?.note) txt += `\n   "${x.note}"`;
    (isMiss ? miss : done).push(txt);
  }
  const sc = dayScore(d);
  const tm = dayTime(d);
  const out = [...head, `Score: ${sc.done}/${sc.total}${tm.total ? ` · planned time ${fmtMin(tm.total)}` : ''}`];
  const fLine = FIVE_F.map(([k, n]) => {
    let t = 0, ok = 0;
    for (const h of S.habits) if (h.share && fOf(h) === k && scheduled(h, d)) { t++; if (met(h, e[h.id], d) === true) ok++; }
    return t ? `${n} ${ok}/${t}` : null;
  }).filter(Boolean).join(' · ');
  if (fLine) out.push(fLine);
  if (miss.length) out.push('', `⚠️ MISSED (${miss.length}):`, ...miss);
  if (done.length) out.push('', `💪 DONE: ${done.length} goal${done.length > 1 ? 's' : ''}`);
  return out.join('\n');
}
/* Monthly overview for the Growth Ring facilitator (shared items only; private notes are not included) */
function monthDays(ym) {
  const [y, m] = ym.split('-').map(Number), out = [], t = todayISO();
  for (let d = new Date(y, m - 1, 1); d.getMonth() === m - 1; d.setDate(d.getDate() + 1)) { const x = iso(d); if (x <= t && (!S.startDate || x >= S.startDate)) out.push(x); }
  return out;
}
const monthName = ym => { const [y, m] = ym.split('-').map(Number); return new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }); };
function monthReport(ym) {
  const days = monthDays(ym), L = [`Iron Sharpens monthly overview: ${S.profile.name || ''} – ${monthName(ym)}`];
  if (!days.length) return L.concat('', 'No days tracked this month yet.').join('\n');
  let saved = 0, inc = 0, sent = 0, tDone = 0, tAll = 0, mins = 0;
  for (const d of days) {
    if (S.log[d]) saved++; else if (incomplete(d)) inc++;
    if (S.sent[d]) sent++;
    const sc = dayScore(d); tDone += sc.done; tAll += sc.total;
    mins += S.habits.filter(h => scheduled(h, d) && met(h, S.log[d]?.[h.id], d) === true).reduce((a, h) => a + minutesFor(h, d), 0);
  }
  const pct = (a, b) => (b ? Math.round(a / b * 100) + '%' : '–');
  L.push(`Overall: ${pct(tDone, tAll)} of goals met (${tDone}/${tAll})`);
  L.push(`Days saved: ${saved}/${days.length}${inc ? ` · incomplete: ${inc}` : ''} · reports sent: ${sent}`);
  if (mins) L.push(`Time invested: ${fmtMin(mins)}`);
  for (const [fk, fn] of FIVE_F) {
    const hs = S.habits.filter(h => h.share && fOf(h) === fk);
    if (!hs.length) continue;
    let fa = 0, fm = 0; const rows = [];
    for (const h of hs) {
      let a = 0, ok = 0;
      for (const d of days) if (scheduled(h, d) || (isWeekly(h) && S.log[d]?.[h.id])) { a++; if (met(h, S.log[d]?.[h.id], d) === true) ok++; }
      fa += a; fm += ok;
      let extra = '';
      if (h.kind === 'book') {
        const read = days.reduce((n, d) => n + (Number(S.log[d]?.[h.id]?.v) || 0), 0);
        const inMonth = books(h).filter(b => b.start <= days[days.length - 1] && (!b.end || b.end >= days[0]));
        extra = ` · ${read} pages this month · ` + inMonth.map(b => {
          const last = b.end && b.end < days[days.length - 1] ? b.end : days[days.length - 1];
          const done = pagesBefore(h, addDays(last, 1)) >= Number(b.pages);
          return `${b.title} (${done ? 'finished' : `${pagesBefore(h, addDays(last, 1))}/${b.pages}`})`;
        }).join(', ');
      } else if (h.id === 'weight' || (isNum(h) && h.unit === 'lb')) {
        const v = days.map(d => S.log[d]?.[h.id]?.v).filter(x => x !== undefined && x !== '');
        if (v.length) extra = ` · ${v[0]} → ${v[v.length - 1]} ${h.unit || ''}`;
      } else if (h.kind === 'moral') {
        const n = days.filter(d => S.log[d]?.[h.id]?.v === false).length;
        if (n) extra = ` · ${n} setback${n > 1 ? 's' : ''} reported`;
      }
      rows.push(`  ${ok === a && a ? '✅' : ok / (a || 1) >= .7 ? '🟢' : '🔸'} ${h.name}: ${ok}/${a}${extra}`);
    }
    L.push('', `${fn.toUpperCase()} – ${pct(fm, fa)}`, ...rows);
  }
  return L.join('\n');
}
function emailMonthly(ym) {
  const f = S.facilitator || {};
  if (!f.email) { toast('Add your facilitator\'s email in Settings'); return; }
  const subject = `Iron Sharpens monthly overview – ${S.profile.name || ''} – ${monthName(ym)}`;
  location.href = `mailto:${encodeURIComponent(f.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(monthReport(ym))}`;
}

function smsLink(text) {
  const nums = S.partners.map(p => String(p.phone).replace(/[^\d+]/g, '')).filter(Boolean);
  const sep = /iPhone|iPad|iPod/.test(navigator.userAgent) ? '&' : '?';
  return `sms:${nums.join(',')}${sep}body=${encodeURIComponent(text)}`;
}
/* Partner report frequency: daily, weekly (on a chosen day) or monthly (last day of the month) */
const freq = () => S.reportFreq || 'daily';
function isReportDay(d) {
  if (freq() === 'weekly') return parse(d).getDay() === (S.reportDay ?? 6);
  if (freq() === 'monthly') return d === endOfMonth(d);
  return true;
}
const freqWord = () => ({ daily: '', weekly: ' week', monthly: ' month' }[freq()]);
/* Last period end on or before d (its report day), and whether that report is still unsent */
function lastPeriodEnd(d) {
  if (freq() === 'weekly') { let x = d; while (parse(x).getDay() !== (S.reportDay ?? 6)) x = addDays(x, -1); return x; }
  if (freq() === 'monthly') return d === endOfMonth(d) ? d : addDays(d.slice(0, 8) + '01', -1);
  return d;
}
function pendingEnd(d) {                               // a past week/month whose report was never sent
  if (freq() === 'daily' || isReportDay(d) || !S.partners.length) return null;
  const e = lastPeriodEnd(d);
  if (S.startDate && e < S.startDate) return null;
  return (S.sentPeriod || {})[e] || S.sent[e] ? null : e;
}
function periodReport(d, days, label) {
  days = days.filter(x => !S.startDate || x >= S.startDate);
  const L = [`Iron Sharpens: ${S.profile.name || ''} – ${label}`];
  let all = 0, ok = 0; const miss = [], notes = [];
  for (const h of S.habits) {
    if (!h.share) continue;
    let a = 0, m = 0;
    for (const x of days) if (scheduled(h, x) || (isWeekly(h) && S.log[x]?.[h.id])) { a++; if (met(h, S.log[x]?.[h.id], x) === true) m++; }
    all += a; ok += m;
    if (a && m < a) miss.push(`${m === 0 ? '❌' : '🔸'} ${h.name}: ${m}/${a}`);
    for (const x of days) { const n = S.log[x]?.[h.id]?.note; if (n) notes.push(`   ${nice(x)}: "${n}"`); }
  }
  L.push(`Score: ${ok}/${all}${all ? ` (${Math.round(ok / all * 100)}%)` : ''} · days saved ${days.filter(x => S.log[x]).length}/${days.length}`);
  const fLine = FIVE_F.map(([k, n]) => {
    let t = 0, g = 0;
    for (const h of S.habits) if (h.share && fOf(h) === k) for (const x of days) if (scheduled(h, x)) { t++; if (met(h, S.log[x]?.[h.id], x) === true) g++; }
    return t ? `${n} ${Math.round(g / t * 100)}%` : null;
  }).filter(Boolean).join(' · ');
  if (fLine) L.push(fLine);
  if (miss.length) L.push('', `⚠️ MISSED:`, ...miss);
  if (notes.length) L.push('', 'Notes:', ...notes);
  L.push('', `💪 DONE: ${ok} goal${ok === 1 ? '' : 's'}`);
  return L.join('\n');
}
const reportEnd = d => (freq() !== 'daily' && !isReportDay(d) && d === todayISO() && pendingEnd(d)) || d;
function reportFor(d) {
  if (freq() === 'weekly') {
    const days = []; for (let i = 6; i >= 0; i--) days.push(addDays(d, -i));
    return periodReport(d, days, `week of ${nice(days[0])} – ${nice(d)}`);
  }
  if (freq() === 'monthly') {
    const days = monthDays(d.slice(0, 7)).filter(x => x <= d);
    return periodReport(d, days, monthName(d.slice(0, 7)));
  }
  return reportText(d);
}
function sendReport(d) {
  if (!S.partners.length) { toast('Add a partner in Settings first'); return; }
  if (!isReportDay(d) && freq() !== 'daily') d = pendingEnd(d) || d;   // late: send the period that just ended
  S.sent[d] = true; (S.sentPeriod = S.sentPeriod || {})[d] = true; save();
  location.href = smsLink(reportFor(d));
  setTimeout(render, 500);
}
function shareReport(d) {
  const text = reportFor(reportEnd(d));
  if (navigator.share) navigator.share({ text }).catch(() => {});
  else navigator.clipboard?.writeText(text).then(() => toast('Report copied'));
}

/* ---------- Today ---------- */
function getDraft() {
  if (!view.draft) view.draft = JSON.parse(JSON.stringify(S.log[view.date] || {}));
  return view.draft;
}
function setDate(d) {
  if (view.dirty && !confirm('You have unsaved changes. Leave without saving?')) return;
  view.date = d; view.draft = null; view.dirty = false; render();
}

function renderToday() {
  if (view.sorting && S.groupBy === 'block' && (S.blocks || []).length) return sortHTML();
  const d = view.date, t = todayISO(), draft = getDraft();
  const sc = dayScore(d, draft);
  const ed = editable(d), tm = dayTime(d, draft), fin = S.final && S.final[d];
  const status = S.sent[d] ? '<span class="chip ok">Sent</span>' : fin ? '<span class="chip ok">Day saved</span>'
    : S.partners.length && d === t && isReportDay(d) ? `<span class="chip warn">${freq() === 'daily' ? 'Not sent' : 'Report due'}</span>`
    : d === t && pendingEnd(d) ? '<span class="chip warn">Report overdue</span>' : '';
  const useBlocks = S.groupBy === 'block' && (S.blocks || []).length;
  let html = `<div class="card top-sum"><div class="datebar">
      <button class="btn" data-act="prev" aria-label="Previous day">◀</button>
      <div class="d">${d === t ? 'Today' : d > t ? 'Tomorrow' : nice(d)}${d >= t ? ` <span class="muted">${nice(d)}</span>` : ''}
        <div class="sumline"><b>${sc.done}/${sc.total}</b> goals${tm.total ? ` · ${fmtMin(tm.total)}${tm.left && tm.left < tm.total ? ` (${fmtMin(tm.left)} left)` : ''}` : ''} ${status}</div></div>
      <button class="btn" data-act="next" ${d > t ? 'disabled' : ''} aria-label="Next day">▶</button></div></div>`;

  if (incomplete(d)) html += `<div class="banner bad">No record was saved for this day. Marked incomplete.</div>`;
  else if (d > t) html += `<div class="banner ok">Preview of tomorrow: your plan, workout and times. Check items off when the day comes.</div>`;
  else if (!ed) html += `<div class="banner">Locked: days older than ${EDIT_DAYS} days can't be changed.</div>`;
  else if (!S.log[d] && d !== t) html += `<div class="banner">Not saved yet. You have until ${nice(addDays(d, EDIT_DAYS))} to save this day.</div>`;
  if (installEvt && !isInstalled() && !S.hideInstall && d === t) html += `<div class="banner ok row"><span class="grow">Install Iron Sharpens as an app on this device?</span>
      <button class="btn small primary" data-install="1">Install</button><button class="btn small" data-act="hideinstall">Not now</button></div>`;
  html += `<div class="card list">`;
  const mus = (S.makeups || []).filter(m => m.to === d && S.habits.some(h => h.id === m.h));
  if (mus.length) {
    html += `<div class="fhead"><span>Make-ups</span><span class="muted">${mus.filter(m => m.done).length}/${mus.length}</span></div>`;
    for (const m of mus) {
      const h = S.habits.find(x => x.id === m.h);
      html += `<div class="habit" style="border-top:0"><div class="grow"><div class="name">${esc(h.name)}</div><div class="sub">Making up ${nice(m.from)}${Number(h.minutes) ? ' · ' + fmtMin(Number(h.minutes)) : ''}</div></div>
        <div class="yn"><button class="y ${m.done ? 'on' : ''}" data-mu="${m.id}" data-v="1" ${ed ? '' : 'disabled'}>Done</button><button class="n" data-mudel="${m.id}" title="Remove make-up" ${ed ? '' : 'disabled'}>✕</button></div></div>`;
    }
  }
  if (!S.habits.length) html += `<p class="muted">No habits yet. Add some in Settings.</p>`;
  if ((S.blocks || []).length && S.habits.length) html += `<div class="seg"><button class="${useBlocks ? '' : 'on'}" data-group="f">Five F's</button><button class="${useBlocks ? 'on' : ''}" data-group="block">Time blocks</button></div>`;
  if (useBlocks) html += `<div class="row" style="justify-content:flex-end;margin-top:6px"><button class="btn small reorder" data-act="sortstart">⇅ Reorder / move items</button></div>`;
  const loose = useBlocks ? looseIds() : new Set();
  const keyOf = h => (useBlocks ? blockOf(h)?.id || (loose.has(h.id) ? 'l:' + h.id : '_any') : fOf(h));
  const ordered = useBlocks ? [...timeline().flatMap(t => t.startsWith('b:') ? S.habits.filter(h => 'b:' + h.block === t) : S.habits.filter(h => 'h:' + h.id === t)),
    ...S.habits.filter(h => !blockOf(h) && !loose.has(h.id))] : byF(S.habits);
  let curF = null;
  for (const h of ordered) {
    if (keyOf(h) !== curF) {
      curF = keyOf(h);
      const g = S.habits.filter(x => keyOf(x) === curF && scheduled(x, d));
      const ok = g.filter(x => met(x, draft[x.id], d) === true).length;
      if (useBlocks) {
        const b = S.blocks.find(x => x.id === curF), mins = g.reduce((a, x) => a + minutesFor(x, d), 0);
        if (curF.startsWith('l:')) { html += `<div class="fhead loose"><span class="muted">${h.time ? fmtTime(h.time) : 'On its own'}</span><span class="muted">${g.length ? `${g.filter(x => met(x, draft[x.id], d) === true).length}/${g.length}` : ''}</span></div>`; }
        else html += `<div class="fhead"><span>${b ? `${esc(b.name)} <span class="muted">${fmtTime(b.start)}${mins ? ' · ' + fmtMin(mins) : ''}</span>` : 'Anytime'}</span>
          <span class="muted">${g.length ? `${ok}/${g.length}` : ''}${b ? ` <button class="btn link small" data-cal="b:${b.id}" title="Add to calendar">📅</button>` : ''}</span></div>`;
      } else html += `<div class="fhead"><span>${FIVE_F.find(f => f[0] === curF)[1]}</span><span class="muted">${g.length ? `${ok}/${g.length}` : ''}</span></div>`;
    }
    const on = scheduled(h, d), e = draft[h.id] || {};
    let sub = '';
    if (h.kind === 'exercise') {
      if (!on) sub = 'Rest day';
      else { const w = workoutFor(d); if (w) sub = `<b>${esc(w.name)}</b>${w.desc ? ' – ' + esc(w.desc) : ''}`; }
    }
    if (isWeekly(h)) {
      const dd = doneThisWeek(h, d, true);
      sub = dd ? `Done this week (${DAYS[parse(dd).getDay()]})` : `Due ${DAYS[h.dueDay ?? 6]}`;
    }
    if (h.kind === 'book') {
      const b = bookAt(h, d), read = pagesBefore(h, d);
      if (!b) sub = 'No book yet';
      else if (bookDone(h, d)) sub = `Finished "${esc(b.title)}"` + (d === t && !b.end ? ` <button class="btn small accent" data-newbook="${h.id}">Start next book</button>` : '');
      else sub = `${read + (Number(e.v) || 0)}/${b.pages} pages read · <b>${tgt(h, d)} pages</b> today · finish by ${nice(b.due)}${d > b.due ? ' (overdue)' : ''}`;
    } else if (isBP(h)) {
      sub = `Systolic / diastolic${bpSet(h.target) || bpSet(h.target2) ? ` · goal at or under ${esc(h.target || '–')}/${esc(h.target2 || '–')}` : ''} ${esc(h.unit || 'mmHg')}`;
    } else if (isNum(h) && glideOn(h)) {
      sub = `Today's target <b>${tgt(h, d)} ${esc(h.unit || '')}</b> · goal ${esc(h.target)} by ${nice(h.goalDate)}`;
    } else if (isNum(h) && h.track) {
      const cur = e.v !== undefined && e.v !== '' ? Number(e.v) : lastValue(h, d);
      sub = hasTgt(h, d) ? `Target ${esc(h.target)} ${esc(h.unit || '')}${cur != null ? ' · ' + toGo(h, cur) : ''}` : 'Enter today\'s number';
    } else if (isNum(h) && hasTgt(h, d)) sub = `Goal ${h.cmp === 'ge' ? 'at least' : 'at or under'} ${esc(h.target)} ${esc(h.unit || '')}`;
    if (on && h.sched === 'perweek') sub = (sub ? sub + ' · ' : '') + `${h.perWeek}×/week`;
    if (on) { const mm = minutesFor(h, d); if (mm) sub = (sub ? sub + ' · ' : '') + fmtMin(mm); }
    const growing = d === t && isNum(h) && h.cmp === 'ge' && !h.track && !(S.final && S.final[d]);          // still counting up today: don't flag yet
    let ctl;
    if (isBP(h)) {
      const m = met(h, e, d), last = lastBP(h, d).split('/');
      const bc = boxClass(m, false);
      ctl = `<div class="num bp"><input type="number" inputmode="numeric" class="${bpSet(e.v) ? bc || 'part' : ''}" data-bps="${h.id}" value="${esc(e.v ?? '')}" placeholder="${esc(last[0] || 'Sys')}" aria-label="Systolic">
             <span class="slash">/</span><input type="number" inputmode="numeric" class="${bpSet(e.v2) ? bc || 'part' : ''}" data-bpd="${h.id}" value="${esc(e.v2 ?? '')}" placeholder="${esc(last[1] || 'Dia')}" aria-label="Diastolic">
             <span class="met ${m === true ? 'y' : m === false ? 'n' : ''}">${m === true ? '✓' : m === false ? '✗' : ''}</span></div>`;
    } else if (isNum(h)) {
      const m = met(h, e, d);
      ctl = `<div class="num">${isCounter(h) && ed ? `<button class="btn small plus" data-plus="${h.id}">+1</button>` : ''}<input type="number" inputmode="decimal" step="any" class="${boxClass(m, growing)}" data-num="${h.id}" value="${esc(e.v ?? '')}" placeholder="${esc(fillValue(h, d) ?? '')}">
             <span class="met ${m === true ? 'y' : m === false && !growing ? 'n' : ''}">${m === true ? '✓' : m === false && !growing ? '✗' : ''}</span></div>`;
    } else {
      ctl = `<div class="yn"><button class="y ${e.v === true ? 'on' : ''}" data-yn="${h.id}" data-v="1">Yes</button>
             <button class="n ${e.v === false ? 'on' : ''}" data-yn="${h.id}" data-v="0">No</button></div>`;
    }
    const miss = !growing && missed(h, d, draft);
    const note = e.note ? `<div class="note">"${esc(e.note)}" <button class="btn link small" data-note="${h.id}">edit</button></div>` : '';
    const isPrayer = h.id === 'prayer' || /pray/i.test(h.name);
    const isThink = h.id === 'think' || /think/i.test(h.name);
    const tn = isThink ? (S.thinkNotes || []).filter(x => x.date === d).length : 0;
    const open = (S.prayers || []).filter(p => !p.answered).length;
    html += `<div class="habit ${on || isWeekly(h) ? '' : 'off'} ${miss ? 'miss' : ''}" style="border-top:0"><div class="grow"><div class="name">${esc(h.kind === 'book' ? (bookAt(h, d)?.title || h.name) : h.name)}${h.share ? '' : ' <span class="tag">private</span>'}
             ${blockOf(h) ? '' : `<button class="btn link small cal" data-cal="h:${h.id}" title="Add to calendar">📅</button>`}</div>
             ${sub ? `<div class="sub">${sub}</div>` : ''}${note}
             ${h.kind === 'book' && bookAt(h, d) ? (() => { const n = (S.bookNotes || []).filter(x => x.book === bookAt(h, d).title).length;
               return `<button class="btn link small" data-act="booktoggle">${S.bookOpen ? '▾ Hide' : '▸ Show'} book notes${n ? ` (${n})` : ''}</button>`; })() : ''}
             ${hasPics(h, d) ? `<button class="btn link small" data-act="movestoggle">${view.movesOpen ? '▾ Hide' : '▸ Show'} how-to pictures</button>` : ''}
             ${isThink ? `<button class="btn link small" data-act="thinktoggle">${S.thinkOpen ? '▾ Hide' : '▸ Show'} think-time notes${tn ? ` (${tn})` : ''}</button>` : ''}
             ${isPrayer ? `<button class="btn link small" data-act="prayertoggle">${S.prayerOpen ? '▾ Hide' : '▸ Show'} prayer list${open ? ` (${open})` : ''}</button>` : ''}</div>${ctl}</div>`;
    if (view.movesOpen && hasPics(h, d) && typeof Exercises !== 'undefined') html += Exercises.html(workoutFor(d).name);
    if (isPrayer && S.prayerOpen) html += prayerListHTML();
    if (h.kind === 'book' && S.bookOpen && bookAt(h, d)) html += bookNotesHTML(bookAt(h, d));
    if (isThink && S.thinkOpen) html += thinkNotesHTML(d);
  }
  html += `</div>`;
  // small links under the list
  html += `<div class="row wrap minilinks">${!isReportDay(d) && S.partners.length && !(d === t && pendingEnd(d)) ? `<span class="muted" style="font-size:12px;padding:4px 0">${freq() === 'weekly' ? `Report goes ${DAYS[S.reportDay ?? 6]}` : 'Report goes at month end'}</span><button class="btn link small" data-act="send">Send now</button>` : ''}
    ${S.log[d] ? '<button class="btn link small" data-act="preview">Preview report</button><button class="btn link small" data-act="share">Share / copy</button>' : ''}
    ${S.routine.on && exerciseHabit() && d >= weekStart(t) ? '<button class="btn link small" data-act="reshuffle">Reshuffle workouts</button>' : ''}
    <button class="btn link small" data-act="savehelp">How saving works</button></div>`;
  // sticky action bar (always reachable with your thumb)
  const rday = isReportDay(d), pend = d === t && pendingEnd(d);
  if (ed) html += `<div class="actionbar ${rday || pend ? '' : 'two'}"><button class="btn accent" data-act="allyes">✓ All goals</button>
      <button class="btn ${rday || pend ? '' : 'primary'}" data-act="save">${fin ? 'Saved ✓' : 'End of day'}</button>
      ${rday ? `<button class="btn primary" data-act="savesend">Save &amp; Send${freqWord()}</button>`
        : pend ? `<button class="btn primary" data-act="send">Send last${freqWord()}</button>` : ''}</div>`;
  return html;
}

function setEntry(id, patch) {
  const dr = getDraft();
  dr[id] = Object.assign({}, dr[id], patch);
  persistDay();                                  // auto-save as you go
}
function persistDay() {
  if (!editable(view.date)) return;
  const dr = getDraft(), clean = {};
  for (const [k, e] of Object.entries(dr)) {
    if (!S.habits.some(h => h.id === k)) continue;
    if ((e.v === undefined || e.v === '' || e.v === null) && !bpSet(e.v2) && !e.note) continue;
    clean[k] = e;
  }
  if (Object.keys(clean).length) S.log[view.date] = clean; else delete S.log[view.date];
  save(); view.dirty = false;
}
function askNote(h, then) {
  const cur = getDraft()[h.id]?.note || '';
  modal(`<h2>${esc(h.name)}</h2><p class="muted">Describe what happened. This note goes to your accountability partners.</p>
    <textarea id="noteTxt" placeholder="What happened?">${esc(cur)}</textarea>
    <div class="actions"><button class="btn" data-m="cancel">Cancel</button><button class="btn primary" data-m="ok">Save note</button></div>`);
  setTimeout(() => $('#noteTxt')?.focus(), 50);
  $('#modal').onclick = ev => {
    const b = ev.target.closest('[data-m]'); if (!b) return;
    if (b.dataset.m === 'ok') { setEntry(h.id, { note: $('#noteTxt').value.trim() }); then && then(); }
    closeModal(); render();
  };
}

function allYes() {
  const d = view.date;
  for (const h of S.habits) {
    if (!scheduled(h, d) || isBP(h)) continue;                 // a blood pressure reading must be measured, never filled in
    if (isNum(h)) {
      const cur = getDraft()[h.id]?.v;
      const fv = fillValue(h, d);
      if ((cur === undefined || cur === '') && fv != null) setEntry(h.id, { v: fv });
    } else setEntry(h.id, { v: true, note: '' });
  }
  render();
}

function saveDay(andSend) {
  if (!editable(view.date)) { toast('This day is locked'); return; }
  persistDay(); view.draft = null;
  (S.final = S.final || {})[view.date] = true; save();                     // final record for the day
  if (andSend) { render(); return sendReport(view.date); }
  toast('Day saved'); render();
}

/* ---------- History ---------- */
function renderHistory() {
  const t = todayISO();
  const days = Object.keys(S.log).sort().reverse();
  let first = days[days.length - 1] || t;
  if (S.startDate && S.startDate < first) first = S.startDate;
  const months = []; for (let i = 0; i < 6; i++) { const x = new Date(); x.setDate(1); x.setMonth(x.getMonth() - i); months.push(iso(x).slice(0, 7)); }
  view.month = view.month || (new Date().getDate() <= 7 ? months[1] : months[0]);
  const fac = S.facilitator || {};
  const nN = (S.prayers || []).length + (S.bookNotes || []).length + (S.thinkNotes || []).length;
  let html = `<div class="card"><h2>Notes, lists &amp; readings</h2><p class="muted" style="margin:0 0 6px">View, edit and export${nN ? ` (${nN} notes)` : ''}.</p>
    <div class="row wrap" style="gap:6px">${noteLists().map(([k, l]) => `<button class="btn small accent" data-notes="${esc(k)}">${esc(l)}</button>`).join('')}
    <button class="btn small accent" data-notes="all">Open all</button></div></div>
    <div class="card"><h2>Monthly overview</h2>
    <div class="row"><select id="monthSel" class="grow">${months.map(m => `<option value="${m}" ${m === view.month ? 'selected' : ''}>${monthName(m)}</option>`).join('')}</select>
    <button class="btn small" data-act="monthpreview">Preview</button></div>
    <button class="btn primary big" style="margin-top:8px" data-act="monthemail">📧 Email to ${fac.name ? esc(fac.name) : 'facilitator'}</button>
    ${fac.email ? '' : '<p class="muted">Add your facilitator\'s email in Settings.</p>'}</div>
    <div class="card"><h2>History</h2><p class="muted">Tap a day to view or edit it.</p>`;
  let d = t, n = 0;
  while (d >= first && n < 60) {
    const sc = dayScore(d), e = S.log[d], pct = sc.total ? Math.round(sc.done / sc.total * 100) : 0;
    const flag = e && Object.values(e).some(x => x.note) ? ' · note' : '';
    const status = e ? `${sc.done}/${sc.total}` : incomplete(d) ? '<b style="color:var(--no)">Incomplete</b>' : d === t ? '—' : '<span style="color:var(--accent)">Not saved</span>';
    html += `<div class="hist" data-day="${d}"><div style="width:110px">${nice(d)}</div>
      <div class="bar"><i style="width:${e ? pct : 0}%"></i></div>
      <div style="width:120px;text-align:right" class="muted">${status}${flag}${S.sent[d] ? ' · sent' : ''}</div></div>`;
    d = addDays(d, -1); n++;
  }
  return html + '</div>';
}

/* ---------- Settings ---------- */
const KIND_LABEL = { check: 'Yes / No', number: 'Number', weekly: 'Weekly', book: 'Book', bp: 'Blood pressure', moral: 'Yes / No + note', exercise: 'Exercise' };
function schedText(h) {
  if (isWeekly(h)) return 'Due ' + DAYS[h.dueDay ?? 6] + (Number(h.minutes) ? ` · ${fmtMin(Number(h.minutes))}` : '');
  const pd = planDays(h);
  let t = h.sched === 'perweek' ? `${h.perWeek || 3}×/week (${pd.map(x => DAYS[x]).join(' ')})` : pd.length === 7 ? 'Every day' : pd.map(x => DAYS[x]).join(' ');
  if (h.kind === 'book') t += ` · ${h.pages || '?'} pages by ${h.due ? nice(h.due) : '?'}`;
  else if (Number(h.minutes)) t += ` · ${fmtMin(Number(h.minutes))}`;
  return t;
}
/* Shared schedule editor (used by the habit editor and the setup wizard) */
function schedHTML(h) {
  const a = `data-h="${h.id}"`;
  const dayRow = (sel, attr) => `<div class="days">${DAYS.map((n, i) => `<button type="button" class="${sel.includes(i) ? 'on' : ''}" ${a} data-${attr}="${i}">${n}</button>`).join('')}</div>`;
  let x = '';
  if (h.kind === 'book') {
    x += `<div class="row"><label class="field grow">Total pages<input type="number" ${a} data-f="pages" value="${esc(h.pages ?? '')}"></label>
      <label class="field grow">Pages already read<input type="number" ${a} data-f="startPage" value="${esc(h.startPage ?? 0)}"></label></div>
      <div class="row"><label class="field grow">Finish by<input type="date" ${a} data-f="due" value="${esc(h.due || '')}"></label>
      <label class="field grow">Minutes per page<input type="number" step="any" ${a} data-f="minPerPage" value="${esc(h.minPerPage ?? 2)}"></label></div>
      <p class="muted" style="margin:6px 0 2px"><b>How should reading be on your schedule?</b></p>`;
  }
  if (isWeekly(h)) x += `<p class="muted" style="margin:6px 0 2px">Due day</p>${dayRow([h.dueDay ?? 6], 'sdue')}`;
  else {
    const pw = h.sched === 'perweek';
    x += `<div class="row wrap" style="margin:4px 0"><button type="button" class="btn small ${pw ? '' : 'primary'}" ${a} data-sm="days">Specific days</button>
      <button type="button" class="btn small ${pw ? 'primary' : ''}" ${a} data-sm="perweek">Times per week</button></div>`;
    if (pw) x += `<div class="row wrap" style="margin:4px 0">${[1, 2, 3, 4, 5, 6].map(n => `<button type="button" class="btn small ${(h.perWeek || 3) === n ? 'accent' : ''}" ${a} data-pw="${n}">${n}×</button>`).join('')}</div>
      <p class="muted" style="margin:4px 0 2px">Days it can go on. Planned: <b>${planDays(h).map(z => DAYS[z]).join(', ')}</b></p>`;
    x += dayRow(h.days && h.days.length ? h.days : ALL, 'sd');
  }
  if (h.kind === 'book') {
    if (h.pages && h.due) x += `<p class="muted" style="margin-top:6px">≈ <b>${bookTarget(h, todayISO())} pages</b> (${fmtMin(minutesFor(h, todayISO()))}) per reading day.</p>`;
  } else x += `<label class="field" style="max-width:170px">Time needed (minutes)<input type="number" ${a} data-f="minutes" value="${esc(h.minutes ?? '')}" placeholder="optional"></label>`;
  return x;
}
function schedClick(h, ds) {
  if (ds.sm) { h.sched = ds.sm; h.perWeek = h.perWeek || 3; return true; }
  if (ds.pw) { h.perWeek = +ds.pw; return true; }
  if (ds.sd !== undefined) { const i = +ds.sd, cur = h.days && h.days.length ? h.days : ALL; h.days = cur.includes(i) ? cur.filter(y => y !== i) : [...cur, i].sort(); return true; }
  if (ds.sdue !== undefined) { h.dueDay = +ds.sdue; return true; }
  return false;
}
function schedGrab(h, root) {
  root.querySelectorAll(`[data-h="${h.id}"][data-f]`).forEach(el => {
    h[el.dataset.f] = el.type === 'number' ? (el.value === '' ? '' : Number(el.value)) : el.value;
  });
}
function schedProblem(h) {
  if (h.id === 'weight' && (h.startValue === '' || h.startValue == null || h.target === '' || h.target == null || !h.goalDate))
    return 'Enter your current weight, target weight and the date to reach it';
  if (h.goalDate && h.goalDate <= todayISO()) return `Pick a future date for ${h.name}`;
  if (h.kind === 'book' && (!h.pages || !h.due)) return `Enter total pages and a finish date for ${h.name}`;
  if (!isWeekly(h) && h.days && !h.days.length) return `Pick at least one day for ${h.name}`;
  return '';
}
function renderSettings() {
  const p = S.profile;
  let html = `<div class="card"><h2>You</h2>
    <div class="row"><label class="field grow">Name<input type="text" data-prof="name" value="${esc(p.name)}"></label>
    <label class="field" style="width:90px">Age<input type="number" data-prof="age" value="${esc(p.age)}"></label></div></div>`;

  html += `<div class="card"><div class="row"><h2 class="grow">Habits</h2><button class="btn small accent" data-act="addhabit">+ Add</button></div>`;
  S.habits.forEach((h, i) => {
    html += `<div class="list-item"><div class="grow"><b>${esc(h.name)}</b> <span class="tag">${FIVE_F.find(f => f[0] === fOf(h))[1]}</span> <span class="tag">${KIND_LABEL[h.kind]}</span>
      <div class="muted">${schedText(h)}${h.share ? '' : ' · private'}</div></div>
      ${h.kind === 'book' ? `<button class="btn small" data-newbook="${h.id}">Next book</button>` : ''}
      <button class="btn small" data-up="${i}" ${i ? '' : 'disabled'}>↑</button>
      <button class="btn small" data-edit="${h.id}">Edit</button></div>`;
  });
  html += `</div>`;

  const fq = freq();
  html += `<div class="card"><h2>Partner reports</h2><p class="muted">How often Save &amp; Send texts your accountability partners.</p>
    <div class="seg">${['daily', 'weekly', 'monthly'].map(f => `<button class="${fq === f ? 'on' : ''}" data-freq="${f}">${f[0].toUpperCase() + f.slice(1)}</button>`).join('')}</div>
    ${fq === 'weekly' ? `<p class="muted" style="margin:8px 0 2px">Send on</p><div class="days">${DAYS.map((n, i) => `<button type="button" class="${(S.reportDay ?? 6) === i ? 'on' : ''}" data-rday="${i}">${n}</button>`).join('')}</div>` : ''}
    <p class="muted" style="margin-top:6px">${fq === 'daily' ? 'Each day: score, missed items and notes.' : fq === 'weekly' ? 'Each week: score, each F, which goals were missed and how often, and any notes.' : 'On the last day of the month: score, each F, missed goals and notes.'} On other days the button is just End of day.</p></div>`;
  html += `<div class="card"><div class="row"><h2 class="grow">Accountability partners</h2><button class="btn small accent" data-act="addpartner">+ Add</button></div>`;
  if (!S.partners.length) html += `<p class="muted">No partners yet.</p>`;
  S.partners.forEach((pt, i) => {
    html += `<div class="list-item"><div class="grow"><b>${esc(pt.name)}</b><div class="muted">${esc(pt.phone)}</div></div>
      <button class="btn small" data-delpartner="${i}">Remove</button></div>`;
  });
  html += `</div>`;

  html += `<div class="card"><div class="row"><h2 class="grow">Time blocks</h2><button class="btn small accent" data-act="addblock">+ Add</button></div>
    <p class="muted">Group items into blocks like Morning or Evening, then add a whole block to your calendar.</p>`;
  for (const b of sortedBlocks()) {
    const hs = S.habits.filter(h => h.block === b.id), mins = hs.reduce((a, h) => a + (Number(h.minutes) || 0), 0);
    html += `<div class="list-item"><div class="grow"><b>${esc(b.name)}</b> <span class="muted">${fmtTime(b.start)}${mins ? ' · ' + fmtMin(mins) : ''}</span>
      <div class="muted">${hs.map(h => esc(h.name)).join(', ') || 'No items yet'}</div></div>
      <button class="btn small" data-cal="b:${b.id}">📅</button><button class="btn small" data-editblock="${b.id}">Edit</button></div>`;
  }
  html += `</div>`;

  const fac = S.facilitator || (S.facilitator = { name: '', email: '' });
  html += `<div class="card"><h2>Growth Ring<sup>™</sup> facilitator</h2><p class="muted">Gets your monthly overview by email (from the History tab).</p>
    <div class="row"><label class="field grow">Name<input type="text" data-fac="name" value="${esc(fac.name)}"></label>
    <label class="field grow">Email<input type="text" inputmode="email" data-fac="email" value="${esc(fac.email)}"></label></div></div>`;

  const ex = exerciseHabit();
  if (ex) {
    html += `<div class="card"><h2>Exercise routine</h2>`;
    if (S.routine.on && S.routine.pool.length) {
      html += `<p class="muted">Random weekly rotation of:</p>` + S.routine.pool.map(w => `<div>• ${esc(w.name)}</div>`).join('');
      const plan = planWeek(weekStart(todayISO()));
      if (plan) html += `<h3>This week</h3>` + Object.entries(plan).map(([day, i]) => `<div class="muted">${DAYS[day]}: ${esc(S.routine.pool[i]?.name)}</div>`).join('');
      html += `<div class="row wrap" style="margin-top:8px"><button class="btn small" data-act="reshuffle">Reshuffle week</button>
               <button class="btn small" data-act="routine">Change routine</button><button class="btn small" data-act="routineoff">Turn off</button></div>`;
    } else html += `<p class="muted">No routine. Exercise is a simple yes/no.</p><button class="btn small accent" data-act="routine">Set up a random weekly routine</button>`;
    html += `</div>`;
  }

  html += `<div class="card"><div class="row"><div class="grow"><h2>Ideas &amp; requests</h2><p class="muted" style="margin:0">Suggest changes and vote on others' ideas.</p></div>
    <button class="btn accent" data-act="requests">Open</button></div></div>`;
  html += installCard();
  const lb = S.lastBackup ? nice(S.lastBackup) : 'never';
  html += `<div class="card"><h2>Backup</h2><p class="muted">Your data lives only on this phone. Last backup: ${lb}.</p>
    <div class="row wrap"><button class="btn small" data-act="export">Save backup file</button>
    <label class="btn small">Restore backup<input type="file" accept=".json,application/json" id="importFile" hidden></label></div></div>`;

  html += `<div class="card"><div class="row wrap"><button class="btn small" data-act="rerun">Re-run setup</button>
    <button class="btn small" data-act="reset" style="color:var(--no)">Erase all data</button></div>
    <p class="muted" style="margin-top:8px">Fitness suggestions are general guidance from CDC and ACSM, not medical advice.</p></div>
    <div class="foot">Built around the Symbiz Network<sup>™</sup> Five F's: Faith · Family · Friends · Fitness · Finance</div>`;
  return html;
}

function daysPicker(sel, attr) {
  return `<div class="days">${DAYS.map((n, i) => `<button type="button" class="${sel.includes(i) ? 'on' : ''}" data-${attr}="${i}">${n}</button>`).join('')}</div>`;
}

function weightFields(h) {
  const cw = h._cw0, pace = glideOn(h) ? `Plan: ${h.startValue} → ${h.target} ${esc(h.unit || 'lb')} by ${nice(h.goalDate)}, about ${perWeek(h)} ${esc(h.unit || 'lb')}/week. Today's target: <b>${glide(h, todayISO())}</b>.` : 'Enter all three to get a daily target that steps toward your goal.';
  return `<div class="row wrap goals"><label class="field">Current weight<input type="number" step="any" id="hStart" value="${esc(cw)}"></label>
      <label class="field">Target weight<input type="number" step="any" id="hTarget" value="${esc(h.target)}"></label>
      <label class="field">Date to reach target<input type="date" id="hGoalDate" value="${esc(h.goalDate || '')}"></label>
      <label class="field">Unit<input type="text" id="hUnit" value="${esc(h.unit || 'lb')}"></label></div>
      <input type="hidden" id="hCmp" value="${h.cmp || 'le'}"><input type="checkbox" id="hTrack" hidden ${h.track ? 'checked' : ''}><input type="checkbox" id="hPrefill" hidden checked>
      <p class="muted">${pace} Changing any of these starts a new plan from today.</p>`;
}

function habitModal(h) {
  const isNew = !h;
  h = h ? JSON.parse(JSON.stringify(h)) : { id: uid(), name: '', kind: 'check', days: ALL.slice(), sched: 'days', perWeek: 3, minutes: '', share: true, target: '', unit: '', cmp: 'le', dueDay: 6,
    startDate: todayISO(), pages: '', startPage: 0, due: addDays(todayISO(), 30), minPerPage: 2 };
  const KINDS = ['check', 'number', 'weekly', 'book', 'bp'];
  h._t0 = h.target;
  h._cw0 = h.id === 'weight' ? (lastValue(h, addDays(todayISO(), 1)) ?? h.startValue ?? '') : '';
  const draw = () => {
    const kindBtns = KINDS.map(k => `<button type="button" class="btn small ${h.kind === k ? 'primary' : ''}" data-kind="${k}">${KIND_LABEL[k]}</button>`).join(' ');
    modal(`<h2>${isNew ? 'Add a habit' : 'Edit habit'}</h2>
      <label class="field">${h.kind === 'book' ? 'Book title' : 'Name'}<input type="text" id="hName" value="${esc(h.name)}" placeholder="${h.kind === 'book' ? 'e.g. Good to Great' : 'e.g. Read Bible'}"></label>
      ${KINDS.includes(h.kind) ? `<div class="row wrap">${kindBtns}</div>` : `<p class="muted">Type: ${KIND_LABEL[h.kind]}</p>`}
      ${h.kind === 'number' && h.id === 'weight' ? weightFields(h) : ''}
      ${isBP(h) ? `<div class="row wrap goals"><label class="field">Systolic goal (top, at or under)<input type="number" id="hTarget" value="${esc(h.target ?? '')}" placeholder="e.g. 130"></label>
        <label class="field">Diastolic goal (bottom, at or under)<input type="number" id="hTarget2" value="${esc(h.target2 ?? '')}" placeholder="e.g. 80"></label></div>
        <p class="muted">Enter both numbers each time you take a reading. "All goals" never fills these in. Ask your doctor what goal is right for you.</p>` : ''}
      ${h.kind === 'number' && h.id !== 'weight' ? `<div class="row"><label class="field grow">Goal<input type="number" step="any" id="hTarget" value="${esc(h.target)}"></label>
        <label class="field" style="width:80px">Unit<input type="text" id="hUnit" value="${esc(h.unit)}"></label>
        <label class="field" style="width:120px">Goal is<select id="hCmp"><option value="le" ${h.cmp !== 'ge' ? 'selected' : ''}>at or under</option><option value="ge" ${h.cmp === 'ge' ? 'selected' : ''}>at least</option></select></label></div>
        <div class="row wrap goals"><label class="field">Starting value<input type="number" step="any" id="hStart" value="${esc(h.startValue ?? '')}"></label>
        <label class="field">Reach goal by<input type="date" id="hGoalDate" value="${esc(h.goalDate || '')}"></label></div>
        <p class="muted">With a starting value and a date, the daily target steps from start to goal and auto-fills each day.</p>
        <p><label class="switch"><input type="checkbox" id="hTrack" ${h.track ? 'checked' : ''}> No date: target to work toward (done when entered)</label></p>
        <p><label class="switch"><input type="checkbox" id="hPrefill" ${h.prefill === 'last' ? 'checked' : ''}> Auto-fill with the last entry</label></p>
        <p><label class="switch"><input type="checkbox" id="hCounter" ${isCounter(h) ? 'checked' : ''}> Show a +1 button (for counting glasses, meals, etc.)</label></p>` : ''}
      <label class="field">Five F's area${fSelect(h, 'id="hF"')}</label>
      ${schedHTML(h)}
      <p><label class="switch"><input type="checkbox" id="hShare" ${h.share ? 'checked' : ''}> Share with partners</label></p>
      <div class="actions">${isNew ? '<button class="btn" data-m="cancel">Cancel</button>' : '<button class="btn" data-m="delete" style="color:var(--no)">Delete</button>'}
      <button class="btn primary" data-m="ok">Save</button></div>`);
  };
  const grab = () => {
    h.name = $('#hName')?.value.trim() ?? h.name;
    if (isBP(h) && $('#hTarget2')) { h.target = $('#hTarget').value === '' ? '' : Number($('#hTarget').value); h.target2 = $('#hTarget2').value === '' ? '' : Number($('#hTarget2').value); h.unit = 'mmHg'; }
    else if ($('#hTarget')) { h.target = $('#hTarget').value === '' ? '' : Number($('#hTarget').value); h.unit = $('#hUnit').value.trim(); h.cmp = $('#hCmp').value;
      h.track = $('#hTrack').checked; h.prefill = $('#hPrefill').checked ? 'last' : 'target';
      if ($('#hCounter')) h.counter = $('#hCounter').checked;
      const sv = $('#hStart').value === '' ? '' : Number($('#hStart').value), gd = $('#hGoalDate').value;
      const base = h.id === 'weight' ? h._cw0 : h.startValue;
      if (sv !== base || gd !== (h.goalDate || '') || h.target !== h._t0) { h.glideStart = todayISO(); h.startValue = sv; h._cw0 = sv; }   // new plan starts today
      else if (h.id !== 'weight') h.startValue = sv;
      h.goalDate = gd;
      if (glideOn(h)) h.cmp = Number(h.target) < Number(h.startValue) ? 'le' : 'ge'; }
    if ($('#hShare')) h.share = $('#hShare').checked;
    if ($('#hF')) h.f = $('#hF').value;
    schedGrab(h, $('#modal'));
  };
  draw();
  $('#modal').onclick = ev => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.kind) { grab(); h.kind = b.dataset.kind; return draw(); }
    if (b.dataset.h) { grab(); if (schedClick(h, b.dataset)) return draw(); }
    if (b.dataset.m === 'cancel') return closeModal();
    if (b.dataset.m === 'delete') {
      if (confirm(`Delete "${h.name}"? Past entries for it will be hidden.`)) { S.habits = S.habits.filter(x => x.id !== h.id); save(); closeModal(); render(); }
      return;
    }
    if (b.dataset.m === 'ok') {
      grab();
      if (!h.name) { toast('Give it a name'); return; }
      const prob = schedProblem(h); if (prob) { toast(prob); return; }
      delete h._t0; delete h._cw0;
      const i = S.habits.findIndex(x => x.id === h.id);
      if (i >= 0) S.habits[i] = h; else S.habits.push(h);
      save(); closeModal(); render(); toast('Saved');
    }
  };
}

function partnerModal() {
  modal(`<h2>Add partner</h2>
    <label class="field">Name<input type="text" id="pName"></label>
    <label class="field">Cell phone<input type="tel" id="pPhone" placeholder="555-555-5555"></label>
    <div class="actions"><button class="btn" data-m="cancel">Cancel</button><button class="btn primary" data-m="ok">Add</button></div>`);
  $('#modal').onclick = ev => {
    const b = ev.target.closest('[data-m]'); if (!b) return;
    if (b.dataset.m === 'ok') {
      const name = $('#pName').value.trim(), phone = $('#pPhone').value.trim();
      if (!name || phone.replace(/\D/g, '').length < 7) { toast('Enter a name and phone number'); return; }
      S.partners.push({ name, phone }); save(); render();
    }
    closeModal();
  };
}

function exportData() {
  const blob = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = `iron-sharpens-backup-${todayISO()}.json`; a.click();
  S.lastBackup = todayISO(); save(); setTimeout(render, 300);
}
function importData(file) {
  const r = new FileReader();
  r.onload = () => {
    try {
      const data = JSON.parse(r.result);
      if (!data.habits || !data.log) throw 0;
      if (!confirm('Replace everything on this phone with this backup?')) return;
      S = Object.assign(blank(), data); save(); toast('Backup restored'); render();
    } catch { toast('That file is not an Iron Sharpens backup'); }
  };
  r.readAsText(file);
}

/* ---------- render + events ---------- */
function render() {
  if (!S.setupDone) return runSetup('full');
  $('#tabs').hidden = false;
  document.body.classList.toggle('has-actionbar', view.tab === 'today' && editable(view.date));
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === view.tab));
  if (view.tab === 'notes') {
    document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === 'history'));
    $('#app').innerHTML = notesPage(); return;
  }
  if (view.tab === 'requests') {
    document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === 'settings'));
    if (typeof Requests !== 'undefined') { $('#app').innerHTML = Requests.render(); return; }
    $('#app').innerHTML = '<div class="card muted">Loading…</div>';
    loadScript('requests.js').then(render).catch(() => { $('#app').innerHTML = '<div class="card">Could not load requests. Check your connection.</div>'; });
    return;
  }
  if (view.tab === 'dash') {
    if (typeof Dash !== 'undefined') { $('#app').innerHTML = Dash.render(); return; }
    $('#app').innerHTML = '<div class="card muted">Loading dashboard…</div>';
    loadScript('dashboard.js').then(render).catch(() => { $('#app').innerHTML = '<div class="card">Could not load the dashboard. Check your connection.</div>'; });
    return;
  }
  $('#app').innerHTML = view.tab === 'today' ? renderToday() : view.tab === 'history' ? renderHistory() : renderSettings();
  if (view.tab === 'today' && !editable(view.date)) document.querySelectorAll('#app [data-yn], #app [data-num], #app [data-note]').forEach(el => (el.disabled = true));
}

$('#tabs').addEventListener('click', e => {
  const b = e.target.closest('[data-tab]'); if (!b) return;
  if (view.inSetup) return;
  if (view.dirty && b.dataset.tab !== 'today' && !confirm('You have unsaved changes. Leave without saving?')) return;
  if (b.dataset.tab !== 'today') { view.dirty = false; view.draft = null; }
  view.sorting = false; view.tab = b.dataset.tab; render();
});

$('#app').addEventListener('click', e => {
  if (!S.setupDone || view.inSetup) return;                   // setup.js handles its own events
  const t = e.target.closest('button, .hist'); if (!t) return;
  const ds = t.dataset;
  if (ds.yn) {
    const h = S.habits.find(x => x.id === ds.yn), v = ds.v === '1';
    const cur = getDraft()[h.id]?.v;
    if (cur === v) { setEntry(h.id, { v: undefined, note: '' }); return render(); }   // tap again to clear
    setEntry(h.id, { v, note: v ? '' : getDraft()[h.id]?.note || '' });
    if (!v && h.kind === 'moral') return askNote(h);
    return render();
  }
  if (ds.note) return askNote(S.habits.find(x => x.id === ds.note));
  if (ds.newbook) return newBookModal(S.habits.find(x => x.id === ds.newbook));
  if (ds.cal) return calModal(ds.cal);
  if (ds.plus) {
    const cur = Number(getDraft()[ds.plus]?.v) || 0;
    setEntry(ds.plus, { v: cur + 1 }); render();
    toast(`${S.habits.find(x => x.id === ds.plus).name}: ${cur + 1}`); return;
  }
  if (ds.group) { S.groupBy = ds.group; save(); return render(); }
  if (ds.editblock) return blockModal(S.blocks.find(b => b.id === ds.editblock));
  if (ds.pans) { const p = S.prayers.find(x => x.id === ds.pans); p.answered = todayISO(); save(); toast('Praise God!'); return render(); }
  if (ds.mu) { const m = S.makeups.find(x => x.id === ds.mu); m.done = !m.done; save(); if (m.done) toast('Made up ✓'); return render(); }
  if (ds.mudel) { if (confirm('Remove this make-up?')) { S.makeups = S.makeups.filter(x => x.id !== ds.mudel); save(); render(); } return; }
  if (ds.freq) { S.reportFreq = ds.freq; save(); return render(); }
  if (ds.rday !== undefined) { S.reportDay = +ds.rday; save(); return render(); }
  if (ds.nedit) return editNote(ds.nedit);
  if (ds.notes) { view.notesOnly = ds.notes; if (ds.notes === 'all') view.numSel = null; view.numAll = false; view.tab = 'notes'; window.scrollTo(0, 0); return render(); }
  if (ds.numrange !== undefined) { view.numRange = Number(ds.numrange); view.numAll = false; return render(); }
  if (ds.export) return doExport(ds.export, ds.book);
  if (ds.tndel) { if (confirm('Delete this note?')) { S.thinkNotes = S.thinkNotes.filter(x => x.id !== ds.tndel); save(); render(); } return; }
  if (ds.bndel) { if (confirm('Delete this note?')) { S.bookNotes = S.bookNotes.filter(x => x.id !== ds.bndel); save(); render(); } return; }
  if (ds.pdel) { if (confirm('Remove this request?')) { S.prayers = S.prayers.filter(x => x.id !== ds.pdel); save(); render(); } return; }
  if (ds.install) return doInstall();
  if (ds.day) { view.tab = 'today'; view.date = ds.day; view.draft = null; view.dirty = false; return render(); }
  if (ds.edit) return habitModal(S.habits.find(x => x.id === ds.edit));
  if (ds.up) { const i = +ds.up; [S.habits[i - 1], S.habits[i]] = [S.habits[i], S.habits[i - 1]]; save(); return render(); }
  if (ds.delpartner) { if (confirm('Remove this partner?')) { S.partners.splice(+ds.delpartner, 1); save(); render(); } return; }
  switch (ds.act) {
    case 'prev': return setDate(addDays(view.date, -1));
    case 'next': return setDate(addDays(view.date, 1));
    case 'allyes': return allYes();
    case 'save': return saveDay();
    case 'savesend': return saveDay(true);
    case 'send': {
      const pe = view.date === todayISO() && pendingEnd(view.date);
      if (pe) return sendReport(view.date);                         // sends the finished week/month
      // "Send now" mid-period: send what's there so far
      if (!S.partners.length) { toast('Add a partner in Settings first'); return; }
      location.href = smsLink(reportFor(view.date)); return;
    }
    case 'share': return shareReport(view.date);
    case 'preview': {
      modal(`<h2>Report preview</h2><pre style="white-space:pre-wrap;font:inherit;font-size:14px">${esc(reportFor(reportEnd(view.date)))}</pre>
        <div class="actions"><button class="btn" data-m="x">Close</button><button class="btn primary" data-m="send">Send</button></div>`);
      $('#modal').onclick = ev => { const b = ev.target.closest('[data-m]'); if (!b) return; closeModal(); if (b.dataset.m === 'send') sendReport(view.date); };
      return;
    }
    case 'sortstart': view.sorting = true; return render();
    case 'sortdone': view.sorting = false; return render();
    case 'movestoggle':
      if (view.movesOpen) { view.movesOpen = false; return render(); }
      return loadScript('exercises.js').then(() => { view.movesOpen = true; render(); }).catch(() => toast('Could not load the pictures. Check your connection.'));
    case 'reshuffle': planWeek(weekStart(view.tab === 'today' ? view.date : todayISO()), true); toast('New workouts for this week'); return render();
    case 'addhabit': return habitModal(null);
    case 'addpartner': return partnerModal();
    case 'routine': return runSetup('routine');
    case 'routineoff': S.routine.on = false; save(); return render();
    case 'export': return exportData();
    case 'hideinstall': S.hideInstall = true; save(); return render();
    case 'requests': view.tab = 'requests'; if (typeof Requests !== 'undefined') Requests.reload(); window.scrollTo(0, 0); return render();
    case 'checkupdate': return checkUpdate();
    case 'doupdate': return forceUpdate();
    case 'savehelp':
      modal(`<h2>How saving works</h2><p>Everything saves automatically as you enter it.</p>
        <p><b>✓ All goals</b> marks everything done (weight and counts fill in their targets).</p>
        <p><b>End of day</b> closes the day without sending. <b>Save &amp; Send</b> closes it and opens a text to your partners.</p>
        <p class="muted">Blanks count as missed after either one, or once the day is over. You can still edit a day for ${EDIT_DAYS} days.</p>
        <div class="actions"><span></span><button class="btn primary" data-m="x">Got it</button></div>`);
      $('#modal').onclick = ev => { if (ev.target.closest('[data-m]')) closeModal(); };
      return;
    case 'booktoggle': S.bookOpen = !S.bookOpen; save(); return render();
    case 'notes': view.tab = 'notes'; window.scrollTo(0, 0); return render();
    case 'notesback': view.tab = 'history'; view.notesOnly = 'all'; view.numSel = null; return render();
    case 'numall': view.numAll = true; return render();
    case 'thinktoggle': S.thinkOpen = !S.thinkOpen; save(); return render();
    case 'tnadd': {
      const text = $('#tnText').value.trim(); if (!text) { toast('Type a note first'); return; }
      (S.thinkNotes = S.thinkNotes || []).push({ id: uid(), date: view.date, text });
      save(); toast('Note saved'); render(); setTimeout(() => $('#tnText')?.focus(), 30); return;
    }
    case 'tncopy': {
      const txt = `Think time – ${nice(view.date)}\n\n` + (S.thinkNotes || []).filter(n => n.date === view.date).map(n => '• ' + n.text).join('\n\n');
      if (navigator.share) navigator.share({ text: txt }).catch(() => {}); else navigator.clipboard?.writeText(txt).then(() => toast('Notes copied'));
      return;
    }
    case 'bnadd': {
      const text = $('#bnText').value.trim(); if (!text) { toast('Type a note first'); return; }
      (S.bookNotes = S.bookNotes || []).push({ id: uid(), book: t.dataset.book, page: $('#bnPage').value, text, date: todayISO() });
      save(); toast('Note saved'); return render();
    }
    case 'bncopy': {
      const b = bookAt(S.habits.find(h => h.kind === 'book'), view.date), txt = bookNotesText(b.title);
      if (navigator.share) navigator.share({ text: txt }).catch(() => {}); else navigator.clipboard?.writeText(txt).then(() => toast('Notes copied'));
      return;
    }
    case 'prayertoggle': S.prayerOpen = !S.prayerOpen; save(); return render();
    case 'prayadd': { const v = $('#prayNew').value.trim(); if (!v) return; (S.prayers = S.prayers || []).push({ id: uid(), text: v, added: todayISO(), answered: null }); save(); render(); setTimeout(() => $('#prayNew')?.focus(), 30); return; }
    case 'addblock': return blockModal(null);
    case 'monthemail': return emailMonthly(view.month);
    case 'monthpreview': {
      modal(`<h2>${monthName(view.month)}</h2><pre style="white-space:pre-wrap;font:inherit;font-size:14px">${esc(monthReport(view.month))}</pre>
        <div class="actions"><button class="btn" data-m="x">Close</button><button class="btn primary" data-m="send">Email</button></div>`);
      $('#modal').onclick = ev => { const b = ev.target.closest('[data-m]'); if (!b) return; closeModal(); if (b.dataset.m === 'send') emailMonthly(view.month); };
      return;
    }
    case 'rerun': return runSetup('full');
    case 'reset':
      if (confirm('Erase ALL Iron Sharpens data on this phone? This cannot be undone.') && confirm('Are you sure?')) { localStorage.removeItem(KEY); S = blank(); render(); }
      return;
  }
});

$('#app').addEventListener('pointerdown', e => {
  const g = e.target.closest('.grip'); if (!g || e.button || document.querySelector('.srow.dragging')) return;
  e.preventDefault(); startDrag(e, g.closest('.srow'));
});
$('#app').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'prayNew') { e.preventDefault(); document.querySelector('[data-act="prayadd"]').click(); } });
$('#app').addEventListener('input', e => {
  if (!S.setupDone || view.inSetup) return;
  const el = e.target;
  if (el.dataset.bps || el.dataset.bpd) {
    const id = el.dataset.bps || el.dataset.bpd;
    setEntry(id, el.dataset.bps ? { v: el.value === '' ? '' : Number(el.value) } : { v2: el.value === '' ? '' : Number(el.value) });
    const h = S.habits.find(x => x.id === id), m = met(h, getDraft()[id], view.date), mk = el.parentElement.querySelector('.met');
    el.parentElement.querySelectorAll('input').forEach(i => { i.className = i.value === '' ? '' : boxClass(m, false) || 'part'; });
    mk.textContent = m === true ? '✓' : m === false ? '✗' : ''; mk.className = 'met ' + (m === true ? 'y' : m === false ? 'n' : '');
  }
  if (el.dataset.num) {
    setEntry(el.dataset.num, { v: el.value === '' ? '' : Number(el.value) });
    const h = S.habits.find(x => x.id === el.dataset.num), m = met(h, getDraft()[h.id], view.date);
    el.nextElementSibling.textContent = m === true ? '✓' : m === false ? '✗' : '';
    el.nextElementSibling.className = 'met ' + (m === true ? 'y' : m === false ? 'n' : '');
    const grow = view.date === todayISO() && h.cmp === 'ge' && !h.track && !(S.final && S.final[view.date]);
    el.className = el.value === '' ? '' : boxClass(m, grow);
    const sv = document.querySelector('[data-act="save"]'); if (sv) sv.disabled = false;
  }
  if (el.dataset.prof) { S.profile[el.dataset.prof] = el.value; save(); }
  if (el.dataset.fac) { S.facilitator = S.facilitator || {}; S.facilitator[el.dataset.fac] = el.value.trim(); save(); }
});
$('#app').addEventListener('change', e => {
  if (!S.setupDone || view.inSetup) return;
  if (e.target.dataset.num) {                    // light refresh only: a full re-render here would swallow a tap on Save
    const sc = dayScore(view.date, getDraft()), el = document.querySelector('#app .score');
    if (el) el.textContent = `${sc.done}/${sc.total} goals`;
  }
  if (e.target.id === 'importFile' && e.target.files[0]) importData(e.target.files[0]);
  if (e.target.id === 'monthSel') view.month = e.target.value;
  if (e.target.dataset.numsel) {
    const cur = new Set(view.numSel || defaultSel()); e.target.checked ? cur.add(e.target.dataset.numsel) : cur.delete(e.target.dataset.numsel);
    view.numSel = measures().map(h => h.id).filter(id => cur.has(id)); render();
  }
});

window.App = { get S() { return S; }, set S(v) { S = v; }, get view() { return view; }, render, forceUpdate, APP_VERSION, save, esc, uid, DAYS, glideOn, perWeek, FIVE_F, fOf, fSelect, schedHTML, schedClick, schedGrab, schedProblem, addDays, modal, closeModal, toast, finishSetup, planWeek, weekStart, todayISO };

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
render();
