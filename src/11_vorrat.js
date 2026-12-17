/* ---------- Vorrat ---------- */
const SLOCS = [['kuehl', 'Kühlschrank', '#6FA8D6'], ['tk', 'Tiefkühler', '#7FB4E0'], ['schrank', 'Vorratsschrank', '#B9925E']];
const SLOCNAME = Object.fromEntries(SLOCS.map(x => [x[0], x[1]]));
const SUNITS = ['', 'Stk.', 'Pck.', 'Dose', 'Flasche', 'Glas', 'Becher', 'Beutel', 'Bund', 'Rolle', 'g', 'kg', 'ml', 'l'];
const locFor = c => (['kuehl', 'kaese', 'fleisch'].includes(c) ? 'kuehl' : c === 'tk' ? 'tk' : 'schrank');
const stockLoc = s => (SLOCNAME[s.loc] ? s.loc : locFor(s.c || detectCat(s.n)));
const isCountU = u => !u || u === 'Stk.';
const isMassU = u => ['g', 'kg', 'ml', 'l'].includes(u);
/* Art der Einheit: g, ml, '' (Stück) oder die Einheit selbst (Pck., Dose …) */
const uKind = u => { if (isCountU(u)) return ''; const b = unitBase(u); return b[0]; };
/* Menge a in Einheit u in die Einheit tu umrechnen; null, wenn das nicht geht */
function convQty(a, u, tu) {
  if (a == null || uKind(u) !== uKind(tu)) return null;
  return Math.round((a * unitBase(u)[1] / unitBase(tu)[1]) * 1000) / 1000;
}
const r3 = x => Math.round(x * 1000) / 1000;
const stockThr = s => (s.min != null && s.min !== '' ? +s.min : 0);
const stockLow = s => s.a != null && s.a <= stockThr(s);
const stockOf = n => S.stock.find(s => normName(s.n) === normName(n)) || null;
/* Stückzahlen ohne Einheit als „Stk.“ zeigen */
const sfmt = (a, u) => fmtQty(a, u || 'Stk.') || String(a);
const stockQty = s => (s.a == null ? 'vorhanden' : s.a <= 0 ? 'leer' : sfmt(s.a, s.u));
const stockStep = s => (s.u === 'g' || s.u === 'ml' ? 100 : s.u === 'kg' || s.u === 'l' ? 0.5 : 1);
/* Kaufdatum (Feld „buy“, JJJJ-MM-TT) */
const isDay = d => /^\d{4}-\d{2}-\d{2}$/.test(String(d || ''));
const dayMon = d => { const x = parseD(d); return `${x.getDate()}. ${MONS[x.getMonth()]}${x.getFullYear() !== parseD(today()).getFullYear() ? ' ' + x.getFullYear() : ''}`; };
const isoDay = iso => { const x = new Date(iso); return isNaN(x) ? null : dstr(x); };
function buyText(d) {
  if (!isDay(d)) return '';
  const n = diffDays(d, today());
  if (n === 0) return 'heute gekauft';
  if (n === 1) return 'gestern gekauft';
  if (n > 1 && n < 14) return `vor ${n} Tagen gekauft`;
  return `gekauft am ${dayMon(d)}`;
}
/* Eingabe aus einem Datumsfeld: gültiger Tag, höchstens heute */
const buyIn = v => (isDay(v) ? (v > today() ? today() : v) : null);
let smKey = null, smVal = null;
/* Lose Treffer wie bei „Was ist noch da?“, z. B. „Nudeln“ im Vorrat ↔ „Spaghetti“ im Rezept */
function stockMatcher() {
  if (smKey !== S.stock) { smKey = S.stock; smVal = haveMatcher(S.stock.filter(s => s.a == null || s.a > 0).map(s => s.n)); }
  return smVal;
}
function stockMatch(n) {
  const ex = stockOf(n); if (ex) return ex;
  if (!S.stock.length) return null;
  const g = stockMatcher()(n); if (!g.length) return null;
  return S.stock.find(s => s.n === g[0].label) || null;
}
/* Was der Vorrat zu einer Zutat sagt (für die Häkchen „kaufen“) */
function stockInfo(it) {
  if (!S.stock.length || !it || !it.n) return null;
  const s = stockMatch(it.n); if (!s) return null;
  const other = normName(s.n) !== normName(it.n) ? `${s.n}: ` : '';
  if (s.a != null && s.a <= 0) return { s, enough: false, txt: `im Vorrat leer${other ? ` (${s.n})` : ''}` };
  if (s.a == null) return { s, enough: true, txt: `im Vorrat${other ? ` (${s.n})` : ''}` };
  const have = sfmt(s.a, s.u);
  if (it.a != null) { const need = convQty(it.a, it.u, s.u); if (need != null && s.a < need) return { s, enough: false, txt: `im Vorrat nur ${other}${have}` }; }
  return { s, enough: true, txt: `im Vorrat (${other}${have})` };
}
/* Etwas Knappes auf die Einkaufsliste; gibt die neue ID zurück (für Rückgängig) */
async function lowToList(doc) {
  if (onList(doc.n)) return null;
  const id = nid();
  const ok = await put('shop/' + id, { n: doc.n, a: null, u: null, c: doc.c || detectCat(doc.n), note: '', k: false, by: meId(), at: nowIso(), src: ['Vorrat'], offer: null });
  return ok ? id : null;
}
async function lowNotice(doc) {
  const word = doc.a <= 0 ? 'leer' : 'knapp';
  const id = await lowToList(doc);
  if (id) toast(`${doc.n} ist ${word} – steht jetzt auf der Einkaufsliste`, () => del('shop/' + id));
  else toast(`${doc.n} ist ${word} – steht schon auf der Einkaufsliste`);
}
async function stockSet(s, a) {
  const old = stripId(s); const doc = Object.assign(stripId(s), { a, upd: nowIso() });
  if (!(await put('stock/' + s.id, doc))) return;
  if (stockLow(doc) && !stockLow(old)) await lowNotice(doc);
}
function stockBump(id, dir) {
  const s = S.stock.find(x => x.id === id); if (!s || s.a == null) return;
  const a = Math.max(0, r3(s.a + dir * stockStep(s)));
  if (a !== s.a) stockSet(s, a);
}
async function stockToList(ids) {
  let n = 0;
  for (const id of ids) { const s = S.stock.find(x => x.id === id); if (s && await lowToList(s)) n++; }
  toast(n ? `${n} ${n === 1 ? 'Sache steht' : 'Sachen stehen'} jetzt auf der Einkaufsliste` : 'Steht schon alles auf der Liste');
}
async function stockAddText(text) {
  const p = parseIng(text); if (!p) return;
  const ex = stockOf(p.n);
  if (ex) {
    let a;
    if (p.a == null) {
      if (ex.a == null || ex.a > 0) { toast(`${ex.n} steht schon im Vorrat (${stockQty(ex)})`); return; }
      a = isMassU(ex.u) ? null : 1;
    } else {
      const add = convQty(p.a, p.u, ex.u);
      if (add == null) { toast(`${ex.n} steht schon im Vorrat (${stockQty(ex)}). Tippt es an, um die Menge zu ändern.`); return; }
      a = r3((ex.a || 0) + add);
    }
    if (await put('stock/' + ex.id, Object.assign(stripId(ex), { a, buy: today(), upd: nowIso() }))) toast(`${ex.n}: jetzt ${a == null ? 'vorhanden' : sfmt(a, ex.u)} im Vorrat`);
    return;
  }
  const c = p.c || detectCat(p.n); const loc = locFor(c);
  if (await put('stock/' + nid(), { n: p.n, a: p.a == null ? 1 : p.a, u: p.u || null, c, loc, min: null, buy: today(), by: meId(), at: nowIso() })) toast(`${p.n} steht jetzt im Vorrat (${SLOCNAME[loc]})`);
}

