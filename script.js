'use strict';
const KEY = 'mld-data';
const ICONS = ['🌸','💧','📖','🧘‍♀️','🚶‍♀️','🏃‍♀️','🥗','🍎','😴','✍️','🧴','💊','🎨','🎧','🧹','🪴','💗','⭐'];
const THEMES = { pink: '#f4b6c8', lavender: '#c5b5e8', sage: '#b4cbac', peach: '#f5c2a8' };
const DAYS = ['Su','Mo','Tu','We','Th','Fr','Sa'];
const DEFAULTS = () => ({
  name: 'lovely', title: 'My Little Days', theme: 'pink', habits: [], log: {},
  msgs: ['A fresh little page, ready for you ✿', 'A lovely start. One step at a time ♡', 'More than halfway, you’re blooming ☆', 'Every habit done. What a beautiful day ♡']
});

/* ---------- storage ---------- */
function clean(d) { // validates saved or imported data
  if (!d || !Array.isArray(d.habits) || typeof d.log !== 'object' || !d.log) throw new Error('Invalid backup');
  const s = Object.assign(DEFAULTS(), d);
  s.habits = d.habits.map(h => ({
    id: String(h.id).replace(/\W/g, ''), name: String(h.name), icon: String(h.icon || '🌸'),
    days: (h.days || [0,1,2,3,4,5,6]).filter(n => n >= 0 && n <= 6),
    goal: Math.max(1, parseInt(h.goal) || 1), unit: String(h.unit || ''), created: String(h.created || iso())
  }));
  if (!THEMES[s.theme]) s.theme = 'pink';
  s.msgs = DEFAULTS().msgs.map((m, i) => String((d.msgs || [])[i] || m));
  return s;
}
function load() {
  const raw = localStorage.getItem(KEY);
  if (!raw) return DEFAULTS();
  try { return clean(JSON.parse(raw)); }
  catch (e) { localStorage.setItem(KEY + '-damaged', raw); return DEFAULTS(); }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch (e) { alert('Could not save. Check your iPhone storage.'); }
}

/* ---------- dates (always local time) ---------- */
function iso(d = new Date()) {
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-');
}
const date = k => new Date(k + 'T12:00:00');
const shift = (k, n) => { const d = date(k); d.setDate(d.getDate() + n); return iso(d); };
const nice = (k, o = { weekday: 'long', month: 'long', day: 'numeric' }) => date(k).toLocaleDateString('en', o);

let S = load(), today = iso(), sel = today, month = today.slice(0, 7), tab = 'today', draft = null;
const $ = q => document.querySelector(q);
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

/* ---------- calculations ---------- */
const count = (h, k) => (S.log[k] || {})[h.id] || 0;
const isDone = (h, k) => count(h, k) >= h.goal;
const due = (h, k) => h.days.includes(date(k).getDay()) && (k >= h.created || count(h, k) > 0);
const scheduled = k => S.habits.filter(h => h.days.includes(date(k).getDay()) && (k >= h.created || k >= shift(today, -30) || count(h, k)));
function progress(keys, filter = due) {
  let done = 0, all = 0;
  keys.forEach(k => S.habits.forEach(h => { if (filter(h, k)) { all++; if (isDone(h, k)) done++; } }));
  return { done, all, pct: all ? Math.round(done / all * 100) : 0 };
}
function streak(h) {
  const first = Object.keys(S.log).filter(k => S.log[k][h.id]).sort()[0];
  if (!first) return 0;
  let n = 0;
  for (let k = today; k >= first; k = shift(k, -1)) {
    if (!h.days.includes(date(k).getDay())) continue;
    if (isDone(h, k)) n++; else if (k !== today) break;
  }
  return n;
}

