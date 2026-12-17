/* ---------- Daueraufträge: wiederkehrende Zahlungen und Einzahlungen ----------
   Ein Dauerauftrag ist ein Dokument money/da-… mit kind 'da'. An jedem Termin trägt der Planer
   einen normalen Eintrag ein: money/<Dauerauftrag>-JJJJMMTT mit Feld da = ID des Dauerauftrags.
   „last“ merkt sich den zuletzt eingetragenen Termin – gelöschte oder geänderte Buchungen kommen
   deshalb nicht wieder. Termine in der Zukunft trägt der Planer erst an ihrem Tag ein. */
const DA_EVERY = [['w1', 'wöchentlich'], ['w2', 'alle 2 Wochen'], ['m1', 'monatlich'], ['m2', 'alle 2 Monate'], ['m3', 'vierteljährlich'], ['m6', 'halbjährlich'], ['y1', 'jährlich']];
const daEvery = e => (DA_EVERY.some(x => x[0] === e) ? e : 'm1');
const daEveryLabel = e => DA_EVERY.find(x => x[0] === daEvery(e))[1];
const daRules = () => S.money.filter(x => x.kind === 'da');
const daTitle = r => r.title || (r.typ === 'pay' ? 'Einzahlung' : mcatLabel(r.cat));
const daMinStart = () => addMonths(today(), -12);
/* n-ter Termin (0 = erste Buchung), immer vom Start aus gerechnet: Der 31. wird im Februar zum 28., im März wieder zum 31. */
function daNth(r, n) {
  const e = daEvery(r.every); const k = parseInt(e.slice(1), 10) || 1;
  return e[0] === 'w' ? addDays(r.start, 7 * k * n) : addMonths(r.start, (e[0] === 'y' ? 12 : 1) * k * n);
}
const daDone = {};   /* gerade eingetragen, bevor der Speicher das neue „last“ zurückmeldet */
const daLast = r => { const a = String(r.last || ''); const b = (r.id && daDone[r.id]) || ''; return a > b ? a : b; };
/* fällige Termine nach dem letzten Eintrag bis einschließlich t0 */
function daDue(r, t0, max) {
  const out = []; if (!isDay(r.start)) return out;
  const last = daLast(r); max = max || 120;
  for (let n = 0; n < 6000; n++) {
    const d = daNth(r, n);
    if (d > t0 || (r.end && d > r.end)) break;
    if (d > last) { out.push(d); if (out.length >= max) break; }
  }
  return out;
}
/* nächster Termin, der noch nicht eingetragen ist (frühestens t0) */
function daNext(r, t0) {
  if (!isDay(r.start)) return null;
  t0 = t0 || today(); const last = daLast(r);
  for (let n = 0; n < 6000; n++) {
    const d = daNth(r, n);
    if (r.end && d > r.end) return null;
    if (d >= t0 && d > last) return d;
  }
  return null;
}
function daState(r, t0) {
  if (r.pause) return { k: 'pause', text: 'pausiert' };
  const nx = daNext(r, t0);
  return nx ? { k: 'on', next: nx, text: nx === (t0 || today()) ? 'heute fällig' : `nächste ${fmtShort(nx)}` } : { k: 'end', text: 'beendet' };
}
function daWho(r) {
  if (r.typ === 'pay') { const f = r.from === 'isabell' ? 'isabell' : 'niklas'; return `${memberName(f)} an ${memberName(otherId(f))}`; }
  const p = r.payer === 'isabell' ? 'isabell' : 'niklas'; const m = (r.split && r.split.m) || 'half';
  return `${memberName(p)} zahlt · ${splitText({ amt: r.amt, payer: p, split: { m, o: owedOf(m, r.amt, r.split && r.split.o) } })}`;
}
/* der Eintrag, der an Termin d entsteht */
function daEntry(r, d) {
  const base = { amt: r.amt, day: d, note: r.note || '', da: r.id, by: r.by || meId(), at: nowIso() };
  if (r.typ === 'pay') { const from = r.from === 'isabell' ? 'isabell' : 'niklas'; return Object.assign(base, { kind: 'pay', from, to: otherId(from), title: r.title || '' }); }
  const m = (r.split && r.split.m) || 'half';
  return Object.assign(base, { kind: 'exp', title: r.title || '', cat: r.cat || 'sonst', payer: r.payer === 'isabell' ? 'isabell' : 'niklas', split: { m, o: owedOf(m, r.amt, r.split && r.split.o) }, rc: null, rcs: null, items: [], ocr: null, chk: false });
}

