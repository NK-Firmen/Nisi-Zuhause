/* ---------- Ernährungs-Tagebuch: je Person, mit Zielen, Gewicht und Wochenauswertung ----------
   tagebuch/<id>  { who, day, slot, title, kcal, ew, kh, fett, f, u, base, src, rid?, mk?, ean?, teile?, by, at }
     base = Werte für 1 Portion bzw. 100 g/ml, f = Menge (Portionen bzw. g/ml), u = 'Portion' | 'g' | 'ml'
   gewicht/<who>_<Tag>  { who, day, kg, at }
   wochen/<who>_<Montag>  { who, ws, tips, at }     – die Tipps von Gemini, damit sie nur einmal entstehen
   config/main.ziele.<who>  { sex, age, cm, kg, act, goal, kcal, ew, kh, fett, hand, at } */
Object.assign(S, { diary: [], weights: [], weeks: [], tbWho: null, tbDay: null, tbTok: null });
Object.assign(ICON, {
  scale: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4" width="17" height="16.5" rx="4"/><path d="M8.2 9.6a5 5 0 0 1 7.6 0M12 11.5l1.6-2.2"/></svg>',
  chart: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h16"/><rect x="5.5" y="11" width="3" height="6" rx="1"/><rect x="10.5" y="6.5" width="3" height="10.5" rx="1"/><rect x="15.5" y="9" width="3" height="8" rx="1"/></svg>',
  spark: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M18.5 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/></svg>',
  pen: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/></svg>',
  barcode: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3.5 7V4.5h3M17.5 4.5h3V7M20.5 17v2.5h-3M6.5 19.5h-3V17"/><path d="M7.5 8v8M10 8v8M12.5 8v8M15.5 8v8M17.5 8v8" stroke-width="1.6"/></svg>',
});
const TBSLOTS = [['fr', 'Frühstück'], ['km', 'Kleine Mahlzeit'], ['main', 'Hauptgericht'], ['sn', 'Snacks']];
const TBSHORT = { fr: 'Frühstück', km: 'Kleine M.', main: 'Haupt', sn: 'Snack' };
const tbSlotLabel = s => (TBSLOTS.find(x => x[0] === s) || TBSLOTS[3])[1];
const tbSlotOk = s => TBSLOTS.some(x => x[0] === s);
const MACROS = [['ew', 'Eiweiß', 'var(--teal)'], ['kh', 'Kohlenhydrate', '#E0A526'], ['fett', 'Fett', 'var(--orange)']];
const WHOS = ['niklas', 'isabell'];
/* Was der Planer vom Tagebuch lädt: diese Woche und die vier davor */
const tbFrom = () => addDays(startOfWeek(today()), -28);
const tbWho = () => (WHOS.includes(S.tbWho) ? S.tbWho : meId());
const tbDay = () => (S.tbDay && S.tbDay <= today() && S.tbDay >= tbFrom() ? S.tbDay : today());
const rd1 = n => Math.round((+n || 0) * 10) / 10;
const fmtK = n => Math.round(+n || 0).toLocaleString('de-DE');
const fmtG = n => rd1(n).toLocaleString('de-DE');
const fmtKg = n => (Math.round((+n || 0) * 10) / 10).toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const numIn = (v, max) => { const n = typeof v === 'number' ? v : parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(n) && n >= 0 && n <= max ? n : null; };
const isMass = u => u === 'g' || u === 'ml';
const deNum = n => String(rd1(n)).replace('.', ',');
function portTxt(f) { const n = +f || 1; const w = Math.floor(n + 1e-9); const half = Math.abs(n - w - 0.5) < 0.01; return `${half ? (w ? w + '½' : '½') : fmtNum(n)} ${n > 1 ? 'Portionen' : 'Portion'}`; }
const amountTxt = e => (isMass(e.u) ? `${fmtNum(+e.f || 0)} ${e.u}` : portTxt(e.f));
/* Werte aus Grundwerten und Menge */
function scaleNut(base, f, u) {
  const b = base || {}; const m = isMass(u) ? (+f || 0) / 100 : (+f || 1);
  return { kcal: Math.round((+b.kcal || 0) * m), ew: rd1((+b.ew || 0) * m), kh: rd1((+b.kh || 0) * m), fett: rd1((+b.fett || 0) * m) };
}
function sumOf(list) { const s = { kcal: 0, ew: 0, kh: 0, fett: 0 }; for (const e of list) for (const k of Object.keys(s)) s[k] += +e[k] || 0; s.ew = rd1(s.ew); s.kh = rd1(s.kh); s.fett = rd1(s.fett); return s; }
const entriesOf = (who, day) => S.diary.filter(e => e.who === who && e.day === day).sort((a, b) => String(a.at || '').localeCompare(String(b.at || '')));
const zielOf = who => { const z = (cfg().ziele || {})[who]; return z && +z.kcal > 0 ? z : null; };
const weightsOf = who => S.weights.filter(w => w.who === who && +w.kg > 0 && w.day).sort((a, b) => a.day.localeCompare(b.day));
const lastWeight = who => { const l = weightsOf(who); return l.length ? l[l.length - 1] : null; };
function tbDayTxt(d) { const dd = parseD(d); const s = `${WDS[dow(d)]} ${dd.getDate()}.${dd.getMonth() + 1}.`; const n = diffDays(d, today()); return n === 0 ? 'Heute, ' + s : n === 1 ? 'Gestern, ' + s : s; }
const tbDayLow = d => { const n = diffDays(d, today()); return n === 0 ? 'heute' : n === 1 ? 'gestern' : fmtShort(d); };
/* Vorschlag für die Mahlzeit nach Uhrzeit */
function tbSlotNow() { const h = new Date().getHours() + new Date().getMinutes() / 60; return h < 10.5 ? 'fr' : h < 15.5 ? 'km' : h < 21 ? 'main' : 'sn'; }

