'use strict';
/* ---------- Hilfsfunktionen ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const escRe = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const nid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pad = n => String(n).padStart(2, '0');
const dstr = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseD = s => { const p = String(s).split('-').map(Number); return new Date(p[0], (p[1] || 1) - 1, p[2] || 1); };
const today = () => dstr(new Date());
const addDays = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return dstr(d); };
const dow = s => { const g = parseD(s).getDay(); return g === 0 ? 7 : g; };
const diffDays = (a, b) => Math.round((parseD(b) - parseD(a)) / 864e5);
const startOfWeek = s => addDays(s, 1 - dow(s));
const maxDay = (a, b) => (a > b ? a : b);
const nowIso = () => new Date().toISOString();
const WD = ['', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
const WDS = ['', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const MON = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const MONS = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sep.', 'Okt.', 'Nov.', 'Dez.'];
const fmtShort = s => { const d = parseD(s); return `${WDS[dow(s)]}, ${d.getDate()}. ${MONS[d.getMonth()]}`; };
const fmtLong = s => { const d = parseD(s); return `${WD[dow(s)]}, ${d.getDate()}. ${MON[d.getMonth()]}`; };
function relDay(s) { const n = diffDays(today(), s); if (n === 0) return 'Heute'; if (n === 1) return 'Morgen'; if (n === 2) return 'Übermorgen'; if (n === -1) return 'Gestern'; return fmtShort(s); }
const relLow = s => relDay(s).replace(/^(Heute|Morgen|Übermorgen|Gestern)$/, x => x.toLowerCase());
function relDayLong(s) { const n = diffDays(today(), s); const pre = n === 0 ? 'Heute · ' : n === 1 ? 'Morgen · ' : ''; return pre + fmtLong(s); }
const addMin = (t, m) => { const p = String(t).split(':').map(Number); let x = p[0] * 60 + (p[1] || 0) + m; if (x > 1439) x = 1439; return `${pad(Math.floor(x / 60))}:${pad(x % 60)}`; };
function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
const fmtNum = n => (Math.round(n * 100) / 100).toLocaleString('de-DE');
const groupBy = (arr, k) => arr.reduce((m, x) => { (m[x[k]] = m[x[k]] || []).push(x); return m; }, {});
const byTitle = (a, b) => String(a.title || '').localeCompare(String(b.title || ''), 'de');
function addMonths(s, n) { const d = parseD(s); const day = d.getDate(); const t = new Date(d.getFullYear(), d.getMonth() + n, 1); const last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate(); t.setDate(Math.min(day, last)); return dstr(t); }
const fmtEur = c => (Math.round(c || 0) / 100).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
function parseMoney(v) {
  let s = String(v == null ? '' : v).trim().replace(/[€\s\u00a0]/g, '');
  if (!s) return null;
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.'); else s = s.replace(',', '.');
  if (!/^\d*\.?\d*$/.test(s)) return null;
  const n = parseFloat(s); if (!isFinite(n) || n < 0 || n > 1e7) return null;
  return Math.round(n * 100);
}
const timeOf = iso => { const d = new Date(iso); return isNaN(d) ? '' : `${pad(d.getHours())}:${pad(d.getMinutes())}`; };

/* ---------- Zustand ---------- */
const S = {
  db: null, user: null, mcp: null, uid: null, owner: false, canWrite: null, readOnly: false, avail: 'wait', slow: false,
  cfg: null, album: null, me: null, tasks: [], log: [], events: [], ext: [], shop: [], recent: [], recipes: [], meals: [], waste: [], stores: [],
  outbox: null, wsync: null, sstate: null,
  loaded: new Set(), tab: 'heute', calMonth: null, calDay: null, store: null, essen: 'plan', week: 0,
  sheet: null, justDone: null, syncing: false, syncErr: '', wiz: null,
  money: [], konten: [], konto: null, kMore: 0, contracts: [], pins: [], lists: [], stock: [], stockOn: true, budget: null, quick: null, assets: null, sample: null,
  sub: null, gMonth: null, reading: false, pinPrev: null, lastShop: null, recCat: '', haveOn: false, have: [], recRnd: false, recSeed: (Math.random() * 4294967296) >>> 0,
};
const DEF = {
  goal: { target: 100, reward: 'Pizzaabend', start: '2026-11-23T00:00:00.000Z', round: 1 },
  waste: { who: 'any', time: '19:00', types: { R: true, W: true, P: true } },
};
const cfg = () => S.cfg || {};
const goal = () => Object.assign({}, DEF.goal, cfg().goal || {});
const wasteCfg = () => { const w = cfg().waste || {}; return Object.assign({}, DEF.waste, w, { types: Object.assign({}, DEF.waste.types, w.types || {}) }); };
const catName = () => ((cfg().cat || {}).name || 'Katzi');
/* Genitiv: „Niklas’ Planer“, „Isabells Planer“ */
const genOf = n => (/[sßxz]$/i.test(n) ? n + '’' : n + 's');
function memberName(k) { const m = (cfg().members || {})[k]; return (m && m.name) || (k === 'niklas' ? 'Niklas' : k === 'isabell' ? 'Isabell' : ''); }
function localMe() { try { return JSON.parse(localStorage.getItem('uz-me') || '{}'); } catch (e) { return {}; } }
const myPrefs = () => Object.assign({}, localMe(), S.me || {});
const meId = () => { const m = myPrefs().member; return m === 'niklas' || m === 'isabell' ? m : (S.owner ? 'niklas' : 'isabell'); };
async function saveMe(partial) { const next = Object.assign({}, myPrefs(), partial); try { localStorage.setItem('uz-me', JSON.stringify(next)); } catch (e) { /* egal */ } if (S.uid) await put(`data/users/${S.uid}/me`, next); else { S.me = next; schedule(); } }
const otherId = k => (k === 'niklas' ? 'isabell' : 'niklas');
const WHO_COL = { niklas: 'var(--niklas)', isabell: 'var(--isabell)', both: 'var(--both)', any: 'var(--info)', info: 'var(--info)', rotate: 'var(--info)' };
function whoLabel(w) { if (w === 'both') return 'Beide'; if (w === 'rotate') return 'Abwechselnd'; if (w === 'niklas' || w === 'isabell') return memberName(w); return 'Egal wer'; }
const taskWho = t => (t.who === 'rotate' ? (t.rot || 'niklas') : (t.who || 'any'));

