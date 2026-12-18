/* ---------- Kassenzettel → Vorrat ---------- */
/* Posten ohne Ware: Pfand, Rabatte, Tüten … */
const BON_SKIP = /\b(pfand|leergut|rabatt|coupon|gutschein|tragetasche|t(ü|ue)te\b|zwischensumme|summe\b|payback|nachlass|preisvorteil)/i;
const BON_UNITS = SUNITS.filter(Boolean);
/* Bon-Kürzel ohne Claude etwas lesbarer machen: „H-MILCH 1,5% 1L“ → „H-Milch“ */
function bonClean(n) {
  let s = String(n || '').replace(/\s+/g, ' ').trim();
  const t = s.replace(/(^|\s)\d+([.,]\d+)?\s?(%|g|kg|ml|l|cl|st|stk|x)?(?=\s|$)/gi, ' ').replace(/\s{2,}/g, ' ').trim();
  if (t.length >= 2) s = t;
  if (s === s.toUpperCase()) s = s.toLowerCase().replace(/(^|[\s\-/])(\S)/g, (m, a, c) => a + c.toUpperCase());
  return s.slice(0, 60);
}
function bonLocal(items) {
  return items.map((p, i) => {
    const name = bonClean(p.n);
    return { i, raw: p.n, name, menge: null, einheit: null, kategorie: detectCat(name), vorrat: null, aufnehmen: !BON_SKIP.test(p.n) };
  });
}
/* Claude macht aus den Bon-Positionen Vorrat-Einträge und gleicht mit dem Vorrat ab */
async function bonMap(items) {
  if (!S.sample) throw { code: 'not_granted' };
  const pos = items.map((p, i) => ({ i, name: p.n, preis: p.p == null ? null : p.p / 100 }));
  const have = S.stock.slice().sort((a, b) => String(a.n).localeCompare(String(b.n), 'de')).slice(0, 250).map(s => `${s.n} (${s.u || 'Stk.'})`);
  const cats = CATS.map(c => `${c[0]} (${c[0] === 'tier' ? 'Tierbedarf' : c[1]})`).join(', ');
  const prompt = 'Hier sind die Positionen von einem Kassenbon aus Deutschland. Mach daraus Einträge für die Vorratsliste eines Haushalts.\n'
    + 'Positionen: ' + JSON.stringify(pos) + '\n'
    + 'Schon im Vorrat (Name und Einheit): ' + JSON.stringify(have) + '\n'
    + 'Antworte nur mit einem JSON-Objekt genau in dieser Form:\n'
    + '{"produkte": [{"i": 0, "name": "H-Milch", "menge": 2, "einheit": "Stk.", "kategorie": "kuehl", "vorrat": "Milch", "aufnehmen": true}]}\n'
    + '- i: die Nummer der Position. Jede Position genau einmal, in derselben Reihenfolge.\n'
    + '- name: kurzer, gut lesbarer deutscher Produktname, wie man ihn auf einen Einkaufszettel schreibt, ohne Marke, Fettstufe und Packungsgröße (z. B. „Gouda in Scheiben“, „Bananen“, „Katzenfutter“)\n'
    + '- vorrat: ist es dasselbe Produkt wie ein Eintrag aus „Schon im Vorrat“, genau dessen Name ohne die Einheit in Klammern, sonst null\n'
    + `- menge und einheit: wie viel davon in den Vorrat kommt. Bei einem Treffer in „Schon im Vorrat“ in dessen Einheit, sonst die Zahl der Packungen mit einer dieser Einheiten: ${BON_UNITS.filter(u => !isMassU(u)).join(', ')}; lose Ware nach Gewicht in g oder kg. Mehrfachkäufe wie „2 x 0,99“ zusammenzählen. Ist die Menge unklar, menge null.\n`
    + `- kategorie: genau eine von ${cats}\n`
    + '- aufnehmen: false für alles, was keine Ware zum Aufbewahren ist (Pfand, Leergut, Rabatt, Coupon, Tragetasche, Gutschein, Dienstleistung), sonst true';
  const r = await S.sample.json(prompt, { modelTier: 'default' });
  const arr = r && typeof r === 'object' && Array.isArray(r.produkte) ? r.produkte : null;
  if (!arr || !arr.length) throw { code: 'invalid_json' };
  const byI = new Map();
  arr.forEach((o, k) => {
    if (!o || typeof o !== 'object') return;
    let i = Number(o.i);
    if (!Number.isInteger(i) || i < 0 || i >= items.length) i = k < items.length ? k : -1;
    if (i >= 0 && !byI.has(i)) byI.set(i, o);
  });
  const local = bonLocal(items);
  return items.map((p, i) => {
    const o = byI.get(i); if (!o) return local[i];
    const name = String(o.name || '').replace(/\s+/g, ' ').trim().slice(0, 60) || local[i].name;
    const m = typeof o.menge === 'number' ? o.menge : parseFloat(String(o.menge == null ? '' : o.menge).replace(',', '.'));
    const vorrat = o.vorrat ? String(o.vorrat).replace(/\s*\([^)]*\)\s*$/, '').trim() || null : null;
    return {
      i, raw: p.n, name, vorrat,
      menge: isFinite(m) && m > 0 && m < 1e5 ? r3(m) : null,
      einheit: BON_UNITS.includes(o.einheit) ? o.einheit : null,
      kategorie: CATNAME[o.kategorie] ? o.kategorie : detectCat(name),
      aufnehmen: o.aufnehmen !== false,
    };
  });
}
/* Zeilen für die Prüfliste: Treffer im Vorrat auffüllen, Gleiches zusammenfassen */
function bonRows(prods, day) {
  const rows = []; const byKey = new Map();
  for (const p of prods) {
    if (!p.aufnehmen) continue;
    const s = (p.vorrat && stockOf(p.vorrat)) || stockOf(p.name) || null;
    let u, a;
    if (s) {
      u = s.u || null;
      a = p.menge == null ? null : convQty(p.menge, p.einheit, s.u);
      if (a == null && p.menge != null && !isMassU(s.u) && !isMassU(p.einheit)) a = p.menge;
      if (a == null && p.menge == null) a = isMassU(s.u) ? (s.pk != null ? s.pk : null) : 1;
    } else {
      u = p.einheit && p.einheit !== 'Stk.' ? p.einheit : null;
      a = p.menge != null ? p.menge : (isMassU(u) ? null : 1);
    }
    const name = s ? s.n : p.name.charAt(0).toUpperCase() + p.name.slice(1);
    const key = s ? 's:' + s.id : 'n:' + normName(name) + '|' + uKind(u);
    const ex = byKey.get(key);
    if (ex) {
      if (a != null) ex.a = ex.a == null ? a : r3(ex.a + a);
      if (p.raw && !ex.raws.includes(p.raw)) ex.raws.push(p.raw);
      continue;
    }
    /* am selben Tag schon eingetragen, z. B. beim „Einkauf abschließen“ → nicht doppelt zählen */
    const dup = !!(s && s.buy === day);
    const r = { name, s, u, a, c: s ? (s.c || detectCat(s.n)) : p.kategorie, raws: p.raw ? [p.raw] : [], dup, on: s ? !dup : p.kategorie !== 'drogerie' };
    byKey.set(key, r); rows.push(r);
  }
  return rows;
}
function bonErrText(e) {
  const c = e && e.code;
  const tail = ' Die Namen sind grob vom Bon übernommen – bitte kurz prüfen.';
  return ({
    not_granted: APP ? `${KI} ist im Firebase-Projekt noch nicht eingeschaltet.` : `${KI} darf in dieser Ansicht nicht mithelfen.`,
    sampling_disabled: `${KI} ist für dieses Konto gerade nicht verfügbar.`,
    rate_limited: `Gerade zu viele Anfragen an ${KI}.`,
    quota_day: quotaText(),
    session_expired: `Bitte bei ${KI} neu anmelden.`,
  }[c] || `${KI} konnte die Produkte gerade nicht zuordnen.`) + tail;
}
/* Prüfliste „In den Vorrat übernehmen“ für eine Ausgabe mit Bon-Positionen */
function bonSheet(mid, data) {
  const x = data ? Object.assign({ id: mid }, data) : S.money.find(m => m.id === mid);
  if (!x || !Array.isArray(x.items) || !x.items.length) { toast('Auf diesem Beleg stehen keine Positionen.'); return; }
  const tok = {}; S.bonTok = tok;
  const day = buyIn(x.day) || today();
  const head = [x.title || 'Beleg', x.amt != null ? fmtEur(x.amt) : null, fmtShort(day)].filter(Boolean).join(' · ');
  const was = x.stk && isoDay(x.stk) ? ` · schon am ${dayMon(isoDay(x.stk))} übernommen` : '';
  openSheet('In den Vorrat übernehmen', `<p class="hint" style="margin-top:0"><b>${esc(head)}</b>${esc(was)}</p><p class="ocr" id="bn-st" aria-live="polite">${S.sample ? `${KI} ordnet die Produkte zu …` : ''}</p><div id="bn-body"></div>`, async b => {
    let prods = null, note = '';
    if (S.sample) {
      try { prods = await bonMap(x.items); } catch (e) { console.warn(e); note = bonErrText(e); }
    }
    if (S.bonTok !== tok || !$('#bn-body')) return;
    if (!prods) { prods = bonLocal(x.items); if (!note) note = `Ohne ${KI} sind die Namen nur grob vom Bon übernommen – bitte kurz prüfen.`; }
    const rows = bonRows(prods, day);
    const skipped = prods.filter(p => !p.aufnehmen).length;
    const st = $('#bn-st', b); st.textContent = note; st.className = note ? 'ocr err' : 'ocr';
    const sub = r => {
      const bits = [r.s ? `${r.dup ? `${day === today() ? 'heute' : 'am ' + dayMon(day)} schon eingetragen` : SLOCNAME[stockLoc(r.s)]} · jetzt ${stockQty(r.s)}` : `neu · ${SLOCNAME[locFor(r.c)]}`];
      const raw = r.raws.join(', ');
      if (raw && normName(raw) !== normName(r.name)) bits.push(`Bon: ${raw}`);
      return bits.join(' · ');
    };
    if (!rows.length) {
      $('#bn-body', b).innerHTML = `<div class="card empty2"><p>Auf diesem Bon steht nichts, was in den Vorrat gehört.</p></div>`;
      return;
    }
    $('#bn-body', b).innerHTML = `<p class="hint" style="margin-top:0">Was kommt in den Vorrat? Was ihr dort schon führt, wird aufgefüllt.</p>
<div class="list">${rows.map((r, i) => `<div class="fsrow"><label class="check"><input type="checkbox" data-bi="${i}"${r.on ? ' checked' : ''}><span><b>${esc(r.name)}</b><small>${esc(sub(r))}</small></span></label><span class="fq"><input type="number" inputmode="decimal" min="0" step="any" data-ba="${i}" value="${r.a != null ? esc(String(r.a)) : ''}" placeholder="?" aria-label="Menge ${esc(r.name)}"><small>${esc(r.u || 'Stk.')}</small></span></div>`).join('')}</div>
${skipped ? `<p class="hint">${skipped === 1 ? 'Eine Position wie Pfand oder Rabatt ist' : `${skipped} Positionen wie Pfand oder Rabatte sind`} nicht dabei.</p>` : ''}
<label class="field" style="margin-top:14px"><span>Gekauft am</span><input id="bn-day" type="date" max="${today()}" value="${day}"></label>
<div class="actions needs-write"><button type="button" class="btn warm" id="bn-ok">${ICON.check} In den Vorrat übernehmen</button></div>`;
    $('#bn-ok', b).onclick = async () => {
      const ops = rows.map((r, i) => {
        if (!$(`[data-bi="${i}"]`, b).checked) return null;
        const v = $(`[data-ba="${i}"]`, b).value.trim().replace(',', '.');
        const a = v === '' ? null : parseFloat(v);
        return { x: { n: r.name, c: r.c }, s: r.s, u: r.u, a: a == null || !isFinite(a) ? null : Math.max(0, r3(a)) };
      }).filter(Boolean);
      if (!ops.length) { toast('Nichts ausgewählt'); return; }
      const d = buyIn($('#bn-day', b).value) || day;
      closeSheet();
      const res = await stockApply(ops, d);
      const before = x.stk || null;
      await patch('money/' + x.id, { stk: nowIso() });
      toast(`${res.n} ${res.n === 1 ? 'Sache' : 'Sachen'} vom Kassenzettel im Vorrat`, async () => {
        await stockUndo(res.back);
        await patch('money/' + x.id, { stk: before });
      });
    };
  });
}
/* Ausgelesene Belege, die noch nicht im Vorrat sind (letzte 60 Tage) */
function bonPending() {
  const lim = addDays(today(), -60);
  return S.money.filter(x => x.kind === 'exp' && !kOf(x) && Array.isArray(x.items) && x.items.length && !x.stk && String(x.day || '') >= lim)
    .sort((a, b) => String(b.day || '').localeCompare(String(a.day || '')));
}
function bonPickSheet() {
  const pend = bonPending().slice(0, 12);
  let h = '';
  if (S.assets) h += `<label class="btn filebtn needs-write">${ICON.camera} Kassenzettel fotografieren<input type="file" accept="image/*" multiple id="bp-file"></label><p class="hint" style="margin:6px 2px 14px">${S.sample ? `${KI} liest den Bon aus – lange Bons gehen in bis zu ${RC_MAX} Fotos. Er wird wie gewohnt unter Finanzen gespeichert, danach prüft ihr, was in den Vorrat kommt.` : `Der Bon wird unter Finanzen gespeichert. Auslesen kann ${KI} ihn in dieser Ansicht leider nicht.`}</p>`;
  if (pend.length) {
    h += `<div class="sec"><h3>Schon ausgelesen</h3><span class="cnt">${pend.length}</span></div><div class="list">${pend.map(x => `<button type="button" class="mrow" style="--c:${MCATCOL[x.cat] || MCATCOL.sonst}" data-bon="${esc(x.id)}"><span><b>${esc(x.title || mcatLabel(x.cat))}</b><small>${esc(fmtShort(x.day || today()))} · ${x.items.length} ${x.items.length === 1 ? 'Position' : 'Positionen'}</small></span><span class="ma">${x.amt == null ? '–' : esc(fmtEur(x.amt))}</span></button>`).join('')}</div>`;
  } else {
    h += `<p class="hint">${S.money.some(x => x.stk) ? 'Alle ausgelesenen Kassenzettel der letzten Wochen sind schon im Vorrat.' : `Hier erscheinen Kassenzettel, die ${KI} unter Finanzen ausgelesen hat.`}</p>`;
  }
  openSheet('Kassenzettel übernehmen', h, b => {
    b.onclick = ev => { const r = ev.target.closest('[data-bon]'); if (r) bonSheet(r.dataset.bon); };
    b.onchange = ev => {
      if (ev.target.id !== 'bp-file') return;
      const fs = Array.from(ev.target.files || []);
      if (fs.length) expSheet(null, { cat: 'lebensmittel', stkOn: true }, fs);
    };
  });
}