/* Eintrag anlegen – mit Rückgängig */
async function tbAdd(o, quiet) {
  const base = { kcal: Math.round(+o.base.kcal || 0), ew: rd1(o.base.ew), kh: rd1(o.base.kh), fett: rd1(o.base.fett) };
  const u = isMass(o.u) ? o.u : 'Portion';
  const f = isMass(u) ? Math.max(1, Math.round(+o.f || 100)) : Math.max(0.25, +o.f || 1);
  const v = scaleNut(base, f, u);
  const doc = Object.assign({ who: o.who, day: o.day, slot: tbSlotOk(o.slot) ? o.slot : 'sn', title: String(o.title || 'Essen').replace(/\s+/g, ' ').trim().slice(0, 90), f, u, base, src: o.src || 'hand' }, v, { by: meId(), at: nowIso() });
  for (const k of ['rid', 'mk', 'ean']) if (o[k]) doc[k] = o[k];
  if (Array.isArray(o.teile) && o.teile.length) doc.teile = o.teile.slice(0, 10);
  const id = nid();
  if (!(await put('tagebuch/' + id, doc))) return null;
  if (!quiet) toast(`${doc.title} · ${fmtK(v.kcal)} kcal`, () => del('tagebuch/' + id));
  return id;
}

/* ---------- Ansicht ---------- */
function ringSvg(eaten, goal) {
  const C = 2 * Math.PI * 46, p = goal ? Math.min(1, eaten / goal) : 0, over = goal && eaten > goal;
  return `<svg viewBox="0 0 112 112" role="img" aria-label="${fmtK(eaten)} kcal gegessen${goal ? ` von ${fmtK(goal)}` : ''}"><circle cx="56" cy="56" r="46" fill="none" stroke="var(--card2)" stroke-width="12"/>${p > 0 ? `<circle cx="56" cy="56" r="46" fill="none" stroke="${over ? 'var(--orange)' : 'var(--teal)'}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${(p * C).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 56 56)"/>` : ''}<text x="56" y="57" text-anchor="middle" font-weight="900" font-size="${eaten >= 10000 ? 19 : 24}" fill="currentColor">${fmtK(eaten)}</text><text x="56" y="77" text-anchor="middle" font-weight="800" font-size="13" fill="var(--muted)">kcal</text></svg>`;
}
function macroBars(sum, z) {
  if (!z) return `<p class="hint tbnog">${MACROS.map(([k, lab]) => `${lab} <b>${fmtG(sum[k])} g</b>`).join(' · ')}</p>`;
  return `<div class="macs">${MACROS.map(([k, lab, c]) => { const g = +z[k] || 0; const p = g ? Math.min(100, Math.round(sum[k] / g * 100)) : 0; return `<div class="mac"><div><span>${lab}</span><span>${fmtG(sum[k])} / ${fmtK(g)} g</span></div><span class="tr"><i style="width:${p}%;background:${c}"></i></span></div>`; }).join('')}</div>`;
}
function sumCard(sum, z) {
  const left = z ? z.kcal - sum.kcal : null;
  const txt = !z ? `<span class="lbl">Gegessen</span><b class="val">${fmtK(sum.kcal)} kcal</b><span class="sub2">Noch kein Tagesziel</span><button type="button" class="linkbtn needs-write" data-act="tbgoal">Ziel festlegen ${ICON.right}</button>`
    : left >= 0 ? `<span class="lbl">Noch übrig</span><b class="val">${fmtK(left)} kcal</b><span class="sub2">Ziel ${fmtK(z.kcal)} kcal</span><button type="button" class="linkbtn" data-act="tbgoal">Ziele anpassen ${ICON.right}</button>`
      : `<span class="lbl">Über dem Ziel</span><b class="val over">+${fmtK(-left)} kcal</b><span class="sub2">Ziel ${fmtK(z.kcal)} kcal</span><button type="button" class="linkbtn" data-act="tbgoal">Ziele anpassen ${ICON.right}</button>`;
  return `<section class="card tbsum"><div class="tbring">${ringSvg(sum.kcal, z && z.kcal)}<div>${txt}</div></div>${macroBars(sum, z)}</section>`;
}
function entryRow(e) {
  const sub = [amountTxt(e), `${fmtG(e.ew)} g Eiweiß`].concat(e.src === 'foto' ? ['vom Foto'] : e.src === 'code' ? ['gescannt'] : []).join(' · ');
  return `<button type="button" class="mrow tbrow" style="--c:var(--sl-${esc(e.slot)})" data-act="tbentry" data-id="${esc(e.id)}"><span><b>${esc(e.title)}</b><small>${esc(sub)}</small></span><span class="ma">${fmtK(e.kcal)}</span></button>`;
}
/* Geplantes aus dem Wochenplan, das an diesem Tag noch nicht im Tagebuch steht */
function plannedFor(who, day, slot) {
  if (slot === 'sn') return null;
  const m = mealOf(day, slot); if (!m || !m.title) return null;
  const list = entriesOf(who, day);
  if (list.some(e => e.mk === mealKey(day, slot) || e.slot === slot)) return null;
  return m;
}
function planKcal(m) { const r = m && m.rid ? recipeById(m.rid) : null; return r && nwOk(r.nw) ? Math.round(+r.nw.kcal) : null; }
function weekNote(who, day) {
  if (day !== today()) return '';
  const ws = addDays(startOfWeek(today()), -7);
  if (lsGetTb(`uz-wk-${who}-${ws}`)) return '';
  const n = new Set(S.diary.filter(e => e.who === who && e.day >= ws && e.day < startOfWeek(today())).map(e => e.day)).size;
  if (!n) return '';
  return `<div class="note tbnote"><span>Die Wochenauswertung für letzte Woche ist da.</span><button type="button" class="btn sm" data-act="tbweek" data-ws="${ws}">Ansehen</button></div>`;
}
function lsGetTb(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function lsSetTb(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* egal */ } }
function renderDiary() {
  const who = tbWho(), day = tbDay(), list = entriesOf(who, day), sum = sumOf(list), z = zielOf(who), lw = lastWeight(who);
  let h = `<div class="tbtop"><div class="seg tbwho" role="group" aria-label="Tagebuch von">${WHOS.map(k => `<button type="button" data-act="tbwho" data-w="${k}" aria-pressed="${k === who}">${esc(memberName(k))}</button>`).join('')}</div>
<div class="tbday"><button type="button" data-act="tbprev" aria-label="Vortag" ${day <= tbFrom() ? 'disabled' : ''}>${ICON.left}</button><b>${esc(tbDayTxt(day))}</b><button type="button" data-act="tbnext" aria-label="Nächster Tag" ${day >= today() ? 'disabled' : ''}>${ICON.right}</button></div></div>`;
  h += weekNote(who, day);
  h += sumCard(sum, z);
  h += `<div class="tbquick"><button type="button" class="tbq" data-act="tbweight">${ICON.scale}<span>Gewicht<small>${lw ? fmtKg(lw.kg) + ' kg' : 'eintragen'}</small></span></button><button type="button" class="tbq" data-act="tbweek">${ICON.chart}<span>Woche<small>Auswertung</small></span></button></div>`;
  for (const [sl, lab] of TBSLOTS) {
    const es = list.filter(e => (tbSlotOk(e.slot) ? e.slot : 'sn') === sl);
    const pm = plannedFor(who, day, sl);
    const k = es.length ? fmtK(sumOf(es).kcal) + ' kcal' : '';
    let rows = es.map(entryRow).join('');
    if (pm) { const kc = planKcal(pm); rows += `<div class="tbplan"><button type="button" class="pt" data-act="tbadd" data-slot="${sl}" data-plan="1"><b>${esc(pm.title)}</b><small>Geplant · 1 Portion${kc ? ` · ca. ${fmtK(kc)} kcal` : ''}</small></button><button type="button" class="btn sm needs-write" data-act="tbeat" data-slot="${sl}">${ICON.check} Gegessen</button></div>`; }
    if (!rows) rows = `<button type="button" class="tbempty needs-write" data-act="tbadd" data-slot="${sl}">Noch nichts eingetragen</button>`;
    h += `<section class="tbsec" style="--c:var(--sl-${sl})"><div class="tbsh"><h3><i></i>${esc(lab)}</h3><span>${k}<button type="button" class="tbplus needs-write" data-act="tbadd" data-slot="${sl}" aria-label="${esc(lab)} eintragen">${ICON.plus}</button></span></div><div class="list">${rows}</div></section>`;
  }
  $('#essen-dyn').innerHTML = h;
}