/* ---------- views ---------- */
function list(k) {
  const hs = scheduled(k);
  if (!hs.length) return `<p class="card center soft">${S.habits.length ? 'A rest day. Nothing scheduled ✿' : 'Add your first little habit below ♡'}</p>`;
  return hs.map(h => {
    const c = count(h, k), ok = isDone(h, k);
    return `<button class="habit ${ok ? 'done' : ''}" data-a="toggle" data-v="${h.id}" data-d="${k}" aria-pressed="${ok}">
      <span class="ico">${esc(h.icon)}</span><span class="grow">${esc(h.name)}
      <small>${h.goal > 1 ? `${c} of ${h.goal} ${esc(h.unit)} · ` : h.unit ? esc(h.unit) + ' · ' : ''}${streak(h)} day streak</small></span>
      <span class="tick">${ok ? '✓' : h.goal > 1 ? '+' : ''}</span></button>`;
  }).join('');
}
function bloom(pct) {
  const petals = [0,1,2,3,4,5,6,7].map(i => `<ellipse class="${pct >= (i + 1) * 12.5 - 1 ? 'on' : ''}" cx="75" cy="33" rx="19" ry="31" transform="rotate(${i * 45} 75 75)"/>`).join('');
  return `<svg class="bloom" viewBox="0 0 150 150" role="img" aria-label="${pct}% complete">${petals}<circle cx="75" cy="75" r="31" fill="#fff8f1"/><text x="75" y="83" text-anchor="middle" font-size="22" fill="#4b3b47">${pct}%</text></svg>`;
}
const views = {
  today() {
    const hs = scheduled(today), done = hs.filter(h => isDone(h, today)).length;
    const pct = hs.length ? Math.round(done / hs.length * 100) : 0;
    const msg = S.msgs[pct === 100 ? 3 : pct >= 50 ? 2 : pct > 0 ? 1 : 0];
    return `<div class="center"><small>${esc(S.title)}</small><h1>Hello, ${esc(S.name)} ♡</h1>
      <p class="soft">Let’s make today beautiful.</p>${bloom(pct)}<p class="serif">${nice(today)}</p>
      <div class="bar"><i style="width:${pct}%"></i></div><small>${done} of ${hs.length} habits complete</small></div>
      <h2>Today’s habits</h2>${list(today)}
      <button class="btn wide" data-a="edit">Add new habit</button>
      <p class="center serif soft" style="margin-top:28px">${esc(msg)}</p>`;
  },
  calendar() {
    const first = date(month + '-01'), y = first.getFullYear(), m = first.getMonth();
    let cells = DAYS.map(d => `<small>${d}</small>`).join('') + '<span></span>'.repeat(first.getDay());
    for (let i = 1; i <= new Date(y, m + 1, 0).getDate(); i++) {
      const k = month + '-' + String(i).padStart(2, '0'), p = progress([k]);
      cells += `<button class="day ${k === sel ? 'sel' : ''} ${k === today ? 'today' : ''}" data-a="day" data-v="${k}" ${k > today ? 'disabled' : ''}
        style="background:${p.done ? `color-mix(in srgb,var(--main) ${15 + p.pct * .35}%,#fff)` : 'transparent'}" aria-label="${nice(k)}, ${p.pct}%">${p.pct === 100 ? '✿' : i}</button>`;
    }
    const recent = Object.keys(S.log).sort().reverse().map(k => {
      const names = S.habits.filter(h => isDone(h, k)).map(h => esc(h.icon + ' ' + h.name));
      return names.length ? `<p style="margin:8px 0"><b class="serif">${nice(k, { month: 'short', day: 'numeric', year: 'numeric' })}</b><small>${names.join(', ')}</small></p>` : '';
    }).filter(Boolean).slice(0, 14).join('');
    return `<h1>Calendar ✿</h1><div class="card" style="margin-top:16px"><div class="row">
      <button data-a="month" data-v="-1" aria-label="Previous month">‹</button>
      <b class="grow center serif">${nice(month + '-01', { month: 'long', year: 'numeric' })}</b>
      <button data-a="month" data-v="1" aria-label="Next month">›</button></div><div class="grid">${cells}</div></div>
      <h2>${nice(sel)}</h2><p class="soft" style="margin-bottom:10px">${progress([sel], (h, k) => scheduled(k).includes(h)).pct}% complete. Tap a habit to update it.</p>${list(sel)}
      <h2>Completion history</h2><div class="card">${recent || '<p class="soft">Your completed habits will appear here.</p>'}</div>`;
  },
  statistics() {
    const monday = shift(today, -((date(today).getDay() + 6) % 7));
    const week = [0,1,2,3,4,5,6].map(i => shift(monday, i));
    const mon = Array.from({ length: date(today).getDate() }, (_, i) => today.slice(0, 8) + String(i + 1).padStart(2, '0'));
    const total = Object.keys(S.log).reduce((n, k) => n + S.habits.filter(h => isDone(h, k)).length, 0);
    const w = progress(week.filter(k => k <= today));
    return `<h1>Statistics ☆</h1><div class="two">
      <div class="card"><span class="big serif">${progress(mon).pct}%</span><small>this month</small></div>
      <div class="card"><span class="big serif">${total}</span><small>total completions</small></div></div>
      <h2>This week, ${w.pct}%</h2><div class="card chart">${week.map(k => {
        const p = k > today ? 0 : progress([k]).pct;
        return `<div><span>${p}%</span><i style="height:${p * .7}%"></i>${DAYS[date(k).getDay()]}</div>`;
      }).join('')}</div><h2>Habit streaks</h2>${S.habits.map(h => {
        const p = progress(mon, (x, k) => x === h && due(x, k));
        return `<div class="card" style="margin-bottom:10px">${esc(h.icon)} <b>${esc(h.name)}</b><small>${streak(h)} day streak, ${p.done} of ${p.all} this month</small><div class="bar"><i style="width:${p.pct}%"></i></div></div>`;
      }).join('') || '<p class="soft">Add a habit to see its streak.</p>'}`;
  },
  settings() {
    const labels = ['No habits done yet', 'Under half done', 'Half or more', 'All done'];
    return `<h1>Settings ⚙</h1><h2>About you</h2><div class="card">
      <label>Nickname<input data-s="name" maxlength="30" value="${esc(S.name)}"></label>
      <label>App name<input data-s="title" maxlength="40" value="${esc(S.title)}"></label></div>
      <h2>Theme color</h2><div class="row">${Object.entries(THEMES).map(([n, c]) => `<button class="sw ${S.theme === n ? 'sel' : ''}" style="background:${c}" data-a="theme" data-v="${n}" aria-label="${n}"></button>`).join('')}</div>
      <h2>Manage habits</h2>${S.habits.map(h => `<div class="card row" style="margin-bottom:8px;padding:8px 12px">
        <span class="grow">${esc(h.icon)} ${esc(h.name)}</span>
        <button data-a="up" data-v="${h.id}" aria-label="Move up">↑</button><button data-a="down" data-v="${h.id}" aria-label="Move down">↓</button>
        <button data-a="edit" data-v="${h.id}">Edit</button></div>`).join('')}
      <button class="btn wide" data-a="edit">Add new habit</button>
      <h2>Motivational messages</h2><div class="card">${S.msgs.map((m, i) => `<label>${labels[i]}<input data-m="${i}" value="${esc(m)}"></label>`).join('')}</div>
      <h2>Backup</h2><button class="btn alt wide" data-a="export">Export backup</button>
      <button class="btn alt wide" data-a="import">Import backup</button>
      <button class="wide" data-a="reset">Reset all data</button>`;
  }
};
function render() {
  document.documentElement.dataset.theme = S.theme;
  document.title = S.title;
  $('#view').innerHTML = views[tab]();
  $('#nav').innerHTML = [['today','♡'],['calendar','✿'],['statistics','☆'],['settings','⚙']].map(([t, i]) =>
    `<button class="${t === tab ? 'sel' : ''}" data-a="tab" data-v="${t}"><b>${i}</b>${t[0].toUpperCase() + t.slice(1)}</button>`).join('');
}

/* ---------- habit editor ---------- */
function editor() {
  const h = draft;
  $('#sheet').innerHTML = `<form><h2 style="margin-top:0">${h.id ? 'Edit habit' : 'New habit'}</h2>
    <label>Name<input name="name" maxlength="60" required value="${esc(h.name)}"></label>
    <label>Icon (or type any emoji)<input name="icon" maxlength="8" value="${esc(h.icon)}"></label>
    <div class="icons">${ICONS.map(i => `<button type="button" class="${i === h.icon ? 'sel' : ''}" data-a="icon" data-v="${i}">${i}</button>`).join('')}</div>
    <label>Repeat on (select all for every day)</label>
    <div class="grid days">${DAYS.map((d, i) => `<button type="button" class="${h.days.includes(i) ? 'sel' : ''}" aria-pressed="${h.days.includes(i)}" data-a="wd" data-v="${i}">${d}</button>`).join('')}</div>
    <label>Daily goal (times per day)<input name="goal" type="number" inputmode="numeric" min="1" max="999" value="${h.goal}"></label>
    <label>Goal unit (optional)<input name="unit" maxlength="20" placeholder="glasses, pages…" value="${esc(h.unit)}"></label>
    <button class="btn wide">Save habit</button><button type="button" class="btn alt wide" data-a="close">Cancel</button>
    ${h.id ? '<button type="button" class="wide" data-a="delete">Delete habit</button>' : ''}</form>`;
  $('#sheet').hidden = false;
}
const keep = () => { const f = $('#sheet form'); ['name','icon','goal','unit'].forEach(n => draft[n] = f.elements[n].value); };
const close = () => { $('#sheet').hidden = true; draft = null; };

/* ---------- actions ---------- */
async function backup() {
  const name = `little-days-${today}.json`, file = new File([JSON.stringify(S, null, 2)], name, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file] }); } catch (e) { /* share cancelled */ }
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = name; a.click();
}
const actions = {
  tab(v) { tab = v; if (v === 'calendar') { sel = today; month = today.slice(0, 7); } scrollTo(0, 0); },
  toggle(id, el) {
    const h = S.habits.find(x => x.id === id), k = el.dataset.d;
    const day = S.log[k] || (S.log[k] = {}); // one entry per habit per date: no duplicates
    if (isDone(h, k)) delete day[id]; else day[id] = count(h, k) + 1;
    save();
  },
  day(v) { sel = v; },
  month(v) { const d = date(month + '-01'); d.setMonth(d.getMonth() + +v); month = iso(d).slice(0, 7); },
  theme(v) { S.theme = v; save(); },
  up(id) { move(id, -1); }, down(id) { move(id, 1); },
  edit(id) {
    const h = S.habits.find(x => x.id === id);
    draft = h ? { ...h, days: [...h.days] } : { name: '', icon: '🌸', days: [0,1,2,3,4,5,6], goal: 1, unit: '' };
    editor(); return false;
  },
  icon(v) { keep(); draft.icon = v; editor(); return false; },
  wd(v) { keep(); v = +v; draft.days = draft.days.includes(v) ? draft.days.filter(d => d !== v) : [...draft.days, v]; editor(); return false; },
  close() { close(); return false; },
  delete() {
    if (!confirm('Delete this habit and its history?')) return false;
    S.habits = S.habits.filter(h => h.id !== draft.id);
    Object.values(S.log).forEach(d => delete d[draft.id]);
    save(); close();
  },
  export() { backup(); return false; },
  import() { $('#file').click(); return false; },
  reset() { if (confirm('Erase all habits, history and settings? This cannot be undone.')) { S = DEFAULTS(); save(); } }
};
function move(id, n) {
  const i = S.habits.findIndex(h => h.id === id), j = i + n;
  if (j < 0 || j >= S.habits.length) return;
  [S.habits[i], S.habits[j]] = [S.habits[j], S.habits[i]]; save();
}
function newDay() {
  const now = iso();
  if (now === today) return;
  if (sel === today) { sel = now; month = now.slice(0, 7); }
  today = now; if (!draft) render();
}
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]');
  if (!el) return;
  newDay();
  const y = scrollY;
  if (actions[el.dataset.a](el.dataset.v, el) !== false) { render(); if (el.dataset.a !== 'tab') scrollTo(0, y); }
});
document.addEventListener('input', e => { // autosave text settings
  const { s, m } = e.target.dataset;
  if (s) S[s] = e.target.value; else if (m) S.msgs[m] = e.target.value; else return;
  save(); document.title = S.title;
});
$('#sheet').addEventListener('submit', e => {
  e.preventDefault(); keep();
  if (!draft.name.trim()) return alert('Give your habit a name.');
  if (!draft.days.length) return alert('Choose at least one day.');
  const h = { ...draft, name: draft.name.trim(), icon: draft.icon.trim() || '🌸', goal: Math.min(999, Math.max(1, parseInt(draft.goal) || 1)) };
  if (h.id) S.habits[S.habits.findIndex(x => x.id === h.id)] = h;
  else S.habits.push({ ...h, id: 'h' + Date.now().toString(36), created: today });
  save(); close(); render();
});
$('#file').addEventListener('change', async e => {
  const f = e.target.files[0];
  if (!f) return;
  try {
    const data = clean(JSON.parse(await f.text()));
    if (confirm('Replace your current data with this backup?')) { S = data; save(); render(); }
  } catch (err) { alert('That file is not a valid My Little Days backup.'); }
  e.target.value = '';
});
document.addEventListener('visibilitychange', newDay);
setInterval(newDay, 30000);
render();
if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('service-worker.js');
