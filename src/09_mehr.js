/* ---------- Mehr: Übersicht ---------- */
const backRow = () => `<div class="backrow"><button type="button" class="chipbtn" data-act="tab" data-t="mehr">${ICON.left} Mehr</button></div>`;
function renderMehr() {
  $('#qa-pin').hidden = S.sub !== 'pinnwand';
  $('#qa-stock').hidden = S.sub !== 'vorrat';
  if (S.sub === 'geld') renderGeld();
  else if (S.sub === 'vorrat') renderVorrat();
  else if (S.sub === 'vertraege') renderVertraege();
  else if (S.sub === 'pinnwand') renderPinnwand();
  else if (S.sub === 'listen') renderListen();
  else renderHub();
}
function mehrSub() {
  if (S.sub === 'geld') { if (!S.loaded.has('money')) return 'Einen Moment …'; const bv = balanceView(); return bv.zero ? 'Ihr seid quitt' : `${bv.line} ${fmtEur(bv.amt)}`; }
  if (S.sub === 'vertraege') { const fx = fixMonthly(); return fx.sum ? `Fixkosten ${fmtEur(fx.sum)} im Monat` : 'Kündigungsfristen im Blick'; }
  if (S.sub === 'pinnwand') { const n = S.pins.length; return n ? `${n} ${n === 1 ? 'Zettel' : 'Zettel'} an der Wand` : 'Platz für Zettel an euch beide'; }
  if (S.sub === 'vorrat') return vorratSub();
  if (S.sub === 'listen') { const n = S.lists.length; return n ? `${n} ${n === 1 ? 'Liste' : 'Listen'}` : 'Abhaken und wiederverwenden'; }
  return fmtLong(today());
}
function renderHub() {
  $('#mehr-top').innerHTML = '';
  const bv = balanceView(); const dd = dueDeadlines(); const up = unreadPins();
  const cons = S.contracts.filter(c => c.kind !== 'frist' && !['ended'].includes(conInfo(c).state));
  const nx = deadlineList()[0];
  const ls = S.lists.slice().sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')));
  const lsub = () => { if (!ls.length) return 'Packliste, Großputz und mehr'; const open = ls.map(l => { const it = listItems(l); return { l, d: it.filter(x => x.k).length, n: it.length }; }).find(o => o.n && o.d < o.n); return open ? `${open.l.title}: ${open.d} von ${open.n}` : `${ls.length} ${ls.length === 1 ? 'Liste' : 'Listen'}`; };
  const tile = (t, ic, col, title, sub, badge) => `<button type="button" class="hubtile" data-act="tab" data-t="${t}" style="--c:${col}"><span class="hi">${ICON[ic]}</span><b>${title}</b><small>${esc(sub)}</small>${badge ? `<span class="tbadge">${badge > 9 ? '9+' : badge}</span>` : ''}</button>`;
  let h = '<div class="hub">'
    + tile('vorrat', 'jar', '#B07A3A', 'Vorrat', !S.loaded.has('stock') ? '…' : S.stock.length ? `${S.stock.length} ${S.stock.length === 1 ? 'Sache' : 'Sachen'}${S.stock.some(stockLow) ? ` · ${S.stock.filter(stockLow).length} knapp` : ''}` : 'Was ihr zu Hause habt', 0)
    + tile('vertraege', 'doc', '#7A5CB8', 'Verträge &amp; Fristen', dd.length ? `${dd[0].name || dd[0].title}: ${fmtShort(dd[0].date)}` : nx ? `Nächste Frist: ${fmtShort(nx.date)}` : cons.length ? `${cons.length} ${cons.length === 1 ? 'Vertrag' : 'Verträge'}` : 'Kündigungsfristen im Blick', dd.length)
    + tile('pinnwand', 'pin', 'var(--orange)', 'Pinnwand', up.length ? `${up.length} ${up.length === 1 ? 'neuer Zettel' : 'neue Zettel'}` : S.pins.length ? `${S.pins.length} Zettel` : 'Zettel für euch beide', up.length)
    + tile('listen', 'list', '#4E8F4A', 'Checklisten', lsub(), 0)
    + '</div>';
  h += `<div class="card empty2 hubcat">${catSit('hub', { mood: 'happy', acc: S.album && S.album.wear })}<p>Neues auf der Pinnwand und fällige Fristen zeigt ${esc(catName())} euch mit dem orangen Punkt unten an.</p></div>`;
  $('#mehr-dyn').innerHTML = h;
}