/* ---------- Speicher ---------- */
const wqueue = new Map();
function wq(path, fn) {
  const prev = wqueue.get(path) || Promise.resolve();
  const next = prev.catch(() => {}).then(fn);
  wqueue.set(path, next);
  next.catch(() => {}).then(() => { if (wqueue.get(path) === next) wqueue.delete(path); });
  return next;
}
const plain = o => JSON.parse(JSON.stringify(o));
function writeErr(e) {
  console.warn('Speichern', e);
  const c = e && e.code;
  if (c === 'invalid_argument' && S.canWrite == null) { S.readOnly = true; document.body.classList.add('ro'); }
  toast(c === 'quota_exceeded' ? 'Der Speicher ist voll – bitte alte Einträge löschen.'
    : c === 'resource_exhausted' ? 'Gerade zu viele Änderungen auf einmal – gleich nochmal versuchen.'
    : c === 'revoked' ? 'Der Zugriff auf den Planer wurde beendet.'
    : c === 'invalid_argument' ? 'Du kannst hier leider nichts ändern.'
    : 'Speichern hat nicht geklappt. Bist du online?');
  return false;
}
function noDb() { toast('Der Planer ist gerade nicht mit eurem Speicher verbunden.'); return Promise.resolve(false); }
const put = (path, data) => (S.db ? wq(path, () => S.db.doc(path).set(plain(data))).then(() => true, writeErr) : noDb());
const patch = (path, data) => (S.db ? wq(path, () => S.db.doc(path).update(plain(data))).then(() => true, writeErr) : noDb());
const del = path => (S.db ? wq(path, () => S.db.doc(path).delete()).then(() => true, writeErr) : noDb());
const stripId = o => { const c = Object.assign({}, o); delete c.id; return c; };

function subCol(key, q) {
  q.onSnapshot(snap => { S[key] = snap.docs.map(d => Object.assign({ id: d.id }, d.data())); S.loaded.add(key); schedule(); },
    err => { console.warn(key, err); S.loaded.add(key); schedule(); });
}
function subDoc(key, path) {
  S.db.doc(path).onSnapshot(snap => { S[key] = snap.exists ? Object.assign({}, snap.data()) : null; S.loaded.add(key); schedule(); if (key === 'sstate') maybeAutoSync(); },
    err => { console.warn(key, err); S.loaded.add(key); schedule(); });
}
let rafPending = false;
function schedule() { if (rafPending) return; rafPending = true; requestAnimationFrame(() => { rafPending = false; try { renderAll(); } catch (e) { console.error(e); } }); }

