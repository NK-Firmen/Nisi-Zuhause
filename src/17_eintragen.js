/* ---------- Essen eintragen: aus dem Wochenplan, Foto, kurz beschreiben, Barcode, zuletzt gegessen ---------- */
function recentOf(who) {
  const seen = new Set(), out = [];
  for (const e of S.diary.filter(x => x.who === who && x.title).sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')))) {
    const k = String(e.title).toLowerCase().trim(); if (seen.has(k)) continue;
    seen.add(k); out.push(e); if (out.length >= 8) break;
  }
  return out;
}
const slotSeg = (id, cur) => `<div class="seg seg4" id="${id}" role="group" aria-label="Mahlzeit">${TBSLOTS.map(([k]) => `<button type="button" data-v="${k}" aria-pressed="${k === cur}">${TBSHORT[k]}</button>`).join('')}</div>`;
const PORTS = [[0.5, '½'], [1, '1'], [1.5, '1½'], [2, '2']];
function tbErrText(e) {
  const c = e && e.code;
  return ({
    not_granted: `${KI} ist gerade nicht eingeschaltet – trag die Werte einfach selbst ein.`,
    images_unavailable: `Fotos kann ${KI} hier nicht ansehen.`,
    rate_limited: `Gerade zu viele Anfragen an ${KI} – in einer Minute nochmal versuchen.`,
    quota_day: quotaText(),
    empty_completion: `${KI} konnte das nicht erkennen.`,
    invalid_json: `${KI} konnte das nicht sicher schätzen.`,
  })[c] || `${KI} konnte das gerade nicht schätzen. Bist du online?`;
}
function tbAddSheet(slot, opt) {
  const who = tbWho(), day = tbDay(), ai = !!S.sample;
  let sl = tbSlotOk(slot) ? slot : tbSlotNow(), showPlan = !!(opt && opt.plan);
  const por = {};
  const plans = () => MSLOTS.map(([k]) => [k, mealOf(day, k)]).filter(([k, m]) => m && m.title && !entriesOf(who, day).some(e => e.mk === mealKey(day, k)));
  const planBox = () => {
    const ps = plans();
    if (!ps.length) return `<p class="hint tbplh">${S.meals.some(m => m.day === day) ? `Was für ${tbDayLow(day)} geplant war, steht schon im Tagebuch.` : `Für ${tbDayLow(day)} ist im Wochenplan nichts geplant.`}</p>`;
    return `<div class="list tbpls">${ps.map(([k, m]) => { const kc = planKcal(m); const f = por[k] || 1; return `<div class="tbpl"><div class="t"><b>${esc(m.title)}</b><small>${esc(slotLabel(k))}${kc ? ` · ca. ${fmtK(kc)} kcal pro Portion` : S.sample ? ` · ${KI} schätzt die Werte` : ''}</small></div><div class="seg pseg" role="group" aria-label="Portionen">${PORTS.map(([v, l]) => `<button type="button" data-pk="${k}" data-pv="${v}" aria-pressed="${v === f}">${l}</button>`).join('')}</div><button type="button" class="btn sm" data-peat="${k}">${ICON.check} Gegessen</button></div>`; }).join('')}</div>`;
  };
  const recent = recentOf(who);
  const html = `<p class="hint" style="margin-top:0">Tagebuch von <b>${esc(memberName(who))}</b> · ${esc(tbDayLow(day))}</p>
<div class="field" style="margin-top:8px"><span>Für welche Mahlzeit?</span>${slotSeg('ta-slot', sl)}</div>
<div class="tbtiles">
<button type="button" class="tbtile" id="ta-plan" aria-expanded="${showPlan}"><span class="ti">${ICON.list}</span><span><b>Aus dem Wochenplan</b><small>Geplantes abhaken</small></span></button>
<label class="tbtile filebtn${ai ? '' : ' off'}"><span class="ti">${ICON.camera}</span><span><b>Foto vom Teller</b><small>${ai ? `${KI} schätzt` : 'gerade nicht verfügbar'}</small></span><input type="file" accept="image/*" id="ta-photo" ${ai ? '' : 'disabled'} aria-label="Foto vom Teller"></label>
<button type="button" class="tbtile${ai ? '' : ' off'}" id="ta-text" ${ai ? '' : 'disabled'}><span class="ti">${ICON.pen}</span><span><b>Kurz beschreiben</b><small>${ai ? `${KI} schätzt` : 'gerade nicht verfügbar'}</small></span></button>
<button type="button" class="tbtile" id="ta-code"><span class="ti">${ICON.barcode}</span><span><b>Barcode scannen</b><small>Werte von der Packung</small></span></button>
</div>
<div id="ta-planbox"${showPlan ? '' : ' hidden'}>${planBox()}</div>
${ai ? `<form class="field" id="ta-form" autocomplete="off"><span>Kurz beschreiben</span><div class="quick" style="margin:0"><label class="sr" for="ta-q">Was hast du gegessen?</label><input id="ta-q" maxlength="300" enterkeyhint="go" placeholder="z. B. 2 Brötchen mit Käse"><button class="btn" type="submit" id="ta-est">${ICON.spark} Schätzen</button></div></form>` : ''}
${recent.length ? `<div class="sec"><h3>Zuletzt gegessen</h3></div><div class="list">${recent.map((e, i) => `<div class="tbrec"><span><b>${esc(e.title)}</b><small>${esc(amountTxt(e))} · ${fmtK(e.kcal)} kcal · ${fmtG(e.ew)} g Eiweiß</small></span><button type="button" class="tbplus needs-write" data-rec="${i}" aria-label="${esc(e.title)} nochmal eintragen">${ICON.plus}</button></div>`).join('')}</div>` : ''}
<div class="actions"><button type="button" class="linkbtn needs-write" id="ta-hand">Werte selbst eintragen</button></div>`;
  openSheet('Essen eintragen', html, b => {
    const form = $('#ta-form', b);
    if (form) form.onsubmit = ev => { ev.preventDefault(); const v = $('#ta-q', b).value.trim(); if (!v) { $('#ta-q', b).focus(); return; } tbEstimateSheet({ text: v, slot: sl, day }); };
    b.onchange = ev => { if (ev.target.id === 'ta-photo' && ev.target.files && ev.target.files[0]) tbEstimateSheet({ file: ev.target.files[0], slot: sl, day }); };
    b.onclick = async ev => {
      const sb = ev.target.closest('#ta-slot [data-v]'); if (sb) { sl = sb.dataset.v; $$('#ta-slot [data-v]', b).forEach(x => x.setAttribute('aria-pressed', String(x === sb))); return; }
      if (ev.target.closest('#ta-plan')) { showPlan = !showPlan; const pb = $('#ta-planbox', b); pb.hidden = !showPlan; pb.innerHTML = planBox(); $('#ta-plan', b).setAttribute('aria-expanded', String(showPlan)); return; }
      if (ev.target.closest('#ta-text')) { const q = $('#ta-q', b); if (q) q.focus(); return; }
      if (ev.target.closest('#ta-code')) { tbScanSheet(sl); return; }
      if (ev.target.closest('#ta-hand')) { tbHandSheet({ slot: sl, day }); return; }
      const pk = ev.target.closest('[data-pk]');
      if (pk) { por[pk.dataset.pk] = +pk.dataset.pv; $$(`[data-pk="${pk.dataset.pk}"]`, b).forEach(x => x.setAttribute('aria-pressed', String(x === pk))); return; }
      const pe = ev.target.closest('[data-peat]');
      if (pe) { const k = pe.dataset.peat; const m = mealOf(day, k); const r = m && m.rid ? recipeById(m.rid) : null; if (r && nwOk(r.nw)) closeSheet(); else pe.disabled = true; const id = await tbEatPlan(day, k, por[k] || 1); if (id && S.sheet && S.sheet.title === 'Essen eintragen') closeSheet(); return; }
      const rc = ev.target.closest('[data-rec]');
      if (rc) {
        const e = recent[+rc.dataset.rec]; if (!e) return;
        const base = e.base || (isMass(e.u) ? null : { kcal: e.kcal, ew: e.ew, kh: e.kh, fett: e.fett }); if (!base) return;
        if (await tbAdd({ who, day, slot: sl, title: e.title, base, f: e.f, u: e.u, src: e.src === 'code' ? 'code' : 'wieder', rid: e.rid, ean: e.ean, teile: e.teile })) closeSheet();
      }
    };
  });
}

