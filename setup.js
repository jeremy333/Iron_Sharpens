/* Iron Sharpens – setup wizard. Loaded only during first setup, "Re-run setup"
   or "Change routine", so daily use stays light. Needs workouts.js. */
'use strict';

const SUGGESTED = [
  // Faith
  { id: 'quiet', f: 'faith', name: 'Quiet time', kind: 'check', minutes: 20, desc: 'Devotions / Bible reading' },
  { id: 'prayer', f: 'faith', name: 'Prayer', kind: 'check', minutes: 10 },
  { id: 'moral', f: 'faith', name: 'Moral victory yesterday', kind: 'moral', desc: 'If No, you describe it and it goes to your partners' },
  { id: 'book', f: 'faith', name: 'Read a book', kind: 'book', minPerPage: 2, desc: 'A book (or one a month) by a date; the app works out pages per day' },
  // Family
  { id: 'family', f: 'family', name: 'Time with family', kind: 'check', minutes: 30 },
  { id: 'phone', f: 'family', name: 'Phone usage', kind: 'number', unit: 'min', cmp: 'le', target: 60, desc: 'Screen time minutes, under a limit' },
  // Friends
  { id: 'brother', f: 'friends', name: 'Reach out to a brother', kind: 'check', sched: 'perweek', perWeek: 2, minutes: 10, desc: 'Call or text to encourage someone' },
  // Fitness
  { id: 'exercise', f: 'fitness', name: 'Daily exercise', kind: 'exercise', days: [1, 2, 3, 4, 5, 6], minutes: 30, desc: 'Specific days or times per week; optional random routine' },
  { id: 'meds', f: 'fitness', name: 'Meds', kind: 'check', desc: 'Took meds today' },
  { id: 'weight', f: 'fitness', name: 'Weight', kind: 'number', unit: 'lb', cmp: 'le', target: '', track: true, prefill: 'last', desc: 'Target weight and date; the daily target steps down and auto-fills' },
  { id: 'calories', f: 'fitness', name: 'Calories', kind: 'number', unit: 'cal', cmp: 'le', target: 2200, goalLabel: 'Daily calorie goal', desc: 'Daily total under your own calorie goal' },
  { id: 'meals', f: 'fitness', name: 'Meals', kind: 'number', unit: 'meals', cmp: 'le', target: 3, goalLabel: 'Meals per day', desc: 'Number of meals, at or under your goal' },
  { id: 'bp', f: 'fitness', name: 'Blood pressure', kind: 'bp', unit: 'mmHg', target: 130, target2: 80, share: false, desc: 'Systolic / diastolic reading; private unless you share it' },
  { id: 'water', f: 'fitness', name: 'Water', kind: 'number', unit: 'glasses', cmp: 'ge', target: 8 },
  { id: 'sleep', f: 'fitness', name: 'Sleep', kind: 'number', unit: 'hrs', cmp: 'ge', target: 7 },
  // Finance
  { id: 'think', f: 'finance', name: 'Weekly think time', kind: 'weekly', dueDay: 6, minutes: 60, desc: 'Once a week, on a day you choose' },
  { id: 'budget', f: 'finance', name: 'Review budget', kind: 'weekly', dueDay: 1, minutes: 20 },
  { id: 'giving', f: 'finance', name: 'Giving', kind: 'weekly', dueDay: 0, desc: 'Weekly giving / tithe' },
];