/* ---------- Verträge & Fristen ---------- */
const VCATS = [['wohnen', 'Wohnen & Nebenkosten', '#7A5440'], ['energie', 'Strom & Gas', '#C99419'], ['netz', 'Internet & Handy', '#3E8FB0'], ['vers', 'Versicherungen', '#2C8A8F'], ['abo', 'Streaming & Abos', '#8E5BB5'], ['mobil', 'Auto & Mobilität', '#4F6D8F'], ['fit', 'Fitness & Freizeit', '#5E9B4F'], ['sonst', 'Sonstiges', '#8B9995']];
const EVERY = [[1, 'monatlich', 'im Monat'], [3, 'vierteljährlich', 'im Quartal'], [6, 'halbjährlich', 'im Halbjahr'], [12, 'jährlich', 'im Jahr']];
const everyOf = n => EVERY.find(e => e[0] === +n) || EVERY[0];
const noticeText = c => { const n = Math.max(0, parseInt(c.nn, 10) || 0); return c.nu === 'w' ? `${n} ${n === 1 ? 'Woche' : 'Wochen'}` : `${n} ${n === 1 ? 'Monat' : 'Monate'}`; };
const fmtDate = s => { const d = parseD(s); return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`; };
function conInfo(c, t0) {
  t0 = t0 || today();
  if (c.cancelled) return { state: c.end && c.end < t0 ? 'ended' : 'cancelled', end: c.end || null };
  if (!c.end) return { state: 'open' };
  if (c.renew === 'none') return { state: c.end < t0 ? 'ended' : 'ends', end: c.end };
  const n = Math.max(0, parseInt(c.nn, 10) || 0); const wk = c.nu === 'w'; const step = c.renew === 'm' ? 1 : 12;
  const dlOf = e => (wk ? addDays(e, -7 * n) : addMonths(e, -n));
  let k = 0; while (dlOf(addMonths(c.end, k * step)) < t0 && k < 600) k++;
  const end = addMonths(c.end, k * step);
  if (c.renew === 'm' && k > 0) return { state: 'monthly', end, dl: dlOf(end) };
  return { state: 'term', end, dl: dlOf(end) };
}
function fixMonthly() {
  const by = { niklas: 0, isabell: 0, both: 0 }; let sum = 0;
  for (const c of S.contracts) {
    if (c.kind === 'frist' || !c.cost || conInfo(c).state === 'ended') continue;
    const m = Math.round(c.cost / (everyOf(c.every)[0] || 1)); sum += m;
    const w = c.who === 'niklas' || c.who === 'isabell' ? c.who : 'both'; by[w] += m;
  }
  return { sum, by };
}
function deadlineList(t0) {
  t0 = t0 || today(); const out = [];
  for (const c of S.contracts) {
    if (c.kind === 'frist') { if (c.done || !c.date) continue; out.push({ kind: 'frist', id: c.id, title: c.title, date: c.date, rem: +c.rem || 14, src: 'Frist' + (c.rep === 'y' ? ' · jährlich' : '') }); continue; }
    const inf = conInfo(c, t0);
    if (inf.state !== 'term' || !inf.dl) continue;
    out.push({ kind: 'con', id: c.id, title: `${c.title} kündigen?`, name: c.title, date: inf.dl, end: inf.end, rem: +c.rem || 30, keep: c.keep === inf.end, renew: c.renew, src: 'Kündigungsfrist' });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}
function dueDeadlines(t0) { t0 = t0 || today(); return deadlineList(t0).filter(d => !d.keep && diffDays(t0, d.date) <= d.rem); }
function dlRow(d) {
  const n = diffDays(today(), d.date);
  const left = n < 0 ? `seit ${-n} ${n === -1 ? 'Tag' : 'Tagen'} fällig` : n === 0 ? 'heute' : n === 1 ? 'morgen' : `noch ${n} Tage`;
  const sub = d.kind === 'con' ? `Kündigen bis ${fmtShort(d.date)}, sonst ${d.renew === 'm' ? 'läuft er monatlich weiter' : 'verlängert er sich um ein Jahr'}` : `${d.src} · bis ${fmtShort(d.date)}`;
  const dd = parseD(d.date);
  const col = n < 0 ? 'var(--danger)' : n <= 7 ? 'var(--orange)' : '#7A5CB8';
  return `<button type="button" class="frow" data-act="opencon" data-id="${esc(d.id)}" style="--c:${col}"><span class="fdate"><b>${dd.getDate()}.</b><small>${MONS[dd.getMonth()]}</small></span><span class="fm"><b>${esc(d.title)}</b><small>${esc(sub)}</small></span><span class="fleft">${esc(left)}</span></button>`;
}
function conRow(c) {
  const inf = conInfo(c); const vc = VCATS.find(v => v[0] === c.cat) || VCATS[VCATS.length - 1];
  const st = inf.state === 'term' ? `kündbar bis ${fmtShort(inf.dl)}` : inf.state === 'monthly' ? `monatlich kündbar, Frist ${noticeText(c)}` : inf.state === 'ends' ? `endet am ${fmtShort(inf.end)}` : inf.state === 'cancelled' ? `gekündigt${inf.end ? ' zum ' + fmtShort(inf.end) : ''}` : inf.state === 'ended' ? 'beendet' : 'Laufzeit fehlt';
  const who = c.who === 'niklas' || c.who === 'isabell' ? memberName(c.who) : 'Beide';
  return `<button type="button" class="mrow" style="--c:${vc[2]}" data-act="opencon" data-id="${esc(c.id)}"><span><b>${esc(c.title)}</b><small>${esc([who, c.prov, st].filter(Boolean).join(' · '))}</small></span><span class="ma">${c.cost ? fmtEur(c.cost) : ''}<small>${c.cost ? esc(everyOf(c.every)[2]) : ''}</small></span></button>`;
}
function renderVertraege() {
  $('#mehr-top').innerHTML = backRow();
  if (!S.loaded.has('contracts')) { $('#mehr-dyn').innerHTML = '<div class="empty">Lade eure Verträge …</div>'; return; }
  const t0 = today(); const fx = fixMonthly();
  const cons = S.contracts.filter(c => c.kind !== 'frist'); const fr = S.contracts.filter(c => c.kind === 'frist');
  let h = '';
  if (!cons.length && !fr.length) {
    h += `<div class="card empty2">${catSit('vt', { mood: 'open' })}<p>Tragt eure Verträge ein: Handy, Strom, Versicherungen, Streaming … ${esc(catName())} rechnet die Kündigungsfristen aus und erinnert euch rechtzeitig – auch im Google-Kalender „Zuhause“.</p></div>`;
    h += `<div class="actions needs-write"><button type="button" class="btn" data-act="newcon" data-k="vertrag">${ICON.plus} Vertrag</button><button type="button" class="btn alt" data-act="newcon" data-k="frist">${ICON.plus} Frist</button></div>`;
    $('#mehr-dyn').innerHTML = h; return;
  }
  if (fx.sum) {
    const parts = [['niklas', memberName('niklas')], ['isabell', memberName('isabell')], ['both', 'gemeinsam']].filter(p => fx.by[p[0]]).map(p => `${p[1]} ${fmtEur(fx.by[p[0]])}`);
    h += `<div class="card"><p class="hint" style="margin:0">Fixkosten aus euren Verträgen</p><p class="big">${fmtEur(fx.sum)} <span>im Monat</span></p><p class="hint" style="margin:4px 0 0">${fmtEur(fx.sum * 12)} im Jahr${parts.length > 1 ? ' · ' + esc(parts.join(' · ')) : ''}</p></div>`;
  }
  const soon = deadlineList(t0).filter(d => diffDays(t0, d.date) <= 120);
  if (soon.length) h += `<div class="sec"><h3>Als Nächstes</h3><span class="cnt">${soon.length}</span></div><div class="list">${soon.map(dlRow).join('')}</div>`;
  const active = cons.filter(c => conInfo(c, t0).state !== 'ended').sort(byTitle);
  if (active.length) h += `<div class="sec"><h3>Verträge</h3><span class="cnt">${active.length}</span></div><div class="list">${active.map(conRow).join('')}</div>`;
  const openF = fr.filter(f => !f.done && f.date).sort((a, b) => a.date.localeCompare(b.date));
  const later = openF.filter(f => !soon.some(d => d.id === f.id));
  if (later.length) h += `<div class="sec"><h3>Weitere Fristen</h3><span class="cnt">${later.length}</span></div><div class="list">${later.map(f => dlRow({ kind: 'frist', id: f.id, title: f.title, date: f.date, src: 'Frist' + (f.rep === 'y' ? ' · jährlich' : '') })).join('')}</div>`;
  const ended = cons.filter(c => conInfo(c, t0).state === 'ended').concat(fr.filter(f => f.done));
  if (ended.length) h += `<details class="oldbox"><summary>Beendet &amp; erledigt (${ended.length})</summary><div class="list">${ended.map(c => (c.kind === 'frist' ? `<button type="button" class="mrow" style="--c:var(--info)" data-act="opencon" data-id="${esc(c.id)}"><span><b>${esc(c.title)}</b><small>erledigt${c.doneAt ? ' am ' + esc(fmtShort(dstr(new Date(c.doneAt)))) : ''}</small></span><span></span></button>` : conRow(c))).join('')}</div></details>`;
  h += `<div class="actions needs-write"><button type="button" class="btn" data-act="newcon" data-k="vertrag">${ICON.plus} Vertrag</button><button type="button" class="btn alt" data-act="newcon" data-k="frist">${ICON.plus} Frist</button></div>`;
  $('#mehr-dyn').innerHTML = h;
}
function vertragForm(c) {
  const f = c || { title: '', prov: '', cat: 'sonst', cost: null, every: 1, who: 'both', end: '', nn: 1, nu: 'm', renew: 'm', rem: 30, num: '', note: '' };
  const inf = c ? conInfo(c) : null;
  const inWin = inf && inf.state === 'term' && diffDays(today(), inf.dl) <= (+c.rem || 30) && c.keep !== inf.end;
  return `<label class="field"><span>Name</span><input id="cf-title" value="${esc(f.title)}" placeholder="z. B. Handyvertrag, Fitnessstudio" ${c ? '' : 'autofocus'}></label>
<label class="field"><span>Anbieter</span><input id="cf-prov" value="${esc(f.prov || '')}" placeholder="optional"></label>
<div class="field"><span>Bereich</span><div class="seg catseg" data-seg="cat">${VCATS.map(v => `<button type="button" data-v="${v[0]}" aria-pressed="${(f.cat || 'sonst') === v[0]}" style="--c:${v[2]}"><i></i>${esc(v[1])}</button>`).join('')}</div></div>
<div class="row2"><label class="field"><span>Kosten</span><span class="money"><input id="cf-cost" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${f.cost ? esc(fmtAmt(f.cost)) : ''}"><span aria-hidden="true">€</span></span></label><label class="field"><span>Wie oft?</span><select id="cf-every">${EVERY.map(e => `<option value="${e[0]}" ${+f.every === e[0] ? 'selected' : ''}>${e[1]}</option>`).join('')}</select></label></div>
<div class="field"><span>Für wen?</span><div class="seg" data-seg="who">${[['both', 'Beide'], ['niklas', memberName('niklas')], ['isabell', memberName('isabell')]].map(o => segBtn(o, f.who || 'both')).join('')}</div></div>
<div class="setsec" style="margin-top:20px"><h3>Laufzeit &amp; Kündigung</h3><p class="hint">Steht im Vertrag. Damit erinnert euch der Planer rechtzeitig.</p></div>
<label class="field"><span>Aktuelle Laufzeit endet am</span><input type="date" id="cf-end" value="${esc(f.end || '')}"></label>
<div class="row2"><label class="field"><span>Kündigungsfrist</span><input type="number" inputmode="numeric" min="0" max="24" id="cf-nn" value="${esc(f.nn == null ? 1 : f.nn)}"></label><label class="field"><span>&nbsp;</span><select id="cf-nu" aria-label="Einheit der Kündigungsfrist"><option value="m" ${f.nu !== 'w' ? 'selected' : ''}>Monate</option><option value="w" ${f.nu === 'w' ? 'selected' : ''}>Wochen</option></select></label></div>
<div class="field"><span>Danach</span><div class="seg" data-seg="renew">${[['m', 'Monatlich weiter'], ['y', 'Verlängert um 1 Jahr'], ['none', 'Endet von selbst']].map(o => segBtn(o, f.renew || 'm')).join('')}</div></div>
<div class="field"><span>Erinnern</span><div class="seg" data-seg="rem">${[['14', '2 Wochen vorher'], ['30', '1 Monat vorher'], ['60', '2 Monate vorher']].map(o => segBtn(o, String(f.rem || 30))).join('')}</div></div>
<div class="dlinfo" id="cf-info" aria-live="polite"></div>
<label class="field"><span>Vertrags- oder Kundennummer</span><input id="cf-num" value="${esc(f.num || '')}" placeholder="optional"></label>
<label class="field"><span>Notiz</span><input id="cf-note" value="${esc(f.note || '')}" placeholder="optional"></label>
<div class="actions needs-write"><button type="button" class="btn" id="cf-save">Speichern</button>${inWin ? '<button type="button" class="btn alt" id="cf-keep">Behalten</button>' : ''}${c ? (c.cancelled ? '<button type="button" class="btn alt" id="cf-uncancel">Doch nicht gekündigt</button>' : '<button type="button" class="btn alt" id="cf-cancel">Ist gekündigt</button>') : ''}${c ? '<button type="button" class="btn danger" id="cf-del">Löschen</button>' : ''}</div>`;
}
function fristForm(c) {
  const f = c || { title: '', date: '', rem: 14, rep: 'none', who: 'both', note: '' };
  return `<label class="field"><span>Was?</span><input id="ff-title" value="${esc(f.title)}" placeholder="z. B. Steuererklärung, TÜV, Ausweis verlängern" ${c ? '' : 'autofocus'}></label>
<label class="field"><span>Bis wann?</span><input type="date" id="ff-date" value="${esc(f.date || '')}"></label>
<div class="field"><span>Erinnern</span><div class="seg" data-seg="rem">${[['7', '1 Woche vorher'], ['14', '2 Wochen vorher'], ['30', '1 Monat vorher']].map(o => segBtn(o, String(f.rem || 14))).join('')}</div></div>
<div class="field"><span>Wiederholen</span><div class="seg" data-seg="rep">${[['none', 'Einmalig'], ['y', 'Jedes Jahr']].map(o => segBtn(o, f.rep || 'none')).join('')}</div></div>
<div class="field"><span>Wer kümmert sich?</span><div class="seg" data-seg="who">${[['both', 'Beide'], ['niklas', memberName('niklas')], ['isabell', memberName('isabell')]].map(o => segBtn(o, f.who || 'both')).join('')}</div></div>
<label class="field"><span>Notiz</span><input id="ff-note" value="${esc(f.note || '')}" placeholder="optional"></label>
<div class="actions needs-write"><button type="button" class="btn" id="ff-save">Speichern</button>${c && !c.done ? '<button type="button" class="btn alt" id="ff-done">Erledigt</button>' : ''}${c && c.done ? '<button type="button" class="btn alt" id="ff-reopen">Wieder öffnen</button>' : ''}${c ? '<button type="button" class="btn danger" id="ff-del">Löschen</button>' : ''}</div>`;
}
function conSheet(id, kind0) {
  const c = id ? S.contracts.find(x => x.id === id) : null;
  if (id && !c) { toast('Diesen Eintrag gibt es nicht mehr.'); return; }
  let kind = c ? (c.kind === 'frist' ? 'frist' : 'vertrag') : (kind0 === 'frist' ? 'frist' : 'vertrag');
  const title = () => (c ? (kind === 'frist' ? 'Frist' : 'Vertrag') : (kind === 'frist' ? 'Neue Frist' : 'Neuer Vertrag'));
  const head = c ? '' : `<div class="seg segwide" data-seg="kind" id="cf-kind">${segBtn(['vertrag', 'Vertrag'], kind)}${segBtn(['frist', 'Frist'], kind)}</div>`;
  openSheet(title(), `<div id="cf-head">${head}</div><div id="cf"></div>`, b => {
    const st = {};
    const after = async ok => { if (ok) { closeSheet(); syncSoon(); } return ok; };
    const delWithUndo = async () => {
      const old = stripId(c); if (!(await del('contracts/' + id))) return;
      if (old.g && old.g.id) outboxAdd(old.g);
      closeSheet(); syncSoon();
      toast(`„${old.title}“ gelöscht`, () => { old.g = null; put('contracts/' + id, old).then(syncSoon); });
    };
    function draw() {
      $('#sheet-title').textContent = title();
      const box = $('#cf', b); box.oninput = null; box.onchange = null;
      if (kind === 'frist') {
        const f = c || {}; Object.assign(st, { rem: String(f.rem || 14), rep: f.rep || 'none', who: f.who || 'both' });
        box.innerHTML = fristForm(c);
        wireSeg(box, (n, v) => { st[n] = v; });
        $('#ff-save', box).onclick = async () => {
          const ti = $('#ff-title', box), di = $('#ff-date', box); const t = ti.value.trim(), d = di.value;
          if (!t) { ti.classList.add('bad'); ti.focus(); return; }
          if (!d) { di.classList.add('bad'); di.focus(); toast('Bis wann?'); return; }
          const doc = Object.assign(c ? stripId(c) : { kind: 'frist', by: meId(), at: nowIso(), done: false }, { kind: 'frist', title: t, date: d, rem: +st.rem || 14, rep: st.rep, who: st.who, note: $('#ff-note', box).value.trim(), edAt: nowIso() });
          if (await after(await put('contracts/' + (id || nid()), doc))) toast(c ? 'Gespeichert' : `Frist „${t}“ eingetragen`);
        };
        const dn = $('#ff-done', box); if (dn) dn.onclick = async () => {
          const upd = c.rep === 'y' ? { date: addMonths(c.date, 12) } : { done: true, doneAt: nowIso() };
          if (await after(await patch('contracts/' + id, upd))) { celebrate(meId(), c.rep === 'y' ? `Erledigt! Nächstes Mal am ${fmtShort(upd.date)}.` : 'Frist erledigt – stark!'); }
        };
        const ro = $('#ff-reopen', box); if (ro) ro.onclick = async () => { if (await after(await patch('contracts/' + id, { done: false, doneAt: null }))) toast('Wieder offen'); };
        const dl = $('#ff-del', box); if (dl) dl.onclick = delWithUndo;
        return;
      }
      const f = c || {}; Object.assign(st, { cat: f.cat || 'sonst', who: f.who || 'both', renew: f.renew || 'm', rem: String(f.rem || 30) });
      box.innerHTML = vertragForm(c);
      const info = () => {
        const tmp = { end: $('#cf-end', box).value || null, nn: $('#cf-nn', box).value, nu: $('#cf-nu', box).value, renew: st.renew };
        const inf = conInfo(tmp); const rem = +st.rem || 30; const el = $('#cf-info', box);
        if (inf.state === 'open') { el.textContent = 'Tragt das Laufzeitende ein, dann rechnet der Planer die Kündigungsfrist aus.'; return; }
        if (inf.state === 'ends' || inf.state === 'ended') { el.textContent = inf.state === 'ends' ? `Der Vertrag endet am ${fmtDate(inf.end)} – kündigen ist nicht nötig.` : 'Dieser Vertrag ist schon beendet.'; return; }
        if (inf.state === 'monthly') { el.textContent = `Die Mindestlaufzeit ist vorbei: monatlich kündbar mit ${noticeText(tmp)} Frist.`; return; }
        el.innerHTML = `Kündigen bis <b>${esc(WDS[dow(inf.dl)])}, ${esc(fmtDate(inf.dl))}</b>. Sonst ${st.renew === 'm' ? 'läuft er ab dem ' + esc(fmtDate(inf.end)) + ' monatlich weiter' : 'verlängert er sich bis ' + esc(fmtDate(addMonths(inf.end, 12)))}.<br><small>Erinnerung ab ${esc(fmtShort(addDays(inf.dl, -rem)))}${S.owner || (cfg().gcal || {}).home ? ', auch im Kalender „Zuhause“' : ''}.</small>`;
      };
      wireSeg(box, (n, v) => { st[n] = v; info(); });
      box.oninput = ev => { if (['cf-end', 'cf-nn'].includes(ev.target.id)) info(); };
      box.onchange = ev => { if (ev.target.id === 'cf-nu' || ev.target.id === 'cf-end') info(); };
      info();
      $('#cf-save', box).onclick = async () => {
        const ti = $('#cf-title', box); const t = ti.value.trim(); if (!t) { ti.classList.add('bad'); ti.focus(); return; }
        const costIn = $('#cf-cost', box); const cost = costIn.value.trim() ? parseMoney(costIn.value) : null;
        if (costIn.value.trim() && cost == null) { costIn.classList.add('bad'); costIn.focus(); return; }
        const doc = Object.assign(c ? stripId(c) : { kind: 'vertrag', by: meId(), at: nowIso(), cancelled: false }, {
          kind: 'vertrag', title: t, prov: $('#cf-prov', box).value.trim(), cat: st.cat, cost, every: +$('#cf-every', box).value || 1, who: st.who,
          end: $('#cf-end', box).value || null, nn: Math.max(0, Math.min(24, parseInt($('#cf-nn', box).value, 10) || 0)), nu: $('#cf-nu', box).value === 'w' ? 'w' : 'm',
          renew: st.renew, rem: +st.rem || 30, num: $('#cf-num', box).value.trim(), note: $('#cf-note', box).value.trim(), edAt: nowIso(),
        });
        if (await after(await put('contracts/' + (id || nid()), doc))) toast(c ? 'Gespeichert' : `„${t}“ eingetragen`);
      };
      const kp = $('#cf-keep', box); if (kp) kp.onclick = async () => { const inf = conInfo(c); if (await after(await patch('contracts/' + id, { keep: inf.end }))) toast('Alles klar – bis zur nächsten Frist.'); };
      const cn = $('#cf-cancel', box); if (cn) cn.onclick = async () => { if (await after(await patch('contracts/' + id, { cancelled: true, cancelledAt: nowIso() }))) celebrate(meId(), `Gekündigt – ${catName()} ist stolz auf euch!`); };
      const un = $('#cf-uncancel', box); if (un) un.onclick = async () => { if (await after(await patch('contracts/' + id, { cancelled: false, cancelledAt: null }))) toast('Läuft weiter'); };
      const dl = $('#cf-del', box); if (dl) dl.onclick = delWithUndo;
    }
    const kb = $('#cf-kind', b);
    if (kb) wireSeg($('#cf-head', b), (n, v) => { kind = v; draw(); });
    draw();
  });
}

/* ---------- Pinnwand ---------- */
const PINCOL = [['gelb', '#FFF0A6'], ['mint', '#D2F0E2'], ['pfirsich', '#FFDCC6'], ['himmel', '#D5E8F9'], ['rosa', '#FAD7E4']];
const pinCol = k => (PINCOL.find(p => p[0] === k) || PINCOL[0])[1];
function unreadPins() { const me = meId(); const seen = myPrefs().pinSeen || ''; return S.pins.filter(p => p.by && p.by !== me && String(p.at || '') > seen); }
function agoText(iso) {
  const t = new Date(iso); if (isNaN(t)) return '';
  const m = Math.round((Date.now() - t.getTime()) / 60000);
  if (m < 2) return 'gerade eben'; if (m < 60) return `vor ${m} Min.`;
  const d = dstr(t); const n = diffDays(d, today());
  if (n === 0) return `heute, ${timeOf(iso)}`; if (n === 1) return `gestern, ${timeOf(iso)}`;
  return fmtShort(d);
}
let pinSeenTimer = null;
function markPinsSeen() {
  if (S.pinPrev == null) S.pinPrev = myPrefs().pinSeen || '';
  if (!unreadPins().length || S.readOnly) return;
  clearTimeout(pinSeenTimer);
  pinSeenTimer = setTimeout(() => { if (S.sub === 'pinnwand' && unreadPins().length) saveMe({ pinSeen: nowIso() }); }, 1500);
}
function pinCard(p) {
  const me = meId(); const likes = p.likes || {}; const liked = !!likes[me]; const nl = Object.keys(likes).filter(k => likes[k]).length;
  const rot = ((parseInt(hash(String(p.id)), 36) % 5) - 2) * 0.7;
  const seen = S.pinPrev == null ? (myPrefs().pinSeen || '') : S.pinPrev;
  const isNew = p.by && p.by !== me && String(p.at || '') > seen;
  const other = otherId(me);
  const heartLbl = liked ? 'Herz zurücknehmen' : 'Herz geben';
  return `<div class="pin${isNew ? ' new' : ''}" style="--pc:${pinCol(p.color)};--rot:${rot.toFixed(2)}deg">${p.pinned ? '<span class="tack" aria-label="oben angepinnt"></span>' : ''}<button type="button" class="pin-main" data-act="editpin" data-id="${esc(p.id)}">${esc(p.text)}</button><div class="pin-f"><span class="pa"><b>${esc(memberName(p.by))}</b>${esc(agoText(p.at))}</span><button type="button" class="heart needs-write${liked ? ' on' : ''}" data-act="likepin" data-id="${esc(p.id)}" aria-pressed="${liked}" aria-label="${heartLbl}" title="${likes[other] ? esc(memberName(other)) + ' mag das' : ''}">${ICON.heart}${nl ? `<span>${nl}</span>` : ''}</button></div></div>`;
}
function renderPinnwand() {
  $('#mehr-top').innerHTML = backRow();
  if (!S.loaded.has('pins')) { $('#mehr-dyn').innerHTML = '<div class="empty">Lade die Pinnwand …</div>'; return; }
  markPinsSeen();
  const ps = S.pins.slice().sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || String(b.at || '').localeCompare(String(a.at || '')));
  $('#mehr-dyn').innerHTML = ps.length ? `<div class="pins">${ps.map(pinCard).join('')}</div>`
    : `<div class="card empty2">${catSit('pw', { mood: 'wink' })}<p>Hier ist Platz für Zettel an euch beide: das WLAN-Passwort für Gäste, eine Idee fürs Wochenende oder einfach ein lieber Gruß.</p></div>`;
}
async function addPin(text) {
  const doc = { text: String(text).slice(0, 2000), color: PINCOL[S.pins.length % PINCOL.length][0], pinned: false, by: meId(), at: nowIso(), likes: {} };
  if (await put('pins/' + nid(), doc)) toast('Zettel hängt an der Wand');
}
async function likePin(id) {
  if (S.readOnly) return;
  const p = S.pins.find(x => x.id === id); if (!p) return;
  const me = meId(); const on = !(p.likes && p.likes[me]);
  await patch('pins/' + id, { likes: { [me]: on } });
}
function pinSheet(id) {
  const p = S.pins.find(x => x.id === id); if (!p) return;
  const html = `<label class="field"><span>Zettel</span><textarea id="pz-text" style="min-height:150px">${esc(p.text)}</textarea></label>
<div class="field"><span>Farbe</span><div class="seg swatches" data-seg="color">${PINCOL.map(c => `<button type="button" data-v="${c[0]}" aria-pressed="${(p.color || 'gelb') === c[0]}" aria-label="${c[0]}" style="--pc:${c[1]}"></button>`).join('')}</div></div>
<label class="check"><input type="checkbox" id="pz-top" ${p.pinned ? 'checked' : ''}><span>Oben anpinnen<small>Angepinnte Zettel stehen immer zuerst.</small></span></label>
<p class="hint">Von ${esc(memberName(p.by))}, ${esc(agoText(p.at))}${p.edAt ? ' · geändert ' + esc(agoText(p.edAt)) : ''}</p>
<div class="actions needs-write"><button type="button" class="btn" id="pz-save">Speichern</button><button type="button" class="btn danger" id="pz-del">Abnehmen</button></div>`;
  openSheet('Zettel', html, b => {
    let color = p.color || 'gelb';
    wireSeg(b, (n, v) => { color = v; });
    $('#pz-save', b).onclick = async () => {
      const t = $('#pz-text', b).value.trim(); if (!t) { $('#pz-text', b).classList.add('bad'); return; }
      if (await put('pins/' + id, Object.assign(stripId(p), { text: t.slice(0, 2000), color, pinned: $('#pz-top', b).checked, edAt: nowIso() }))) closeSheet();
    };
    $('#pz-del', b).onclick = async () => { const old = stripId(p); if (await del('pins/' + id)) { closeSheet(); toast('Zettel abgenommen', () => put('pins/' + id, old)); } };
  });
}

/* ---------- Checklisten ---------- */
const TEMPLATES = [
  { k: 'urlaub', title: 'Urlaub packen', items: ['Personalausweis oder Reisepass', 'Krankenkassenkarte', 'Bankkarten & etwas Bargeld', 'Buchungsbestätigungen', 'Handy-Ladekabel & Powerbank', 'Kopfhörer', 'Medikamente', 'Zahnbürste & Zahnpasta', 'Duschgel & Shampoo', 'Deo', 'Sonnencreme', 'Unterwäsche & Socken', 'Schlafsachen', 'Badesachen', 'Jacke', 'Bequeme Schuhe'] },
  { k: 'abreise', title: 'Vor der Abreise', items: ['Betreuung für {cat} organisiert', 'Futter & Streu für {cat} bereitgestellt', 'Nummer vom Tierarzt hinterlegt', 'Mülltermine an die Nachbarn gegeben', 'Kühlschrank leer gegessen', 'Müll rausgebracht', 'Pflanzen gegossen', 'Fenster zu', 'Herd & Geräte aus', 'Heizung runtergedreht', 'Licht aus', 'Haustür abgeschlossen'] },
  { k: 'putz', title: 'Großputz', items: ['Fenster putzen', 'Gardinen waschen', 'Backofen reinigen', 'Kühlschrank auswischen', 'Schränke auswischen', 'Heizkörper abstauben', 'Lampen abstauben', 'Fußleisten wischen', 'Matratzen absaugen', 'Kratzbaum absaugen', 'Balkon fegen'] },
];
const listItems = l => Object.keys((l && l.items) || {}).map(k => Object.assign({ id: k }, l.items[k])).filter(x => x && x.t).sort((a, b) => (a.o || 0) - (b.o || 0) || String(a.id).localeCompare(String(b.id)));
function renderListen() {
  $('#mehr-top').innerHTML = backRow();
  if (!S.loaded.has('lists')) { $('#mehr-dyn').innerHTML = '<div class="empty">Lade eure Listen …</div>'; return; }
  const ls = S.lists.slice().sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')));
  let h = '';
  if (ls.length) {
    h += `<div class="list">${ls.map(l => { const it = listItems(l); const d = it.filter(x => x.k).length; return `<button type="button" class="lcard" data-act="openlist" data-id="${esc(l.id)}"><b>${esc(l.title)}</b><span class="lprog"><span style="width:${it.length ? (d / it.length * 100).toFixed(1) : 0}%"></span></span><small>${it.length ? (d === it.length ? 'Alles erledigt' : `${d} von ${it.length} erledigt`) : 'Noch leer'}</small></button>`; }).join('')}</div>`;
  } else {
    h += `<div class="card empty2">${catSit('cl', { mood: 'open' })}<p>Listen, die ihr immer wieder braucht: abhaken, nach dem Urlaub zurücksetzen, beim nächsten Mal wiederverwenden.</p></div>`;
  }
  h += `<div class="sec"><h3>${ls.length ? 'Neue Liste' : 'Startet mit einer Vorlage'}</h3></div><div class="tpls needs-write">${TEMPLATES.map(t => `<button type="button" class="tpl" data-act="newlist" data-k="${t.k}"><b>${esc(t.title)}</b><small>${t.items.length} Punkte</small></button>`).join('')}<button type="button" class="tpl" data-act="newlist" data-k=""><b>Eigene Liste</b><small>leer starten</small></button></div>`;
  $('#mehr-dyn').innerHTML = h;
}
async function createList(title, names) {
  const items = {}; names.forEach((t, i) => { items[nid() + i] = { t, k: false, o: i }; });
  const id = nid();
  const doc = { title, items, by: meId(), at: nowIso() };
  if (await put('lists/' + id, doc)) listSheet(id, Object.assign({ id }, doc));
}
function newListFrom(k) {
  if (S.readOnly) return;
  const t = TEMPLATES.find(x => x.k === k);
  if (t) { createList(t.title, t.items.map(s => s.replace(/\{cat\}/g, catName()))); return; }
  openSheet('Neue Liste', `<label class="field"><span>Name der Liste</span><input id="nl-title" placeholder="z. B. Umzug, Party, Winterreifen" autofocus></label><div class="actions"><button type="button" class="btn" id="nl-go">Anlegen</button></div>`, b => {
    const go = () => { const v = $('#nl-title', b).value.trim(); if (!v) { $('#nl-title', b).classList.add('bad'); return; } createList(v, []); };
    $('#nl-go', b).onclick = go;
    $('#nl-title', b).onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); go(); } };
  });
}
function listSheet(id, fresh) {
  const l0 = S.lists.find(x => x.id === id) || fresh; if (!l0) return;
  let edit = false, seen = false;
  const cur = () => { const l = S.lists.find(x => x.id === id); if (l) { seen = true; return l; } return seen ? null : (fresh || null); };
  const itemsHtml = () => {
    const l = cur(); if (!l) return '<div class="empty">Diese Liste wurde gelöscht.</div>';
    const it = listItems(l);
    if (!it.length) return '<div class="empty">Noch keine Punkte – schreib unten den ersten dazu.</div>';
    if (edit) return `<div class="list">${it.map((x, i) => `<div class="orderrow x4"><span>${esc(x.t)}</span><button type="button" data-mv="${esc(x.id)}" data-dir="-1" aria-label="${esc(x.t)} nach oben" ${i === 0 ? 'disabled' : ''}>${ICON.up}</button><button type="button" data-mv="${esc(x.id)}" data-dir="1" aria-label="${esc(x.t)} nach unten" ${i === it.length - 1 ? 'disabled' : ''}>${ICON.down}</button><button type="button" class="rm" data-rm="${esc(x.id)}" aria-label="${esc(x.t)} löschen">×</button></div>`).join('')}</div>`;
    const d = it.filter(x => x.k).length;
    return `<p class="hint" style="margin-top:0">${d === it.length ? 'Alles erledigt!' : `${d} von ${it.length} erledigt`}</p><div class="list">${it.map(x => `<label class="clrow${x.k ? ' on' : ''}"><input type="checkbox" class="needs-write" data-ci="${esc(x.id)}" ${x.k ? 'checked' : ''}><span>${esc(x.t)}</span></label>`).join('')}</div>`;
  };
  const toolsHtml = () => {
    const l = cur(); if (!l) return '';
    return edit
      ? `<label class="field"><span>Name der Liste</span><input id="cl-title" value="${esc(l.title)}"></label><div class="actions"><button type="button" class="btn" id="cl-fertig">Fertig</button><button type="button" class="btn danger" id="cl-del">Liste löschen</button></div>`
      : `<div class="actions"><button type="button" class="btn alt" id="cl-reset">Alle Haken entfernen</button><button type="button" class="btn ghost" id="cl-edit">Bearbeiten</button></div>`;
  };
  const html = `<div id="cl-items"></div><form class="quick" id="cl-add" autocomplete="off"><label class="sr" for="cl-in">Neuer Punkt</label><input id="cl-in" placeholder="Neuer Punkt …" enterkeyhint="done"><button class="iconbtn" type="submit" aria-label="Punkt hinzufügen">${ICON.plus}</button></form><div id="cl-tools" class="needs-write"></div>`;
  openSheet(l0.title, html, b => {
    const draw = () => { $('#cl-items', b).innerHTML = itemsHtml(); $('#cl-tools', b).innerHTML = toolsHtml(); };
    draw();
    $('#cl-add', b).onsubmit = async ev => {
      ev.preventDefault(); const i = $('#cl-in', b); const t = i.value.trim(); if (!t || S.readOnly) return;
      const l = cur(); if (!l) return; const it = listItems(l); const o = it.length ? Math.max(...it.map(x => x.o || 0)) + 1 : 0;
      i.value = '';
      await patch('lists/' + id, { items: { [nid()]: { t: t.slice(0, 200), k: false, o } } });
    };
    b.onchange = async ev => {
      const ci = ev.target.closest('[data-ci]'); if (!ci || S.readOnly) return;
      const k = ci.checked;
      await patch('lists/' + id, { items: { [ci.dataset.ci]: { k } } });
      const l = cur(); const it = listItems(l);
      if (k && it.length && it.every(x => x.k || x.id === ci.dataset.ci)) celebrate(meId(), `Alles abgehakt: ${l.title}!`);
    };
    b.onclick = async ev => {
      if (S.readOnly) return;
      const l = cur(); if (!l) return;
      if (ev.target.closest('#cl-edit')) { edit = true; draw(); return; }
      if (ev.target.closest('#cl-fertig')) {
        const v = ($('#cl-title', b).value || '').trim();
        if (v && v !== l.title) { await patch('lists/' + id, { title: v.slice(0, 80) }); $('#sheet-title').textContent = v; }
        edit = false; draw(); return;
      }
      if (ev.target.closest('#cl-reset')) {
        const it = listItems(l); if (!it.some(x => x.k)) { toast('Es ist nichts abgehakt.'); return; }
        const upd = {}; it.forEach(x => { if (x.k) upd[x.id] = { k: false }; });
        const back = {}; it.forEach(x => { if (x.k) back[x.id] = { k: true }; });
        if (await patch('lists/' + id, { items: upd })) toast('Alle Haken entfernt', () => patch('lists/' + id, { items: back }));
        return;
      }
      if (ev.target.closest('#cl-del')) {
        const old = stripId(l); if (await del('lists/' + id)) { closeSheet(); toast(`„${old.title}“ gelöscht`, () => put('lists/' + id, old)); }
        return;
      }
      const mv = ev.target.closest('[data-mv]');
      if (mv) {
        const it = listItems(l); const i = it.findIndex(x => x.id === mv.dataset.mv); const j = i + (+mv.dataset.dir);
        if (i < 0 || j < 0 || j >= it.length) return;
        const upd = {}; it.forEach((x, n) => { upd[x.id] = { o: n }; }); upd[it[i].id] = { o: j }; upd[it[j].id] = { o: i };
        await patch('lists/' + id, { items: upd }); return;
      }
      const rm = ev.target.closest('[data-rm]');
      if (rm) {
        const items = Object.assign({}, l.items || {}); delete items[rm.dataset.rm];
        await put('lists/' + id, Object.assign(stripId(l), { items }));
      }
    };
  });
  S.sheet.refresh = () => { const el = $('#cl-items'); if (el) el.innerHTML = itemsHtml(); };
}

/* ---------- Kacheln „Schnell hinzufügen“ ---------- */
function autoTiles(excludeOnList) {
  const onl = new Set(excludeOnList ? S.shop.filter(x => !x.k).map(x => normName(x.n)) : []);
  const rec = S.recent.filter(r => !onl.has(normName(r.n))).sort((a, b) => (b.cnt || 0) - (a.cnt || 0) || String(b.last || '').localeCompare(String(a.last || ''))).slice(0, 12).map(r => r.n);
  const fill = rec.length < 8 ? POPULAR.filter(n => !onl.has(normName(n)) && !rec.some(x => normName(x) === normName(n))).slice(0, 12 - rec.length) : [];
  return rec.concat(fill);
}
const customTiles = () => (S.quick && Array.isArray(S.quick.items) ? S.quick.items.filter(n => typeof n === 'string' && n.trim()) : null);
function quickSheet() {
  const cur = () => customTiles() || autoTiles(false);
  const save = items => put('config/quick', { items: items.slice(0, 40) });
  const listHtml = () => {
    const items = cur();
    return items.length ? `<div class="list">${items.map((n, i) => `<div class="orderrow x4"><span style="display:flex;gap:9px;align-items:center"><i class="dotc" style="--c:${CATCOL[detectCat(n)]}"></i>${esc(n)}</span><button type="button" data-qmv="${i}" data-dir="-1" aria-label="${esc(n)} nach vorne" ${i === 0 ? 'disabled' : ''}>${ICON.up}</button><button type="button" data-qmv="${i}" data-dir="1" aria-label="${esc(n)} nach hinten" ${i === items.length - 1 ? 'disabled' : ''}>${ICON.down}</button><button type="button" class="rm" data-qrm="${i}" aria-label="${esc(n)} entfernen">×</button></div>`).join('')}</div>` : '<div class="empty">Keine Kacheln. Füg unten welche hinzu.</div>';
  };
  const suggHtml = () => {
    const have = new Set(cur().map(normName)); const seen = new Set(); const out = [];
    const rec = S.recent.slice().sort((a, b) => (b.cnt || 0) - (a.cnt || 0)).map(r => r.n);
    for (const n of rec.concat(POPULAR)) { const k = normName(n); if (have.has(k) || seen.has(k)) continue; seen.add(k); out.push(n); if (out.length >= 10) break; }
    return out.length ? `<p class="hint" style="margin:14px 2px 0">Vorschläge – antippen zum Hinzufügen:</p><div class="sugg">${out.map(n => `<button type="button" data-qadd="${esc(n)}">+ ${esc(n)}</button>`).join('')}</div>` : '';
  };
  const html = `<p class="hint" style="margin-top:0">Diese Kacheln stehen unter eurer Einkaufsliste. Ein Tipp setzt den Artikel auf die Liste.</p><div id="qk-list"></div><form class="quick" id="qk-form" autocomplete="off"><label class="sr" for="qk-in">Neue Kachel</label><input id="qk-in" placeholder="Neue Kachel, z. B. Hafermilch" enterkeyhint="done"><button class="iconbtn" type="submit" aria-label="Kachel hinzufügen">${ICON.plus}</button></form><div id="qk-sugg"></div><div class="actions" id="qk-tools"></div>`;
  openSheet('Schnell hinzufügen', html, b => {
    const draw = () => { $('#qk-list', b).innerHTML = listHtml(); $('#qk-sugg', b).innerHTML = suggHtml(); $('#qk-tools', b).innerHTML = customTiles() ? '<button type="button" class="btn ghost" id="qk-auto">Wieder automatisch füllen</button>' : '<p class="hint" style="margin:0">Gerade füllt der Planer die Kacheln automatisch mit dem, was ihr oft kauft. Sobald du hier etwas änderst, bleibt eure eigene Auswahl stehen.</p>'; };
    draw();
    const addName = async raw => {
      const p = parseIng(raw); const n = (p ? p.n : String(raw)).trim().slice(0, 40); if (!n) return;
      const items = cur(); if (items.some(x => normName(x) === normName(n))) { toast(`${n} ist schon dabei`); return; }
      await save(items.concat([n]));
    };
    $('#qk-form', b).onsubmit = async ev => { ev.preventDefault(); const i = $('#qk-in', b); const v = i.value.trim(); if (!v) return; i.value = ''; await addName(v); };
    b.onclick = async ev => {
      const items = cur();
      const add = ev.target.closest('[data-qadd]'); if (add) { await addName(add.dataset.qadd); return; }
      const rm = ev.target.closest('[data-qrm]'); if (rm) { const i = +rm.dataset.qrm; const n = items[i]; items.splice(i, 1); if (await save(items)) toast(`${n} entfernt`); return; }
      const mv = ev.target.closest('[data-qmv]'); if (mv) { const i = +mv.dataset.qmv, j = i + (+mv.dataset.dir); if (j < 0 || j >= items.length) return; const t = items[i]; items[i] = items[j]; items[j] = t; await save(items); return; }
      if (ev.target.closest('#qk-auto')) { if (await del('config/quick')) toast('Die Kacheln füllen sich wieder automatisch'); }
    };
  });
  S.sheet.refresh = () => { const l = $('#qk-list'); if (!l) return; l.innerHTML = listHtml(); $('#qk-sugg').innerHTML = suggHtml(); const t = $('#qk-tools'); if (t) t.innerHTML = customTiles() ? '<button type="button" class="btn ghost" id="qk-auto">Wieder automatisch füllen</button>' : '<p class="hint" style="margin:0">Gerade füllt der Planer die Kacheln automatisch mit dem, was ihr oft kauft. Sobald du hier etwas änderst, bleibt eure eigene Auswahl stehen.</p>'; };
}

/* ---------- Hinweise auf „Aufgaben“ ---------- */
function pinNote() {
  const up = unreadPins(); if (!up.length) return '';
  const p = up.slice().sort((a, b) => String(b.at).localeCompare(String(a.at)))[0];
  const first = String(p.text || '').split('\n')[0]; const short = first.length > 80 ? first.slice(0, 80) + '…' : first;
  return `<button type="button" class="pinnote" data-act="tab" data-t="pinnwand" style="--pc:${pinCol(p.color)}"><span><b>Neu auf der Pinnwand</b><small>„${esc(short)}“ – ${esc(memberName(p.by))}${up.length > 1 ? ` · und ${up.length - 1} mehr` : ''}</small></span>${ICON.right}</button>`;
}
function fristSection() {
  const dd = dueDeadlines(); if (!dd.length) return '';
  return `<div class="sec"><h3>Fristen im Blick</h3><span class="cnt">${dd.length}</span></div><div class="list">${dd.map(dlRow).join('')}</div>`;
}
function updateBadge() {
  const el = $('#mehr-badge'); if (!el) return;
  const n = S.avail === 'ok' ? unreadPins().length + dueDeadlines().length : 0;
  el.hidden = !n; el.textContent = n > 9 ? '9+' : String(n);
}
