/* ---------- Bedienung ---------- */
const SUBS = ['geld', 'vertraege', 'pinnwand', 'listen', 'vorrat'];
function setTab(t) {
  let sub = null;
  if (SUBS.includes(t)) { sub = t; t = 'mehr'; }
  if (!['heute', 'kal', 'einkauf', 'essen', 'mehr'].includes(t)) t = 'heute';
  S.tab = t; S.sub = sub;
  if (sub !== 'pinnwand') S.pinPrev = null;
  const key = sub || t;
  document.body.className = document.body.className.replace(/\btab-\S+/g, '').trim() + ' tab-' + t;
  for (const v of $$('.view')) v.hidden = v.id !== 'v-' + t;
  const cur = sub === 'geld' ? 'geld' : t; /* Finanzen hat einen eigenen Punkt in der Leiste */
  for (const b of $$('.tabbar button')) b.setAttribute('aria-current', b.dataset.tab === cur ? 'page' : 'false');
  $('#fab').hidden = t === 'einkauf' || (t === 'mehr' && (!sub || sub === 'pinnwand' || sub === 'vorrat'));
  $('#fab').setAttribute('aria-label', { heute: 'Neue Aufgabe', kal: 'Neuer Termin', essen: S.essen === 'plan' ? 'Essen für heute planen' : S.essen === 'tb' ? 'Essen eintragen' : 'Neues Rezept', geld: 'Neue Ausgabe', vertraege: 'Neuer Vertrag', listen: 'Neue Liste' }[key] || 'Neu');
  try { localStorage.setItem('uz-tab', key); } catch (e) { /* egal */ }
  if (location.hash !== '#' + key) { try { history.replaceState(null, '', '#' + key); } catch (e) { /* egal */ } }
  renderAll();
  window.scrollTo(0, 0);
}
const ACT = {
  settings: () => settingsSheet(),
  closesheet: () => closeSheet(),
  done: el => completeTask(el.dataset.id),
  undone: el => undoComplete(el.dataset.id),
  edittask: el => { const id = el.dataset.id; if (String(id).startsWith('w:')) wasteSheet(id); else taskSheet(id); },
  newtask: () => taskSheet(null),
  wasteinfo: el => wasteSheet(el.dataset.id),
  alltasks: () => allTasksSheet(),
  album: () => albumSheet(),
  redeem: () => redeem(),
  wizard: () => wizard(),
  calprev: () => { const d = parseD(S.calMonth + '-01'); d.setMonth(d.getMonth() - 1); S.calMonth = dstr(d).slice(0, 7); schedule(); },
  calnext: () => { const d = parseD(S.calMonth + '-01'); d.setMonth(d.getMonth() + 1); S.calMonth = dstr(d).slice(0, 7); schedule(); },
  calday: el => { S.calDay = el.dataset.d; if (S.calDay.slice(0, 7) !== S.calMonth) S.calMonth = S.calDay.slice(0, 7); schedule(); },
  caltoday: () => { S.calDay = today(); S.calMonth = S.calDay.slice(0, 7); schedule(); },
  newevent: () => eventSheet(null, S.calDay),
  ics: () => icsSheet(),
  openevent: el => eventSheet(el.dataset.id),
  opengcal: el => gcalSheet(el.dataset.gid, el.dataset.cal, el.dataset.day),
  openmeal: el => openPlanned(el.dataset.id),
  syncnow: () => syncGoogle(true),   /* in der App leitet das bei Bedarf zur Google-Anmeldung */
  store: el => { S.store = el.dataset.id || null; try { localStorage.setItem('uz-store', S.store || ''); } catch (e) { /* egal */ } schedule(); },
  order: el => orderSheet(el.dataset.id),
  copylist: () => copyList(),
  toggleitem: el => toggleItem(el.dataset.id),
  edititem: el => itemSheet(el.dataset.id),
  addsugg: el => { if (el.classList.contains('on')) { toast(`${el.dataset.n} steht schon auf der Liste`); return; } addItemText(el.dataset.n); const i = $('#shop-in'); if (i && i.value) { i.value = ''; renderShopSugg(); } },
  editquick: () => quickSheet(),
  shopexp: () => { const ls = S.lastShop; S.lastShop = null; expSheet(null, { title: (ls && ls.store) || 'Einkauf', cat: 'lebensmittel' }); schedule(); },
  shopnoexp: () => { S.lastShop = null; schedule(); },
  tab: el => setTab(el.dataset.t),
  settle: () => settleSheet(),
  openexp: el => expSheet(el.dataset.id),
  openpay: el => paySheet(el.dataset.id),
  budget: () => budgetSheet(),
  readpending: () => readPending(),
  dalist: el => daListSheet(el.dataset.k || null),
  danew: el => daSheet(null, el.dataset.k || null),
  openda: el => daSheet(el.dataset.id),
  konto: el => { S.konto = el.dataset.id || null; S.kMore = 0; schedule(); },
  kontonew: () => kontoSheet(null),
  kontoedit: el => kontoSheet(el.dataset.id),
  einnew: el => einSheet(null, el.dataset.id),
  openein: el => einSheet(el.dataset.id),
  kexp: el => expSheet(null, { konto: el.dataset.id }),
  kmore: () => { S.kMore = (S.kMore || 0) + 40; schedule(); },
  gprev: () => { S.gMonth = addMonths((S.gMonth || today().slice(0, 7)) + '-01', -1).slice(0, 7); schedule(); },
  gnext: () => { S.gMonth = addMonths((S.gMonth || today().slice(0, 7)) + '-01', 1).slice(0, 7); schedule(); },
  opencon: el => conSheet(el.dataset.id),
  newcon: el => conSheet(null, el.dataset.k),
  editpin: el => pinSheet(el.dataset.id),
  likepin: el => likePin(el.dataset.id),
  openlist: el => listSheet(el.dataset.id),
  newlist: el => newListFrom(el.dataset.k),
  finishshop: () => finishShop(),
  weekprev: () => { S.week--; schedule(); },
  weeknext: () => { S.week++; schedule(); },
  pickmeal: el => openPlanned(el.dataset.d, el.dataset.slot || 'main'),
  weekshop: el => weekShopSheet(el.dataset.d),
  openrecipe: el => recipeSheet(el.dataset.id, el.dataset.day ? { day: el.dataset.day } : null),
  editstock: el => stockSheet(el.dataset.id),
  stockinc: el => stockBump(el.dataset.id, 1),
  stockdec: el => stockBump(el.dataset.id, -1),
  stockgone: el => { const s = S.stock.find(x => x.id === el.dataset.id); if (s) stockSet(s, 0); },
  stocklist: el => stockToList([el.dataset.id]),
  stockalllist: () => stockToList(S.stock.filter(s => stockLow(s) && !onList(s.n)).map(s => s.id)),
  stockadd: el => stockAddText(el.dataset.n),
  stockbon: () => bonPickSheet(),
  editrecipe: el => recipeForm(el.dataset.id),
  newrecipe: () => recipeForm(null),
};
function wireStatic() {
  $$('[data-icon]').forEach(el => { const k = el.dataset.icon; el.innerHTML = k === 'bowl' ? BOWL : (ICON[k] || ''); });
  document.addEventListener('click', ev => {
    const el = ev.target.closest('[data-act]'); if (!el) return;
    const fn = ACT[el.dataset.act]; if (!fn) return;
    if (el.tagName === 'A') return;
    ev.preventDefault();
    try { fn(el, ev); } catch (e) { console.error(e); }
  });
  $$('.tabbar button').forEach(b => { b.onclick = () => setTab(b.dataset.tab); });
  $('#fab').onclick = () => {
    if (S.tab === 'heute') taskSheet(null); else if (S.tab === 'kal') eventSheet(null, S.calDay);
    else if (S.tab === 'essen') { if (S.essen === 'plan') mealSheet(today(), 'main'); else if (S.essen === 'tb') tbAddSheet(null); else recipeForm(null); }
    else if (S.sub === 'geld') expSheet(null, kontoOf(S.konto) ? { konto: S.konto } : null); else if (S.sub === 'vertraege') conSheet(null); else if (S.sub === 'listen') newListFrom('');
  };
  $('#qa-stock').addEventListener('submit', async ev => { ev.preventDefault(); const i = $('#stock-in'); const v = i.value.trim(); if (!v || S.readOnly) return; i.value = ''; await stockAddText(v); });
  $('#have-dyn').addEventListener('change', ev => { if (ev.target && ev.target.id === 'have-stock') { S.stockOn = ev.target.checked; saveRecFilter(); renderRecipes(); } });
  $('#qa-pin').addEventListener('submit', async ev => { ev.preventDefault(); const i = $('#pin-in'); const v = i.value.trim(); if (!v || S.readOnly) return; i.value = ''; await addPin(v); });
  const qi = $('#qa-in');
  const TIP = $('#qa-prev').innerHTML;
  qi.addEventListener('input', () => { const v = qi.value.trim(); if (!v) { $('#qa-prev').innerHTML = TIP; return; } $('#qa-prev').textContent = v.length > 2 ? quickPreview(parseQuick(v)) : ''; });
  $('#qa-task').addEventListener('submit', async ev => {
    ev.preventDefault();
    const v = qi.value.trim(); if (!v || S.readOnly) return;
    const p = parseQuick(v);
    if (!p.title) { toast('Wie heißt die Aufgabe?'); return; }
    const doc = { title: p.title, rep: p.rep, due: p.due, time: p.time, who: p.who || 'any', pts: 2, note: '', cal: !!p.time || (p.rep.k === 'none' && !!p.due), createdAt: nowIso(), createdBy: meId(), done: false };
    if (doc.who === 'rotate') doc.rot = meId();
    qi.value = ''; $('#qa-prev').innerHTML = TIP;
    if (await put('tasks/' + nid(), doc)) { toast(`„${p.title}“ angelegt${p.due ? ' für ' + relLow(p.due) : ''}`); syncSoon(); }
  });
  const si = $('#shop-in');
  si.addEventListener('input', renderShopSugg);
  $('#qa-shop').addEventListener('submit', async ev => { ev.preventDefault(); const v = si.value.trim(); if (!v || S.readOnly) return; si.value = ''; renderShopSugg(); await addItemText(v); });
  $$('#essen-seg button').forEach(b => { b.onclick = () => { S.essen = b.dataset.v; setTab('essen'); }; });
  $('#rec-q').addEventListener('input', () => { if (S.tab === 'essen' && S.essen === 'rezepte') renderRecipes(); });
  loadRecFilter();
  $('#rec-lists').addEventListener('click', ev => { const x = ev.target.closest('[data-l]'); if (!x || x.dataset.l === curList()) return; S.recList = x.dataset.l; S.recCat = ''; saveRecFilter(); renderRecipes(); });
  $('#rec-cats').addEventListener('click', ev => { const x = ev.target.closest('[data-cat]'); if (!x) return; const c = x.dataset.cat; S.recCat = c && S.recCat !== c ? c : ''; saveRecFilter(); renderRecipes(); });
  $('#f-have').onclick = () => { S.haveOn = !S.haveOn; saveRecFilter(); renderRecipes(); if (S.haveOn && !S.have.length) $('#have-in').focus(); };
  $('#f-rnd').onclick = () => { S.recRnd = !S.recRnd; if (S.recRnd) S.recSeed = newRecSeed(); saveRecFilter(); renderRecipes(); };
  $('#f-remix').onclick = () => { S.recSeed = newRecSeed(); renderRecipes(); toast('Neu gemischt'); };
  $('#have-form').addEventListener('submit', ev => { ev.preventDefault(); const i = $('#have-in'); const v = i.value.trim(); if (!v) return; i.value = ''; if (!addHave(v)) renderHaveBox(); });
  $('#have-in').addEventListener('input', renderHaveBox);
  $('#have-dyn').addEventListener('click', ev => {
    const rm = ev.target.closest('[data-hrm]'); if (rm) { S.have.splice(+rm.dataset.hrm, 1); saveRecFilter(); renderRecipes(); return; }
    const ad = ev.target.closest('[data-hadd]'); if (ad) { const i = $('#have-in'); i.value = ''; addHave(ad.dataset.hadd); renderRecipes(); return; }
    if (ev.target.closest('[data-hclear]')) { S.have = []; saveRecFilter(); renderRecipes(); }
  });
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && S.sheet) closeSheet(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) schedule(); });
  let lastDay = today();
  setInterval(() => { const d = today(); if (d !== lastDay) { lastDay = d; S.calDay = null; S.calMonth = null; } schedule(); }, 60 * 1000);
  window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (h && h !== (S.sub || S.tab)) setTab(h); });
}
function subscribeAll() {
  const db = S.db;
  subDoc('cfg', 'config/main'); subDoc('album', 'config/album');
  subCol('tasks', db.collection('tasks'));
  subCol('log', db.collection('log').where('day', '>=', addDays(today(), -75)));
  subCol('events', db.collection('events'));
  subCol('ext', db.collection('ext'));
  subCol('shop', db.collection('shop'));
  subCol('recent', db.collection('recent'));
  subCol('recipes', db.collection('recipes'));
  subCol('meals', db.collection('meals').where('day', '>=', addDays(today(), -21)));
  subCol('waste', db.collection('waste'));
  subCol('stores', db.collection('stores'));
  subDoc('outbox', 'sync/outbox'); subDoc('wsync', 'sync/waste'); subDoc('sstate', 'sync/state');
  subCol('money', db.collection('money')); subCol('konten', db.collection('konten')); subCol('contracts', db.collection('contracts'));
  subCol('pins', db.collection('pins')); subCol('lists', db.collection('lists'));
  subCol('stock', db.collection('stock'));
  subCol('diary', db.collection('tagebuch').where('day', '>=', tbFrom()));
  subCol('weights', db.collection('gewicht')); subCol('weeks', db.collection('wochen'));
  subDoc('budget', 'config/budget'); subDoc('quick', 'config/quick');
  if (S.uid) subDoc('me', `data/users/${S.uid}/me`);
}
async function init() {
  wireStatic();
  let t = location.hash.slice(1);
  if (!t) { try { t = localStorage.getItem('uz-tab') || 'heute'; } catch (e) { t = 'heute'; } }
  try { S.store = localStorage.getItem('uz-store') || null; } catch (e) { /* egal */ }
  setTab(t);
  const ready = () => window.claude && typeof window.claude.use === 'function';
  for (let i = 0; i < 30 && !ready(); i++) await new Promise(r => setTimeout(r, 100));
  const C = window.claude;
  if (!ready()) { S.avail = 'none'; schedule(); return; }
  const slowTimer = setTimeout(() => { S.slow = true; schedule(); }, 10000);
  let db = null, user = null;
  try { const r = await Promise.all([C.use('db'), C.use('user')]); db = r[0]; user = r[1]; } catch (e) { console.warn(e); }
  if (!db) { clearTimeout(slowTimer); S.avail = 'nodb'; schedule(); return; }
  S.db = db; S.user = user;
  if (user) {
    try { S.owner = !!(await user.isOwner()); S.uid = await user.id(); S.canWrite = await user.can('data.write'); } catch (e) { console.warn(e); }
    if (S.canWrite === false) S.readOnly = true;
  }
  S.avail = 'ok';
  subscribeAll();
  const clearSlow = setInterval(() => { if (S.loaded.has('cfg') && S.loaded.has('tasks')) { clearTimeout(slowTimer); clearInterval(clearSlow); if (S.slow) { S.slow = false; schedule(); } } }, 400);
  schedule();
  Promise.resolve(C.use('mcp')).then(m => {
    S.mcp = m || null; schedule(); maybeAutoSync();
    const back = APP && window.uzAccount ? window.uzAccount.googleBack() : null;   /* zurück von der Google-Anmeldung */
    if (back === 'ok' && m) setTimeout(() => syncGoogle(true), 900); else if (back && back !== 'retry') toast(back);
  }).catch(() => {});
  if (APP) window.addEventListener('uz-write-error', ev => writeErr(ev.detail));
  Promise.resolve(C.use('assets')).then(a => { S.assets = a || null; schedule(); }).catch(() => {});
  Promise.resolve(C.use('sample')).then(s => { S.sample = s || null; schedule(); }).catch(() => {});
}
