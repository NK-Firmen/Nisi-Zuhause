/* ---------- Finanzen: Teilen wie Splitwise, Monatsbudget, Belege ---------- */
const MCATS = [
  ['lebensmittel', 'Lebensmittel', '#5E9B4F'],
  ['haushalt', 'Drogerie & Haushalt', '#3E8FB0'],
  ['katzi', 'Katzi', '#D9742E'],
  ['essen', 'Essen gehen & Bestellen', '#C4513A'],
  ['freizeit', 'Freizeit & Ausflüge', '#8E5BB5'],
  ['wohnen', 'Wohnen & Einrichtung', '#7A5440'],
  ['mobil', 'Auto & Mobilität', '#4F6D8F'],
  ['gesund', 'Gesundheit & Apotheke', '#2C8A8F'],
  ['geschenke', 'Geschenke', '#D8456B'],
  ['urlaub', 'Urlaub', '#C99419'],
  ['sonst', 'Sonstiges', '#8B9995'],
];
const MCATCOL = Object.fromEntries(MCATS.map(c => [c[0], c[2]]));
const mcatLabel = k => (k === 'katzi' ? `Für ${catName()}` : ((MCATS.find(c => c[0] === k) || [])[1] || 'Sonstiges'));
const MKEYS = [
  [/rewe|edeka|combi|aldi|lidl|netto|penny|kaufland|famila|marktkauf|bäcker|baecker|bäckerei|metzger|wochenmarkt|lebensmittel|supermarkt|getränke|einkauf/i, 'lebensmittel'],
  [/fressnapf|futterhaus|tierarzt|katzenfutter|katzenstreu|zooplus|tierbedarf|katze|katzi/i, 'katzi'],
  [/\bdm\b|rossmann|drogerie|putzmittel|waschmittel|haushalt/i, 'haushalt'],
  [/restaurant|pizza|lieferando|döner|burger|sushi|imbiss|café|cafe|eisdiele|essen gehen|bestellt/i, 'essen'],
  [/kino|konzert|zoo|schwimmbad|bowling|museum|theater|freizeit|ausflug|ticket/i, 'freizeit'],
  [/ikea|möbel|obi|hornbach|bauhaus|toom|deko|einrichtung|baumarkt|miete|nebenkosten/i, 'wohnen'],
  [/tanken|tankstelle|aral|shell|esso|\bjet\b|bahn|parken|parkhaus|werkstatt|tüv|reifen|fahrrad/i, 'mobil'],
  [/apotheke|arzt|zahnarzt|optiker|brille|physio/i, 'gesund'],
  [/geschenk|geburtstag|hochzeit|weihnacht/i, 'geschenke'],
  [/hotel|urlaub|flug|booking|airbnb|ferienwohnung|reise/i, 'urlaub'],
];
function detectMCat(t) { const s = String(t || ''); for (const r of MKEYS) if (r[0].test(s)) return r[1]; return 'sonst'; }

function owedOf(mode, amt, o) {
  if (amt == null) return 0;
  if (mode === 'half') return Math.floor(amt / 2);
  if (mode === 'other') return amt;
  if (mode === 'none') return 0;
  return Math.max(0, Math.min(amt, Math.round(o || 0)));
}
/* > 0: Isabell schuldet Niklas, < 0: Niklas schuldet Isabell (in Cent) – über alle Konten;
   Ausgaben „vom Konto“ und Einzahlungen aufs Konto (kind 'ein') zählen hier nicht */
function balance() {
  let b = 0;
  for (const x of S.money) {
    if (x.kind === 'exp') { if (x.amt == null || x.payer === 'konto') continue; const o = (x.split && x.split.o) || 0; b += x.payer === 'isabell' ? -o : o; }
    else if (x.kind === 'pay' && !x.konto) { const a = x.amt || 0; b += x.from === 'isabell' ? -a : a; }
  }
  return b;
}
function balanceView() {
  const b = balance(); const me = meId();
  if (b === 0) return { zero: true, line: 'Ihr seid quitt', amt: 0 };
  const debtor = b > 0 ? 'isabell' : 'niklas'; const cred = otherId(debtor); const amt = Math.abs(b);
  const line = debtor === me ? `Du schuldest ${memberName(cred)}` : `${memberName(debtor)} schuldet dir`;
  return { zero: false, debtor, cred, amt, line, mine: cred === me };
}
function monthStats(ym) {
  const exps = S.money.filter(x => x.kind === 'exp' && !kOf(x) && String(x.day || '').startsWith(ym));
  let total = 0; const byCat = {}; const byPayer = { niklas: 0, isabell: 0 };
  for (const x of exps) {
    if (x.amt == null) continue;
    total += x.amt; const c = x.cat || 'sonst';
    byCat[c] = (byCat[c] || 0) + x.amt;
    if (byPayer[x.payer] != null) byPayer[x.payer] += x.amt;
  }
  return { exps, total, byCat, byPayer };
}
const fmtAmt = c => (c == null ? '' : (c / 100).toFixed(2).replace('.', ','));
/* Fotos: im Artefakt unter /_blob/, in der App aus der Datenbank (das Bild füllt sich nach, Merkmal data-fid) */
const blobUrl = rc => (S.assets && S.assets.url ? S.assets.url(rc.id) : '/_blob/' + encodeURIComponent(rc.id));
/* Belegfotos: bis zu RC_MAX pro Ausgabe im Feld „rcs“; „rc“ bleibt das erste Foto (ältere Einträge haben nur rc) */
const RC_MAX = 3;
const rcList = x => {
  const a = x && Array.isArray(x.rcs) ? x.rcs.filter(r => r && r.id) : [];
  return (a.length ? a : x && x.rc && x.rc.id ? [x.rc] : []).slice(0, RC_MAX);
};
function splitText(x) {
  if (x.amt == null) return 'Betrag fehlt';
  const m = (x.split && x.split.m) || 'half'; const o = otherId(x.payer);
  if (m === 'half') return 'halbe-halbe';
  if (m === 'other') return `ganz für ${memberName(o)}`;
  if (m === 'none') return 'nicht geteilt';
  return `${memberName(o)} übernimmt ${fmtEur((x.split && x.split.o) || 0)}`;
}