/* ---------- fällige Termine eintragen (läuft bei jedem Öffnen und jede Minute mit) ---------- */
let daBusy = false, daWait = 0;
async function runStanding() {
  if (daBusy || S.readOnly || !S.db || !S.loaded.has('money') || Date.now() < daWait) return;
  const t0 = today();
  const jobs = daRules().filter(r => !r.pause && r.amt > 0).map(r => [r, daDue(r, t0)]).filter(j => j[1].length);
  if (!jobs.length) return;
  daBusy = true; let n = 0, one = null, failed = false;
  try {
    for (const [r, due] of jobs) {
      let done = '';
      for (const d of due) {
        if (!(await put(`money/${r.id}-${d.replace(/-/g, '')}`, daEntry(r, d)))) { failed = true; break; }
        done = d; n++; one = r;
      }
      if (done) { daDone[r.id] = done; if (S.money.some(x => x.id === r.id)) await patch('money/' + r.id, { last: done }); }
      if (failed) break;
    }
  } finally { daBusy = false; }
  if (failed) daWait = Date.now() + 5 * 60 * 1000;   /* offline? in fünf Minuten nochmal */
  if (n === 1) toast(`Dauerauftrag eingetragen: ${daTitle(one)} ${fmtEur(one.amt)}`);
  else if (n > 1) toast(`${n} Buchungen aus Daueraufträgen eingetragen`);
}

/* ---------- Ansicht ---------- */
function daCard() {
  const rules = daRules(); const t0 = today();
  if (!rules.length) return S.readOnly ? '' : `<button type="button" class="mrow darow needs-write" style="--c:var(--teal2)" data-act="danew"><span><b><span class="daic">${ICON.sync}</span>Daueraufträge</b><small>Miete, Abos oder feste Einzahlungen automatisch eintragen</small></span><span class="ma daplus">${ICON.plus}</span></button>`;
  const on = rules.map(r => ({ r, s: daState(r, t0) })).filter(o => o.s.k === 'on').sort((a, b) => a.s.next.localeCompare(b.s.next));
  const sub = on.length ? `${on.length} aktiv · als Nächstes ${daTitle(on[0].r)} ${on[0].s.next === t0 ? 'heute' : 'am ' + fmtShort(on[0].s.next)}` : `${rules.length} pausiert oder beendet`;
  return `<button type="button" class="mrow darow" style="--c:var(--teal2)" data-act="dalist"><span><b><span class="daic">${ICON.sync}</span>Daueraufträge</b><small>${esc(sub)}</small></span><span class="ma daarr">${ICON.right}</span></button>`;
}
function daRow(r, t0) {
  const s = daState(r, t0); const pay = r.typ === 'pay';
  const sub = [pay ? 'Einzahlung · ' + daWho(r) : daWho(r), daEveryLabel(r.every), s.text].join(' · ');
  return `<button type="button" class="mrow${pay ? ' pay' : ''}${s.k === 'on' ? '' : ' daoff'}" style="--c:${pay ? 'var(--teal2)' : MCATCOL[r.cat] || MCATCOL.sonst}" data-act="openda" data-id="${esc(r.id)}"><span><b>${esc(daTitle(r))}</b><small>${esc(sub)}</small></span><span class="ma">${fmtEur(r.amt)}</span></button>`;
}
/* Hinweis in Einträgen, die aus einem Dauerauftrag stammen */
function daNote(x) {
  if (!x || !x.da) return '';
  const r = S.money.find(m => m.id === x.da && m.kind === 'da');
  return `<div class="danote">${ICON.sync}<p>${r ? `Aus dem Dauerauftrag „${esc(daTitle(r))}“. Änderungen hier gelten nur für diesen Eintrag.` : 'Aus einem Dauerauftrag, den es nicht mehr gibt.'}${r ? ` <button type="button" class="linkbtn" data-act="openda" data-id="${esc(r.id)}">Dauerauftrag ansehen</button>` : ''}</p></div>`;
}