/* ---------- Foto oder Beschreibung: Gemini schätzt, du prüfst ---------- */
function parseTeile(r) {
  const arr = r && Array.isArray(r.teile) ? r.teile : [];
  return arr.slice(0, 10).map(t => {
    if (!t || typeof t !== 'object') return null;
    const kcal = numIn(t.kcal, 6000); if (kcal == null) return null;
    return { n: String(t.name || '').replace(/\s+/g, ' ').trim().slice(0, 60) || 'Essen', m: String(t.menge || '').replace(/\s+/g, ' ').trim().slice(0, 40), kcal: Math.round(kcal), ew: rd1(numIn(t.eiweiss, 600) || 0), kh: rd1(numIn(t.kh, 900) || 0), fett: rd1(numIn(t.fett, 600) || 0) };
  }).filter(Boolean);
}
async function tbEstimate(o) {
  if (!S.sample) throw { code: 'not_granted' };
  const opts = { modelTier: 'default' };
  if (o.file) {
    const lim = await S.sample.limits().catch(() => null);
    if (!lim || !lim.images) throw { code: 'images_unavailable' };
    opts.images = [await shrinkImage(o.file, 1280, 0.8)];
  }
  const what = o.file ? 'Auf dem Foto ist eine Mahlzeit, ein Snack oder ein Getränk.' : `Gegessen oder getrunken wurde: „${String(o.text).slice(0, 300)}“.`;
  const prompt = `Du hilfst bei einem Ernährungstagebuch in Deutschland. ${what}\n`
    + 'Schätze, was es ist, wie viel davon, und die Nährwerte. Antworte nur mit einem JSON-Objekt genau in dieser Form:\n'
    + '{"teile": [{"name": "Spaghetti Bolognese", "menge": "ca. 350 g", "kcal": 560, "eiweiss": 24, "kh": 70, "fett": 18}]}\n'
    + '- teile: die einzelnen Bestandteile, höchstens 8, mit kurzen deutschen Namen; menge als kurzer Text mit Gramm, Stück oder Scheiben\n'
    + `- kcal, eiweiss, kh, fett: für die ganze ${o.file ? 'sichtbare' : 'genannte'} Menge; kcal als ganze Zahl, die anderen in Gramm\n`
    + '- Öl, Butter und Soßen mitrechnen\n'
    + `- ${o.file ? 'Ist auf dem Foto kein Essen und kein Getränk zu sehen' : 'Ist das kein Essen und kein Getränk'}, antworte {"teile": []}`;
  return parseTeile(await aiJson(prompt, opts));
}
function tbEstimateSheet(o) {
  const who = tbWho(), day = o.day || tbDay(), tok = {}; S.tbTok = tok;
  let items = null, err = '', f = o.f || 1, edit = -1, slot = tbSlotOk(o.slot) ? o.slot : tbSlotNow();
  const url = o.file ? URL.createObjectURL(o.file) : null;
  const tot = () => sumOf(items || []);
  const totBox = () => { const v = scaleNut(tot(), f, 'Portion'); return `<b>${fmtK(v.kcal)} kcal</b><span>${fmtG(v.ew)} g Eiweiß · ${fmtG(v.kh)} g KH · ${fmtG(v.fett)} g Fett</span>`; };
  const row = (t, i) => i !== edit
    ? `<button type="button" class="terow" data-ti="${i}"><span><b>${esc(t.n)}</b><small>${esc(t.m || 'Menge?')}</small></span><b>${fmtK(t.kcal)} kcal</b></button>`
    : `<div class="terow ed"><div class="row2"><label class="field"><span>Was?</span><input data-k="n" value="${esc(t.n)}"></label><label class="field"><span>Menge</span><input data-k="m" value="${esc(t.m)}" placeholder="z. B. 200 g"></label></div><div class="nwin">${[['kcal', 'kcal'], ['ew', 'Eiweiß g'], ['kh', 'KH g'], ['fett', 'Fett g']].map(([k, l]) => `<label class="field"><span>${l}</span><input inputmode="decimal" autocomplete="off" data-k="${k}" value="${esc(deNum(t[k]))}"></label>`).join('')}</div><div class="actions" style="margin-top:4px"><button type="button" class="chipbtn" data-tok="1">${ICON.check} Fertig</button><button type="button" class="linkbtn" data-tdel="${i}">Entfernen</button></div></div>`;
  const draw = () => {
    const box = $('#te'); if (!box || S.tbTok !== tok) return;
    let h = url ? `<img class="tephoto" src="${url}" alt="Dein Foto">` : `<p class="tequote">„${esc(o.text)}“</p>`;
    if (!items && !err) h += `<p class="ocr" aria-live="polite">${KI} schätzt …</p>`;
    if (err) h += `<p class="ocr err">${esc(err)}</p><div class="actions"><button type="button" class="btn alt" id="te-retry">Nochmal versuchen</button><button type="button" class="btn ghost needs-write" id="te-hand">Selbst eintragen</button></div>`;
    if (items) {
      h += `<div class="sec"><h3 class="ai">${ICON.spark} ${KI} erkennt</h3></div>`;
      if (!items.length) h += `<p class="hint">${o.file ? 'Auf dem Foto' : 'Darin'} hat ${KI} nichts zu essen erkannt. Ergänze es selbst oder versuch es nochmal.</p>`;
      h += `<div class="list" id="te-list">${items.map(row).join('')}</div><div class="actions" style="margin-top:8px"><button type="button" class="linkbtn" id="te-add">${ICON.plus} Etwas ergänzen</button></div>`;
      if (items.length) {
        h += `<div class="tbtot" id="te-tot">${totBox()}</div>
<div class="field"><span>Wie viel davon ${o.file ? 'hast du gegessen' : 'war es'}?</span><div class="seg segfill" id="te-por" role="group">${PORTS.map(([v, l]) => `<button type="button" data-pv="${v}" aria-pressed="${v === f}">${l}</button>`).join('')}</div></div>
<div class="field"><span>Mahlzeit</span>${slotSeg('te-slot', slot)}</div>
<p class="hint">Geschätzt – tippe auf eine Zeile, wenn etwas nicht stimmt.</p>
<div class="actions needs-write"><button type="button" class="btn" id="te-ok">${ICON.check} Ins Tagebuch</button>${o.file ? `<label class="btn alt filebtn">${ICON.camera} Nochmal fotografieren<input type="file" accept="image/*" id="te-file"></label>` : ''}</div>`;
      }
    }
    box.innerHTML = h;
  };
  const run = async () => {
    items = null; err = ''; draw();
    try { items = await tbEstimate(o); } catch (e) { console.warn(e); err = tbErrText(e); }
    if (S.tbTok === tok) draw();
  };
  openSheet(o.file ? 'Foto prüfen' : 'Schätzung prüfen', '<div id="te"></div>', b => {
    run();
    b.onchange = ev => { if (ev.target.id === 'te-file' && ev.target.files && ev.target.files[0]) tbEstimateSheet(Object.assign({}, o, { file: ev.target.files[0], f, slot })); };
    b.oninput = ev => {
      const k = ev.target.dataset && ev.target.dataset.k; if (!k || edit < 0 || !items || !items[edit]) return;
      const t = items[edit];
      if (k === 'n' || k === 'm') t[k] = ev.target.value.slice(0, 60); else t[k] = k === 'kcal' ? Math.round(numIn(ev.target.value, 6000) || 0) : rd1(numIn(ev.target.value, 900) || 0);
      const tb = $('#te-tot', b); if (tb) tb.innerHTML = totBox();
    };
    b.onclick = async ev => {
      if (ev.target.closest('#te-retry')) { run(); return; }
      if (ev.target.closest('#te-hand')) { tbHandSheet({ title: o.text || '', slot, day, mk: o.mk }); return; }
      const ti = ev.target.closest('[data-ti]'); if (ti) { edit = +ti.dataset.ti; draw(); const i = $('#te-list input[data-k="kcal"]', b); if (i) i.focus(); return; }
      if (ev.target.closest('[data-tok]')) { if (items[edit] && !items[edit].n.trim()) items[edit].n = 'Essen'; edit = -1; draw(); return; }
      const td = ev.target.closest('[data-tdel]'); if (td) { items.splice(+td.dataset.tdel, 1); edit = -1; draw(); return; }
      if (ev.target.closest('#te-add')) { items.push({ n: '', m: '', kcal: 0, ew: 0, kh: 0, fett: 0 }); edit = items.length - 1; draw(); const i = $('#te-list input[data-k="n"]', b); if (i) i.focus(); return; }
      const pv = ev.target.closest('#te-por [data-pv]'); if (pv) { f = +pv.dataset.pv; $$('#te-por [data-pv]', b).forEach(x => x.setAttribute('aria-pressed', String(x === pv))); const tb = $('#te-tot', b); if (tb) tb.innerHTML = totBox(); return; }
      const sb = ev.target.closest('#te-slot [data-v]'); if (sb) { slot = sb.dataset.v; $$('#te-slot [data-v]', b).forEach(x => x.setAttribute('aria-pressed', String(x === sb))); return; }
      if (ev.target.closest('#te-ok')) {
        const list = items.filter(t => t.n.trim() || t.kcal); if (!list.length) return;
        list.forEach(t => { if (!t.n.trim()) t.n = 'Essen'; });
        const title = o.text ? o.text : list.map(t => t.n).join(', ');
        if (await tbAdd({ who, day, slot, title, base: sumOf(list), f, u: 'Portion', src: o.file ? 'foto' : 'text', mk: o.mk, teile: list })) { closeSheet(); if (url) setTimeout(() => URL.revokeObjectURL(url), 1000); }
      }
    };
  });
}

