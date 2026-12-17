/* ---------- Aufgaben erledigen ---------- */
async function completeTask(id) {
  if (S.readOnly) return;
  const me = meId(), now = nowIso(), day = today(), lid = nid();
  let entry, ok;
  if (id.startsWith('w:')) {
    const wt = wasteTasks().find(t => t.id === id); if (!wt || wt.done) return;
    entry = { tid: id, title: wt.title, by: me, at: now, day, pts: 1 };
    ok = await put('log/' + lid, entry);
  } else {
    const t = S.tasks.find(x => x.id === id); if (!t || t.done) return;
    const prev = { due: t.due || null, done: !!t.done, rot: t.rot || null, doneAt: t.doneAt || null, doneBy: t.doneBy || null };
    const nt = stripId(t);
    if (!t.rep || t.rep.k === 'none') { nt.done = true; nt.doneAt = now; nt.doneBy = me; }
    else { nt.due = nextDue(t.rep, maxDay(day, t.due || day)); if (t.who === 'rotate') nt.rot = otherId(me); }
    entry = { tid: id, title: t.title, by: me, at: now, day, pts: t.pts || 1, prev };
    const r = await Promise.all([put('tasks/' + id, nt), put('log/' + lid, entry)]);
    ok = r[0] && r[1];
    syncSoon();
  }
  if (!ok) return;
  S.justDone = { lid, at: Date.now() };
  celebrate(me);
  toast(`„${entry.title}“ erledigt`, () => undoComplete(lid));
  checkAlbum(Object.assign({ id: lid }, entry));
}
async function undoComplete(lid) {
  const e = S.log.find(x => x.id === lid); if (!e) return;
  if (!String(e.tid).startsWith('w:') && e.prev) {
    const t = S.tasks.find(x => x.id === e.tid);
    if (t) { const nt = Object.assign(stripId(t), e.prev); await put('tasks/' + t.id, nt); syncSoon(); }
  }
  await del('log/' + lid);
}
const REACTIONS = [
  { cls: 'wink', o: { mood: 'wink' }, t: (n, c) => `Zwinker! Gut gemacht, ${n}.` },
  { cls: 'hearts', o: { mood: 'happy', hearts: true }, t: (n, c) => `${c} schnurrt vor Freude.` },
  { cls: 'paw', o: { mood: 'happy', paw: true }, t: (n, c) => `Pfote drauf, ${n}!` },
  { cls: 'yarn', o: { mood: 'open', yarn: true }, t: (n, c) => 'Super! Zeit für eine Runde Wollknäuel.' },
  { cls: 'stretch', o: { mood: 'closed' }, t: (n, c) => `${c} streckt sich zufrieden.` },
  { cls: 'happy', o: { mood: 'happy' }, t: (n, c) => 'Schnurr! Wieder eins geschafft.' },
];
let reactTimer = null, lastReact = -1;
function celebrate(who, special) {
  const el = $('#react');
  let i = Math.floor(Math.random() * REACTIONS.length); if (i === lastReact) i = (i + 1) % REACTIONS.length; lastReact = i;
  const R = special ? { cls: 'party', o: { mood: 'happy', hearts: true }, t: () => special } : REACTIONS[i];
  const o = Object.assign({ acc: S.album && S.album.wear }, R.o);
  el.className = 'react ' + R.cls;
  el.innerHTML = `${catSit('rx', o)}<p>${esc(R.t(memberName(who), catName()))}</p>`;
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('show')));
  clearTimeout(reactTimer);
  reactTimer = setTimeout(() => el.classList.remove('show'), special ? 3600 : 2600);
}
async function checkAlbum(extra) {
  if (S.readOnly) return;
  const st = stats(S.log.some(e => e.id === extra.id) ? null : extra);
  const al = S.album || {}; const un = Object.assign({}, al.unlocked || {});
  const fresh = ALBUM.filter(a => !un[a.k] && a.ok(st));
  if (!fresh.length) return;
  for (const a of fresh) un[a.k] = today();
  const last = fresh[fresh.length - 1];
  await put('config/album', { unlocked: un, wear: last.k });
  setTimeout(() => toast(`Neu im Sammelalbum: ${last.name} für ${catName()}!`), 2800);
}
const saveCfg = partial => (S.cfg ? patch('config/main', partial) : put('config/main', partial));
async function redeem() {
  const g = goal();
  const ok = await saveCfg({ goal: { target: g.target, reward: g.reward, start: nowIso(), round: (g.round || 1) + 1 } });
  if (!ok) return;
  celebrate(meId(), `Viel Spaß bei: ${g.reward}! Das nächste Glas wartet.`);
  const al = S.album || {}; const un = Object.assign({}, al.unlocked || {});
  if (!un.krone) { un.krone = today(); await put('config/album', { unlocked: un, wear: 'krone' }); setTimeout(() => toast(`Neu im Sammelalbum: Krone für ${catName()}!`), 3800); }
}