/* ---------- Ansicht ---------- */
function budRow(k, spent, limit) {
  const r = limit ? spent / limit : 0;
  const col = r > 1 ? 'var(--danger)' : r > 0.85 ? 'var(--orange)' : 'var(--teal2)';
  const note = limit ? (spent <= limit ? `noch ${fmtEur(limit - spent)} übrig` : `${fmtEur(spent - limit)} drüber`) : '';
  return `<div class="bud"><span class="bl"><i style="--c:${MCATCOL[k] || MCATCOL.sonst}"></i>${esc(mcatLabel(k))}</span><span class="bv">${fmtEur(spent)}${limit ? ` <small>von ${fmtEur(limit)}</small>` : ''}</span>${limit ? `<span class="bb"><span style="width:${Math.min(100, r * 100).toFixed(1)}%;background:${col}"></span></span><span class="bn">${note}</span>` : ''}</div>`;
}
function moneyRow(x) {
  const rep = x.da ? ` <span class="clip" aria-label="aus einem Dauerauftrag">${ICON.sync}</span>` : '';
  if (x.kind === 'ein') return `<button type="button" class="mrow pay" style="--c:var(--teal2)" data-act="openein" data-id="${esc(x.id)}"><span><b>${esc(x.title || 'Einzahlung')}${rep}</b><small>${esc(fmtShort(x.day))} · ${esc(memberName(x.from))}${x.da ? ' · Dauerauftrag' : ''}${x.note ? ' · ' + esc(x.note) : ''}</small></span><span class="ma kin">+${fmtEur(x.amt || 0)}</span></button>`;
  const k = x.kind === 'exp' ? kontoOf(kOf(x)) : null;
  if (k) {
    const badge = x.amt == null ? '<span class="badge">Betrag fehlt</span>' : x.chk ? '<span class="badge soft">bitte prüfen</span>' : '';
    const who = x.payer === 'konto' ? 'vom Konto bezahlt' : `${memberName(x.payer)} hat bezahlt · ${splitText(x)}`;
    const c = x.cat && kAreas(k).includes(x.cat) ? areaCol(k, x.cat) : kontoCol(k);
    return `<button type="button" class="mrow" style="--c:${c}" data-act="openexp" data-id="${esc(x.id)}"><span><b>${esc(x.title || x.cat || 'Ausgabe')}${x.rc ? ` <span class="clip" aria-label="mit Beleg">${ICON.clip}</span>` : ''}${rep}${badge}</b><small>${esc(fmtShort(x.day))} · ${esc(who)}${x.cat ? ' · ' + esc(x.cat) : ''}</small></span><span class="ma">${x.amt == null ? '–' : fmtEur(x.amt)}</span></button>`;
  }
  if (x.kind === 'pay') return `<button type="button" class="mrow pay" style="--c:var(--teal2)" data-act="openpay" data-id="${esc(x.id)}"><span><b>${x.da ? esc(x.title || 'Einzahlung') : 'Ausgeglichen'}${rep}</b><small>${esc(fmtShort(x.day))} · ${esc(memberName(x.from))} an ${esc(memberName(x.to))}${x.da ? ' · Einzahlung' : ''}${x.note ? ' · ' + esc(x.note) : ''}</small></span><span class="ma">${fmtEur(x.amt || 0)}</span></button>`;
  const badge = x.amt == null ? '<span class="badge">Betrag fehlt</span>' : x.chk ? '<span class="badge soft">bitte prüfen</span>' : '';
  return `<button type="button" class="mrow" style="--c:${MCATCOL[x.cat] || MCATCOL.sonst}" data-act="openexp" data-id="${esc(x.id)}"><span><b>${esc(x.title || mcatLabel(x.cat))}${x.rc ? ` <span class="clip" aria-label="mit Beleg">${ICON.clip}</span>` : ''}${rep}${badge}</b><small>${esc(fmtShort(x.day))} · ${esc(memberName(x.payer))} hat bezahlt · ${esc(splitText(x))}</small></span><span class="ma">${x.amt == null ? '–' : fmtEur(x.amt)}</span></button>`;
}
function renderGeld() {
  $('#mehr-top').innerHTML = '';
  const t0 = today(); if (!S.gMonth) S.gMonth = t0.slice(0, 7);
  if (!S.loaded.has('money') || !S.loaded.has('konten')) { $('#mehr-dyn').innerHTML = '<div class="empty">Lade eure Finanzen …</div>'; return; }
  /* S.konto bleibt stehen, auch wenn das Konto (noch) nicht da ist – ein gerade angelegtes kommt gleich nach */
  if (kontoOf(S.konto)) { $('#mehr-dyn').innerHTML = kontoBar() + renderKonto(S.konto); return; }
  const ym = S.gMonth.split('-').map(Number);
  const bv = balanceView(); const multi = (S.konten || []).length > 0;
  let h = kontoBar() + `<div class="card balance"><div><p class="hint" style="margin:0">Zwischen euch beiden${multi ? ' · alle Konten' : ''}</p>`
    + (bv.zero ? '<p class="bal-line">Ihr seid quitt</p><p class="hint" style="margin:2px 0 0">Niemand schuldet dem anderen etwas.</p>'
      : `<p class="bal-line">${esc(bv.line)}</p><p class="bal-amt ${bv.mine ? 'pos' : 'neg'}">${fmtEur(bv.amt)}</p><button type="button" class="btn warm needs-write" data-act="settle" style="margin-top:10px">Ausgleichen</button>`)
    + `</div>${catSit('bal', { mood: bv.zero ? 'happy' : 'open', acc: S.album && S.album.wear })}</div>`;
  h += daCard(null);
  h += pendNote(S.money.filter(x => x.kind === 'exp' && x.amt == null && !kOf(x)));
  h += `<div class="calhead" style="margin-top:18px"><button type="button" class="iconbtn alt" data-act="gprev" aria-label="Voriger Monat">${ICON.left}</button><h3>${MON[ym[1] - 1]} ${ym[0]}</h3><button type="button" class="iconbtn alt" data-act="gnext" aria-label="Nächster Monat">${ICON.right}</button></div>`;
  const ms = monthStats(S.gMonth); const bud = (S.budget && S.budget.m) || {};
  const budSum = Object.keys(bud).reduce((s, k) => s + (bud[k] > 0 ? bud[k] * 100 : 0), 0);
  const cats = MCATS.map(c => c[0]).filter(k => bud[k] > 0 || ms.byCat[k]).sort((a, b) => (ms.byCat[b] || 0) - (ms.byCat[a] || 0) || (bud[b] || 0) - (bud[a] || 0));
  const fx = fixMonthly();
  h += `<div class="card msum"><p class="hint" style="margin:0">${multi ? 'Haushalt · gemeinsam' : 'Gemeinsam'} ausgegeben</p><p class="big">${fmtEur(ms.total)}${budSum ? ` <span>von ${fmtEur(budSum)}</span>` : ''}</p>`
    + (ms.total ? `<p class="hint" style="margin:4px 0 0">${esc(memberName('niklas'))} hat ${fmtEur(ms.byPayer.niklas)} bezahlt, ${esc(memberName('isabell'))} ${fmtEur(ms.byPayer.isabell)}.</p>` : '')
    + cats.map(k => budRow(k, ms.byCat[k] || 0, bud[k] > 0 ? bud[k] * 100 : 0)).join('')
    + (budSum ? '' : '<p class="hint" style="margin:12px 0 0">Mit einem Monatsbudget seht ihr hier, wie viel pro Bereich noch übrig ist.</p>')
    + `<div class="actions" style="margin-top:12px"><button type="button" class="chipbtn needs-write" data-act="budget">${budSum ? 'Budget anpassen' : 'Monatsbudget festlegen'}</button>${fx.sum ? `<button type="button" class="chipbtn" data-act="tab" data-t="vertraege">Fixkosten ${fmtEur(fx.sum)} im Monat</button>` : ''}</div></div>`;
  const home = S.money.filter(x => x.kind !== 'da' && !kOf(x));
  const rows = home.filter(x => String(x.day || '').startsWith(S.gMonth)).sort((a, b) => String(b.day).localeCompare(String(a.day)) || String(b.at || '').localeCompare(String(a.at || '')));
  h += `<div class="sec"><h3>Einträge</h3><span class="cnt">${rows.length || ''}</span></div>`;
  h += rows.length ? `<div class="list">${rows.map(moneyRow).join('')}</div>`
    : `<div class="card empty2">${catSit('ge', { mood: 'open' })}<p>${home.length ? 'In diesem Monat ist noch nichts eingetragen.' : 'Noch nichts eingetragen. Tippt auf +, wenn jemand etwas für euch beide bezahlt hat – der Planer rechnet aus, wer wem was schuldet.'}</p></div>`;
  $('#mehr-dyn').innerHTML = h;
}