/* ---------- Barcode: Kamera, Open Food Facts, eigener Speicher, Nährwerttabelle per Foto ---------- */
const BC_FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e'];
const OFF_FIELDS = 'code,product_name,product_name_de,generic_name_de,brands,quantity,product_quantity,product_quantity_unit,serving_quantity,nutriments';
let bcDetP = null;
function loadVendor(src) {
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.async = true; s.onload = () => res(); s.onerror = () => { s.remove(); rej({ code: 'load_failed' }); }; document.head.appendChild(s); });
}
/* eingebauter BarcodeDetector (Android, Mac) – sonst der mitgelieferte Leser (iPhone) */
function barcodeDetector() {
  if (!bcDetP) bcDetP = (async () => {
    if (typeof window.BarcodeDetector === 'function') {
      try { const sup = await window.BarcodeDetector.getSupportedFormats(); const fm = BC_FORMATS.filter(x => sup.includes(x)); if (fm.length) return new window.BarcodeDetector({ formats: fm }); } catch (e) { /* dann der eigene Leser */ }
    }
    if (!window.UZBarcodeDetector) await loadVendor('vendor/barcode.js');
    if (!window.UZBarcodeDetector) throw { code: 'load_failed' };
    const det = new window.UZBarcodeDetector({ formats: BC_FORMATS });
    const c = document.createElement('canvas'); c.width = 8; c.height = 8;
    try { await det.detect(c); } catch (e) { throw { code: 'load_failed' }; }   /* lädt den Leser vorab */
    return det;
  })().catch(e => { bcDetP = null; throw e; });
  return bcDetP;
}
async function bcCamera(video, onCode, onFail, say) {
  let stream = null, dead = false;
  const stop = () => { dead = true; if (stream) { stream.getTracks().forEach(t => { try { t.stop(); } catch (e) { /* egal */ } }); stream = null; } try { if (video) video.srcObject = null; } catch (e) { /* egal */ } };
  (async () => {
    try {
      if (!video || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw { code: 'no_camera' };
      const detP = barcodeDetector();
      detP.catch(() => {});
      stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } });
      if (dead || !video.isConnected) { stop(); return; }
      video.muted = true; video.setAttribute('playsinline', ''); video.srcObject = stream;
      try { await video.play(); } catch (e) { /* iOS spielt trotzdem */ }
      say('Barcode-Leser wird geladen …');
      const det = await detP;
      if (dead || !video.isConnected) { stop(); return; }
      say('Barcode in den Rahmen halten');
      const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
      const tick = async () => {
        if (dead) return;
        if (!video.isConnected) { stop(); return; }
        if (video.readyState >= 2 && video.videoWidth) {
          const vw = video.videoWidth, vh = video.videoHeight, cw = Math.round(vw * 0.86), ch = Math.round(vh * 0.62), sc = Math.min(1, 1100 / cw);
          cv.width = Math.round(cw * sc); cv.height = Math.round(ch * sc);
          cx.drawImage(video, (vw - cw) / 2, (vh - ch) / 2, cw, ch, 0, 0, cv.width, cv.height);
          try {
            const res = await det.detect(cv);
            const hit = (res || []).find(x => /^\d{8,14}$/.test(String(x.rawValue || '')));
            if (hit && !dead) { stop(); onCode(String(hit.rawValue)); return; }
          } catch (e) { /* nächstes Bild */ }
        }
        setTimeout(tick, 160);
      };
      tick();
    } catch (e) { const was = dead; stop(); if (!was) onFail(e); }
  })();
  return stop;
}
function camErrText(e) {
  const n = e && (e.name || e.code);
  if (n === 'NotAllowedError' || n === 'SecurityError') return 'Die Kamera ist für die App nicht freigegeben. Erlaube sie in den Einstellungen – oder tipp die Nummer unter dem Barcode ein.';
  if (n === 'NotFoundError' || n === 'OverconstrainedError' || n === 'no_camera') return 'Hier gibt es keine passende Kamera. Tipp die Nummer unter dem Barcode ein.';
  if (n === 'load_failed') return 'Der Barcode-Leser konnte nicht geladen werden. Bist du online?';
  return 'Die Kamera ließ sich nicht starten. Tipp die Nummer unter dem Barcode ein.';
}
function offProduct(code, p) {
  const n = (p && p.nutriments) || {};
  const num = k => { const v = n[k]; const x = typeof v === 'number' ? v : parseFloat(v); return isFinite(x) && x >= 0 ? x : null; };
  let kcal = num('energy-kcal_100g'); if (kcal == null && num('energy_100g') != null) kcal = num('energy_100g') / 4.184;
  const name = String(p.product_name_de || p.product_name || p.generic_name_de || '').replace(/\s+/g, ' ').trim().slice(0, 70);
  const brand = String(p.brands || '').split(',')[0].replace(/\s+/g, ' ').trim().slice(0, 40);
  const qu = String(p.product_quantity_unit || p.quantity || '').toLowerCase();
  const o = { ean: code, name: name || brand || `Produkt ${code}`, marke: brand && !name.toLowerCase().includes(brand.toLowerCase()) ? brand : '', u: /\bml\b|\bcl\b|\bl\b|liter/.test(qu) ? 'ml' : 'g', src: 'off', at: nowIso() };
  if (kcal != null && kcal <= 950) Object.assign(o, { kcal: Math.round(kcal), ew: rd1(num('proteins_100g') || 0), kh: rd1(num('carbohydrates_100g') || 0), fett: rd1(num('fat_100g') || 0) });
  const pk = numIn(p.product_quantity, 20000), pg = numIn(p.serving_quantity, 3000);
  if (pk >= 1) o.pk = Math.round(pk); if (pg >= 1) o.pg = Math.round(pg);
  return o;
}
const prodOk = p => !!(p && typeof p.kcal === 'number');
async function productLookup(code) {
  try { const s = await S.db.doc('produkte/' + code).get(); if (s && s.exists) { const d = s.data(); if (prodOk(d)) return Object.assign({ ean: code }, d, { mine: true }); } } catch (e) { /* offline: weiter */ }
  const ctl = typeof AbortController === 'function' ? new AbortController() : null;
  const t = setTimeout(() => { if (ctl) ctl.abort(); }, 9000);
  let j = null;
  try {
    const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=${OFF_FIELDS}`, ctl ? { signal: ctl.signal } : undefined);
    j = await r.json().catch(() => null);
    if (!r.ok && r.status !== 404) throw { code: 'http' };
  } catch (e) { throw { code: 'offline' }; } finally { clearTimeout(t); }
  if (!j || j.status !== 1 || !j.product) return null;
  const p = offProduct(code, j.product);
  if (prodOk(p) && !S.readOnly) put('produkte/' + code, p);
  return p;
}
async function readLabel(file) {
  if (!S.sample) throw { code: 'not_granted' };
  const lim = await S.sample.limits().catch(() => null);
  if (!lim || !lim.images) throw { code: 'images_unavailable' };
  const img = await shrinkImage(file, 1600, 0.82);
  const prompt = 'Auf dem Foto ist die Nährwerttabelle eines Lebensmittels aus Deutschland, vielleicht mit Verpackung. Lies die Werte pro 100 g bzw. 100 ml ab und antworte nur mit einem JSON-Objekt genau in dieser Form:\n'
    + '{"name": "Skyr Natur", "einheit": "g", "kcal": 63, "eiweiss": 11, "kh": 4, "fett": 0.2, "portion": 150, "packung": 450}\n'
    + '- name: der Produktname, wenn er zu sehen ist, sonst null\n- einheit: "g" oder "ml"\n- kcal: Energie in kcal pro 100 g bzw. 100 ml (steht nur kJ da, umrechnen)\n'
    + '- portion und packung: Gramm bzw. ml einer Portion und der ganzen Packung, wenn angegeben, sonst null\n'
    + 'Ist keine Nährwerttabelle zu sehen, antworte {"kcal": null}.';
  const r = await aiJson(prompt, { images: [img] });
  const kcal = numIn(r && r.kcal, 950); if (kcal == null) throw { code: 'empty_completion' };
  const o = { kcal: Math.round(kcal), ew: rd1(numIn(r.eiweiss, 100) || 0), kh: rd1(numIn(r.kh, 100) || 0), fett: rd1(numIn(r.fett, 100) || 0), u: r.einheit === 'ml' ? 'ml' : 'g', name: r.name ? String(r.name).replace(/\s+/g, ' ').trim().slice(0, 70) : '' };
  const pg = numIn(r.portion, 3000), pk = numIn(r.packung, 20000); if (pg >= 1) o.pg = Math.round(pg); if (pk >= 1) o.pk = Math.round(pk);
  return o;
}
function tbScanSheet(slot) {
  const who = tbWho(), day = tbDay(), tok = {}; S.tbTok = tok;
  const st = { phase: 'cam', code: '', prod: null, g: 100, err: '', slot: tbSlotOk(slot) ? slot : tbSlotNow() };
  let stop = null;
  const unit = () => (st.prod && st.prod.u === 'ml' ? 'ml' : 'g');
  const codeForm = () => `<form class="quick bccode" id="bc-form" autocomplete="off"><label class="sr" for="bc-in">Nummer unter dem Barcode</label><input id="bc-in" inputmode="numeric" maxlength="14" placeholder="Oder Nummer eintippen"><button class="iconbtn" type="submit" aria-label="Nummer suchen">${ICON.right}</button></form>`;
  const totBox = () => { const v = scaleNut(st.prod, st.g, unit()); return `<b>${fmtK(v.kcal)} kcal</b><span>${fmtG(v.ew)} g Eiweiß · ${fmtG(v.kh)} g KH · ${fmtG(v.fett)} g Fett</span>`; };
  const view = () => {
    if (st.phase === 'cam') return `<div class="bcview"><video muted playsinline autoplay aria-label="Kamera"></video><span class="fr"></span><span class="ln"></span><span class="msg" id="bc-msg">Kamera startet …</span></div>${codeForm()}`;
    if (st.phase === 'nocam') return `<div class="card"><b>Kamera</b><p class="hint" style="margin:4px 0 0">${esc(st.err)}</p></div>${codeForm()}`;
    if (st.phase === 'load') return `<p class="ocr" aria-live="polite">Suche ${esc(st.code)} …</p>`;
    if (st.phase === 'read') return `<p class="ocr" aria-live="polite">${KI} liest die Nährwerttabelle …</p>`;
    if (st.phase === 'none') {
      const why = st.err === 'offline' ? 'Gerade keine Verbindung zu Open Food Facts.' : st.prod && st.prod.name && !/^Produkt \d/.test(st.prod.name) ? `Für ${st.prod.name} fehlen bei Open Food Facts die Nährwerte.` : `Die Nummer ${st.code} kennt Open Food Facts noch nicht.`;
      return `<div class="card"><b>Nicht gefunden</b><p class="hint" style="margin:4px 0 0">${esc(why)}${st.lerr ? ' ' + esc(st.lerr) : ''}</p></div>
${S.sample ? `<label class="btn filebtn needs-write" style="margin-top:12px">${ICON.camera} Nährwerttabelle fotografieren<input type="file" accept="image/*" id="bc-file"></label><p class="hint" style="margin:6px 2px 0">${KI} liest die Werte pro 100 g ab. Beim nächsten Scan kennt der Planer das Produkt.</p>` : ''}
<div class="actions"><button type="button" class="btn alt needs-write" id="bc-hand">Werte selbst eintragen</button><button type="button" class="btn ghost" id="bc-again">Nochmal scannen</button></div>`;
    }
    const p = st.prod, u = unit();
    const opts = [[100, `100 ${u}`]];
    if (p.pg && p.pg !== 100) opts.push([p.pg, `Portion ${fmtNum(p.pg)} ${u}`]);
    if (p.pk && p.pk !== 100 && p.pk !== p.pg && p.pk <= 3000) opts.push([p.pk, `Ganze Packung ${fmtNum(p.pk)} ${u}`]);
    const src = p.src === 'off' ? 'aus Open Food Facts' : p.src === 'foto' ? 'von der Packung abgelesen' : '';
    return `<section class="card bcprod"><div class="bct"><div><b>${esc(p.marke ? p.marke + ' ' + p.name : p.name)}</b><small>${esc([p.pk ? `${fmtNum(p.pk)} ${u}` : '', src].filter(Boolean).join(' · '))}</small></div><span class="badge soft">gefunden</span></div><p class="hint" style="margin:8px 0 0">Pro 100 ${u}: ${fmtK(p.kcal)} kcal · ${fmtG(p.ew)} g Eiweiß · ${fmtG(p.kh)} g KH · ${fmtG(p.fett)} g Fett</p></section>
<div class="field"><span>Wie viel?</span><div class="seg" id="bc-amt" role="group">${opts.map(([g, l]) => `<button type="button" data-g="${g}" aria-pressed="${g === st.g}">${esc(l)}</button>`).join('')}</div><div class="money sm bcg"><input id="bc-g" inputmode="decimal" autocomplete="off" value="${esc(deNum(st.g))}" aria-label="Menge in ${u}"><span>${u}</span></div></div>
<div class="tbtot" id="bc-tot">${totBox()}</div>
<div class="field"><span>Mahlzeit</span>${slotSeg('bc-slot', st.slot)}</div>
<div class="actions needs-write"><button type="button" class="btn" id="bc-ok">${ICON.check} Ins Tagebuch</button><button type="button" class="btn ghost" id="bc-again">Andere Packung</button></div>`;
  };
  const draw = () => {
    const box = $('#bc'); if (!box || S.tbTok !== tok) return;
    box.innerHTML = view();
    const f = $('#bc-form', box);
    if (f) f.onsubmit = ev => { ev.preventDefault(); const v = $('#bc-in', box).value.replace(/\D/g, ''); if (!/^\d{8,14}$/.test(v)) { $('#bc-in', box).classList.add('bad'); toast('Die Nummer unter dem Barcode hat 8 oder 13 Ziffern.'); return; } found(v); };
    if (st.phase === 'cam') stop = bcCamera($('video', box), found, e => { console.warn(e); if (S.tbTok !== tok || st.phase !== 'cam') return; st.phase = 'nocam'; st.err = camErrText(e); draw(); }, m => { const el = $('#bc-msg'); if (el) el.textContent = m; });
  };
  const halt = () => { if (stop) { Promise.resolve(stop).then(s => { if (typeof s === 'function') s(); }); stop = null; } };
  const found = async code => {
    halt(); if (S.tbTok !== tok) return;
    try { if (navigator.vibrate) navigator.vibrate(30); } catch (e) { /* egal */ }
    st.code = code; st.phase = 'load'; st.err = ''; st.lerr = ''; st.prod = null; draw();
    let p = null;
    try { p = await productLookup(code); } catch (e) { st.err = 'offline'; }
    if (S.tbTok !== tok) return;
    st.prod = p;
    if (prodOk(p)) { st.g = +p.lg || +p.pg || 100; st.phase = 'found'; } else st.phase = 'none';
    draw();
  };
  openSheet('Barcode scannen', '<div id="bc"></div>', b => {
    draw();
    b.onchange = async ev => {
      if (ev.target.id !== 'bc-file' || !ev.target.files || !ev.target.files[0]) return;
      const file = ev.target.files[0]; st.phase = 'read'; draw();
      try {
        const v = await readLabel(file); if (S.tbTok !== tok) return;
        const old = st.prod || {};
        const p = Object.assign({ ean: st.code, name: v.name || (old.name && !/^Produkt \d/.test(old.name) ? old.name : `Produkt ${st.code}`), marke: old.marke || '' }, v, { src: 'foto', at: nowIso() });
        if (!p.pk && old.pk) p.pk = old.pk; if (!p.pg && old.pg) p.pg = old.pg;
        if (!S.readOnly) put('produkte/' + st.code, p);
        st.prod = p; st.g = p.pg || 100; st.phase = 'found';
      } catch (e) { console.warn(e); if (S.tbTok !== tok) return; st.phase = 'none'; st.lerr = tbErrText(e); }
      draw();
    };
    b.oninput = ev => { if (ev.target.id === 'bc-g') { const g = numIn(ev.target.value, 5000); if (g) { st.g = g; $$('#bc-amt [data-g]', b).forEach(x => x.setAttribute('aria-pressed', String(+x.dataset.g === g))); const tb = $('#bc-tot', b); if (tb) tb.innerHTML = totBox(); } } };
    b.onclick = async ev => {
      const ga = ev.target.closest('#bc-amt [data-g]'); if (ga) { st.g = +ga.dataset.g; draw(); return; }
      const sb = ev.target.closest('#bc-slot [data-v]'); if (sb) { st.slot = sb.dataset.v; $$('#bc-slot [data-v]', b).forEach(x => x.setAttribute('aria-pressed', String(x === sb))); return; }
      if (ev.target.closest('#bc-again')) { st.phase = 'cam'; st.prod = null; st.err = ''; draw(); return; }
      if (ev.target.closest('#bc-hand')) { tbHandSheet({ title: st.prod && !/^Produkt \d/.test(st.prod.name || '') ? st.prod.name : '', slot: st.slot, day }); return; }
      if (ev.target.closest('#bc-ok')) {
        const p = st.prod; if (!prodOk(p)) return;
        const g = Math.round(st.g) || 100;
        if (await tbAdd({ who, day, slot: st.slot, title: p.marke ? `${p.marke} ${p.name}` : p.name, base: { kcal: p.kcal, ew: p.ew, kh: p.kh, fett: p.fett }, f: g, u: unit(), src: 'code', ean: p.ean || st.code })) {
          closeSheet();
          if (g !== +p.lg && !S.readOnly) { const d = Object.assign({}, p, { lg: g }); delete d.mine; delete d.id; put('produkte/' + (p.ean || st.code), d); }
        }
      }
    };
  });
}