/* ---------- Geplantes abhaken ---------- */
async function tbEatPlan(day, slot, f) {
  const who = tbWho(); const m = mealOf(day, slot); if (!m) return;
  const mk = mealKey(day, slot); const r = m.rid ? recipeById(m.rid) : null;
  if (r && nwOk(r.nw)) return tbAdd({ who, day, slot, title: m.title, base: r.nw, f: f || 1, u: 'Portion', src: 'plan', rid: r.id, mk });
  if (r) {
    if (!S.sample) { tbHandSheet({ title: m.title, slot, day, rid: r.id, mk }); return null; }
    toast(`${KI} schätzt die Nährwerte von ${r.title} …`);
    let nw = null, err = null; try { nw = await nwEstimateOne(r); } catch (e) { console.warn(e); err = e; }
    if (nw) return tbAdd({ who, day, slot, title: m.title, base: nw, f: f || 1, u: 'Portion', src: 'plan', rid: r.id, mk });
    toast(err && err.code === 'quota_day' ? `${quotaText()} Bis dahin trag die Werte bitte selbst ein.` : `${KI} konnte das gerade nicht schätzen – trag die Werte bitte selbst ein.`);
    tbHandSheet({ title: m.title, slot, day, rid: r.id, mk }); return null;
  }
  /* frei eingetragen, z. B. „Brötchen vom Bäcker“: Gemini schätzt aus dem Text */
  tbEstimateSheet({ text: m.title, slot, day, mk, f: f || 1 });
  return null;
}