/* ---------- Einkauf ---------- */
async function touchRecent(n, c) {
  const id = rk(n); const old = S.recent.find(x => x.id === id);
  await put('recent/' + id, { n: old ? old.n : n, c: c || (old && old.c) || detectCat(n), cnt: ((old && old.cnt) || 0) + 1, last: nowIso() });
}
async function addItems(items, src) {
  let added = 0, merged = 0;
  for (const it of items) {
    if (!it || !it.n) continue;
    const ex = S.shop.find(x => !x.k && normName(x.n) === normName(it.n));
    const srcs = Array.isArray(it.src) ? it.src.slice() : (src ? [src] : []);
    if (ex) {
      const doc = stripId(ex);
      const mq = mergeQty(ex.a == null ? null : ex.a, ex.u || null, it.a == null ? null : it.a, it.u || null);
      if (mq) { doc.a = mq.a; doc.u = mq.u; } else if (it.a != null) doc.note = [ex.note, '+ ' + fmtQty(it.a, it.u)].filter(Boolean).join(' ');
      doc.src = Array.from(new Set((ex.src || []).concat(srcs)));
      await put('shop/' + ex.id, doc); merged++;
    } else {
      const c = it.c || detectCat(it.n);
      await put('shop/' + nid(), { n: it.n, a: it.a == null ? null : it.a, u: it.u || null, c, note: it.note || '', k: false, by: meId(), at: nowIso(), src: srcs, offer: null });
      added++;
    }
    touchRecent(it.n, it.c);
  }
  return { added, merged };
}
async function addItemText(text) {
  const p = parseIng(text); if (!p) return;
  const had = onList(p.n);
  await addItems([p]);
  toast(had ? `${p.n} stand schon drauf – Menge angepasst` : `${p.n} steht auf der Liste`);
}
async function toggleItem(id) {
  const x = S.shop.find(i => i.id === id); if (!x) return;
  const doc = stripId(x); doc.k = !x.k; doc.kAt = doc.k ? nowIso() : null; doc.kBy = doc.k ? meId() : null;
  await put('shop/' + id, doc);
}
async function finishShop() {
  const cart = S.shop.filter(x => x.k); if (!cart.length) return;
  if (S.stock.length) { finishSheet(); return; } /* Vorrat in Gebrauch: fragen, was hineinkommt */
  await completeShop(cart, []);
}
function listText() {
  const st = currentStore();
  const base = st && st.order && st.order.length ? st.order : DEFAULT_ORDER;
  const order = base.concat(DEFAULT_ORDER.filter(c => !base.includes(c)));
  const groups = groupBy(S.shop.filter(x => !x.k), 'c');
  let t = `Einkaufsliste${st ? ' (' + st.name + ')' : ''}\n`;
  for (const c of order) { const arr = groups[c]; if (!arr) continue; t += `\n${catLabel(c)}\n` + arr.map(x => `– ${[fmtQty(x.a, x.u), x.n].filter(Boolean).join(' ')}${x.note ? ' (' + x.note + ')' : ''}`).join('\n') + '\n'; }
  return t.trim();
}
async function copyList() {
  const txt = listText();
  try { await navigator.clipboard.writeText(txt); toast('Liste kopiert – z. B. für WhatsApp'); }
  catch (e) {
    openSheet('Liste kopieren', `<p class="hint">Markier den Text und kopier ihn:</p><textarea class="inp" style="min-height:300px" readonly id="copytxt">${esc(txt)}</textarea>`, b => { const ta = $('#copytxt', b); ta.focus(); ta.select(); });
  }
}

/* ---------- Google-Warteschlange ---------- */
async function outboxAdd(g) {
  if (!g || !g.id) return;
  const cur = (S.outbox && S.outbox.del) || [];
  if (cur.some(x => x.id === g.id)) return;
  await put('sync/outbox', { del: cur.concat([{ cal: g.cal || null, id: g.id }]) });
}
let syncSoonTimer = null;
function syncSoon() { if (!S.owner || !S.mcp || !(S.sstate && S.sstate.ok)) return; clearTimeout(syncSoonTimer); syncSoonTimer = setTimeout(() => syncGoogle(false), 5000); }