/* ---------- Belege mit Claude lesen ---------- */
async function shrinkImage(file, max, q) {
  max = max || 1600; q = q || 0.82;
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(bmp.width * s)); c.height = Math.max(1, Math.round(bmp.height * s));
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    if (bmp.close) bmp.close();
    return await new Promise(r => c.toBlob(bl => r(bl || file), 'image/jpeg', q));
  } catch (e) { return file; }
}
async function blobOf(rc) { if (S.assets && S.assets.blob) return S.assets.blob(rc.id); const r = await fetch(blobUrl(rc)); if (!r.ok) throw { code: 'fetch_failed' }; return r.blob(); }
function sampleErrText(e) {
  const c = e && e.code;
  return ({
    not_granted: APP ? `${KI} ist im Firebase-Projekt noch nicht eingeschaltet (AI Logic) – tragt den Betrag einfach selbst ein.` : `${KI} darf in dieser Ansicht nicht mitlesen – tragt den Betrag einfach selbst ein.`,
    sampling_disabled: `${KI} ist für dieses Konto gerade nicht verfügbar.`,
    images_unavailable: `In dieser Ansicht kann ${KI} keine Fotos lesen.`,
    image_rejected: `Das Foto konnte ${KI} nicht lesen. Versucht ein schärferes Bild.`,
    rate_limited: `Gerade zu viele Anfragen an ${KI} – später nochmal versuchen.`,
    quota_day: quotaText(),
    session_expired: `Bitte bei ${KI} neu anmelden.`,
    fetch_failed: 'Das Foto konnte nicht geladen werden.',
    invalid_json: `${KI} konnte den Beleg nicht sicher lesen – bitte selbst eintragen.`,
    empty_completion: `${KI} konnte den Beleg nicht sicher lesen – bitte selbst eintragen.`,
  })[c] || 'Auslesen hat nicht geklappt – bitte selbst eintragen.';
}
/* Liest einen Beleg aus einem oder mehreren Fotos (langer Bon in Teilen, von oben nach unten) */
async function readReceipt(blobs) {
  blobs = (Array.isArray(blobs) ? blobs : [blobs]).filter(Boolean).slice(0, RC_MAX);
  if (!S.sample) throw { code: 'not_granted' };
  const lim = await S.sample.limits().catch(() => null);
  if (!lim || !lim.images) throw { code: 'images_unavailable' };
  const per = Math.max(1, Math.min(RC_MAX, Number(lim.images.maxCount) || 1));
  if (blobs.length <= per) return readReceiptPart(blobs, 0, blobs.length);
  /* mehr Fotos, als Claude auf einmal sehen kann: nacheinander lesen und zusammenführen */
  const parts = [];
  for (let i = 0; i < blobs.length; i += per) parts.push(await readReceiptPart(blobs.slice(i, i + per), i, blobs.length));
  const withAmt = parts.filter(p => p.amt != null);
  return {
    amt: withAmt.length ? withAmt[withAmt.length - 1].amt : null,
    title: (parts.find(p => p.title) || {}).title || '',
    day: (parts.find(p => p.day) || {}).day || null,
    cat: (parts.find(p => p.cat) || {}).cat || null,
    items: [].concat(...parts.map(p => p.items)).slice(0, 80),
  };
}
async function readReceiptPart(imgs, from, total) {
  const intro = total === 1
    ? 'Auf dem Bild ist ein Kassenbon oder eine Rechnung aus Deutschland.'
    : imgs.length === total
      ? `Die ${total} Bilder zeigen denselben Kassenbon oder dieselbe Rechnung aus Deutschland, in Teilen von oben nach unten fotografiert. Was auf zwei Bildern doppelt zu sehen ist, zählt nur einmal.`
      : `Die Bilder zeigen einen Teil eines langen Kassenbons aus Deutschland (Foto ${from + 1}${imgs.length > 1 ? '–' + (from + imgs.length) : ''} von ${total}, von oben nach unten). Lies nur, was auf diesen Bildern steht; ist die Gesamtsumme nicht zu sehen, betrag null.`;
  const prompt = intro + ' Lies ihn aus und antworte nur mit einem JSON-Objekt genau in dieser Form:\n'
    + '{"betrag": 23.40, "laden": "REWE", "datum": "2026-11-21", "kategorie": "lebensmittel", "positionen": [{"name": "Milch", "preis": 1.09}]}\n'
    + '- betrag: die tatsächlich bezahlte Gesamtsumme in Euro als Zahl (nicht Zwischensumme, nicht MwSt.), oder null, wenn sie nicht lesbar ist\n'
    + '- laden: kurzer Name des Geschäfts oder Anbieters\n'
    + '- datum: Kaufdatum als JJJJ-MM-TT, oder null\n'
    + `- kategorie: genau eine von ${MCATS.map(c => c[0]).join(', ')} (katzi = Tierbedarf und Tierarzt)\n`
    + '- positionen: höchstens 80 Einzelposten mit Name und Preis; ohne Einzelposten eine leere Liste\n'
    + `Ist auf ${total === 1 ? 'dem Bild' : 'den Bildern'} kein Beleg zu sehen, antworte {"betrag": null}.`;
  const r = await S.sample.json(prompt, { images: imgs });
  const o = r && typeof r === 'object' ? r : {};
  const num = v => { const n = typeof v === 'number' ? v : parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(n) && n >= 0 && n < 1e6 ? Math.round(n * 100) : null; };
  let day = /^\d{4}-\d{2}-\d{2}$/.test(String(o.datum || '')) ? String(o.datum) : null;
  if (day && (day > addDays(today(), 1) || day < addDays(today(), -400))) day = null;
  const cat = MCATS.some(c => c[0] === o.kategorie) ? o.kategorie : null;
  const items = Array.isArray(o.positionen) ? o.positionen.slice(0, 80).map(p => ({ n: String((p && p.name) || '').trim().slice(0, 60), p: num(p && p.preis) })).filter(p => p.n) : [];
  return { amt: num(o.betrag), title: String(o.laden || '').trim().slice(0, 60), day, cat, items };
}
async function readPending() {
  if (!S.sample || S.reading || S.readOnly) return;
  const pend = S.money.filter(x => x.kind === 'exp' && x.amt == null && rcList(x).length).slice(0, 5);
  if (!pend.length) return;
  S.reading = true; schedule();
  let ok = 0, fail = 0, stop = null;
  try {
    for (const x of pend) {
      try {
        const blobs = [];
        for (const rc of rcList(x)) blobs.push(await blobOf(rc));
        const r = await readReceipt(blobs);
        if (r.amt == null) { fail++; continue; }
        const m = (x.split && x.split.m) || 'half';
        const upd = { amt: r.amt, split: { m, o: owedOf(m, r.amt, x.split && x.split.o) }, chk: true, ocr: 'done', items: r.items };
        if (!x.title && r.title) upd.title = r.title;
        if (r.day) upd.day = r.day;
        if (r.cat && !kOf(x) && (!x.cat || x.cat === 'sonst')) upd.cat = r.cat;
        if (await patch('money/' + x.id, upd)) ok++;
      } catch (e) { fail++; if (['not_granted', 'sampling_disabled', 'rate_limited', 'quota_day', 'images_unavailable', 'session_expired'].includes(e && e.code)) { stop = e; break; } }
    }
  } finally { S.reading = false; schedule(); }
  if (stop) toast(sampleErrText(stop));
  else if (ok) toast(`${ok} ${ok === 1 ? 'Beleg' : 'Belege'} ausgelesen – bitte kurz prüfen`);
  else if (fail) toast('Die Belege konnten nicht gelesen werden – bitte selbst eintragen.');
}