/* ---------- Vorrat: Seite ---------- */
function stockSuggest() {
  const have = new Set(S.stock.map(s => normName(s.n))); const out = []; const seen = new Set();
  const pool = S.recent.slice().sort((a, b) => (b.cnt || 0) - (a.cnt || 0)).map(r => r.n).concat(POPULAR);
  for (const n of pool) { const k = normName(n); if (!n || have.has(k) || seen.has(k)) continue; const c = detectCat(n); if (c === 'drogerie') continue; seen.add(k); out.push(n); if (out.length >= 8) break; }
  return out;
}
function stockRow(s) {
  const low = stockLow(s); const q = stockQty(s);
  const ctl = s.a == null
    ? `<span class="sq">vorhanden</span><button type="button" class="chipbtn sm needs-write" data-act="stockgone" data-id="${esc(s.id)}" aria-label="${esc(s.n)} ist leer">Leer</button>`
    : `<button type="button" class="needs-write" data-act="stockdec" data-id="${esc(s.id)}" aria-label="${esc(s.n)}: weniger"${s.a <= 0 ? ' disabled' : ''}>−</button><span class="sq">${esc(q)}</span><button type="button" class="needs-write" data-act="stockinc" data-id="${esc(s.id)}" aria-label="${esc(s.n)}: mehr">+</button>`;
  const sub = [buyText(s.buy), s.min != null ? `knapp ab ${sfmt(s.min, s.u)}` : ''].filter(Boolean).join(' · ');
  return `<div class="srow${low ? ' low' : ''}"><button type="button" class="nm" data-act="editstock" data-id="${esc(s.id)}">${esc(s.n)}${sub ? `<small>${esc(sub)}</small>` : ''}</button><div class="sstep">${ctl}</div></div>`;
}
function lowRow(s) {
  const sub = [stockQty(s), s.min != null ? `knapp ab ${sfmt(s.min, s.u)}` : '', buyText(s.buy)].filter(Boolean).join(' · ');
  return `<div class="srow low"><button type="button" class="nm" data-act="editstock" data-id="${esc(s.id)}">${esc(s.n)}<small>${esc(sub)}</small></button>${onList(s.n) ? '<span class="lstat">✓ auf der Liste</span>' : `<button type="button" class="chipbtn needs-write" data-act="stocklist" data-id="${esc(s.id)}">Auf die Liste</button>`}</div>`;
}
function renderVorrat() {
  $('#mehr-top').innerHTML = backRow();
  if (!S.loaded.has('stock')) { $('#mehr-dyn').innerHTML = '<div class="empty">Lade euren Vorrat …</div>'; return; }
  const all = S.stock.slice().sort((a, b) => String(a.n).localeCompare(String(b.n), 'de'));
  let h = '';
  const bons = bonPending().length;
  if (S.assets || bons) h += `<div class="bonbar needs-write"><button type="button" class="chipbtn" data-act="stockbon">${ICON.camera} Kassenzettel übernehmen${bons ? `<span class="badge">${bons}</span>` : ''}</button></div>`;
  const low = all.filter(stockLow);
  if (low.length) {
    const unl = low.filter(s => !onList(s.n));
    h += `<div class="sec"><h3>Knapp oder leer</h3><span class="cnt">${low.length}</span></div><div class="list">${low.map(lowRow).join('')}</div>`;
    if (unl.length > 1) h += `<div class="actions needs-write"><button type="button" class="btn warm" data-act="stockalllist">Alle ${unl.length} auf die Einkaufsliste</button></div>`;
  }
  for (const [k, name, col] of SLOCS) {
    const arr = all.filter(s => stockLoc(s) === k); if (!arr.length) continue;
    h += `<div class="cathead" style="--c:${col}"><i></i>${esc(name)}<span class="cnt">${arr.length}</span></div><div class="list">${arr.map(stockRow).join('')}</div>`;
  }
  if (!all.length) h += `<div class="card empty2">${catSit('vorrat', { mood: 'happy' })}<p>Tragt oben ein, was ihr zu Hause habt, gern mit Menge wie „3 Dosen Tomaten“. Wird etwas knapp oder leer, kommt es auf die Einkaufsliste.</p></div>`;
  const sugg = stockSuggest();
  if (sugg.length) h += `<div class="sec needs-write"><h3>${all.length ? 'Schnell hinzufügen' : 'Häufig bei euch'}</h3></div><div class="tiles needs-write">${sugg.map(n => `<button type="button" class="tile" style="--c:${CATCOL[detectCat(n)] || CATCOL.sonst}" data-act="stockadd" data-n="${esc(n)}">+ ${esc(n)}</button>`).join('')}</div>`;
  if (all.length) h += '<p class="hint" style="margin:16px 2px 0">Tippt auf einen Eintrag, um Menge, Ort, Kaufdatum oder die Mindestmenge zu ändern. Beim „Einkauf abschließen“ kommt Gekauftes mit Datum direkt hierher, und Rezepte zeigen, was ihr schon da habt.</p>';
  $('#mehr-dyn').innerHTML = h;
}
function vorratSub() {
  if (!S.loaded.has('stock')) return 'Einen Moment …';
  const n = S.stock.length; const low = S.stock.filter(stockLow).length;
  return n ? `${n} ${n === 1 ? 'Sache' : 'Sachen'} im Haus${low ? ` · ${low} knapp` : ''}` : 'Was ihr zu Hause habt';
}