const Setup = (() => {
  const A = window.App;
  let w;                       // wizard working copy
  const $ = s => document.querySelector(s);
  const esc = A.esc;

  function start(mode) {
    const S = A.S;
    const picked = {};
    S.habits.forEach(h => (picked[h.id] = JSON.parse(JSON.stringify(h))));
    w = {
      mode, step: mode === 'routine' ? 3 : 0,
      name: S.profile.name, age: S.profile.age,
      picked,                                        // id -> habit
      custom: S.habits.filter(h => !SUGGESTED.some(s => s.id === h.id)).map(h => h.id),
      partners: S.partners.slice(),
      fac: Object.assign({ name: '', email: '' }, S.facilitator),
      routineOn: mode === 'routine' ? true : (S.routine.on ? true : null),
      ownWorkouts: null,                             // true = enter own, false = recommend
      own: S.routine.pool.filter(p => p.custom).map(p => p.name),
      goals: [], recs: [], chosen: [],
    };
    draw();
  }

  const STEPS = ['You', 'Habits', 'Details', 'Exercise', 'Partners'];
  const hasExercise = () => !!w.picked.exercise;

  function shell(inner, { back = true, next = 'Next', nextAct = 'next' } = {}) {
    const bar = w.mode === 'routine' ? '' : `<div class="steps">${STEPS.map((_, i) => `<span class="${i <= w.step ? 'on' : ''}"></span>`).join('')}</div>`;
    return `<div class="card">${bar}${inner}
      <div class="actions">${back ? '<button class="btn" data-w="back">Back</button>' : '<span></span>'}
      <button class="btn primary" data-w="${nextAct}">${next}</button></div></div>`;
  }

  let lastView = null;
  function draw() {
    const key = w.step + '|' + w.routineOn + '|' + w.ownWorkouts + '|' + w.recs.length;
    const y = window.scrollY;
    $('#app').innerHTML = [stepYou, stepPick, stepDetails, stepExercise, stepPartners][w.step]();
    window.scrollTo(0, key === lastView ? y : 0);
    lastView = key;
  }

  function stepYou() {
    return shell(`<h2>Welcome to Iron Sharpens</h2>
      <p class="muted">"As iron sharpens iron, so one person sharpens another." Set up takes about two minutes.</p>
      <label class="field">Your first name<input type="text" id="wName" value="${esc(w.name)}"></label>
      <label class="field">Age (used for workout suggestions)<input type="number" id="wAge" value="${esc(w.age)}"></label>`, { back: w.mode === 'full' && A.S.setupDone });
  }

  function stepPick() {
    let h = `<h2>Pick your habits</h2><p class="muted">Grouped by the Symbiz Five F's. Choose any; you can change these later.</p>`;
    for (const [fk, fn] of A.FIVE_F) {
      h += `<div class="fgroup">${fn}</div>`;
      for (const s of SUGGESTED.filter(x => x.f === fk)) {
        const on = !!w.picked[s.id];
        h += `<label class="pick ${on ? 'on' : ''}"><input type="checkbox" data-pick="${s.id}" ${on ? 'checked' : ''}>
          <div><b>${esc(s.name)}</b>${s.desc ? `<div class="desc">${esc(s.desc)}</div>` : ''}</div></label>`;
      }
      for (const id of w.custom) {
        const c = w.picked[id]; if (!c || A.fOf(c) !== fk) continue;
        h += `<label class="pick on"><input type="checkbox" data-pick="${id}" checked><div><b>${esc(c.name)}</b><div class="desc">Your own</div></div></label>`;
      }
    }
    h += `<h3>Add your own</h3><div class="row"><input type="text" id="wCustom" placeholder="e.g. Memorize a verse" class="grow">
          <select id="wCustomF" style="width:110px">${A.FIVE_F.map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select>
          <button class="btn accent" data-w="addcustom">Add</button></div>`;
    return shell(h);
  }

  function paceNote(x) {
    if (!A.glideOn(x)) return 'Enter your current weight, target weight and a date. The app sets a daily target that steps toward your goal.';
    const pw = A.perWeek(x);
    return `That's about <b>${pw} ${esc(x.unit || 'lb')} per week</b>. Each day's target steps from ${esc(x.startValue)} to ${esc(x.target)} and auto-fills; change it when the scale says different.` +
      (pw > 2 && x.unit === 'lb' ? ' <b style="color:var(--no)">Faster than the 1–2 lb a week usually recommended; consider a later date.</b>' : '');
  }
  function stepDetails() {
    let h = `<h2>Details</h2><p class="muted">Set when each one happens and how long it takes. Turn off "Share" for anything you want to keep private.</p>`;
    let curF = null;
    for (const x of order()) {
      if (A.fOf(x) !== curF) { curF = A.fOf(x); h += `<div class="fgroup">${A.FIVE_F.find(f => f[0] === curF)[1]}</div>`; }
      h += `<div class="cfg"><div class="title">${x.kind === 'book'
          ? `<input type="text" data-wname="${x.id}" value="${esc(x.name === 'Read a book' ? '' : x.name)}" placeholder="Book title" style="max-width:62%">` : esc(x.name)}
        <label class="switch"><input type="checkbox" data-wshare="${x.id}" ${x.share ? 'checked' : ''}> Share</label></div>`;
      if (x.kind === 'number') {
        h += `<div class="row wrap goals">${x.id === 'weight' ? `<label class="field grow">Current weight<input type="number" step="any" data-wstart="${x.id}" value="${esc(x.startValue ?? '')}"></label>` : ''}<label class="field grow">${x.id === 'weight' ? 'Target weight' : esc((SUGGESTED.find(z => z.id === x.id) || {}).goalLabel || 'Goal')}<input type="number" step="any" data-wtarget="${x.id}" value="${esc(x.target)}"></label>
          <label class="field" style="width:90px">Unit<input type="text" data-wunit="${x.id}" value="${esc(x.unit || '')}"></label>
          <label class="field" style="width:120px">Goal is<select data-wcmp="${x.id}"><option value="le" ${x.cmp !== 'ge' ? 'selected' : ''}>at or under</option><option value="ge" ${x.cmp === 'ge' ? 'selected' : ''}>at least</option></select></label></div>`;
        if (x.id === 'weight') {
          h += `<div class="row wrap goals"><label class="field">Date to reach target<input type="date" data-wgoaldate="${x.id}" value="${esc(x.goalDate || '')}"></label></div>`;
          h += `<p class="muted" id="wPace">${paceNote(x)}</p>`;
        }
      }
      if (x.kind === 'bp') h += `<div class="row wrap goals"><label class="field">Systolic goal (top)<input type="number" data-wtarget="${x.id}" value="${esc(x.target ?? '')}"></label>
          <label class="field">Diastolic goal (bottom)<input type="number" data-wtarget2="${x.id}" value="${esc(x.target2 ?? '')}"></label></div>
          <p class="muted">Each reading is entered as two numbers, like 128 / 82. It's met when both are at or under your goal. Ask your doctor what goal is right for you.</p>`;
      if (x.kind === 'moral') h += `<p class="muted">If you tap No, a box opens to describe it, and that note is sent to your partners.</p>`;
      h += A.schedHTML(x);
      h += `<label class="field" style="max-width:170px">Five F's area${A.fSelect(x, `data-wf="${x.id}"`)}</label></div>`;
    }
    if (!order().length) h += `<p>No habits picked. Go back and choose some.</p>`;
    return shell(h);
  }

  function stepExercise() {
    const back = w.mode !== 'routine';
    if (w.routineOn === null) {
      return shell(`<h2>Exercise routine</h2>
        <p>Would you like a <b>random weekly routine</b>? Each week the app spreads a set of workouts across your exercise days.</p>
        <div class="actions"><button class="btn" data-w="routineNo">No, just yes/no</button><button class="btn accent" data-w="routineYes">Yes, set it up</button></div>`,
        { back, next: 'Skip', nextAct: 'routineNo' });
    }
    if (w.ownWorkouts === null) {
      return shell(`<h2>Your workouts</h2><p>Do you have specific workouts you want to enter?</p>
        <div class="actions"><button class="btn" data-w="ownYes">Yes, I'll enter them</button><button class="btn accent" data-w="ownNo">No, recommend 5</button></div>`,
        { back: w.mode !== 'routine', next: w.mode === 'routine' ? 'Cancel' : 'No routine', nextAct: 'routineNo' });
    }
    if (w.ownWorkouts) {
      let h = `<h2>Enter your workouts</h2><p class="muted">Add each workout you rotate through.</p>`;
      w.own.forEach((n, i) => (h += `<div class="list-item"><div class="grow">${esc(n)}</div><button class="btn small" data-wdelown="${i}">Remove</button></div>`));
      h += `<div class="row" style="margin-top:6px"><input type="text" id="wOwn" class="grow" placeholder="e.g. Chest & back day"><button class="btn accent" data-w="addown">Add</button></div>`;
      return shell(h, { next: 'Use these' , nextAct: 'saveown' });
    }
    if (!w.recs.length) {
      let h = `<h2>Your goals</h2><p class="muted">Pick one or more. Age: ${esc(w.age || 'not set')}.</p>`;
      for (const g of GOALS) h += `<label class="pick ${w.goals.includes(g.id) ? 'on' : ''}"><input type="checkbox" data-wgoal="${g.id}" ${w.goals.includes(g.id) ? 'checked' : ''}><b>${g.label}</b></label>`;
      return shell(h, { next: 'Recommend workouts', nextAct: 'recommend' });
    }
    let h = `<h2>Recommended for you</h2><p class="muted">${esc(guidelineNote(w.age))} Keep the ones you want.</p>`;
    for (const r of w.recs) {
      const on = w.chosen.includes(r.id);
      h += `<label class="pick ${on ? 'on' : ''}"><input type="checkbox" data-wchoose="${r.id}" ${on ? 'checked' : ''}>
        <div><b>${esc(r.name)}</b> <span class="tag">${TYPES[r.type]}</span> <span class="tag">${r.min} min</span><div class="desc">${esc(r.desc)}</div></div></label>`;
    }
    h += `<button class="btn link small" data-w="regoals">Change goals</button>`;
    return shell(h, { next: 'Use these', nextAct: 'saverecs' });
  }

  function stepPartners() {
    let h = `<h2>Accountability partners</h2><p class="muted">Your daily report opens in Messages addressed to them. They don't need the app.</p>`;
    w.partners.forEach((p, i) => (h += `<div class="list-item"><div class="grow"><b>${esc(p.name)}</b><div class="muted">${esc(p.phone)}</div></div><button class="btn small" data-wdelp="${i}">Remove</button></div>`));
    h += `<div class="row" style="margin-top:8px"><input type="text" id="wpName" placeholder="Name" class="grow"><input type="tel" id="wpPhone" placeholder="Cell" class="grow">
      <button class="btn accent" data-w="addp">Add</button></div>
      <h3>Growth Ring<sup>™</sup> facilitator (optional)</h3><p class="muted">Gets a monthly overview by email.</p>
      <div class="row"><input type="text" id="wfName" placeholder="Name" class="grow" value="${esc(w.fac.name)}"><input type="text" inputmode="email" id="wfEmail" placeholder="Email" class="grow" value="${esc(w.fac.email)}"></div>`;
    return shell(h, { next: 'Finish', nextAct: 'finish' });
  }

  function order() {
    const ids = SUGGESTED.map(s => s.id).concat(w.custom);
    return ids.filter(id => w.picked[id]).map(id => w.picked[id]);
  }
  function makeHabit(s) {
    const t = A.todayISO();
    return { id: s.id, name: s.name, kind: s.kind, f: s.f || 'faith', days: s.days || [0, 1, 2, 3, 4, 5, 6], share: s.share ?? true,
      sched: s.sched || 'days', perWeek: s.perWeek || 3, minutes: s.minutes ?? '',
      target: s.target ?? '', unit: s.unit || '', cmp: s.cmp || 'le', dueDay: s.dueDay ?? 6,
      ...(s.kind === 'bp' ? { target2: s.target2 ?? '' } : {}),
      track: !!s.track, prefill: s.prefill || 'target', startValue: '', goalDate: '', glideStart: t,
      ...(s.kind === 'book' ? { pages: '', startPage: 0, due: A.addDays(t, 30), minPerPage: s.minPerPage || 2, startDate: t } : {}) };
  }
  function grabInputs() {
    if ($('#wName')) { w.name = $('#wName').value.trim(); w.age = $('#wAge').value; }
    if ($('#wfEmail')) { w.fac = { name: $('#wfName').value.trim(), email: $('#wfEmail').value.trim() }; }
    document.querySelectorAll('[data-wtarget]').forEach(el => { const h = w.picked[el.dataset.wtarget]; h.target = el.value === '' ? '' : Number(el.value); });
    document.querySelectorAll('[data-wunit]').forEach(el => (w.picked[el.dataset.wunit].unit = el.value.trim()));
    document.querySelectorAll('[data-wcmp]').forEach(el => (w.picked[el.dataset.wcmp].cmp = el.value));
    document.querySelectorAll('[data-wtarget2]').forEach(el => (w.picked[el.dataset.wtarget2].target2 = el.value === '' ? '' : Number(el.value)));
    document.querySelectorAll('[data-wstart]').forEach(el => (w.picked[el.dataset.wstart].startValue = el.value === '' ? '' : Number(el.value)));
    document.querySelectorAll('[data-wgoaldate]').forEach(el => {
      const h = w.picked[el.dataset.wgoaldate]; h.goalDate = el.value; h.glideStart = A.todayISO();
      if (A.glideOn(h)) h.cmp = Number(h.target) < Number(h.startValue) ? 'le' : 'ge';
    });
    document.querySelectorAll('[data-wf]').forEach(el => (w.picked[el.dataset.wf].f = el.value));
    document.querySelectorAll('[data-wname]').forEach(el => (w.picked[el.dataset.wname].name = el.value.trim() || 'Read a book'));
    if (w.step === 2) order().forEach(h => A.schedGrab(h, $('#app')));
  }

  function routineSave(pool) {
    const S = A.S;
    S.routine.on = true; S.routine.pool = pool; S.routine.weeks = {};
    if (w.mode === 'routine') { A.save(); A.toast('Routine saved'); A.finishSetup('settings'); return; }
    w.step = 4; draw();
  }
  function routineSkip() {
    if (w.mode === 'routine') { A.finishSetup('settings'); return; }
    w.routineOn = false; w.step = 4; draw();
  }

  function finish() {
    const S = A.S;
    S.profile.name = w.name; S.profile.age = w.age;
    S.habits = order();
    S.partners = w.partners;
    S.facilitator = w.fac;
    if (!hasExercise() || w.routineOn === false) S.routine.on = false;
    S.setupDone = true;
    if (!S.startDate) S.startDate = A.todayISO();
    A.save(); A.toast('All set!'); A.finishSetup();
  }

  function onClick(e) {
    if (A.S.setupDone && !w) return;
    const b = e.target.closest('button'); if (!b || !$('#app').contains(b)) return;
    const d = b.dataset;
    grabInputs();
    if (d.h && w.picked[d.h] && A.schedClick(w.picked[d.h], d)) return draw();
    if (d.wdelown) { w.own.splice(+d.wdelown, 1); return draw(); }
    if (d.wdelp) { w.partners.splice(+d.wdelp, 1); return draw(); }
    switch (d.w) {
      case 'back':
        if (w.step === 3 && w.routineOn !== null && w.mode !== 'routine') { w.routineOn = null; w.ownWorkouts = null; w.recs = []; return draw(); }
        if (w.step === 4 && !hasExercise()) { w.step = 2; return draw(); }
        if (w.step === 0) { A.finishSetup(); return; }
        if (w.mode === 'routine' && w.step === 3) { if (w.ownWorkouts !== null) { w.ownWorkouts = null; w.recs = []; return draw(); } return A.finishSetup('settings'); }
        w.step--; return draw();
      case 'next':
        if (w.step === 0 && !w.name) { A.toast('Enter your name'); return; }
        if (w.step === 1 && !order().length) { A.toast('Pick at least one habit'); return; }
        if (w.step === 2) {
          for (const h of order()) { const prob = A.schedProblem(h); if (prob) { A.toast(prob); return; } }
          w.step = hasExercise() ? 3 : 4; return draw();
        }
        w.step++; return draw();
      case 'addcustom': {
        const name = $('#wCustom').value.trim(); if (!name) return;
        const id = A.uid(); w.picked[id] = makeHabit({ id, name, kind: 'check', f: $('#wCustomF').value }); w.custom.push(id); return draw();
      }
      case 'routineYes': w.routineOn = true; return draw();
      case 'routineNo': return routineSkip();
      case 'ownYes': w.ownWorkouts = true; return draw();
      case 'ownNo': w.ownWorkouts = false; return draw();
      case 'addown': { const n = $('#wOwn').value.trim(); if (n) w.own.push(n); return draw(); }
      case 'saveown':
        if (!w.own.length) { A.toast('Add at least one workout'); return; }
        return routineSave(w.own.map(n => ({ name: n, desc: '', type: 'custom', custom: true })));
      case 'recommend':
        if (!w.age) w.age = A.S.profile.age;
        w.recs = recommendWorkouts(w.age, w.goals); w.chosen = w.recs.map(r => r.id); return draw();
      case 'regoals': w.recs = []; return draw();
      case 'saverecs': {
        const pool = w.recs.filter(r => w.chosen.includes(r.id)).map(r => ({ name: r.name, desc: r.desc, type: r.type, min: r.min }));
        if (!pool.length) { A.toast('Keep at least one workout'); return; }
        return routineSave(pool);
      }
      case 'addp': {
        const name = $('#wpName').value.trim(), phone = $('#wpPhone').value.trim();
        if (!name || phone.replace(/\D/g, '').length < 7) { A.toast('Enter a name and phone number'); return; }
        w.partners.push({ name, phone }); return draw();
      }
      case 'finish': return finish();
    }
  }
  function onChange(e) {
    const el = e.target, d = el.dataset;
    if (d.pick) {
      grabInputs();
      if (el.checked) { const s = SUGGESTED.find(x => x.id === d.pick); if (s) w.picked[s.id] = makeHabit(s); }
      else delete w.picked[d.pick];
      return draw();
    }
    if (d.wshare) { w.picked[d.wshare].share = el.checked; return; }
    if (d.wgoaldate || d.wstart || d.wtarget === 'weight') { grabInputs(); const n = $('#wPace'); if (n) n.innerHTML = paceNote(w.picked.weight); return; }
    if (d.wgoal) { w.goals = el.checked ? [...w.goals, d.wgoal] : w.goals.filter(g => g !== d.wgoal); el.closest('.pick').classList.toggle('on', el.checked); return; }
    if (d.wchoose) { w.chosen = el.checked ? [...w.chosen, d.wchoose] : w.chosen.filter(g => g !== d.wchoose); el.closest('.pick').classList.toggle('on', el.checked); return; }
  }
  let wired = false;
  return {
    run(mode) {
      if (!wired) {
        $('#app').addEventListener('click', e => { if (w && w.active) onClick(e); });
        $('#app').addEventListener('change', e => { if (w && w.active) onChange(e); });
        wired = true;
      }
      start(mode); w.active = true;
      const orig = A.finishSetup;
      A.finishSetup = tab => { w.active = false; A.finishSetup = orig; orig(tab); };
    },
  };
})();