/* ---------- Blätter ---------- */
function expSheet(id, preset, startFiles) {
  const x = id ? S.money.find(m => m.id === id) : null;
  if (id && !x) { toast('Diesen Eintrag gibt es nicht mehr.'); return; }
  const me = meId();
  /* stkOn: Häkchen „Produkte in den Vorrat übernehmen“ vorgeben (aus dem Vorrat heraus) */
  const stkPre = preset && preset.stkOn != null ? !!preset.stkOn : null;
  if (preset) { preset = Object.assign({}, preset); delete preset.stkOn; }
  const f = x ? plain(stripId(x)) : Object.assign({ amt: null, title: '', cat: null, payer: me, split: { m: 'half', o: 0 }, day: today(), note: '', rc: null, items: [], konto: null }, preset || {});
  /* Konto: null = Haushalt. hcat = Bereich im Haushalt, acat = Bereich des Kontos */
  const ks = kontoList(); const k0 = kontoOf(f.konto) ? f.konto : null;
  const st = { konto: k0, payer: f.payer === 'konto' ? (k0 ? 'konto' : me) : f.payer === 'isabell' ? 'isabell' : 'niklas', m: (f.payer !== 'konto' && f.split && f.split.m) || 'half', hcat: (!k0 && f.cat) || detectMCat(f.title), acat: (k0 && f.cat) || '', catTouched: !k0 && (!!(x && x.cat) || !!(preset && preset.cat)), rcs: rcList(f).map(r => ({ id: r.id })), blobs: {}, gone: [], auto: { amt: null, title: null }, uploading: false, items: f.items || [], reading: false, stkOn: false, stkTouched: false };
  const savedRc = x ? rcList(x).map(r => r.id) : [];
  /* vorbelegt nur, wenn Claude den Bon gerade frisch gelesen hat – beim späteren Bearbeiten nicht */
  const stkDefault = () => (stkPre != null ? stkPre : !!st.readNow && !(x && x.stk) && ['lebensmittel', 'haushalt', 'katzi'].includes(st.hcat));
  const splitOpts = p => [['half', 'Halbe-halbe'], ['other', `Ganz für ${memberName(otherId(p))}`], ['none', 'Nicht teilen'], ['custom', 'Anders']];
  const kseg = ks.length ? `<div class="field" style="margin-top:4px"><span>Konto</span><div class="seg" data-seg="konto" id="xf-konto">${[['', 'Haushalt']].concat(ks.map(k => [k.id, k.name || 'Konto'])).map(o => segBtn(o, st.konto || '')).join('')}</div></div>` : '';
  const html = `${daNote(x)}${kseg}<div class="rcfield"><div id="xf-rc"></div><p class="ocr" id="xf-ocr" aria-live="polite"></p></div>
<label class="field"><span>Betrag</span><span class="money"><input id="xf-amt" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${esc(fmtAmt(f.amt))}" ${x ? '' : 'autofocus'}><span aria-hidden="true">€</span></span></label>
<label class="field"><span>Wofür?</span><input id="xf-title" value="${esc(f.title || '')}" placeholder="${k0 ? 'z. B. Fliesen, Elektriker' : 'z. B. REWE, Tierarzt, Pizza'}"></label>
<div class="field"><span>Wer hat bezahlt?</span><div class="seg" data-seg="payer" id="xf-payer"></div><p class="hint" id="xf-ph" hidden></p></div>
<div class="field" id="xf-splitf"><span>Aufteilen</span><div class="seg" data-seg="m" id="xf-split"></div><div id="xf-cus"></div><p class="hint" id="xf-sh"></p></div>
<div class="field" id="xf-catf"><span>Bereich</span><div class="seg catseg" data-seg="cat" id="xf-cat"></div></div>
<label class="field"><span>Datum</span><input type="date" id="xf-day" value="${esc(f.day || today())}"></label>
<label class="field"><span>Notiz</span><input id="xf-note" value="${esc(f.note || '')}" placeholder="optional"></label>
<div id="xf-items"></div>
<div class="actions needs-write"><button type="button" class="btn" id="xf-save">Speichern</button>${x ? '<button type="button" class="btn danger" id="xf-del">Löschen</button>' : ''}</div>`;
  openSheet(x ? 'Ausgabe' : 'Neue Ausgabe', html, b => {
    const amtOf = () => parseMoney($('#xf-amt', b).value);
    const hint = () => {
      const amt = amtOf(); const o = otherId(st.payer); const cus = $('#xf-o', b);
      const ow = owedOf(st.m, amt, st.m === 'custom' ? parseMoney(cus && cus.value) : 0);
      $('#xf-sh', b).textContent = amt == null || st.payer === 'konto' ? '' : st.m === 'none' ? 'Zählt nur fürs Budget – niemand schuldet etwas.' : `${memberName(o)} übernimmt ${fmtEur(ow)}, ${memberName(st.payer)} ${fmtEur(amt - ow)}.`;
    };
    const drawSplit = () => {
      $('#xf-split', b).innerHTML = splitOpts(st.payer).map(o => segBtn(o, st.m)).join('');
      const box = $('#xf-cus', b);
      if (st.m === 'custom') {
        if (!$('#xf-o', b)) box.innerHTML = `<label class="field" style="margin:10px 0 0"><span>Anteil von <span id="xf-on"></span></span><span class="money"><input id="xf-o" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${f.split && f.split.m === 'custom' ? esc(fmtAmt(f.split.o)) : ''}"><span aria-hidden="true">€</span></span></label>`;
        $('#xf-on', b).textContent = memberName(otherId(st.payer));
      } else box.innerHTML = '';
      hint();
    };
    const drawItems = () => {
      const it = st.items || [];
      if (!st.stkTouched) st.stkOn = stkDefault();
      const done = x && x.stk && isoDay(x.stk) ? `Schon am ${dayMon(isoDay(x.stk))} übernommen.` : 'Nach dem Speichern prüft ihr kurz die Liste.';
      $('#xf-items', b).innerHTML = it.length ? `<details class="itemsbox"><summary>Positionen vom Beleg (${it.length})</summary><div>${it.map(p => `<span>${esc(p.n)}</span><b>${p.p == null ? '' : fmtEur(p.p)}</b>`).join('')}</div></details>
${st.konto ? '' : `<label class="check stkopt needs-write"><input type="checkbox" id="xf-stk"${st.stkOn ? ' checked' : ''}><span><b>Produkte in den Vorrat übernehmen</b><small>${esc(done)}</small></span></label>`}` : '';
    };
    /* „Vom Konto“ gibt es nur bei einem Konto; dann wird nichts geteilt */
    const drawPayer = () => {
      if (st.payer === 'konto' && !st.konto) st.payer = me === 'isabell' ? 'isabell' : 'niklas';
      const opts = [['niklas', memberName('niklas')], ['isabell', memberName('isabell')]].concat(st.konto ? [['konto', 'Vom Konto']] : []);
      $('#xf-payer', b).innerHTML = opts.map(o => segBtn(o, st.payer)).join('');
      const vk = st.payer === 'konto'; const ph = $('#xf-ph', b);
      $('#xf-splitf', b).hidden = vk; ph.hidden = !vk;
      ph.textContent = vk ? `Vom Konto „${kontoName(st.konto)}“ bezahlt – ändert nichts daran, was ihr euch schuldet.` : '';
      $('#xf-title', b).placeholder = st.konto ? 'Was wurde bezahlt?' : 'z. B. REWE, Tierarzt, Pizza';
    };
    const drawCat = () => {
      const box = $('#xf-cat', b);
      if (st.konto) {
        const k = kontoOf(st.konto); const ar = kAreas(k).slice();
        if (st.acat && !ar.includes(st.acat)) ar.push(st.acat);   /* ein entfernter Bereich bleibt beim Eintrag wählbar */
        $('#xf-catf', b).hidden = !ar.length;
        box.innerHTML = ar.map(a => `<button type="button" data-v="${esc(a)}" aria-pressed="${st.acat === a}" style="--c:${areaCol(k, a)}"><i></i>${esc(a)}</button>`).join('');
      } else {
        $('#xf-catf', b).hidden = false;
        box.innerHTML = MCATS.map(c => `<button type="button" data-v="${c[0]}" aria-pressed="${st.hcat === c[0]}" style="--c:${c[2]}"><i></i>${esc(mcatLabel(c[0]))}</button>`).join('');
      }
    };
    const drawRc = () => {
      const box = $('#xf-rc', b); if (!box) return;
      const n = st.rcs.length;
      const fileIn = `<input type="file" accept="image/*" multiple id="xf-file" aria-label="${n ? 'Weiteres Foto vom Beleg' : 'Beleg fotografieren'}">`;
      if (n || st.uploading) {
        const canAdd = S.assets && n < RC_MAX && !st.uploading && !st.reading;
        box.innerHTML = `<div class="rcrow">${st.rcs.map((r, i) => `<div class="rcthumb"><a href="${esc(blobUrl(r))}" data-fid="${esc(r.id)}" target="_blank" rel="noopener"><img src="${esc(blobUrl(r))}" data-fid="${esc(r.id)}" alt="Foto ${i + 1} vom Beleg"></a>${n > 1 ? `<span class="rcno">${i + 1}</span>` : ''}<button type="button" class="rcx needs-write" data-rcdel="${esc(r.id)}" aria-label="Foto ${i + 1} entfernen" ${st.reading || st.uploading ? 'disabled' : ''}>${ICON.x}</button></div>`).join('')}${st.uploading ? '<div class="rcadd busy"><span>Lädt …</span></div>' : ''}${canAdd ? `<label class="rcadd needs-write">${ICON.camera}<span>Weiteres Foto</span>${fileIn}</label>` : ''}</div>
${S.sample && n ? `<div class="actions needs-write" style="margin-top:8px"><button type="button" class="chipbtn" id="xf-rcread" ${st.reading || st.uploading ? 'disabled' : ''}>${st.reading ? `${KI} liest …` : n > 1 ? `Alle ${n} Fotos auslesen` : `Mit ${KI} auslesen`}</button></div>` : ''}
${S.assets && n && n < RC_MAX ? `<p class="hint" style="margin:6px 2px 0">Langer Bon? Fotografiert ihn in bis zu ${RC_MAX} Teilen, von oben nach unten.</p>` : ''}`;
      } else if (S.assets) {
        box.innerHTML = `<label class="btn alt filebtn needs-write">${ICON.camera} Beleg fotografieren${fileIn}</label><p class="hint" style="margin:6px 2px 0">${S.sample ? `${KI} liest Betrag, Laden und Datum dann für euch aus. Lange Bons gehen in bis zu ${RC_MAX} Fotos.` : `Oder tragt den Betrag direkt ein. Ein Foto ohne Betrag liest ${KI} später aus.`}</p>`;
      } else box.innerHTML = '';
    };
    const setCat = c => { st.hcat = c; if (!st.konto) $$('#xf-cat button', b).forEach(y => y.setAttribute('aria-pressed', String(y.dataset.v === c))); };
    /* liest alle Fotos zusammen; Betrag und Laden ersetzt es nur, wenn sie leer sind oder von Claude stammen */
    const readInto = async () => {
      if (!st.rcs.length) return;
      const ocr = $('#xf-ocr', b); st.reading = true; drawRc(); ocr.className = 'ocr';
      ocr.textContent = st.rcs.length > 1 ? `${KI} liest ${st.rcs.length} Fotos vom Beleg …` : `${KI} liest den Beleg …`;
      try {
        const blobs = [];
        for (const rc of st.rcs.slice()) { if (!st.blobs[rc.id]) st.blobs[rc.id] = await blobOf(rc); blobs.push(st.blobs[rc.id]); }
        const r = await readReceipt(blobs);
        if (!$('#xf-ocr') || S.sheet == null) return;
        const cur = amtOf();
        if (r.amt != null && (cur == null || cur === st.auto.amt)) { $('#xf-amt', b).value = fmtAmt(r.amt); st.auto.amt = r.amt; }
        const t = $('#xf-title', b).value.trim();
        if (r.title && (!t || t === st.auto.title)) { $('#xf-title', b).value = r.title; st.auto.title = r.title; }
        if (r.day) $('#xf-day', b).value = r.day;
        if (r.cat && !st.catTouched) setCat(r.cat);
        st.items = r.items; st.readNow = true; drawItems(); hint();
        ocr.textContent = r.amt == null ? `Den Betrag konnte ${KI} nicht lesen – bitte selbst eintragen.` : `Erkannt: ${[r.title, fmtEur(r.amt), r.day ? fmtShort(r.day) : null].filter(Boolean).join(' · ')} – bitte kurz prüfen.`;
      } catch (e) { const o2 = $('#xf-ocr'); if (o2) { o2.className = 'ocr err'; o2.textContent = sampleErrText(e); } }
      finally { st.reading = false; drawRc(); }
    };
    wireSeg(b, (name, v) => {
      if (name === 'konto') { st.konto = v || null; st.acat = x && kOf(x) === st.konto ? (x.cat || '') : ''; drawPayer(); drawSplit(); drawCat(); drawItems(); }
      else if (name === 'payer') { st.payer = v; drawPayer(); drawSplit(); }
      else if (name === 'm') { st.m = v; drawSplit(); }
      else if (name === 'cat') {
        if (st.konto) { st.acat = st.acat === v ? '' : v; drawCat(); }   /* nochmal tippen = ohne Bereich */
        else { st.hcat = v; st.catTouched = true; }
      }
    });
    drawPayer(); drawSplit(); drawCat(); drawRc(); drawItems();
    b.oninput = ev => {
      if (ev.target.id === 'xf-title' && !st.catTouched) setCat(detectMCat(ev.target.value));
      if (ev.target.id === 'xf-amt' || ev.target.id === 'xf-o') { ev.target.classList.remove('bad'); hint(); }
    };
    b.onchange = async ev => {
      if (ev.target.id === 'xf-stk') { st.stkOn = ev.target.checked; st.stkTouched = true; return; }
      if (ev.target.id !== 'xf-file') return;
      await takeFiles(ev.target.files);
    };
    /* ein oder mehrere Fotos hochladen (zusammen höchstens RC_MAX), danach alle zusammen auslesen */
    async function takeFiles(files) {
      files = files instanceof Blob ? [files] : Array.from(files || []).filter(Boolean);
      if (!files.length || !S.assets || st.uploading || st.reading) return;
      const room = RC_MAX - st.rcs.length;
      if (room <= 0) { toast(`Mehr als ${RC_MAX} Fotos gehen nicht.`); return; }
      if (files.length > room) toast(`Nur ${room} ${room === 1 ? 'weiteres Foto passt' : 'weitere Fotos passen'} dazu – höchstens ${RC_MAX}.`);
      files = files.slice(0, room);
      const ocr = $('#xf-ocr', b); ocr.className = 'ocr'; ocr.textContent = files.length > 1 ? 'Fotos werden hochgeladen …' : 'Foto wird hochgeladen …';
      st.uploading = true; drawRc();
      let added = 0, failed = false;
      for (const file of files) {
        const blob = await shrinkImage(file);
        let up;
        try { up = await S.assets.upload(blob); } catch (e) { console.warn(e); failed = true; break; }
        if (!$('#xf-rc') || S.sheet == null) return;
        st.rcs.push({ id: up.id }); st.blobs[up.id] = blob; added++; drawRc();
      }
      st.uploading = false; drawRc();
      if (failed) { ocr.className = 'ocr err'; ocr.textContent = 'Das Hochladen hat nicht geklappt.'; if (!added) return; }
      if (S.sample) await readInto();
      else if (!failed) ocr.textContent = st.rcs.length > 1 ? `${st.rcs.length} Fotos sind dabei.` : 'Foto ist dabei.';
    }
    b.onclick = async ev => {
      const rm = ev.target.closest('[data-rcdel]');
      if (rm) {
        if (st.reading || st.uploading) return;
        const rid = rm.dataset.rcdel;
        st.rcs = st.rcs.filter(r => r.id !== rid); delete st.blobs[rid];
        if (savedRc.includes(rid)) st.gone.push(rid);   /* gespeicherte Fotos erst nach dem Speichern löschen */
        drawRc(); if (!st.rcs.length) $('#xf-ocr', b).textContent = '';
        return;
      }
      if (ev.target.closest('#xf-rcread') && st.rcs.length && !st.reading && !st.uploading) await readInto();
    };
    $('#xf-save', b).onclick = async () => {
      const amtIn = $('#xf-amt', b); const amt = amtOf();
      if (amt == null && !st.rcs.length) { amtIn.classList.add('bad'); amtIn.focus(); toast('Wie viel war es?'); return; }
      if (st.reading || st.uploading) { toast(st.uploading ? 'Einen Moment – die Fotos werden noch hochgeladen.' : `Einen Moment – ${KI} liest noch.`); return; }
      const kon = kontoOf(st.konto) ? st.konto : null; const vk = !!kon && st.payer === 'konto';
      const oIn = $('#xf-o', b); const oVal = !vk && st.m === 'custom' ? parseMoney(oIn && oIn.value) : 0;
      if (!vk && st.m === 'custom' && amt != null && (oVal == null || oVal > amt)) { if (oIn) { oIn.classList.add('bad'); oIn.focus(); } toast(oVal == null ? 'Wie viel übernimmt die andere Person?' : 'Der Anteil ist größer als der Betrag.'); return; }
      const base = x ? stripId(x) : { kind: 'exp', by: meId(), at: nowIso() };
      const doc = Object.assign(base, { kind: 'exp', konto: kon, amt, title: $('#xf-title', b).value.trim(), cat: kon ? st.acat || '' : st.hcat || 'sonst', payer: vk ? 'konto' : st.payer === 'isabell' ? 'isabell' : 'niklas', split: vk ? { m: 'none', o: 0 } : { m: st.m, o: owedOf(st.m, amt, oVal) }, day: $('#xf-day', b).value || today(), note: $('#xf-note', b).value.trim(), rc: st.rcs[0] ? { id: st.rcs[0].id } : null, rcs: st.rcs.length ? st.rcs.map(r => ({ id: r.id })) : null, items: st.items || [], ocr: amt == null ? 'wait' : null, chk: false, edBy: meId(), edAt: nowIso() });
      const key = id || nid();
      if (!(await put('money/' + key, doc))) return;
      if (S.assets) for (const g of st.gone) S.assets.delete(g).catch(() => {});
      const toStock = !kon && st.stkOn && (st.items || []).length > 0;
      if (!toStock) closeSheet();
      S.gMonth = doc.day.slice(0, 7); S.konto = kon; schedule();
      toast(x ? 'Gespeichert' : amt == null ? 'Beleg gespeichert – der Betrag folgt' : `${fmtEur(amt)} eingetragen`);
      if (toStock) bonSheet(key, doc);
    };
    if (x) $('#xf-del', b).onclick = async () => {
      const old = stripId(x); if (!(await del('money/' + id))) return;
      closeSheet(); let undone = false;
      toast('Eintrag gelöscht', () => { undone = true; put('money/' + id, old); });
      const ids = rcList(old).map(r => r.id);
      if (ids.length && S.assets) setTimeout(() => {
        if (undone) return;
        for (const aid of ids) if (!S.money.some(m => rcList(m).some(r => r.id === aid))) S.assets.delete(aid).catch(() => {});
      }, 9000);
    };
    if (startFiles) takeFiles(startFiles);
  });
}
function settleSheet() {
  const bv = balanceView(); if (bv.zero) { toast('Ihr seid schon quitt.'); return; }
  const html = `<p class="hint" style="margin-top:0">${esc(memberName(bv.debtor))} gibt ${esc(memberName(bv.cred))} das Geld zurück. Ihr könnt auch nur einen Teil eintragen.</p>
<label class="field"><span>Betrag</span><span class="money"><input id="sf-amt" inputmode="decimal" autocomplete="off" value="${esc(fmtAmt(bv.amt))}"><span aria-hidden="true">€</span></span></label>
<label class="field"><span>Datum</span><input type="date" id="sf-day" value="${today()}"></label>
<label class="field"><span>Wie?</span><input id="sf-note" placeholder="optional, z. B. PayPal, bar"></label>
<div class="actions needs-write"><button type="button" class="btn warm" id="sf-save">Als bezahlt eintragen</button></div>`;
  openSheet('Ausgleichen', html, b => {
    $('#sf-save', b).onclick = async () => {
      const amt = parseMoney($('#sf-amt', b).value); if (!amt) { $('#sf-amt', b).classList.add('bad'); return; }
      const doc = { kind: 'pay', amt, from: bv.debtor, to: bv.cred, day: $('#sf-day', b).value || today(), note: $('#sf-note', b).value.trim(), by: meId(), at: nowIso() };
      if (!(await put('money/' + nid(), doc))) return;
      closeSheet();
      if (amt === bv.amt) celebrate(meId(), `Quitt! ${catName()} ist zufrieden.`); else toast(`${fmtEur(amt)} als bezahlt eingetragen`);
    };
  });
}
function paySheet(id) {
  const x = S.money.find(m => m.id === id); if (!x) return;
  const html = `${daNote(x)}<p class="hint" style="margin-top:0">${esc(memberName(x.from))} hat ${esc(memberName(x.to))} Geld ${x.da ? 'überwiesen' : 'zurückgegeben'}.</p>
<label class="field"><span>Betrag</span><span class="money"><input id="pf-amt" inputmode="decimal" autocomplete="off" value="${esc(fmtAmt(x.amt))}"><span aria-hidden="true">€</span></span></label>
<label class="field"><span>Datum</span><input type="date" id="pf-day" value="${esc(x.day || today())}"></label>
<label class="field"><span>Wie?</span><input id="pf-note" value="${esc(x.note || '')}" placeholder="optional"></label>
<div class="actions needs-write"><button type="button" class="btn" id="pf-save">Speichern</button><button type="button" class="btn danger" id="pf-del">Löschen</button></div>`;
  openSheet(x.da ? 'Einzahlung' : 'Ausgleich', html, b => {
    $('#pf-save', b).onclick = async () => {
      const amt = parseMoney($('#pf-amt', b).value); if (!amt) { $('#pf-amt', b).classList.add('bad'); return; }
      if (await put('money/' + id, Object.assign(stripId(x), { amt, day: $('#pf-day', b).value || x.day, note: $('#pf-note', b).value.trim() }))) { closeSheet(); toast('Gespeichert'); }
    };
    $('#pf-del', b).onclick = async () => { const old = stripId(x); if (await del('money/' + id)) { closeSheet(); toast(x.da ? 'Einzahlung gelöscht' : 'Ausgleich gelöscht', () => put('money/' + id, old)); } };
  });
}
function budgetSheet() {
  const bud = (S.budget && S.budget.m) || {};
  const html = `<p class="hint" style="margin-top:0">Wie viel wollt ihr im Monat höchstens ausgeben? Leere Felder haben kein Limit.</p><div class="list">${MCATS.map(c => `<label class="budrow"><span><i style="--c:${c[2]}"></i>${esc(mcatLabel(c[0]))}</span><span class="money sm"><input data-bud="${c[0]}" inputmode="decimal" autocomplete="off" placeholder="–" value="${bud[c[0]] > 0 ? esc(String(bud[c[0]])) : ''}" aria-label="Budget ${esc(mcatLabel(c[0]))}"><span aria-hidden="true">€</span></span></label>`).join('')}</div><p class="hint" id="bd-sum" style="margin-top:12px"></p><div class="actions needs-write"><button type="button" class="btn" id="bd-save">Speichern</button></div>`;
  openSheet('Monatsbudget', html, b => {
    const sum = () => { let s = 0; $$('[data-bud]', b).forEach(i => { const v = parseMoney(i.value); if (v) s += Math.round(v / 100) * 100; }); $('#bd-sum', b).textContent = s ? `Zusammen ${fmtEur(s)} im Monat.` : ''; };
    b.oninput = sum; sum();
    $('#bd-save', b).onclick = async () => {
      const m = {}; $$('[data-bud]', b).forEach(i => { const v = parseMoney(i.value); if (v) m[i.dataset.bud] = Math.round(v / 100); });
      if (await put('config/budget', { m })) { closeSheet(); toast('Budget gespeichert'); }
    };
  });
}