/* ---------- Vorrat: Eintrag bearbeiten ---------- */
function stockSheet(id) {
  const s = id ? S.stock.find(x => x.id === id) : null;
  if (id && !s) { toast('Das steht nicht mehr im Vorrat.'); return; }
  let loc = s ? stockLoc(s) : 'schrank';
  const cu = s ? s.u || '' : '';
  const units = SUNITS.includes(cu) ? SUNITS : SUNITS.concat([cu]);
  const html = `<label class="field"><span>Was?</span><input id="sk-n" maxlength="60" value="${esc(s ? s.n : '')}" placeholder="z. B. Gehackte Tomaten"></label>
<div class="row2"><label class="field"><span>Menge</span><input id="sk-a" type="number" inputmode="decimal" min="0" step="any" value="${s && s.a != null ? esc(String(s.a)) : ''}" placeholder="egal"></label><label class="field"><span>Einheit</span><select id="sk-u">${units.map(u => `<option value="${esc(u)}"${cu === u ? ' selected' : ''}>${u ? esc(u) : 'Stück / Packung'}</option>`).join('')}</select></label></div>
<div class="field"><span>Wo?</span><div class="seg" id="sk-loc" role="group" aria-label="Ort">${SLOCS.map(x => `<button type="button" data-loc="${x[0]}" aria-pressed="${loc === x[0]}">${esc(x[1])}</button>`).join('')}</div></div>
<label class="field"><span>Gekauft am</span><input id="sk-buy" type="date" max="${today()}" value="${esc(s ? (isDay(s.buy) ? s.buy : '') : today())}"></label>
${s && !isDay(s.buy) ? `<p class="hint" style="margin-top:-4px">Noch kein Kaufdatum gespeichert${s.at && isoDay(s.at) ? ` – im Vorrat seit ${esc(dayMon(isoDay(s.at)))}` : ''}.</p>` : ''}
<label class="field"><span>Knapp ab (Mindestmenge)</span><input id="sk-min" type="number" inputmode="decimal" min="0" step="any" value="${s && s.min != null ? esc(String(s.min)) : ''}" placeholder="leer = erst, wenn nichts mehr da ist"></label>
<p class="hint" style="margin-top:-4px">Fällt der Bestand auf diese Menge oder darunter, kommt es automatisch auf die Einkaufsliste.</p>
<div class="actions needs-write"><button type="button" class="btn warm" id="sk-save">Speichern</button>${s ? '<button type="button" class="btn danger" id="sk-del">Aus dem Vorrat löschen</button>' : ''}</div>`;
  openSheet(s ? s.n : 'Neu im Vorrat', html, b => {
    const num = v => { v = String(v || '').trim().replace(',', '.'); if (v === '') return null; const x = parseFloat(v); return isFinite(x) ? Math.max(0, r3(x)) : null; };
    b.onclick = async ev => {
      const lb = ev.target.closest('[data-loc]');
      if (lb) { loc = lb.dataset.loc; $$('[data-loc]', b).forEach(x => x.setAttribute('aria-pressed', String(x.dataset.loc === loc))); return; }
      if (ev.target.closest('#sk-save')) {
        const n = $('#sk-n', b).value.trim().replace(/\s+/g, ' ');
        if (!n) { toast('Bitte eintragen, was es ist'); $('#sk-n', b).focus(); return; }
        const dup = stockOf(n);
        if (dup && (!s || dup.id !== s.id)) { toast(`${dup.n} steht schon im Vorrat`); stockSheet(dup.id); return; }
        const doc = Object.assign(s ? stripId(s) : { by: meId(), at: nowIso() }, {
          n: n.charAt(0).toUpperCase() + n.slice(1), a: num($('#sk-a', b).value), u: $('#sk-u', b).value || null,
          c: s && normName(s.n) === normName(n) && s.c ? s.c : detectCat(n), loc, min: num($('#sk-min', b).value), buy: buyIn($('#sk-buy', b).value), upd: nowIso(),
        });
        const sid = s ? s.id : nid();
        if (!(await put('stock/' + sid, doc))) return;
        closeSheet();
        if (stockLow(doc) && !(s && stockLow(s))) await lowNotice(doc);
        else toast(s ? 'Gespeichert' : `${doc.n} steht jetzt im Vorrat`);
        return;
      }
      if (ev.target.closest('#sk-del') && s) {
        const old = stripId(s);
        if (await del('stock/' + s.id)) { closeSheet(); toast(`${s.n} aus dem Vorrat gelöscht`, () => put('stock/' + s.id, old)); }
      }
    };
  });
}