/* ---------- Toast & Blatt ---------- */
let toastTimer = null;
function toast(msg, undo, label) {
  const el = $('#toast');
  el.innerHTML = `<span>${esc(msg)}</span>${undo ? `<button type="button" id="toast-undo">${esc(label || 'Rückgängig')}</button>` : ''}`;
  el.classList.add('show'); document.body.classList.add('toasting');
  clearTimeout(toastTimer);
  if (undo) $('#toast-undo').onclick = () => { hideToast(); undo(); };
  toastTimer = setTimeout(hideToast, undo ? 6500 : 3200);
}
function hideToast() { $('#toast').classList.remove('show'); document.body.classList.remove('toasting'); }
let lastFocus = null;
function openSheet(title, html, mount) {
  lastFocus = document.activeElement;
  $('#sheet-title').textContent = title;
  const body = $('#sheet-body');
  body.onclick = null; body.onchange = null; body.oninput = null;
  body.innerHTML = html;
  $('.sheet').scrollTop = 0;
  const w = $('#sheetwrap'); w.hidden = false;
  S.sheet = { title };
  requestAnimationFrame(() => requestAnimationFrame(() => w.classList.add('open')));
  if (mount) mount($('#sheet-body'));
  setTimeout(() => { const f = $('#sheet-body [autofocus]'); if (f) f.focus(); }, 280);
}
function closeSheet() {
  const w = $('#sheetwrap'); if (w.hidden) return;
  w.classList.remove('open'); S.sheet = null; S.wiz = null;
  setTimeout(() => { if (!S.sheet) { w.hidden = true; $('#sheet-body').innerHTML = ''; } }, 260);
  if (lastFocus && lastFocus.focus) try { lastFocus.focus(); } catch (e) { /* ignorieren */ }
}

/* ---------- Symbole ---------- */
const ICON = {
  paw: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><ellipse cx="12" cy="16.2" rx="5.3" ry="4.5"/><circle cx="5.5" cy="10" r="2.35"/><circle cx="9.6" cy="6.1" r="2.35"/><circle cx="14.4" cy="6.1" r="2.35"/><circle cx="18.5" cy="10" r="2.35"/></svg>',
  cal: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><rect x="3.5" y="5" width="17" height="15.5" rx="3.2"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
  bag: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l-1.2 11.4a2 2 0 0 1-2 1.6H8.2a2 2 0 0 1-2-1.6z"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/></svg>',
  pot: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10h16v4.5A5.5 5.5 0 0 1 14.5 20h-5A5.5 5.5 0 0 1 4 14.5z"/><path d="M2 10h2M20 10h2M9.5 6.8c0-1.2 1.2-1.6 1.2-2.8M13.5 6.8c0-1.2 1.2-1.6 1.2-2.8"/></svg>',
  sliders: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.4"/><circle cx="9" cy="17" r="2.4"/></svg>',
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  ext: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-9 9M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/></svg>',
  copy: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"><rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>',
  left: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  right: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
  up: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 15l7-7 7 7"/></svg>',
  down: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 9l7 7 7-7"/></svg>',
  sync: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 0 0-14.6-4.5M4 4v4h4M4 13a8 8 0 0 0 14.6 4.5M20 20v-4h-4"/></svg>',
  file: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"><path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5"/></svg>',
  more: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1"><rect x="4" y="4" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="2"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="2"/><circle cx="16.75" cy="16.75" r="3.4"/></svg>',
  euro: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M17.5 6.6A7 7 0 1 0 17.5 17.4"/><path d="M4.5 10.2h9M4.5 13.8h9"/></svg>',
  doc: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>',
  pin: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3.5h6l-1 5 3.5 3.5h-11L10 8.5z"/><path d="M12 12v8.5"/></svg>',
  list: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6.5l1.6 1.6L8.5 5M4 12.5l1.6 1.6 2.9-3.1M4 18.5l1.6 1.6 2.9-3.1M11.5 7h8.5M11.5 13h8.5M11.5 19h8.5"/></svg>',
  camera: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"><path d="M4 8h3.2l1.6-2.5h6.4L16.8 8H20v11H4z"/><circle cx="12" cy="13.2" r="3.4"/></svg>',
  heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3s-7.6-4.6-7.6-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.6 2.5c0 5.6-7.6 10.2-7.6 10.2z" fill="currentColor"/></svg>',
  image: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"><rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="M4 17.5l5-4.5 3.5 3 3-2.5 4.5 4"/></svg>',
  clip: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M16.5 7.5l-7.2 7.2a1.8 1.8 0 0 0 2.5 2.5l7.4-7.4a3.6 3.6 0 0 0-5.1-5.1l-7.6 7.6a5.4 5.4 0 0 0 7.6 7.6l6.2-6.2"/></svg>',
  shuffle: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3.5h4.5V8M4 20 20.5 3.5M20.5 16v4.5H16M15 15l5.5 5.5M4 4l5 5"/></svg>',
  jar: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M7.5 3.5h9v3h-9z"/><path d="M7 6.5h10l1.5 3v9a2.5 2.5 0 0 1-2.5 2.5H8a2.5 2.5 0 0 1-2.5-2.5v-9z"/><path d="M5.5 12.5h13"/></svg>',
};
const BOWL = '<svg viewBox="0 0 48 30" aria-hidden="true"><ellipse cx="24" cy="9.5" rx="19.5" ry="5" fill="#8E5B3B"/><g fill="#C9823F"><circle cx="15" cy="7.4" r="2.7"/><circle cx="21.5" cy="5.8" r="2.7"/><circle cx="28.5" cy="6.4" r="2.7"/><circle cx="34" cy="8.6" r="2.5"/><circle cx="18.6" cy="9.8" r="2.4"/><circle cx="25.8" cy="9.6" r="2.4"/></g><path d="M3 10 H45 L39.5 27.5 H8.5 Z" fill="var(--teal)"/><path d="M8 16.5 H40" stroke="rgba(255,255,255,.35)" stroke-width="2.4"/></svg>';