/* ---------- Eintrag ändern ---------- */
function tbEntrySheet(id) {
  const e0 = S.diary.find(x => x.id === id); if (!e0) return;
  let slot = tbSlotOk(e0.slot) ? e0.slot : 'sn', f = +e0.f || (isMass(e0.u) ? 100 : 1), hand = false;
  const base = Object.assign({ kcal: 0, ew: 0, kh: 0, fett: 0 }, e0.base || (isMass(e0.u) ? null : { kcal: e0.kcal, ew: e0.ew, kh: e0.kh, fett: e0.fett }));
  const vals = () => scaleNut(base, f, e0.u);
  const amount = () => isMass(e0.u)
    ? `<label class="field"><span>Menge</span><div class="money sm"><input id="te-g" inputmode="decimal" autocomplete="off" value="${esc(deNum(f))}"><span>${esc(e0.u)}</span></div></label>`
    : `<div class="field"><span>Menge</span><div class="stepper"><button type="button" data-st="-1" aria-label="Weniger">−</button><span id="te-pt">${esc(portTxt(f))}</span><button type="button" data-st="1" aria-label="Mehr">+</button></div></div>`;
  const valBox = () => { const v = vals(); return hand
    ? `<div class="nwin">${[['kcal', 'kcal'], ['ew', 'Eiweiß g'], ['kh', 'KH g'], ['fett', 'Fett g']].map(([k, l]) => `<label class="field"><span>${l}</span><input inputmode="decimal" autocomplete="off" data-v="${k}" value="${esc(deNum(v[k]))}"></label>`).join('')}</div>`
    : `<div class="tbtot"><b>${fmtK(v.kcal)} kcal</b><span>${fmtG(v.ew)} g Eiweiß · ${fmtG(v.kh)} g KH · ${fmtG(v.fett)} g Fett</span></div><button type="button" class="linkbtn needs-write" id="te-hand">Werte ändern</button>`; };
  const html = `<p class="hint" style="margin-top:0">${esc(memberName(e0.who))} · ${esc(tbDayLow(e0.day))}${e0.src === 'foto' ? ' · vom Foto geschätzt' : e0.src === 'text' ? ' · geschätzt' : e0.src === 'code' ? ' · gescannt' : ''}</p>
<label class="field"><span>Was?</span><input id="te-t" maxlength="90" value="${esc(e0.title)}"></label>
<div class="field"><span>Mahlzeit</span><div class="seg seg4" id="te-slot">${TBSLOTS.map(([k]) => `<button type="button" data-v="${k}" aria-pressed="${k === slot}">${TBSHORT[k]}</button>`).join('')}</div></div>
${amount()}<div id="te-vals">${valBox()}</div>
${Array.isArray(e0.teile) && e0.teile.length > 1 ? `<p class="hint">Darin: ${esc(e0.teile.map(t => t.n + (t.m ? ` (${t.m})` : '')).join(', '))}</p>` : ''}
<div class="actions needs-write"><button type="button" class="btn" id="te-save">Speichern</button><button type="button" class="btn danger" id="te-del">Löschen</button></div>`;
  openSheet('Eintrag', html, b => {
    const redraw = () => { $('#te-vals', b).innerHTML = valBox(); };
    const readHand = () => { if (!hand) return; const v = {}; for (const inp of $$('[data-v]', b)) v[inp.dataset.v] = numIn(inp.value, 20000) || 0; const m = isMass(e0.u) ? f / 100 : f; if (m > 0) for (const k of Object.keys(v)) base[k] = v[k] / m; };
    b.oninput = ev => { if (ev.target.id === 'te-g') { const g = numIn(ev.target.value, 5000); if (g) { readHand(); f = g; if (!hand) redraw(); } } };
    b.onclick = async ev => {
      const sb = ev.target.closest('#te-slot [data-v]'); if (sb) { slot = sb.dataset.v; $$('#te-slot [data-v]', b).forEach(x => x.setAttribute('aria-pressed', String(x === sb))); return; }
      const st = ev.target.closest('[data-st]');
      if (st) { readHand(); f = Math.max(0.5, Math.min(10, f + 0.5 * (+st.dataset.st))); $('#te-pt', b).textContent = portTxt(f); redraw(); return; }
      if (ev.target.closest('#te-hand')) { hand = true; redraw(); const i = $('[data-v="kcal"]', b); if (i) i.focus(); return; }
      if (ev.target.closest('#te-save')) {
        readHand();
        const title = $('#te-t', b).value.trim() || e0.title;
        const doc = Object.assign(stripId(e0), { title, slot, f, base: { kcal: Math.round(base.kcal), ew: rd1(base.ew), kh: rd1(base.kh), fett: rd1(base.fett) } }, vals());
        if (await put('tagebuch/' + id, doc)) { closeSheet(); toast('Gespeichert'); }
        return;
      }
      if (ev.target.closest('#te-del')) { const old = stripId(e0); if (await del('tagebuch/' + id)) { closeSheet(); toast(`${old.title} gelöscht`, () => put('tagebuch/' + id, old)); } }
    };
  });
}
/* Werte selbst eintragen */
function tbHandSheet(o) {
  o = o || {}; let slot = tbSlotOk(o.slot) ? o.slot : tbSlotNow(); const day = o.day || tbDay(); const who = tbWho();
  const html = `<p class="hint" style="margin-top:0">Tagebuch von <b>${esc(memberName(who))}</b> · ${esc(tbDayLow(day))}</p>
<label class="field"><span>Was?</span><input id="th-t" maxlength="90" value="${esc(o.title || '')}" placeholder="z. B. Müsliriegel" ${o.title ? '' : 'autofocus'}></label>
<div class="field"><span>Mahlzeit</span><div class="seg seg4" id="th-slot">${TBSLOTS.map(([k]) => `<button type="button" data-v="${k}" aria-pressed="${k === slot}">${TBSHORT[k]}</button>`).join('')}</div></div>
<div class="nwin">${[['kcal', 'kcal'], ['ew', 'Eiweiß g'], ['kh', 'KH g'], ['fett', 'Fett g']].map(([k, l]) => `<label class="field"><span>${l}</span><input inputmode="decimal" autocomplete="off" data-v="${k}" ${k === 'kcal' && o.title ? 'autofocus' : ''}></label>`).join('')}</div>
<div class="actions needs-write"><button type="button" class="btn" id="th-ok">${ICON.check} Ins Tagebuch</button></div>`;
  openSheet('Selbst eintragen', html, b => {
    b.onclick = async ev => {
      const sb = ev.target.closest('#th-slot [data-v]'); if (sb) { slot = sb.dataset.v; $$('#th-slot [data-v]', b).forEach(x => x.setAttribute('aria-pressed', String(x === sb))); return; }
      if (!ev.target.closest('#th-ok')) return;
      const title = $('#th-t', b).value.trim(); if (!title) { $('#th-t', b).classList.add('bad'); $('#th-t', b).focus(); return; }
      const v = {}; for (const inp of $$('[data-v]', b)) v[inp.dataset.v] = numIn(inp.value, 20000) || 0;
      if (!v.kcal) { const i = $('[data-v="kcal"]', b); i.classList.add('bad'); i.focus(); toast('Wie viele kcal ungefähr?'); return; }
      if (await tbAdd({ who, day, slot, title, base: v, f: 1, u: 'Portion', src: 'hand', rid: o.rid, mk: o.mk })) closeSheet();
    };
  });
}