/* ---------- Vorrat: Einkauf abschließen ---------- */
function finishSheet() {
  const cart = S.shop.filter(x => x.k); if (!cart.length) return;
  const rows = cart.map(x => {
    const s = stockOf(x.n); const u = s ? s.u || null : x.u || null;
    let a;
    if (s) { a = x.a != null ? convQty(x.a, x.u, s.u) : null; if (a == null) a = isMassU(s.u) ? (s.pk != null ? s.pk : null) : 1; }
    else a = x.a != null ? x.a : 1;
    return { x, s, u, a };
  });
  const sub = r => (r.s ? `${SLOCNAME[stockLoc(r.s)]} · jetzt ${stockQty(r.s)}` : `neu · ${SLOCNAME[locFor(r.x.c || detectCat(r.x.n))]}`);
  const html = `<p class="hint" style="margin-top:0">Was kommt in den Vorrat? Was ihr dort schon führt, ist vorausgewählt.</p>
<div class="list">${rows.map((r, i) => `<div class="fsrow"><label class="check"><input type="checkbox" data-fi="${i}"${r.s ? ' checked' : ''}><span><b>${esc(r.x.n)}</b><small>${esc(sub(r))}</small></span></label><span class="fq"><input type="number" inputmode="decimal" min="0" step="any" data-fa="${i}" value="${r.a != null ? esc(String(r.a)) : ''}" placeholder="?" aria-label="Menge ${esc(r.x.n)}"><small>${esc(r.u || 'Stk.')}</small></span></div>`).join('')}</div>
<label class="field" style="margin-top:14px"><span>Gekauft am</span><input id="fs-day" type="date" max="${today()}" value="${today()}"></label>
<div class="actions"><button type="button" class="btn warm" id="fs-ok">${ICON.check} Einkauf abschließen</button></div>`;
  openSheet('Einkauf abschließen', html, b => {
    $('#fs-ok', b).onclick = async () => {
      const ops = rows.map((r, i) => {
        if (!$(`[data-fi="${i}"]`, b).checked) return null;
        const v = $(`[data-fa="${i}"]`, b).value.trim().replace(',', '.');
        const a = v === '' ? null : parseFloat(v);
        return { x: r.x, s: r.s, u: r.u, a: a == null || !isFinite(a) ? null : Math.max(0, r3(a)) };
      }).filter(Boolean);
      const day = buyIn($('#fs-day', b).value) || today();
      closeSheet();
      await completeShop(cart, ops, day);
    };
  });
}
/* Gekauftes in den Vorrat buchen (Einkauf abschließen, Kassenzettel).
   ops: [{ x: { n, c }, s: Vorrat-Eintrag oder null, u, a }]; gibt { n, back } zurück (back für Rückgängig) */