/* ---------- Blätter ---------- */
function daListSheet() {
  const render = () => {
    const t0 = today(); const all = daRules().map(r => ({ r, s: daState(r, t0) }));
    const on = all.filter(o => o.s.k === 'on').sort((a, b) => a.s.next.localeCompare(b.s.next) || byTitle(a.r, b.r));
    const off = all.filter(o => o.s.k !== 'on').sort((a, b) => byTitle(a.r, b.r));
    let h = '<p class="hint" style="margin-top:0">Der Planer trägt sie an jedem Termin von selbst unter Finanzen ein – wie ein Dauerauftrag bei der Bank. Einzahlungen verrechnet er mit dem, was ihr euch schuldet.</p>';
    if (on.length) h += `<div class="list">${on.map(o => daRow(o.r, t0)).join('')}</div>`;
    if (off.length) h += `<div class="sec"><h3>Pausiert &amp; beendet</h3><span class="cnt">${off.length}</span></div><div class="list">${off.map(o => daRow(o.r, t0)).join('')}</div>`;
    if (!all.length) h += '<p class="hint">Noch keine Daueraufträge.</p>';
    return h + `<div class="actions needs-write"><button type="button" class="btn" data-act="danew">${ICON.plus} Neuer Dauerauftrag</button></div>`;
  };
  openSheet('Daueraufträge', `<div id="dal">${render()}</div>`);
  S.sheet.refresh = () => { const el = $('#dal'); if (!el) return; const h = render(); if (el.innerHTML !== h) el.innerHTML = h; };
}
function daSheet(id) {
  const x = id ? S.money.find(m => m.id === id && m.kind === 'da') : null;
  if (id && !x) { toast('Diesen Dauerauftrag gibt es nicht mehr.'); return; }
  const me = meId(); const t0 = today();
  const f = x ? plain(stripId(x)) : { typ: 'exp', amt: null, title: '', cat: null, payer: me, split: { m: 'half', o: 0 }, from: me, every: 'm1', start: t0, end: '', note: '', pause: false };
  const pick = (v, d) => (v === 'niklas' || v === 'isabell' ? v : d);
  const st = { typ: f.typ === 'pay' ? 'pay' : 'exp', payer: pick(f.payer, me), from: pick(f.from, me), m: (f.split && f.split.m) || 'half', cat: f.cat || detectMCat(f.title), catTouched: !!(x && x.cat) };
  const splitOpts = p => [['half', 'Halbe-halbe'], ['other', `Ganz für ${memberName(otherId(p))}`], ['none', 'Nicht teilen'], ['custom', 'Anders']];
  const html = `${x ? '' : '<p class="hint" style="margin-top:0">Etwas, das regelmäßig bezahlt oder überwiesen wird. Der Planer trägt es an jedem Termin von selbst ein.</p>'}
<div class="seg segwide" data-seg="typ" id="da-typ">${[['exp', 'Zahlung'], ['pay', 'Einzahlung']].map(o => segBtn(o, st.typ)).join('')}</div>
<p class="hint" id="da-th"></p>
<label class="field"><span>Betrag</span><span class="money"><input id="da-amt" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${esc(fmtAmt(f.amt))}" ${x ? '' : 'autofocus'}><span aria-hidden="true">€</span></span></label>
<label class="field"><span>Wofür?</span><input id="da-title" value="${esc(f.title || '')}"></label>
<div id="da-exp">
<div class="field"><span>Wer zahlt?</span><div class="seg" data-seg="payer">${[['niklas', memberName('niklas')], ['isabell', memberName('isabell')]].map(o => segBtn(o, st.payer)).join('')}</div></div>
<div class="field"><span>Aufteilen</span><div class="seg" data-seg="m" id="da-split"></div><div id="da-cus"></div><p class="hint" id="da-sh"></p></div>
<div class="field"><span>Bereich</span><div class="seg catseg" data-seg="cat" id="da-cat">${MCATS.map(c => `<button type="button" data-v="${c[0]}" aria-pressed="${st.cat === c[0]}" style="--c:${c[2]}"><i></i>${esc(mcatLabel(c[0]))}</button>`).join('')}</div></div>
</div>
<div id="da-pay">
<div class="field"><span>Wer überweist?</span><div class="seg" data-seg="from">${['niklas', 'isabell'].map(k => segBtn([k, `${memberName(k)} an ${memberName(otherId(k))}`], st.from)).join('')}</div><p class="hint" id="da-ph"></p></div>
</div>
<div class="row2"><label class="field"><span>Wie oft?</span><select id="da-every">${DA_EVERY.map(e => `<option value="${e[0]}" ${daEvery(f.every) === e[0] ? 'selected' : ''}>${e[1]}</option>`).join('')}</select></label>
<label class="field"><span>Erste Buchung</span><input type="date" id="da-start" value="${esc(f.start || t0)}" min="${daMinStart()}"></label></div>
<label class="field"><span>Endet am <small class="opt">optional</small></span><input type="date" id="da-end" value="${esc(f.end || '')}"></label>
<label class="field"><span>Notiz</span><input id="da-note" value="${esc(f.note || '')}" placeholder="optional"></label>
${x ? `<label class="check"><input type="checkbox" id="da-pause"${f.pause ? ' checked' : ''}><span><b>Pausieren</b><small>Solange er pausiert, trägt der Planer nichts ein. Danach geht es mit dem nächsten Termin weiter.</small></span></label>` : ''}
<div class="daprev" id="da-prev" aria-live="polite"></div>
<div class="actions needs-write"><button type="button" class="btn" id="da-save">${x ? 'Speichern' : 'Dauerauftrag anlegen'}</button>${x ? '<button type="button" class="btn danger" id="da-del">Löschen</button>' : ''}</div>`;
  openSheet(x ? 'Dauerauftrag' : 'Neuer Dauerauftrag', html, b => {
    const amtOf = () => parseMoney($('#da-amt', b).value);
    const oOf = () => { const i = $('#da-o', b); return parseMoney(i && i.value); };
    const draft = () => ({ id: x ? x.id : '', last: x ? x.last : '', every: $('#da-every', b).value, start: $('#da-start', b).value, end: $('#da-end', b).value });
    const prev = () => {
      const el = $('#da-prev', b); const r = draft(); const p = $('#da-pause', b);
      if (!isDay(r.start)) { el.innerHTML = ''; return; }
      if (p && p.checked) { el.innerHTML = '<p>Pausiert – es wird nichts eingetragen.</p>'; return; }
      const due = daDue(r, t0, 500); const nx = daNext(Object.assign({}, r, { last: due.length ? due[due.length - 1] : daLast(r) }), addDays(t0, 1));
      const lines = [];
      if (due.length === 1 && due[0] === t0) lines.push('Wird heute zum ersten Mal eingetragen.');
      else if (due.length === 1) lines.push(`Wird gleich für ${fmtShort(due[0])} nachgetragen.`);
      else if (due.length) lines.push(`Wird gleich ${due.length}× nachgetragen: ${fmtShort(due[0])} bis ${fmtShort(due[due.length - 1])}`);
      const yr = d => (d.slice(0, 4) === t0.slice(0, 4) ? '' : ' ' + d.slice(0, 4));
      lines.push(nx ? `${due.length ? 'Danach' : x && x.last ? 'Nächste Buchung' : 'Erste Buchung'}: ${fmtShort(nx)}${yr(nx)}` : due.length ? 'Danach keine weitere Buchung.' : 'Bis zum Ende gibt es keinen Termin.');
      if (x && x.last) lines.push(`Zuletzt eingetragen: ${fmtShort(x.last)}${yr(x.last)} – schon eingetragene Buchungen bleiben, wie sie sind.`);
      el.innerHTML = lines.map(t => `<p>${esc(t)}</p>`).join('');
    };
    const hint = () => {
      const amt = amtOf();
      $('#da-th', b).textContent = st.typ === 'pay' ? 'Jemand überweist dem anderen regelmäßig Geld, z. B. Haushaltsgeld oder den Anteil an der Miete.' : 'Jemand bezahlt regelmäßig etwas für euch, z. B. Miete, Strom oder Netflix.';
      $('#da-title', b).placeholder = st.typ === 'pay' ? 'z. B. Haushaltsgeld, Mietanteil' : 'z. B. Miete, Netflix';
      $('#da-exp', b).hidden = st.typ !== 'exp'; $('#da-pay', b).hidden = st.typ !== 'pay';
      const ow = owedOf(st.m, amt, st.m === 'custom' ? oOf() : 0);
      $('#da-sh', b).textContent = amt == null ? '' : st.m === 'none' ? 'Zählt nur fürs Budget – niemand schuldet etwas.' : `Jedes Mal übernimmt ${memberName(otherId(st.payer))} ${fmtEur(ow)}, ${memberName(st.payer)} ${fmtEur(amt - ow)}.`;
      const er = st.from === 'niklas' ? ['er', 'ihm'] : ['sie', 'ihr'];
      $('#da-ph', b).textContent = `Das verringert, was ${memberName(st.from)} ${memberName(otherId(st.from))} schuldet. Zahlt ${er[0]} mehr, schuldet ${memberName(otherId(st.from))} ${er[1]} den Rest.`;
    };
    const drawSplit = () => {
      $('#da-split', b).innerHTML = splitOpts(st.payer).map(o => segBtn(o, st.m)).join('');
      const box = $('#da-cus', b);
      if (st.m === 'custom') {
        if (!$('#da-o', b)) box.innerHTML = `<label class="field" style="margin:10px 0 0"><span>Anteil von <span id="da-on"></span></span><span class="money"><input id="da-o" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${f.split && f.split.m === 'custom' ? esc(fmtAmt(f.split.o)) : ''}"><span aria-hidden="true">€</span></span></label>`;
        $('#da-on', b).textContent = memberName(otherId(st.payer));
      } else box.innerHTML = '';
      hint();
    };
    const setCat = k => { st.cat = k; $$('#da-cat button', b).forEach(y => y.setAttribute('aria-pressed', String(y.dataset.v === k))); };
    wireSeg(b, (name, v) => {
      if (name === 'typ') { st.typ = v; hint(); }
      else if (name === 'payer') { st.payer = v; drawSplit(); }
      else if (name === 'm') { st.m = v; drawSplit(); }
      else if (name === 'from') { st.from = v; hint(); }
      else if (name === 'cat') { st.cat = v; st.catTouched = true; }
    });
    drawSplit(); prev();
    b.oninput = ev => {
      if (ev.target.id === 'da-title' && !st.catTouched) setCat(detectMCat(ev.target.value));
      if (ev.target.id === 'da-amt' || ev.target.id === 'da-o') { ev.target.classList.remove('bad'); hint(); }
      if (['da-start', 'da-end'].includes(ev.target.id)) { ev.target.classList.remove('bad'); prev(); }
    };
    b.onchange = ev => { if (['da-every', 'da-start', 'da-end', 'da-pause'].includes(ev.target.id)) prev(); };
    $('#da-save', b).onclick = async () => {
      const amtIn = $('#da-amt', b); const amt = amtOf();
      if (!amt || amt <= 0) { amtIn.classList.add('bad'); amtIn.focus(); toast('Wie viel ist es jedes Mal?'); return; }
      const sIn = $('#da-start', b); const start = sIn.value;
      if (!isDay(start)) { sIn.classList.add('bad'); toast('Wann ist die erste Buchung?'); return; }
      if (start < daMinStart() && (!x || start !== x.start)) { sIn.classList.add('bad'); toast('Die erste Buchung darf höchstens ein Jahr zurückliegen.'); return; }
      const eIn = $('#da-end', b); const end = eIn.value || '';
      if (end && end < start) { eIn.classList.add('bad'); toast('Das Ende liegt vor der ersten Buchung.'); return; }
      const oVal = st.typ === 'exp' && st.m === 'custom' ? oOf() : 0;
      if (st.typ === 'exp' && st.m === 'custom' && (oVal == null || oVal > amt)) { const oIn = $('#da-o', b); if (oIn) { oIn.classList.add('bad'); oIn.focus(); } toast(oVal == null ? 'Wie viel übernimmt die andere Person?' : 'Der Anteil ist größer als der Betrag.'); return; }
      const pIn = $('#da-pause', b); const pause = !!(pIn && pIn.checked);
      const doc = Object.assign(x ? stripId(x) : { kind: 'da', last: '', by: meId(), at: nowIso() }, { kind: 'da', typ: st.typ, amt, title: $('#da-title', b).value.trim(), every: daEvery($('#da-every', b).value), start, end, note: $('#da-note', b).value.trim(), pause, edBy: meId(), edAt: nowIso() });
      if (st.typ === 'pay') Object.assign(doc, { from: st.from, to: otherId(st.from), payer: null, split: null, cat: null });
      else Object.assign(doc, { payer: st.payer, split: { m: st.m, o: st.m === 'custom' ? oVal : 0 }, cat: st.cat || 'sonst', from: null, to: null });
      /* wieder aufgenommen: Termine während der Pause werden nicht nachgetragen */
      if (x && x.pause && !pause) { const skip = daDue(Object.assign({}, doc, { id: x.id }), addDays(t0, -1), 6000); if (skip.length) { doc.last = skip[skip.length - 1]; daDone[x.id] = doc.last; } }
      const key = id || 'da-' + nid();
      if (!(await put('money/' + key, doc))) return;
      toast(x ? 'Dauerauftrag gespeichert' : `Dauerauftrag „${daTitle(doc)}“ angelegt`);
      daListSheet();
    };
    if (x) $('#da-del', b).onclick = async () => {
      const old = stripId(x); if (!(await del('money/' + id))) return;
      if (daRules().some(r => r.id !== id)) daListSheet(); else closeSheet();
      toast('Dauerauftrag gelöscht – die bisherigen Buchungen bleiben', () => { put('money/' + id, old); });
    };
  });
}