/* ---------- Ziele-Rechner (Mifflin-St Jeor) ---------- */
const ACTS = [['wenig', 'Wenig', 1.375, 'Bürojob, kaum Sport'], ['mittel', 'Mittel', 1.55, 'Bürojob und 3–4-mal Training pro Woche'], ['viel', 'Viel', 1.725, 'Körperlich aktiver Job oder fast täglich Training']];
const GOALS = [['ab', 'Abnehmen'], ['halten', 'Halten'], ['auf', 'Muskeln']];
const r5 = n => Math.round(n / 5) * 5;
function calcGoal(p) {
  const age = numIn(p.age, 120), cm = numIn(p.cm, 250), kg = numIn(p.kg, 400);
  if (!(age >= 14 && age <= 100 && cm >= 120 && cm <= 230 && kg >= 35 && kg <= 250)) return null;
  const bmr = 10 * kg + 6.25 * cm - 5 * age + (p.sex === 'w' ? -161 : 5);
  const fac = (ACTS.find(a => a[0] === p.act) || ACTS[1])[2];
  const tdee = bmr * fac;
  const kcal = Math.round((p.goal === 'ab' ? Math.max(tdee - 500, bmr) : p.goal === 'auf' ? tdee + 300 : tdee) / 10) * 10;
  const ew = r5((p.goal === 'halten' ? 1.6 : 2) * kg);
  const fett = r5(Math.max(0.8 * kg, kcal * 0.25 / 9));
  const kh = Math.max(50, r5((kcal - ew * 4 - fett * 9) / 4));
  return { kcal, ew, kh, fett, bmr: Math.round(bmr / 10) * 10, fac };
}
function tbGoalSheet(who, pre) {
  who = WHOS.includes(who) ? who : tbWho();
  const z = zielOf(who) || {}; const lw = lastWeight(who);
  const p = { sex: z.sex || (who === 'isabell' ? 'w' : 'm'), age: z.age || '', cm: z.cm || '', kg: (pre && pre.kg) || (lw ? lw.kg : z.kg) || '', act: z.act || 'mittel', goal: z.goal || 'ab' };
  let hand = !!z.hand && !(pre && pre.kg);
  const segH = (id, opts, cur) => `<div class="seg segfill" id="${id}" role="group">${opts.map(o => `<button type="button" data-v="${o[0]}" aria-pressed="${o[0] === cur}">${esc(o[1])}</button>`).join('')}</div>`;
  const result = () => {
    const c = calcGoal(p);
    if (!c) return `<div class="card tbres0"><p class="hint" style="margin:0">Trag Alter, Größe und Gewicht ein – dann rechnet der Planer dein Tagesziel aus.</p></div>`;
    const g = p.goal === 'ab' ? ' − 500 kcal zum Abnehmen' : p.goal === 'auf' ? ' + 300 kcal für Muskelaufbau' : '';
    const v = hand ? Object.assign({}, c, { kcal: +z.kcal || c.kcal, ew: +z.ew || c.ew, kh: +z.kh || c.kh, fett: +z.fett || c.fett }) : c;
    return `<section class="tbres"><span class="lbl">${who === meId() ? 'Dein Tagesziel' : `Tagesziel von ${esc(memberName(who))}`}</span><b class="kc">${fmtK(c.kcal)} kcal</b>
<div class="tbres3">${MACROS.map(([k, lab]) => `<div><small>${k === 'kh' ? 'Kohlenh.' : lab}</small><b>${fmtK(c[k])} g</b></div>`).join('')}</div>
<p>Grundumsatz ${fmtK(c.bmr)} kcal × Aktivität ${String(c.fac).replace('.', ',')}${g}</p></section>
${hand ? `<p class="hint" style="margin-top:12px"><b>Eigene Ziele</b> – überschreiben den Vorschlag:</p><div class="nwin">${[['kcal', 'kcal'], ['ew', 'Eiweiß g'], ['kh', 'KH g'], ['fett', 'Fett g']].map(([k, l]) => `<label class="field"><span>${l}</span><input type="number" inputmode="numeric" min="0" data-h="${k}" value="${esc(String(v[k]))}"></label>`).join('')}</div>` : ''}`;
  };
  const html = `<div class="field"><span>Geschlecht</span>${segH('tg-sex', [['m', 'Mann'], ['w', 'Frau']], p.sex)}</div>
<div class="tg3"><label class="field"><span>Alter</span><span class="unitin"><input id="tg-age" type="number" inputmode="numeric" min="14" max="100" value="${esc(String(p.age))}"><i>J.</i></span></label><label class="field"><span>Größe</span><span class="unitin"><input id="tg-cm" type="number" inputmode="numeric" min="120" max="230" value="${esc(String(p.cm))}"><i>cm</i></span></label><label class="field"><span>Gewicht</span><span class="unitin"><input id="tg-kg" inputmode="decimal" autocomplete="off" value="${esc(p.kg ? deNum(p.kg) : '')}"><i>kg</i></span></label></div>
<div class="field"><span>Wie aktiv ${who === meId() ? 'bist du' : `ist ${esc(memberName(who))}`}?</span>${segH('tg-act', ACTS, p.act)}<p class="hint" id="tg-acth" style="margin:2px 2px 0">${esc((ACTS.find(a => a[0] === p.act) || ACTS[1])[3])}</p></div>
<div class="field"><span>Ziel</span>${segH('tg-goal', GOALS, p.goal)}</div>
<div id="tg-res">${result()}</div>
<div class="actions needs-write"><button type="button" class="btn" id="tg-ok">${ICON.check} Ziele übernehmen</button><button type="button" class="btn alt" id="tg-hand">${hand ? 'Vorschlag nehmen' : 'Selbst anpassen'}</button></div>
<p class="hint">Ein Richtwert nach der Mifflin-St-Jeor-Formel – kein Ersatz für ärztlichen Rat.</p>`;
  openSheet(`Ziele · ${memberName(who)}`, html, b => {
    const upd = () => { $('#tg-res', b).innerHTML = result(); };
    b.oninput = ev => {
      const t = ev.target;
      if (t.id === 'tg-age') p.age = t.value; else if (t.id === 'tg-cm') p.cm = t.value; else if (t.id === 'tg-kg') p.kg = t.value; else return;
      upd();
    };
    b.onclick = async ev => {
      const sb = ev.target.closest('.segfill [data-v]');
      if (sb) { const g = sb.parentElement.id; const k = g === 'tg-sex' ? 'sex' : g === 'tg-act' ? 'act' : 'goal'; p[k] = sb.dataset.v; $$('[data-v]', sb.parentElement).forEach(x => x.setAttribute('aria-pressed', String(x === sb))); if (k === 'act') $('#tg-acth', b).textContent = ACTS.find(a => a[0] === p.act)[3]; upd(); return; }
      if (ev.target.closest('#tg-hand')) { hand = !hand; ev.target.closest('#tg-hand').textContent = hand ? 'Vorschlag nehmen' : 'Selbst anpassen'; upd(); if (hand) { const i = $('[data-h="kcal"]', b); if (i) i.focus(); } return; }
      if (!ev.target.closest('#tg-ok')) return;
      const c = calcGoal(p);
      if (!c) { for (const [id, v] of [['tg-age', p.age], ['tg-cm', p.cm], ['tg-kg', p.kg]]) if (!numIn(v, 400)) $('#' + id, b).classList.add('bad'); toast('Bitte Alter, Größe und Gewicht eintragen.'); return; }
      const v = { kcal: c.kcal, ew: c.ew, kh: c.kh, fett: c.fett };
      if (hand) for (const inp of $$('[data-h]', b)) { const n = numIn(inp.value, 20000); if (n) v[inp.dataset.h] = Math.round(n); }
      const kg = rd1(numIn(p.kg, 400));
      const ok = await saveCfg({ ziele: { [who]: Object.assign({ sex: p.sex, age: Math.round(numIn(p.age, 120)), cm: Math.round(numIn(p.cm, 250)), kg, act: p.act, goal: p.goal, hand }, v, { at: nowIso() }) } });
      if (!ok) return;
      /* neues Gewicht gleich in den Verlauf */
      const lw2 = lastWeight(who); if (!lw2 || Math.abs(lw2.kg - kg) >= 0.1) await put(`gewicht/${who}_${today()}`, { who, day: today(), kg, at: nowIso() });
      closeSheet(); toast(`Neues Tagesziel: ${fmtK(v.kcal)} kcal`);
    };
  });
}

