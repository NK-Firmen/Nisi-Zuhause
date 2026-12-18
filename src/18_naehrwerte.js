/* ---------- Nährwerte der Rezepte: Gemini schätzt nach und nach je Portion, ihr könnt sie korrigieren ----------
   recipes/<id>.nw = { kcal, ew, kh, fett, src: 'ki' | 'hand', at } – zuerst für alles, was in den nächsten Tagen geplant ist */
const nwOk = nw => !!(nw && typeof nw.kcal === 'number' && nw.kcal > 0);
const NW_BATCH = 20;
let nwBusy = false, nwNext = 0, nwHold = 0;
const nwFails = new Map();
function devId() { let d = lsGetTb('uz-dev'); if (!d) { d = nid(); lsSetTb('uz-dev', d); } return d; }
function nwSoon() { const a = addDays(today(), -1), b = addDays(today(), 8); return new Set(S.meals.filter(m => m.rid && m.day >= a && m.day <= b).map(m => m.rid)); }
function nwQueue(soon) {
  const pri = r => (soon.has(r.id) ? 0 : r.fav ? 1 : recLists(r).some(l => l !== 'main') ? 2 : 3);
  return S.recipes.filter(r => !nwOk(r.nw) && (nwFails.get(r.id) || 0) < 2 && Array.isArray(r.ing) && r.ing.length)
    .map(r => [pri(r), r]).sort((a, b) => a[0] - b[0] || byTitle(a[1], b[1])).map(x => x[1]);
}
async function nwEstimate(list) {
  if (!S.sample) throw { code: 'not_granted' };
  const rs = list.map((r, i) => ({ i, titel: r.title, portionen: Math.max(1, +r.serv || 2), zutaten: (r.ing || []).slice(0, 30).map(x => [fmtQty(x.a, x.u), x.n].filter(Boolean).join(' ')) }));
  const prompt = 'Schätze die Nährwerte für je 1 Portion dieser Rezepte aus einem Haushalt in Deutschland.\n'
    + 'Rezepte: ' + JSON.stringify(rs) + '\n'
    + 'Antworte nur mit einem JSON-Objekt genau in dieser Form:\n{"rezepte": [{"i": 0, "kcal": 680, "eiweiss": 32, "kh": 78, "fett": 24}]}\n'
    + '- i: die Nummer des Rezepts, jedes Rezept genau einmal\n'
    + '- Werte für eine Portion, also die ganze Menge geteilt durch portionen; kcal als ganze Zahl, eiweiss, kh und fett in Gramm\n'
    + '- Fett zum Braten, Butter und Soßen mitrechnen, Salz und Gewürze nicht\n'
    + '- Bei Fertiggerichten die üblichen Angaben des Herstellers für die genannte Menge';
  const r = await S.sample.json(prompt, { modelTier: 'default' });
  const arr = r && Array.isArray(r.rezepte) ? r.rezepte : null;
  if (!arr) throw { code: 'invalid_json' };
  const out = new Array(list.length).fill(null);
  arr.forEach((o, k) => {
    if (!o || typeof o !== 'object') return;
    let i = Number(o.i); if (!Number.isInteger(i) || i < 0 || i >= list.length) i = arr.length === list.length ? k : -1;
    if (i < 0 || out[i]) return;
    const kcal = numIn(o.kcal, 4000), ew = numIn(o.eiweiss, 400), kh = numIn(o.kh, 700), fett = numIn(o.fett, 400);
    if (!kcal || kcal < 5 || ew == null || kh == null || fett == null) return;
    const calc = ew * 4 + kh * 4 + fett * 9;
    if (calc > 20 && (kcal / calc > 1.8 || kcal / calc < 0.55)) return;   /* passt nicht zusammen */
    out[i] = { kcal: Math.round(kcal), ew: rd1(ew), kh: rd1(kh), fett: rd1(fett) };
  });
  return out;
}
async function nwEstimateOne(r) {
  const res = await nwEstimate([r]); if (!res[0]) throw { code: 'invalid_json' };
  const nw = Object.assign(res[0], { src: 'ki', at: nowIso() });
  await patch('recipes/' + r.id, { nw });
  return nw;
}
/* läuft im Hintergrund mit: höchstens ein Gerät zur Zeit, ein Schwung alle 40 Sekunden */
async function runNutriFill() {
  if (nwBusy || S.readOnly || !S.db || !S.sample || document.hidden || Date.now() < nwHold || !S.loaded.has('recipes') || !S.loaded.has('cfg') || !S.loaded.has('meals')) return;
  const soon = nwSoon(); const q = nwQueue(soon); if (!q.length) return;
  const urgent = soon.has(q[0].id);
  if (!urgent && Date.now() < nwNext) return;
  const L = cfg().nwLease;
  if (L && L.dev !== devId() && String(L.until || '') > nowIso()) { nwHold = Date.now() + 60000; return; }
  nwBusy = true;
  try {
    const batch = (urgent ? q.filter(r => soon.has(r.id)) : q).slice(0, NW_BATCH);
    await saveCfg({ nwLease: { dev: devId(), until: new Date(Date.now() + 150000).toISOString() } });
    const res = await nwEstimate(batch);
    const ops = [];
    batch.forEach((r, i) => { if (res[i]) ops.push(patch('recipes/' + r.id, { nw: Object.assign(res[i], { src: 'ki', at: nowIso() }) })); else nwFails.set(r.id, (nwFails.get(r.id) || 0) + 1); });
    await Promise.all(ops);
    nwNext = Date.now() + 40000;
    setTimeout(runNutriFill, 41000);
  } catch (e) {
    console.warn('Nährwerte', e);
    const wait = e && e.code === 'rate_limited' ? 300000 : 120000;
    nwHold = Date.now() + wait; setTimeout(runNutriFill, wait + 1000);
  } finally { nwBusy = false; }
}