async function stockApply(ops, day) {
  day = buyIn(day) || today();
  const groups = new Map();
  for (const o of ops || []) {
    const key = o.s ? 's:' + o.s.id : 'n:' + normName(o.x.n) + '|' + uKind(o.u);
    const g = groups.get(key);
    if (!g) groups.set(key, Object.assign({}, o));
    else if (o.a != null) g.a = r3((g.a || 0) + o.a);
  }
  const back = []; let n = 0;
  for (const g of groups.values()) {
    const cur = g.s ? S.stock.find(z => z.id === g.s.id) : null;
    if (cur) {
      back.push([cur.id, stripId(cur)]);
      const doc = stripId(cur);
      doc.a = g.a == null ? (cur.a != null && cur.a > 0 && !stockLow(cur) ? cur.a : null) : r3((cur.a || 0) + g.a);
      if (g.a != null) doc.pk = g.a;
      doc.buy = day; doc.upd = nowIso();
      if (await put('stock/' + cur.id, doc)) n++;
    } else {
      const c = g.x.c || detectCat(g.x.n); const id = nid();
      back.push([id, null]);
      if (await put('stock/' + id, { n: g.x.n, a: g.a, u: g.u || null, c, loc: locFor(c), min: null, pk: g.a, buy: day, by: meId(), at: nowIso() })) n++;
    }
  }
  return { n, back };
}
async function stockUndo(back) {
  for (const sb of back || []) { if (sb[1]) await put('stock/' + sb[0], sb[1]); else await del('stock/' + sb[0]); }
}
async function completeShop(cart, ops, day) {
  const backup = cart.map(x => [x.id, stripId(x)]);
  const res = await stockApply(ops, day); const n = res.n;
  for (const x of cart) await del('shop/' + x.id);
  const st = currentStore(); S.lastShop = { at: Date.now(), store: st ? st.name : null };
  toast(`Einkauf abgeschlossen – ${cart.length} ${cart.length === 1 ? 'Sache' : 'Sachen'} erledigt${n ? `, ${n} im Vorrat` : ''}`, async () => {
    for (const b of backup) await put('shop/' + b[0], b[1]);
    await stockUndo(res.back);
  });
}