/* ---------- Gewicht ---------- */
function weightChart(list) {
  const pts = list.slice(-16); if (pts.length < 2) return '';
  const ks = pts.map(w => +w.kg); let lo = Math.min(...ks), hi = Math.max(...ks); if (hi - lo < 1.5) { const m = (hi + lo) / 2; lo = m - 0.75; hi = m + 0.75; } lo -= 0.3; hi += 0.3;
  const x0 = 34, x1 = 330, y0 = 14, y1 = 136;
  const t0 = parseD(pts[0].day).getTime(), t1 = parseD(pts[pts.length - 1].day).getTime();
  const X = w => x0 + (t1 > t0 ? (parseD(w.day).getTime() - t0) / (t1 - t0) : 0.5) * (x1 - x0);
  const Y = kg => y0 + (hi - kg) / (hi - lo) * (y1 - y0);
  const step = (hi - lo) > 6 ? 2 : 1; const lines = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) lines.push(v);
  const lab = w => { const d = parseD(w.day); return `${d.getDate()}.${d.getMonth() + 1}.`; };
  const mid = pts[Math.floor((pts.length - 1) / 2)];
  return `<svg viewBox="0 0 340 160" role="img" aria-label="Gewichtsverlauf von ${fmtKg(pts[0].kg)} kg am ${lab(pts[0])} bis ${fmtKg(pts[pts.length - 1].kg)} kg am ${lab(pts[pts.length - 1])}">${lines.map(v => `<line x1="${x0}" x2="${x1}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="var(--line)" stroke-width="1.5"/><text x="0" y="${(Y(v) + 4).toFixed(1)}" font-size="12" font-weight="800" fill="var(--muted)">${v.toLocaleString('de-DE')}</text>`).join('')}