/* ---------- Katzi (eigene Zeichnung, dreifarbige Glückskatze) ---------- */
const KC = { w: '#FFFDF8', ws: '#EBDFD1', o: '#E8893C', b: '#6E4B36', bs: '#47301F', p: '#F2B9B4', n: '#E58F98', e: '#2B211B', iris: '#D9B84A' };
function catWalk(id) {
  return `<svg viewBox="0 0 120 84" aria-hidden="true">
<path class="tail" d="M29 44 C 13 42 7 28 15 14" fill="none" stroke="${KC.b}" stroke-width="7.5" stroke-linecap="round"/>
<path d="M10.6 26 l6.4 -1.4 M12.4 34.6 l6.6 .4" stroke="${KC.bs}" stroke-width="2.2" stroke-linecap="round"/>
<g class="la"><rect x="33" y="48" width="8" height="24" rx="4" fill="${KC.ws}"/></g>
<g class="lb"><rect x="74" y="48" width="8" height="24" rx="4" fill="${KC.ws}"/></g>
<clipPath id="wb${id}"><ellipse cx="55" cy="46" rx="33" ry="16"/></clipPath>
<ellipse cx="55" cy="46" rx="33" ry="16" fill="${KC.w}"/>
<g clip-path="url(#wb${id})"><ellipse cx="60" cy="34" rx="27" ry="11" fill="${KC.o}"/><ellipse cx="29" cy="40" rx="16" ry="12" fill="${KC.b}"/><path d="M22 31 l4 10 M29 29.5 l3 11 M36 30.5 l2 9" stroke="${KC.bs}" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="57" cy="60" rx="32" ry="7" fill="${KC.ws}"/></g>
<g class="lb"><rect x="27" y="49" width="9" height="25" rx="4.5" fill="${KC.o}"/><rect x="27" y="67" width="9" height="7" rx="3.5" fill="${KC.w}"/></g>
<g class="la"><rect x="69" y="49" width="9" height="25" rx="4.5" fill="${KC.w}" stroke="${KC.ws}" stroke-width=".8"/></g>
<path d="M77 22 L79 6 L90 17 Z" fill="${KC.b}"/><path d="M90 16 L98 3 L101.5 19 Z" fill="${KC.o}"/><path d="M93.5 15 L97.5 8 L99.5 17 Z" fill="${KC.p}"/>
<clipPath id="wh${id}"><circle cx="89" cy="31" r="15"/></clipPath>
<circle cx="89" cy="31" r="15" fill="${KC.w}"/>
<g clip-path="url(#wh${id})"><ellipse cx="83" cy="22" rx="15" ry="11" fill="${KC.b}"/><ellipse cx="98" cy="22" rx="9" ry="8" fill="${KC.o}"/><path d="M78 14 l2.5 6 M84.5 12 l1 6" stroke="${KC.bs}" stroke-width="2" stroke-linecap="round"/></g>
<ellipse cx="98" cy="37" rx="7.5" ry="5.5" fill="${KC.w}"/>
<ellipse cx="93.5" cy="29" rx="2.7" ry="3.1" fill="${KC.iris}"/><ellipse cx="94" cy="29.3" rx="1.2" ry="2.6" fill="${KC.e}"/>
<path d="M103 33 l2.8 1 -2.3 1.8 z" fill="${KC.n}"/>
<path d="M101.5 38 q2 1.4 4 0" stroke="#8A6A58" stroke-width="1.1" fill="none" stroke-linecap="round"/>
<path d="M100 35.5 l13 -2.5 M100 37 l13 .8" stroke="#CDBDAA" stroke-width=".9"/>
</svg>`;
}
function catSleep(id) {
  return `<svg viewBox="0 0 140 64" aria-hidden="true">
<path d="M26 44 C 10 46 4 54 14 60" fill="none" stroke="${KC.b}" stroke-width="7" stroke-linecap="round"/>
<g class="bodyg"><clipPath id="sb${id}"><ellipse cx="62" cy="42" rx="40" ry="15"/></clipPath>
<ellipse cx="62" cy="42" rx="40" ry="15" fill="${KC.w}"/>
<g clip-path="url(#sb${id})"><ellipse cx="64" cy="31" rx="36" ry="12" fill="${KC.o}"/><ellipse cx="30" cy="38" rx="16" ry="12" fill="${KC.b}"/><path d="M23 29 l4 10 M30 27.5 l3 11 M37 28.5 l2 9" stroke="${KC.bs}" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="62" cy="55" rx="40" ry="6" fill="${KC.ws}"/></g></g>
<rect x="14" y="48" width="26" height="8" rx="4" fill="${KC.o}"/><rect x="10" y="48" width="9" height="8" rx="4" fill="${KC.w}"/>
<rect x="96" y="48" width="34" height="8" rx="4" fill="${KC.w}" stroke="${KC.ws}" stroke-width=".8"/>
<rect x="92" y="53" width="40" height="8" rx="4" fill="${KC.w}" stroke="${KC.ws}" stroke-width=".8"/>
<path d="M97 33 L100 19 L109 29 Z" fill="${KC.b}"/><path d="M109 29 L118 19 L119 33 Z" fill="${KC.o}"/>
<clipPath id="sh${id}"><circle cx="108" cy="42" r="13"/></clipPath>
<circle cx="108" cy="42" r="13" fill="${KC.w}"/>
<g clip-path="url(#sh${id})"><ellipse cx="103" cy="34" rx="14" ry="10" fill="${KC.b}"/><ellipse cx="116" cy="35" rx="7" ry="7" fill="${KC.o}"/></g>
<ellipse cx="113" cy="48" rx="7" ry="5" fill="${KC.w}"/>
<path d="M105.5 41 q3 2.6 6 0" stroke="${KC.e}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
<path d="M118.5 44.5 l2.4 .8 -2 1.6 z" fill="${KC.n}"/>
<g class="zzz" fill="var(--teal2)" font-family="Nunito,sans-serif" font-weight="900"><text x="120" y="17" font-size="15">z</text><text x="130" y="7" font-size="11">z</text></g>
</svg>`;
}
function catCurl(id) {
  return `<svg viewBox="0 0 90 60" aria-hidden="true">
<g class="bodyg"><clipPath id="cb${id}"><ellipse cx="44" cy="38" rx="32" ry="19"/></clipPath>
<ellipse cx="44" cy="38" rx="32" ry="19" fill="${KC.w}"/>
<g clip-path="url(#cb${id})"><ellipse cx="40" cy="26" rx="30" ry="13" fill="${KC.o}"/><ellipse cx="22" cy="34" rx="14" ry="14" fill="${KC.b}"/><path d="M14 27 l4 9 M21 25 l3 10" stroke="${KC.bs}" stroke-width="2.3" stroke-linecap="round"/></g></g>
<path d="M14 46 C 22 58 56 60 70 50" fill="none" stroke="${KC.b}" stroke-width="7" stroke-linecap="round"/>
<path d="M55 31 L57 19 L65 27 Z" fill="${KC.b}"/><path d="M65 27 L74 19 L74 32 Z" fill="${KC.o}"/>
<clipPath id="ch${id}"><circle cx="64" cy="39" r="12"/></clipPath>
<circle cx="64" cy="39" r="12" fill="${KC.w}"/>
<g clip-path="url(#ch${id})"><ellipse cx="60" cy="31" rx="13" ry="9" fill="${KC.b}"/><ellipse cx="71" cy="32" rx="6" ry="6" fill="${KC.o}"/></g>
<ellipse cx="67" cy="45" rx="6" ry="4.5" fill="${KC.w}"/>
<path d="M60.5 38.5 q2.8 2.2 5.6 0" stroke="${KC.e}" stroke-width="1.7" fill="none" stroke-linecap="round"/>
<g class="zzz" fill="var(--teal2)" font-family="Nunito,sans-serif" font-weight="900"><text x="74" y="16" font-size="14">z</text><text x="83" y="7" font-size="10">z</text></g>
</svg>`;
}
function accSvg(a) {
  switch (a) {
    case 'muetze': return '<path d="M24 30 C 24 4 76 4 76 30 Z" fill="#2C8A8F"/><path d="M34 10 v16 M42 7 v19 M50 6 v20 M58 7 v19 M66 10 v16" stroke="#1F6B70" stroke-width="2"/><rect x="21" y="25" width="58" height="10" rx="5" fill="#1F6B70"/><circle cx="50" cy="3" r="6.5" fill="#F2B266"/>';
    case 'schal': return '<path d="M27 63 Q50 74 73 63 L74 72 Q50 84 26 72 Z" fill="#D9742E"/><path d="M36 66 l-2 9 M46 68 l-1 10 M56 68 l1 10 M65 66 l2 9" stroke="#F6C99A" stroke-width="2.4"/><rect x="58" y="70" width="10" height="24" rx="3" fill="#D9742E" transform="rotate(-8 63 82)"/>';
    case 'brille': return '<rect x="30.5" y="36" width="17" height="11" rx="5" fill="#1D2E2D"/><rect x="52.5" y="36" width="17" height="11" rx="5" fill="#1D2E2D"/><path d="M47.5 40 h5" stroke="#1D2E2D" stroke-width="2.4"/><path d="M33 38.6 h5 M55 38.6 h5" stroke="#6F9C98" stroke-width="2" stroke-linecap="round"/>';
    case 'fliege': return '<path d="M50 67 L37 60 L37 74 Z M50 67 L63 60 L63 74 Z" fill="#C4513A"/><circle cx="50" cy="67" r="3.6" fill="#9C3B27"/>';
    case 'kranz': return '<path d="M27 26 Q50 8 73 26" fill="none" stroke="#5E9B5A" stroke-width="3"/>' + [[28, 25, '#F29BB0'], [36, 17, '#F7D35C'], [45, 13, '#FFFFFF'], [55, 13, '#F29BB0'], [64, 17, '#F7D35C'], [72, 25, '#FFFFFF']].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="5" fill="${p[2]}" stroke="#E2D3C1"/><circle cx="${p[0]}" cy="${p[1]}" r="1.8" fill="#E8893C"/>`).join('');
    case 'krone': return '<path d="M32 22 L34 4 L42 13 L50 1 L58 13 L66 4 L68 22 Z" fill="#F2C14E" stroke="#C99419" stroke-width="1.5" stroke-linejoin="round"/><circle cx="50" cy="14" r="2.6" fill="#C4513A"/><circle cx="40" cy="17" r="2" fill="#2C8A8F"/><circle cx="60" cy="17" r="2" fill="#2C8A8F"/>';
    case 'party': return '<g transform="rotate(14 60 14)"><path d="M60 -10 L46 22 L74 22 Z" fill="#2C8A8F"/><path d="M53 6 l14 4 M50 14 l20 5" stroke="#F2B266" stroke-width="3"/><circle cx="60" cy="-10" r="4.5" fill="#E5677A"/></g>';
    case 'nikolaus': return '<path d="M25 28 C 30 4 62 -6 80 10 C 86 16 88 24 86 30 L 72 22 Z" fill="#C93C30"/><path d="M24 24 Q50 18 76 24 L76 32 Q50 26 24 32 Z" fill="#FFFFFF" stroke="#E2D3C1"/><circle cx="86" cy="31" r="5.5" fill="#FFFFFF" stroke="#E2D3C1"/>';
    case 'medaille': return '<path d="M44 61 l6 12 6 -12" fill="#2C8A8F"/><circle cx="50" cy="80" r="8" fill="#F2C14E" stroke="#C99419" stroke-width="1.5"/><g fill="#C99419"><ellipse cx="50" cy="82.6" rx="3" ry="2.4"/><circle cx="46.6" cy="78.6" r="1.3"/><circle cx="49" cy="77" r="1.3"/><circle cx="51.6" cy="77" r="1.3"/><circle cx="54" cy="78.6" r="1.3"/></g>';
    default: return '';
  }
}
function catSit(id, o) {
  o = o || {};
  const mood = o.mood || 'open', acc = o.acc || null;
  const openEye = (x) => `<ellipse cx="${x}" cy="42" rx="4.4" ry="5" fill="${KC.iris}"/><ellipse cx="${x}" cy="42.4" rx="2" ry="4.1" fill="${KC.e}"/><circle cx="${x + 1.4}" cy="40.3" r="1.2" fill="#fff"/>`;
  const eyes = {
    open: openEye(40) + openEye(60),
    happy: `<path d="M35.8 44 q4.2 -6 8.4 0 M55.8 44 q4.2 -6 8.4 0" stroke="${KC.e}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
    wink: openEye(40) + `<path d="M55.8 43 q4.2 -5 8.4 0" stroke="${KC.e}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
    closed: `<path d="M35.8 42 q4.2 3.6 8.4 0 M55.8 42 q4.2 3.6 8.4 0" stroke="${KC.e}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
  }[mood] || '';
  const cape = acc === 'cape' ? '<path d="M27 60 Q 50 70 73 60 L 88 106 Q 50 112 12 106 Z" fill="#C4513A"/><path d="M27 60 Q 50 70 73 60" stroke="#9C3B27" stroke-width="3" fill="none"/>' : '';
  const paw2 = o.paw
    ? `<g class="rpaw"><ellipse cx="75" cy="64" rx="7" ry="8.6" fill="${KC.w}" stroke="${KC.ws}"/><circle cx="72" cy="60" r="1.6" fill="${KC.p}"/><circle cx="75.6" cy="58.6" r="1.6" fill="${KC.p}"/><circle cx="79" cy="61" r="1.6" fill="${KC.p}"/><ellipse cx="75.4" cy="66" rx="3" ry="2.4" fill="${KC.p}"/></g>`
    : `<ellipse cx="59" cy="103" rx="7.5" ry="5" fill="${KC.w}" stroke="${KC.ws}"/>`;
  return `<svg viewBox="0 -12 100 122" aria-hidden="true"><g class="catsit">${cape}
<path d="M70 100 C 94 100 97 78 85 68" fill="none" stroke="${KC.b}" stroke-width="7.5" stroke-linecap="round"/>
<clipPath id="tb${id}"><ellipse cx="50" cy="80" rx="27" ry="25"/></clipPath>
<ellipse cx="50" cy="80" rx="27" ry="25" fill="${KC.w}"/>
<g clip-path="url(#tb${id})"><ellipse cx="29" cy="74" rx="15" ry="23" fill="${KC.o}"/><ellipse cx="72" cy="76" rx="13" ry="21" fill="${KC.b}"/><path d="M66 63 l8 3 M64 71 l9 2.5 M65 79 l8 2.5" stroke="${KC.bs}" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="50" cy="86" rx="13.5" ry="21" fill="${KC.w}"/></g>
<ellipse cx="41" cy="103" rx="7.5" ry="5" fill="${KC.w}" stroke="${KC.ws}"/>${paw2}
<path d="M28 31 L26.5 7 L46 22 Z" fill="${KC.b}"/><path d="M54 22 L73.5 7 L72 31 Z" fill="${KC.o}"/>
<path d="M31 27 L30.5 13.5 L41.5 22.5 Z" fill="${KC.p}"/><path d="M58.5 22.5 L69.5 13.5 L69 27 Z" fill="${KC.p}"/>
<clipPath id="th${id}"><circle cx="50" cy="42" r="25"/></clipPath>
<circle cx="50" cy="42" r="25" fill="${KC.w}"/>
<g clip-path="url(#th${id})"><path d="M20 14 H50 V60 C 42 54 32 50 20 50 Z" fill="${KC.b}"/><path d="M50 14 H80 V50 C 68 50 58 54 50 60 Z" fill="${KC.o}"/><path d="M31 18 l3 8 M39 15.5 l1.5 8" stroke="${KC.bs}" stroke-width="2.2" stroke-linecap="round"/><path d="M50 15 C 46.5 28 44 38 42 47 L 58 47 C 56 38 53.5 28 50 15 Z" fill="${KC.w}"/><ellipse cx="50" cy="55" rx="14.5" ry="10.5" fill="${KC.w}"/></g>
${eyes}
<path d="M46.8 50 h6.4 l-3.2 3.4 z" fill="${KC.n}"/>
<path d="M50 53.4 q-2.6 3.2 -5.4 1.2 M50 53.4 q2.6 3.2 5.4 1.2" stroke="#8A6A58" stroke-width="1.3" fill="none" stroke-linecap="round"/>
<path d="M35 52 l-13 -2.5 M35 55 l-13 2 M65 52 l13 -2.5 M65 55 l13 2" stroke="#CDBDAA" stroke-width="1"/>
<circle cx="33.5" cy="51" r="3.4" fill="#F2A6A0" opacity=".35"/><circle cx="66.5" cy="51" r="3.4" fill="#F2A6A0" opacity=".35"/>
${accSvg(acc)}
${o.hearts ? '<g class="hearts" fill="#E5677A"><path d="M84 6 c-3-4-9-1-6 4 l6 6 6-6 c3-5-3-8-6-4z"/><path d="M14 14 c-2-3-7-1-5 3 l5 5 5-5 c2-4-3-6-5-3z"/></g>' : ''}
${o.yarn ? '<g class="yarn"><circle cx="88" cy="98" r="10" fill="#2C8A8F"/><path d="M80 94 q8 -4 16 2 M79 100 q9 4 18 -1 M84 89 q2 10 0 19" stroke="#B9E0DD" stroke-width="1.6" fill="none"/></g>' : ''}
</g></svg>`;
}
function jarSvg(id, ratio) {
  const n = Math.round(Math.max(0, Math.min(1, ratio)) * 36);
  let treats = '';
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / 6), col = i % 6;
    const x = 22 + col * 14 + (row % 2 ? 6 : 0), y = 125 - row * 12.5;
    const c = i % 3 === 0 ? '#C9823F' : (i % 2 ? '#E8A15A' : '#8E5B3B');
    treats += `<g transform="translate(${x} ${y}) rotate(${(i * 37) % 50 - 25})"><ellipse rx="6" ry="3.6" fill="${c}"/><path d="M5 0 l4 -3 v6 z" fill="${c}"/></g>`;
  }
  const shape = 'M24 34 C 16 40 13 50 13 62 V120 C13 130 21 136 31 136 H89 C99 136 107 130 107 120 V62 C107 50 104 40 96 34 Z';
  return `<svg viewBox="0 0 120 140" aria-hidden="true"><rect x="28" y="9" width="64" height="16" rx="6" fill="#6E4B36"/><rect x="24" y="22" width="72" height="9" rx="4.5" fill="#8D6449"/>
<clipPath id="jc${id}"><path d="${shape}"/></clipPath><path d="${shape}" fill="var(--tealsoft)" opacity=".75"/><g clip-path="url(#jc${id})">${treats}</g>
<path d="${shape}" fill="none" stroke="var(--teal2)" stroke-width="3"/><path d="M22 60 V108" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".5"/></svg>`;
}
const WASTE = { R: { name: 'Restmüll', color: '#5B6466' }, W: { name: 'Gelbe Tonne', color: '#E2B21C' }, P: { name: 'Papier', color: '#2F6DB5' } };
function binSvg(t) { const c = (WASTE[t] || WASTE.R).color; return `<svg class="bin" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="7.5" width="14" height="13.5" rx="2.2" fill="${c}"/><rect x="3.8" y="4.4" width="16.4" height="3.8" rx="1.7" fill="${c}" opacity=".8"/><path d="M9 11v6.5M12 11v6.5M15 11v6.5" stroke="rgba(255,255,255,.6)" stroke-width="1.5" stroke-linecap="round"/></svg>`; }