/* ---------- Vorrat: Gekocht ---------- */
function cookPlan(ing) {
  const by = new Map();
  for (const it of ing) {
    if (it.a == null || isStaple(it.n)) continue;
    const s = stockMatch(it.n); if (!s || s.a == null || s.a <= 0) continue;
    const need = convQty(it.a, it.u, s.u); if (need == null) continue;
    const cur = by.get(s.id) || { s, need: 0 }; cur.need = r3(cur.need + need); by.set(s.id, cur);
  }
  return Array.from(by.values());
}
async function cookDeduct(ing) {
  const plan = cookPlan(ing); if (!plan.length) return 0;
  const back = []; const added = []; const lows = [];
  for (const p of plan) {
    const old = stripId(p.s); const doc = Object.assign(stripId(p.s), { a: Math.max(0, r3(p.s.a - p.need)), upd: nowIso() });
    if (!(await put('stock/' + p.s.id, doc))) continue;
    back.push([p.s.id, old]);
    if (stockLow(doc) && !stockLow(old)) lows.push(doc);
  }
  for (const d of lows) { const id = await lowToList(d); if (id) added.push(id); }
  toast(`Vorrat aktualisiert: ${back.length} ${back.length === 1 ? 'Zutat' : 'Zutaten'} abgezogen${added.length ? `, ${added.length} jetzt auf der Einkaufsliste` : ''}`, async () => {
    for (const b of back) await put('stock/' + b[0], b[1]);
    for (const id of added) await del('shop/' + id);
  });
  return back.length;
}