<polyline points="${pts.map(w => `${X(w).toFixed(1)},${Y(+w.kg).toFixed(1)}`).join(' ')}" fill="none" stroke="var(--teal)" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>${pts.map(w => `<circle cx="${X(w).toFixed(1)}" cy="${Y(+w.kg).toFixed(1)}" r="4.5" fill="var(--card)" stroke="var(--teal)" stroke-width="3"/>`).join('')}
<text x="${x0}" y="156" font-size="12" font-weight="800" fill="var(--muted)">${lab(pts[0])}</text>${pts.length > 2 ? `<text x="${X(mid).toFixed(1)}" y="156" text-anchor="middle" font-size="12" font-weight="800" fill="var(--muted)">${lab(mid)}</text>` : ''}<text x="${x1 + 8}" y="156" text-anchor="end" font-size="12" font-weight="800" fill="var(--muted)">${lab(pts[pts.length - 1])}</text></svg>`;
}
function tbWeightSheet(who) {
  who = WHOS.includes(who) ? who : tbWho();
  const render = () => {
    const l = weightsOf(who), lw = l.length ? l[l.length - 1] : null, z = zielOf(who);
    const first = l.find(w => w.day >= addDays(today(), -120)) || l[0];
    const d = lw && first && first !== lw ? rd1(lw.kg - first.kg) : null;
    let h = lw ? `<section class="card"><div class="wtop"><div><span class="lbl">Aktuell</span><b class="big">${fmtKg(lw.kg)} kg</b></div>${d != null ? `<span class="badge soft wdiff">${d > 0 ? '+' : d < 0 ? '−' : '±'}${fmtKg(Math.abs(d))} kg seit ${esc(dayMon(first.day))}</span>` : ''}</div>${weightChart(l) ? `<div class="wtchart">${weightChart(l)}</div>` : '<p class="hint" style="margin:8px 0 0">Ab dem zweiten Eintrag siehst du hier den Verlauf.</p>'}</section>`
      : `<div class="card empty2">${catSit('wt', { mood: 'open' })}<p>Noch kein Gewicht eingetragen. Am besten immer am selben Wochentag morgens wiegen.</p></div>`;
    h += `<div class="card wform needs-write"><b>Gewicht eintragen</b><div class="wrow"><label class="field"><span>Tag</span><input id="wt-day" type="date" max="${today()}" value="${today()}"></label><label class="field"><span>kg</span><input id="wt-kg" inputmode="decimal" autocomplete="off" placeholder="${lw ? esc(fmtKg(lw.kg)) : 'z. B. 80,5'}"></label></div><div class="actions" style="margin-top:4px"><button type="button" class="btn" id="wt-ok">${ICON.plus} Eintragen</button></div></div>`;
    if (z && lw && Math.abs(lw.kg - (+z.kg || 0)) >= 1) h += `<div class="note wnote"><span><b>Ziele neu berechnen?</b><br>Die Ziele sind mit ${fmtKg(z.kg)} kg gerechnet, jetzt sind es ${fmtKg(lw.kg)} kg.</span><button type="button" class="btn sm alt needs-write" id="wt-goal">Neu berechnen</button></div>`;
    if (l.length) h += `<div class="sec"><h3>Einträge</h3><span class="cnt">${l.length}</span></div><div class="list">${l.slice().reverse().slice(0, 12).map(w => `<div class="wentry"><span>${esc(fmtShort(w.day))}</span><b>${fmtKg(w.kg)} kg</b><button type="button" class="wdel needs-write" data-wdel="${esc(w.id)}" aria-label="Eintrag vom ${esc(fmtShort(w.day))} löschen">${ICON.x}</button></div>`).join('')}</div>`;
    return h;
  };
  openSheet(`Gewicht · ${memberName(who)}`, '<div id="wt"></div>', b => {
    const box = $('#wt', b); box.innerHTML = render();
    box.onclick = async ev => {
      if (ev.target.closest('#wt-goal')) { const lw = lastWeight(who); tbGoalSheet(who, { kg: lw && lw.kg }); return; }
      const dl = ev.target.closest('[data-wdel]');
      if (dl) { const w = S.weights.find(x => x.id === dl.dataset.wdel); if (!w) return; const old = stripId(w); if (await del('gewicht/' + w.id)) toast(`Gewicht vom ${fmtShort(w.day)} gelöscht`, () => put('gewicht/' + w.id, old)); return; }
      if (ev.target.closest('#wt-ok')) {
        const kg = numIn($('#wt-kg', box).value, 300); const day = $('#wt-day', box).value || today();
        if (!kg || kg < 30) { $('#wt-kg', box).classList.add('bad'); $('#wt-kg', box).focus(); return; }
        if (day > today()) { toast('Das liegt in der Zukunft.'); return; }
        if (await put(`gewicht/${who}_${day}`, { who, day, kg: rd1(kg), at: nowIso() })) { toast(`${fmtKg(kg)} kg eingetragen`); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); box.innerHTML = render(); }
      }
    };
  });
  S.sheet.refresh = () => { const el = $('#wt'), a = document.activeElement; if (el && !(a && el.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) el.innerHTML = render(); };
}

/* ---------- Wochenauswertung ---------- */
function weekStats(who, ws) {
  const z = zielOf(who); const days = [];
  for (let i = 0; i < 7; i++) { const d = addDays(ws, i); const l = entriesOf(who, d); days.push({ d, n: l.length, s: sumOf(l), l }); }
  const logged = days.filter(x => x.n > 0);
  const avg = k => (logged.length ? logged.reduce((a, x) => a + x.s[k], 0) / logged.length : null);
  const wl = weightsOf(who); const we = addDays(ws, 6);
  const wFrom = wl.filter(w => w.day < ws).pop() || null;
  const inW = wl.filter(w => w.day >= ws && w.day <= we);
  const wTo = inW.length ? inW[inW.length - 1] : null;
  return { z, days, logged, avg: { kcal: avg('kcal'), ew: avg('ew'), kh: avg('kh'), fett: avg('fett') }, inGoal: z ? logged.filter(x => Math.abs(x.s.kcal - z.kcal) <= z.kcal * 0.1).length : null, wFrom: wFrom || (inW.length > 1 ? inW[0] : null), wTo };
}
function weekLabel(ws) { const a = parseD(ws), b = parseD(addDays(ws, 6)); return a.getMonth() === b.getMonth() ? `${a.getDate()}.–${b.getDate()}. ${MON[b.getMonth()]}` : `${a.getDate()}. ${MONS[a.getMonth()]} – ${b.getDate()}. ${MONS[b.getMonth()]}`; }
function tipsErrText(e) { const c = e && e.code; return c === 'quota_day' ? quotaText() : c === 'rate_limited' ? `Gerade zu viele Anfragen an ${KI} – später nochmal reinschauen.` : c === 'not_granted' ? `${KI} ist gerade nicht eingeschaltet.` : `${KI} konnte gerade keine Tipps schreiben. Bist du online?`; }
async function weekTips(who, ws, st) {
  if (!S.sample) throw { code: 'not_granted' };
  const z = st.z; const name = memberName(who);
  const days = st.logged.map(x => ({ tag: WDS[dow(x.d)], kcal: Math.round(x.s.kcal), eiweiss: Math.round(x.s.ew), kh: Math.round(x.s.kh), fett: Math.round(x.s.fett), essen: x.l.map(e => `${tbSlotLabel(e.slot)}: ${e.title} (${fmtK(e.kcal)} kcal)`).slice(0, 12) }));
  const goalTxt = z ? `Ziel: ${(GOALS.find(g => g[0] === z.goal) || GOALS[1])[1].replace('Muskeln', 'Muskeln aufbauen')}. Tagesziel ${z.kcal} kcal, ${z.ew} g Eiweiß, ${z.kh} g Kohlenhydrate, ${z.fett} g Fett.` : 'Es ist kein Tagesziel festgelegt.';
  const prompt = `Du bist ein freundlicher Ernährungs-Coach in der Haushalts-App eines Paares. Hier ist die Woche von ${name}${z ? ` (${z.sex === 'w' ? 'Frau' : 'Mann'})` : ''} vom ${weekLabel(ws)}.\n${goalTxt}\n`
    + `Eingetragene Tage (${st.logged.length} von 7): ${JSON.stringify(days)}\n`
    + (st.wTo && st.wFrom ? `Gewicht: ${fmtKg(st.wFrom.kg)} kg → ${fmtKg(st.wTo.kg)} kg.\n` : '')
    + `Schreibe 2 oder 3 kurze, konkrete Tipps für die nächste Woche auf Deutsch in der Du-Form, jeder höchstens 2 Sätze. Beziehe dich auf die Zahlen und das, was gegessen wurde. Schlage einfache, schnelle Sachen vor (höchstens 30 Minuten), kein Curry und keinen Feta. Freundlich, nicht belehrend, keine medizinischen Ratschläge.\n`
    + 'Antworte nur mit einem JSON-Objekt genau in dieser Form: {"tipps": ["…", "…"]}';
  const r = await aiJson(prompt, { modelTier: 'default' });
  const tips = (r && Array.isArray(r.tipps) ? r.tipps : []).map(t => String(t || '').replace(/\s+/g, ' ').trim().slice(0, 320)).filter(Boolean).slice(0, 3);
  if (!tips.length) throw { code: 'empty_completion' };
  await put(`wochen/${who}_${ws}`, { who, ws, tips, at: nowIso() });
  return tips;
}
function tbWeekSheet(who, ws) {
  who = WHOS.includes(who) ? who : tbWho();
  const cur = startOfWeek(today());
  ws = ws && ws >= tbFrom() && ws <= cur ? startOfWeek(ws) : addDays(cur, -7);
  const st0 = { busy: null, err: {} };
  const render = () => {
    const st = weekStats(who, ws), z = st.z, done = ws < cur;
    if (done) lsSetTb(`uz-wk-${who}-${ws}`, '1');
    let h = `<div class="calhead"><button type="button" class="iconbtn alt" id="wk-prev" aria-label="Woche davor" ${ws <= tbFrom() ? 'disabled' : ''}>${ICON.left}</button><h3>${esc(weekLabel(ws))}</h3><button type="button" class="iconbtn alt" id="wk-next" aria-label="Woche danach" ${ws >= cur ? 'disabled' : ''}>${ICON.right}</button></div>`;
    if (!done) h += '<p class="hint" style="text-align:center;margin:-4px 0 8px">Diese Woche läuft noch.</p>';
    if (!st.logged.length) return h + `<div class="card empty2">${catSit('wk', { mood: 'open' })}<p>In dieser Woche hat ${esc(memberName(who))} nichts ins Tagebuch eingetragen.</p></div>`;
    const wd = st.wTo && st.wFrom ? rd1(st.wTo.kg - st.wFrom.kg) : null;
    const tiles = [
      ['Ø Kalorien', fmtK(st.avg.kcal), z ? `Ziel ${fmtK(z.kcal)} kcal` : `an ${st.logged.length} ${st.logged.length === 1 ? 'Tag' : 'Tagen'}`],
      ['Ø Eiweiß', fmtK(st.avg.ew) + ' g', z ? `Ziel ${fmtK(z.ew)} g` : 'pro Tag'],
      ['Im Ziel', z ? `${st.inGoal} von ${st.logged.length}` : '–', z ? (st.logged.length === 7 ? 'Tagen' : 'eingetragenen Tagen') : 'ohne Tagesziel'],
      ['Gewicht', wd == null ? '–' : `${wd > 0 ? '+' : wd < 0 ? '−' : '±'}${fmtKg(Math.abs(wd))} kg`, wd == null ? 'zu wenig Einträge' : `${fmtKg(st.wFrom.kg)} → ${fmtKg(st.wTo.kg)}`],
    ];
    h += `<div class="wtiles">${tiles.map(t => `<div class="wtile"><small>${t[0]}</small><b>${esc(t[1])}</b><small>${esc(t[2])}</small></div>`).join('')}</div>`;
    const top = Math.max(z ? z.kcal * 1.3 : 0, ...st.days.map(x => x.s.kcal), 1);
    const H = 120;
    h += `<section class="card wkcard"><div class="wkh"><b>Kalorien pro Tag</b>${z ? '<small>Linie = Ziel</small>' : ''}</div><div class="wkbars">${z ? `<span class="goal" style="bottom:${Math.round(z.kcal / top * H) + 24}px"></span>` : ''}${st.days.map(x => { const hgt = x.n ? Math.max(4, Math.round(x.s.kcal / top * H)) : 0; const over = z && x.s.kcal > z.kcal * 1.1; return `<div class="wkb"><div class="bx">${x.n ? `<span style="height:${hgt}px" class="${over ? 'over' : ''}" title="${fmtK(x.s.kcal)} kcal"></span>` : '<span class="none"></span>'}</div><small>${WDS[dow(x.d)]}</small></div>`; }).join('')}</div><p class="sr">${st.days.map(x => `${WD[dow(x.d)]}: ${x.n ? fmtK(x.s.kcal) + ' kcal' : 'nichts eingetragen'}`).join(', ')}</p></section>`;
    const key = `${who}_${ws}`, cached = S.weeks.find(x => x.id === key);
    h += `<div class="sec"><h3>${ICON.spark} Tipps von ${KI}</h3></div>`;
    if (cached && Array.isArray(cached.tips) && cached.tips.length) h += `<ol class="wtips">${cached.tips.map((t, i) => `<li><span>${i + 1}</span><p>${esc(t)}</p></li>`).join('')}</ol>`;
    else if (!done) h += '<p class="hint">Die Tipps gibt es am Montag für die ganze Woche.</p>';
    else if (st.logged.length < 3) h += `<p class="hint">Für Tipps braucht ${KI} mindestens 3 eingetragene Tage.</p>`;
    else if (st0.err[key]) h += `<p class="ocr err">${esc(st0.err[key])}</p><div class="actions"><button type="button" class="chipbtn" id="wk-retry">Nochmal versuchen</button></div>`;
    else if (!S.sample) h += `<p class="hint">${KI} ist gerade nicht verfügbar.</p>`;
    else {
      h += `<p class="ocr">${KI} schreibt Tipps …</p>`;
      if (st0.busy !== key && !S.readOnly) {
        st0.busy = key;
        weekTips(who, ws, st).catch(e => { console.warn(e); st0.err[key] = tipsErrText(e); }).then(() => { st0.busy = null; const el = $('#wk'); if (el) el.innerHTML = render(); });
      }
    }
    return h;
  };
  openSheet(`Woche · ${memberName(who)}`, '<div id="wk"></div>', b => {
    const box = $('#wk', b); box.innerHTML = render();
    box.onclick = ev => {
      if (ev.target.closest('#wk-prev')) { ws = addDays(ws, -7); box.innerHTML = render(); return; }
      if (ev.target.closest('#wk-next')) { ws = addDays(ws, 7); box.innerHTML = render(); return; }
      if (ev.target.closest('#wk-retry')) { st0.err = {}; box.innerHTML = render(); }
    };
  });
  S.sheet.refresh = () => { const el = $('#wk'); if (el) el.innerHTML = render(); };
  schedule();
}

Object.assign(ACT, {
  tbwho: el => { S.tbWho = el.dataset.w; schedule(); },
  tbprev: () => { S.tbDay = addDays(tbDay(), -1); schedule(); },
  tbnext: () => { const d = addDays(tbDay(), 1); S.tbDay = d > today() ? today() : d; schedule(); },
  tbadd: el => tbAddSheet(el.dataset.slot || null, el.dataset.plan ? { plan: true } : null),
  tbeat: el => tbEatPlan(tbDay(), el.dataset.slot, 1),
  tbentry: el => tbEntrySheet(el.dataset.id),
  tbgoal: () => tbGoalSheet(tbWho()),
  tbweight: () => tbWeightSheet(tbWho()),
  tbweek: el => tbWeekSheet(tbWho(), el.dataset.ws || null),
});