/* ---------- im Rezept ---------- */
function nwLine(r) {
  if (nwOk(r.nw)) {
    const n = r.nw;
    return `<div class="nwline"><span><b>${n.src === 'hand' ? '' : 'ca. '}${fmtK(n.kcal)} kcal</b> pro Portion · ${fmtG(n.ew)} g Eiweiß · ${fmtG(n.kh)} g KH · ${fmtG(n.fett)} g Fett</span><button type="button" class="linkbtn needs-write" id="rs-nw">Ändern</button></div>`;
  }
  const busy = S.nwOne === r.id;
  return `<div class="nwline"><span>${busy ? `${KI} schätzt die Nährwerte …` : 'Nährwerte: noch nicht geschätzt'}</span>${busy ? '' : `${S.sample ? '<button type="button" class="linkbtn needs-write" id="rs-nwest">Schätzen</button>' : ''}<button type="button" class="linkbtn needs-write" id="rs-nw">Eintragen</button>`}</div>`;
}
async function nwEstimateNow(id) {
  const r = recipeById(id); if (!r || S.nwOne) return;
  const blur = () => { const a = document.activeElement; if (a && a.blur && a.closest && a.closest('#rs')) a.blur(); };
  S.nwOne = id; blur(); schedule();
  try { await nwEstimateOne(r); } catch (e) { console.warn(e); toast(tbErrText(e)); } finally { S.nwOne = null; blur(); schedule(); }
}
function nwSheet(rid, opt) {
  const r = recipeById(rid); if (!r) return; const n = r.nw || {};
  const html = `<p class="hint" style="margin-top:0">Für <b>eine Portion</b> ${esc(r.title)}${r.serv ? ` – das Rezept ist für ${r.serv} ${r.serv === 1 ? 'Portion' : 'Portionen'}` : ''}.</p>
<div class="nwin">${[['kcal', 'kcal'], ['ew', 'Eiweiß g'], ['kh', 'KH g'], ['fett', 'Fett g']].map(([k, l]) => `<label class="field"><span>${l}</span><input inputmode="decimal" autocomplete="off" data-v="${k}" value="${nwOk(n) && n[k] != null ? esc(deNum(n[k])) : ''}" ${k === 'kcal' ? 'autofocus' : ''}></label>`).join('')}</div>
<p class="hint">${nwOk(n) && n.src !== 'hand' ? `Die Werte hat ${KI} geschätzt. ` : ''}Steht es auf der Packung oder wisst ihr es genauer, tragt es hier ein.</p>
<div class="actions needs-write"><button type="button" class="btn" id="nw-ok">Speichern</button><button type="button" class="btn alt" id="nw-back">Zurück zum Rezept</button></div>`;
  openSheet('Nährwerte pro Portion', html, b => {
    $('#nw-back', b).onclick = () => recipeSheet(rid, opt);
    $('#nw-ok', b).onclick = async () => {
      const v = {}; for (const inp of $$('[data-v]', b)) v[inp.dataset.v] = numIn(inp.value, 5000);
      if (!v.kcal) { const i = $('[data-v="kcal"]', b); i.classList.add('bad'); i.focus(); return; }
      const nw = { kcal: Math.round(v.kcal), ew: rd1(v.ew || 0), kh: rd1(v.kh || 0), fett: rd1(v.fett || 0), src: 'hand', at: nowIso() };
      if (await patch('recipes/' + rid, { nw })) { toast('Nährwerte gespeichert'); recipeSheet(rid, opt); }
    };
  });
}

/* ---------- im Wochenplan: kcal je Mahlzeit und Tag (je Person, also eine Portion) ---------- */
function planDaySum(d) {
  let sum = 0, known = 0, open = 0;
  for (const [sl] of MSLOTS) { const m = mealOf(d, sl); if (!m || !m.title) continue; const k = planKcal(m); if (k) { sum += k; known++; } else open++; }
  return { sum, known, open };
}
