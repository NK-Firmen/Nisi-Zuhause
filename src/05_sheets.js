/* ---------- Bausteine für Formulare ---------- */
const segBtn = (o, cur) => `<button type="button" data-v="${esc(o[0])}" aria-pressed="${String(o[0]) === String(cur)}">${esc(o[1])}</button>`;
function wireSeg(root, cb) {
  $$('[data-seg]', root).forEach(box => {
    box.addEventListener('click', ev => {
      const b = ev.target.closest('button[data-v]'); if (!b || !box.contains(b)) return;
      $$('button[data-v]', box).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      cb(box.dataset.seg, b.dataset.v);
    });
  });
}
/* Zutatenzeile mit Haken = kaufen; Vorrat und „Was ist noch da?“ nehmen den Haken weg */
const ingRow = (it, i, attr, have, stk) => {
  const off = isStaple(it.n) || !!have || !!(stk && stk.enough);
  const note = stk ? `<small class="${stk.enough ? 'okc' : 'lowc'}"> · ${esc(stk.txt)}</small>` : have ? '<small class="okc"> · habt ihr da</small>' : isStaple(it.n) ? '<small> · habt ihr meist da</small>' : '';
  const onl = !off && onList(it.n) ? '<small> · steht schon drauf, Menge kommt dazu</small>' : '';
  return `<label class="ingrow"><input type="checkbox" ${attr || 'data-wi'}="${i}" ${off ? '' : 'checked'}><span><b>${esc(fmtQty(it.a, it.u))}</b> ${esc(it.n)}${note || onl}</span></label>`;
};
const WHO_OPTS = () => [['any', 'Egal wer'], ['niklas', memberName('niklas')], ['isabell', memberName('isabell')], ['both', 'Beide'], ['rotate', 'Abwechselnd']];

/* ---------- Aufgabe ---------- */
function taskSheet(id) {
  const t = id ? S.tasks.find(x => x.id === id) : null;
  if (id && !t) { toast('Diese Aufgabe gibt es nicht mehr.'); return; }
  const f = t ? plain(stripId(t)) : { title: '', rep: { k: 'none' }, due: null, time: null, who: 'any', pts: 2, note: '', cal: null };
  if (!f.rep) f.rep = { k: 'none' };
  const html = `<label class="field"><span>Was ist zu tun?</span><input id="tf-title" value="${esc(f.title)}" placeholder="z. B. Bad putzen" ${t ? '' : 'autofocus'}></label>
<div class="field"><span>Wie oft?</span><div class="seg" data-seg="rep">${[['none', 'Einmalig'], ['daily', 'Täglich'], ['weekly', 'Wöchentlich'], ['interval', 'Alle X Tage'], ['monthly', 'Monatlich']].map(o => segBtn(o, f.rep.k)).join('')}</div></div>
<div id="tf-repx"></div>
<div class="row2"><label class="field"><span id="tf-duel">Wann?</span><input type="date" id="tf-due" value="${esc(f.due || '')}"></label><label class="field"><span>Uhrzeit</span><input type="time" id="tf-time" value="${esc(f.time || '')}"></label></div>
<div class="field"><span>Wer?</span><div class="seg" data-seg="who">${WHO_OPTS().map(o => segBtn(o, f.who || 'any')).join('')}</div></div>
<div class="field"><span>Aufwand – so viele Leckerli gibt's fürs Teamziel</span><div class="seg" data-seg="pts">${[['1', 'Klein · 1'], ['2', 'Mittel · 2'], ['3', 'Groß · 3']].map(o => segBtn(o, String(f.pts || 2))).join('')}</div></div>
<label class="check"><input type="checkbox" id="tf-cal"><span>In den Google-Kalender „Zuhause“<small>Mit Uhrzeit gibt's eine Erinnerung aufs Handy.</small></span></label>
<label class="field"><span>Notiz</span><input id="tf-note" value="${esc(f.note || '')}" placeholder="optional"></label>
<div class="actions needs-write"><button type="button" class="btn" id="tf-save">Speichern</button>${t ? (t.done ? '<button type="button" class="btn alt" id="tf-reopen">Wieder öffnen</button>' : '<button type="button" class="btn alt" id="tf-done">Jetzt erledigt</button>') + '<button type="button" class="btn danger" id="tf-del">Löschen</button>' : ''}</div>`;
  openSheet(t ? 'Aufgabe bearbeiten' : 'Neue Aufgabe', html, b => {
    const state = { rep: f.rep.k, who: f.who || 'any', pts: String(f.pts || 2), days: (f.rep.days || []).slice(), n: f.rep.n || (f.rep.k === 'monthly' ? 1 : 3) };
    let calTouched = !!t && !!f.cal;
    const calBox = $('#tf-cal', b);
    calBox.checked = f.cal == null ? (!!f.time || (f.rep.k === 'none' && !!f.due)) : !!f.cal;
    const autoCal = () => { if (!calTouched) calBox.checked = !!$('#tf-time', b).value || (state.rep === 'none' && !!$('#tf-due', b).value); };
    function drawRepX() {
      const box = $('#tf-repx', b);
      $('#tf-duel', b).textContent = state.rep === 'none' ? 'Wann? (optional)' : 'Nächstes Mal';
      if (state.rep === 'weekly') {
        if (!state.days.length) state.days = [dow($('#tf-due', b).value || today())];
        box.innerHTML = `<div class="field"><span>An welchen Tagen?</span><div class="seg" id="tf-days">${[1, 2, 3, 4, 5, 6, 7].map(d => `<button type="button" data-d="${d}" aria-pressed="${state.days.includes(d)}">${WDS[d]}</button>`).join('')}</div></div>`;
        $$('#tf-days button', b).forEach(x => { x.onclick = () => { const d = +x.dataset.d; state.days = state.days.includes(d) ? state.days.filter(y => y !== d) : state.days.concat([d]); x.setAttribute('aria-pressed', String(state.days.includes(d))); }; });
      } else if (state.rep === 'interval') box.innerHTML = `<label class="field"><span>Alle wie viele Tage?</span><input type="number" inputmode="numeric" min="2" max="365" id="tf-n" value="${Math.max(2, state.n || 3)}"></label>`;
      else if (state.rep === 'monthly') box.innerHTML = `<label class="field"><span>Alle wie viele Monate?</span><input type="number" inputmode="numeric" min="1" max="24" id="tf-n" value="${Math.max(1, Math.min(24, state.n || 1))}"></label>`;
      else box.innerHTML = '';
    }
    wireSeg(b, (name, v) => { state[name] = v; if (name === 'rep') { drawRepX(); autoCal(); } });
    drawRepX();
    calBox.onchange = () => { calTouched = true; };
    $('#tf-time', b).addEventListener('change', autoCal); $('#tf-due', b).addEventListener('change', autoCal);
    $('#tf-save', b).onclick = async () => {
      const ti = $('#tf-title', b); const title = ti.value.trim();
      if (!title) { ti.classList.add('bad'); ti.focus(); return; }
      const rep = { k: state.rep }; const nIn = $('#tf-n', b);
      if (rep.k === 'weekly') rep.days = (state.days.length ? state.days : [dow($('#tf-due', b).value || today())]).slice().sort((x, y) => x - y);
      if (rep.k === 'interval') rep.n = Math.max(2, Math.min(365, parseInt(nIn && nIn.value, 10) || 3));
      if (rep.k === 'monthly') rep.n = Math.max(1, Math.min(24, parseInt(nIn && nIn.value, 10) || 1));
      let due = $('#tf-due', b).value || null;
      if (rep.k !== 'none' && !due) due = firstDue(rep, today());
      if (rep.k === 'weekly' && due && !rep.days.includes(dow(due))) due = firstDue(rep, due);
      if (rep.k === 'monthly') rep.md = parseD(due || today()).getDate();
      const base = t ? stripId(t) : { createdAt: nowIso(), createdBy: meId(), done: false };
      const doc = Object.assign(base, { title, rep, due, time: $('#tf-time', b).value || null, who: state.who, pts: +state.pts || 2, note: $('#tf-note', b).value.trim(), cal: calBox.checked });
      if (doc.who === 'rotate' && !doc.rot) doc.rot = meId();
      if (t && t.done && rep.k !== 'none') doc.done = false;
      const ok = await put('tasks/' + (id || nid()), doc);
      if (ok) { closeSheet(); toast(t ? 'Gespeichert' : `„${title}“ angelegt`); syncSoon(); }
    };
    if (t) {
      const dn = $('#tf-done', b); if (dn) dn.onclick = () => { closeSheet(); completeTask(id); };
      const ro = $('#tf-reopen', b); if (ro) ro.onclick = async () => { const nt = stripId(t); nt.done = false; nt.doneAt = null; nt.doneBy = null; if (await put('tasks/' + id, nt)) { closeSheet(); toast('Wieder offen'); syncSoon(); } };
      $('#tf-del', b).onclick = async () => {
        const old = stripId(t); if (!(await del('tasks/' + id))) return;
        if (old.g && old.g.id) outboxAdd(old.g);
        closeSheet(); syncSoon();
        toast(`„${old.title}“ gelöscht`, () => { old.g = null; put('tasks/' + id, old).then(syncSoon); });
      };
    }
  });
}
function allTasksSheet() {
  const render = () => {
    const open = S.tasks.filter(t => !t.done && t.title).sort(byTitle);
    const done = S.tasks.filter(t => t.done).sort((a, b) => String(b.doneAt || '').localeCompare(String(a.doneAt || '')));
    const card = (t, sub) => `<button type="button" class="rcard" data-act="edittask" data-id="${esc(t.id)}"><b>${esc(t.title)}</b><small>${sub}</small></button>`;
    return `<p class="hint">Tipp auf eine Aufgabe, um sie zu ändern oder zu löschen.</p><div class="list">${open.map(t => card(t, esc(repText(t.rep)) + (t.due ? ' · nächstes Mal ' + esc(relDay(t.due)) : '') + (taskWho(t) !== 'any' ? ' · ' + esc(whoLabel(taskWho(t))) : ''))).join('') || '<div class="empty">Keine offenen Aufgaben.</div>'}</div>`
      + (done.length ? `<div class="sec"><h3>Erledigt (einmalig)</h3><span class="cnt">${done.length}</span></div><div class="list">${done.slice(0, 30).map(t => card(t, 'Erledigt' + (t.doneAt ? ' ' + esc(relDay(dstr(new Date(t.doneAt)))) : '') + (t.doneBy ? ' von ' + esc(memberName(t.doneBy)) : ''))).join('')}</div>` : '')
      + `<div class="actions needs-write"><button type="button" class="btn" data-act="newtask">${ICON.plus} Neue Aufgabe</button></div>`;
  };
  openSheet('Alle Aufgaben', '<div id="allt"></div>', b => { $('#allt', b).innerHTML = render(); });
  S.sheet.refresh = () => { const el = $('#allt'); if (el) el.innerHTML = render(); };
}

/* ---------- Müll ---------- */
function wasteSheet(id) {
  const p = String(id).split(':'); const d = p[1], ty = p[2]; const wc = wasteCfg();
  const head = WASTE[ty] ? `<p style="display:flex;gap:10px;align-items:center;font-weight:900;font-size:18px;margin:4px 0">${binSvg(ty)} ${esc(WASTE[ty].name)} · Abholung ${esc(fmtLong(d))}</p>` : '';
  const html = `${head}<p class="hint">Die Termine stammen aus dem Abfuhrkalender${wc.src ? ' ' + esc(wc.src) : ''}${wc.until ? ' und reichen bis ' + esc(wc.until) : ''}. Verschiebungen wegen Feiertagen sind schon drin. Am Vorabend erscheint die Aufgabe „rausstellen“.</p>
<div class="field"><span>Wer stellt raus?</span><div class="seg" data-seg="who">${[['any', 'Egal wer'], ['rotate', 'Abwechselnd'], ['niklas', memberName('niklas')], ['isabell', memberName('isabell')]].map(o => segBtn(o, wc.who)).join('')}</div></div>
<label class="field"><span>Erinnerung am Vorabend um</span><input type="time" id="ws-time" value="${esc(wc.time)}"></label>
<div class="field"><span>Welche Tonnen?</span>${Object.keys(WASTE).map(k => `<label class="check" style="margin:4px 0"><input type="checkbox" data-wt="${k}" ${wc.types[k] !== false ? 'checked' : ''}><span style="display:flex;gap:8px;align-items:center">${binSvg(k)} ${esc(WASTE[k].name)}</span></label>`).join('')}</div>
<div class="actions needs-write"><button type="button" class="btn" id="ws-save">Speichern</button></div>`;
  openSheet('Müllabfuhr', html, b => {
    let who = wc.who; wireSeg(b, (n, v) => { who = v; });
    $('#ws-save', b).onclick = async () => {
      const types = {}; $$('[data-wt]', b).forEach(x => { types[x.dataset.wt] = x.checked; });
      if (await saveCfg({ waste: { who, time: $('#ws-time', b).value || '19:00', types } })) { closeSheet(); toast('Gespeichert'); syncSoon(); }
    };
  });
}

/* ---------- Termine ---------- */
function eventSheet(id, day) {
  const e = id ? S.events.find(x => x.id === id) : null;
  if (id && !e) return;
  const f = e ? stripId(e) : { title: '', day: day || S.calDay || today(), endDay: null, allDay: false, start: '18:00', endT: '19:00', who: 'both', note: '' };
  const home = (cfg().gcal || {}).home;
  const html = `<label class="field"><span>Was steht an?</span><input id="ef-title" value="${esc(f.title)}" placeholder="z. B. Essen bei Oma" ${e ? '' : 'autofocus'}></label>
<div class="row2"><label class="field"><span>Datum</span><input type="date" id="ef-day" value="${esc(f.day)}"></label><label class="field" id="ef-endw"><span>Bis (optional)</span><input type="date" id="ef-end" value="${esc(f.endDay || '')}"></label></div>
<label class="check"><input type="checkbox" id="ef-all" ${f.allDay ? 'checked' : ''}><span>Ganztägig</span></label>
<div class="row2" id="ef-times"><label class="field"><span>Von</span><input type="time" id="ef-start" value="${esc(f.start || '18:00')}"></label><label class="field"><span>Bis</span><input type="time" id="ef-endt" value="${esc(f.endT || '')}"></label></div>
<div class="field"><span>Für wen?</span><div class="seg" data-seg="who">${[['both', 'Beide'], ['niklas', memberName('niklas')], ['isabell', memberName('isabell')]].map(o => segBtn(o, f.who || 'both')).join('')}</div></div>
<label class="field"><span>Notiz</span><input id="ef-note" value="${esc(f.note || '')}" placeholder="optional"></label>
<p class="hint">${f.local ? 'Importierter Termin – bleibt im Planer.' : home ? 'Wird in euren Google-Kalender „Zuhause“ übertragen.' : 'Kommt in Google „Zuhause“, sobald der Kalender verbunden ist.'}</p>
<div class="actions needs-write"><button type="button" class="btn" id="ef-save">Speichern</button>${e ? '<button type="button" class="btn danger" id="ef-del">Löschen</button>' : ''}</div>`;
  openSheet(e ? 'Termin bearbeiten' : 'Neuer Termin', html, b => {
    let who = f.who || 'both'; wireSeg(b, (n, v) => { who = v; });
    const syncAll = () => { const all = $('#ef-all', b).checked; $('#ef-times', b).hidden = all; $('#ef-endw', b).hidden = !all; };
    $('#ef-all', b).onchange = syncAll; syncAll();
    $('#ef-start', b).addEventListener('change', () => { const s = $('#ef-start', b).value, en = $('#ef-endt', b); if (s && (!en.value || en.value <= s)) en.value = addMin(s, 60); });
    $('#ef-save', b).onclick = async () => {
      const ti = $('#ef-title', b); const title = ti.value.trim(); if (!title) { ti.classList.add('bad'); ti.focus(); return; }
      const all = $('#ef-all', b).checked; const d = $('#ef-day', b).value || today();
      let end = all ? ($('#ef-end', b).value || null) : null; if (end && end <= d) end = null;
      const start = all ? null : ($('#ef-start', b).value || '18:00');
      let endT = all ? null : ($('#ef-endt', b).value || addMin(start, 60)); if (!all && endT <= start) endT = addMin(start, 60);
      const doc = Object.assign(e ? stripId(e) : { by: meId(), at: nowIso(), src: 'planer' }, { title, day: d, endDay: end, allDay: all, start, endT, who, note: $('#ef-note', b).value.trim() });
      if (e && e.g && e.g.id) doc.dirty = true;
      if (await put('events/' + (id || nid()), doc)) { closeSheet(); toast(e ? 'Termin gespeichert' : 'Termin eingetragen'); S.calDay = d; S.calMonth = d.slice(0, 7); syncSoon(); }
    };
    if (e) $('#ef-del', b).onclick = async () => {
      const old = stripId(e); let ok;
      if (e.g && e.g.id && !e.local) ok = await put('events/' + id, Object.assign(stripId(e), { del: true })); else ok = await del('events/' + id);
      if (!ok) return; closeSheet(); syncSoon();
      toast('Termin gelöscht', () => { put('events/' + id, Object.assign(old, { del: false, dirty: !!(old.g && old.g.id) })).then(syncSoon); });
    };
  });
}
function gcalSheet(gid, cal, day) {
  let ev = null, x = null;
  for (const doc of S.ext) { if (cal && doc.cal !== cal) continue; const f = (doc.ev || []).find(v => v.id === gid); if (f) { ev = f; x = doc; break; } }
  if (!ev) return;
  const sp = evSpan(ev); const g = cfg().gcal || {}; const isHome = g.home && x.cal === g.home;
  const when = sp.time ? `${fmtLong(sp.d1)}, ${sp.time}–${sp.endTime} Uhr` : (sp.d1 === sp.d2 ? `${fmtLong(sp.d1)}, ganztags` : `${fmtShort(sp.d1)} bis ${fmtShort(sp.d2)}`);
  const html = `<p style="font-weight:800;margin:2px 0">${esc(when)}</p>${ev.loc ? `<p class="hint">${esc(ev.loc)}</p>` : ''}<p class="hint">Aus Google: ${esc(isHome ? 'Zuhause' : (calConf(x.cal).name || x.name || 'Kalender'))}. Ändern könnt ihr den Termin direkt in Google Kalender.</p>${ev.link ? `<div class="actions"><a class="btn alt" href="${esc(ev.link)}" target="_blank" rel="noopener">${ICON.ext} In Google Kalender öffnen</a></div>` : ''}`;
  openSheet(ev.t || 'Termin', html);
}
function icsSheet() {
  const home = (cfg().gcal || {}).home;
  const html = `<p class="hint">Wähle eine .ics-Datei aus, zum Beispiel einen Export aus Google, Apple oder Outlook. Übernommen werden die Termine der letzten 30 Tage und des kommenden Jahres.</p>
<label class="field"><span>Kalender-Datei</span><input type="file" id="ics-file" accept=".ics,text/calendar"></label><div id="ics-prev"></div>`;
  openSheet('Kalender-Datei importieren', html, b => {
    $('#ics-file', b).onchange = async ev => {
      const file = ev.target.files && ev.target.files[0]; if (!file) return;
      const box = $('#ics-prev', b); box.innerHTML = '<p class="hint">Lese die Datei …</p>';
      let list = [];
      try { const txt = await file.text(); list = expandICS(parseICS(txt), addDays(today(), -30), addDays(today(), 365)); } catch (e) { console.warn(e); }
      list.sort((p, q) => p.day.localeCompare(q.day));
      if (!list.length) { box.innerHTML = '<div class="note">In der Datei habe ich keine passenden Termine gefunden.</div>'; return; }
      const max = 300; const take = list.slice(0, max);
      box.innerHTML = `<p style="font-weight:900">${list.length} Termine gefunden${list.length > max ? ` – die ersten ${max} werden übernommen` : ''}</p><div class="agenda">${take.slice(0, 5).map(it => `<div class="aitem" style="--c:var(--both)"><span class="tm2">${esc(it.allDay ? 'ganztags' : (it.start || ''))}</span><span><b>${esc(it.title)}</b><small>${esc(fmtShort(it.day))}</small></span></div>`).join('')}</div>${take.length > 5 ? `<p class="hint">… und ${take.length - 5} weitere.</p>` : ''}
<div class="field"><span>Für wen sind die Termine?</span><div class="seg" data-seg="who">${[['both', 'Beide'], ['niklas', memberName('niklas')], ['isabell', memberName('isabell')]].map(o => segBtn(o, 'both')).join('')}</div></div>
${home ? '<label class="check"><input type="checkbox" id="ics-g"><span>Auch in Google „Zuhause“ eintragen<small>Sonst bleiben sie nur hier im Planer.</small></span></label>' : ''}
<div class="actions"><button type="button" class="btn" id="ics-go">${take.length} Termine übernehmen</button></div><p class="hint" id="ics-st" aria-live="polite"></p>`;
      let who = 'both'; wireSeg(box, (n, v) => { who = v; });
      $('#ics-go', box).onclick = async () => {
        const btn = $('#ics-go', box); btn.disabled = true;
        const toG = !!($('#ics-g', box) && $('#ics-g', box).checked); const imp = nid(); let n = 0;
        for (const it of take) {
          const ok = await put('events/' + nid(), { title: it.title, day: it.day, endDay: it.endDay || null, allDay: it.allDay, start: it.start || null, endT: it.endT || (it.start ? addMin(it.start, 60) : null), who, note: it.note || '', loc: it.loc || '', by: meId(), at: nowIso(), src: 'import', imp, local: !toG });
          if (!ok) break; n++;
          if (n % 10 === 0) $('#ics-st', box).textContent = `${n} von ${take.length} übernommen …`;
        }
        closeSheet(); toast(`${n} Termine übernommen`); if (toG) syncSoon();
      };
    };
  });
}

/* ---------- Einkauf ---------- */
function itemSheet(id) {
  const x = S.shop.find(i => i.id === id); if (!x) return;
  const units = ['', 'g', 'kg', 'ml', 'l', 'Stk.', 'Pck.', 'Dose', 'Becher', 'Bund', 'Flasche', 'Glas', 'Netz', 'Beutel'];
  if (x.u && !units.includes(x.u)) units.push(x.u);
  const html = `<label class="field"><span>Was?</span><input id="if-n" value="${esc(x.n)}"></label>
<div class="row2"><label class="field"><span>Menge</span><input type="number" inputmode="decimal" step="any" min="0" id="if-a" value="${x.a == null ? '' : esc(x.a)}"></label><label class="field"><span>Einheit</span><select id="if-u">${units.map(u => `<option value="${esc(u)}" ${(x.u || '') === u ? 'selected' : ''}>${u ? esc(u) : '–'}</option>`).join('')}</select></label></div>
<label class="field"><span>Bereich im Markt</span><select id="if-c">${CATS.map(c => `<option value="${c[0]}" ${x.c === c[0] ? 'selected' : ''}>${esc(catLabel(c[0]))}</option>`).join('')}</select></label>
<label class="field"><span>Notiz</span><input id="if-note" value="${esc(x.note || '')}" placeholder="z. B. Bio, die große Packung"></label>
<div class="row2"><label class="field"><span>Angebot bei</span><select id="if-os"><option value="">– kein Angebot –</option>${S.stores.map(s => `<option value="${esc(s.id)}" ${x.offer && x.offer.s === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label><label class="field"><span>Preis</span><input id="if-op" value="${esc(x.offer && x.offer.p || '')}" placeholder="z. B. 1,29 €"></label></div>
<div class="actions needs-write"><button type="button" class="btn" id="if-save">Speichern</button><button type="button" class="btn danger" id="if-del">Entfernen</button></div>`;
  openSheet('Artikel', html, b => {
    $('#if-save', b).onclick = async () => {
      const n = $('#if-n', b).value.trim(); if (!n) { $('#if-n', b).classList.add('bad'); return; }
      const av = $('#if-a', b).value.replace(',', '.'); const a = av === '' ? null : (parseFloat(av) || null);
      const c = $('#if-c', b).value; const os = $('#if-os', b).value;
      const doc = Object.assign(stripId(x), { n, a, u: $('#if-u', b).value || null, c, note: $('#if-note', b).value.trim(), offer: os ? { s: os, p: $('#if-op', b).value.trim() } : null });
      if (await put('shop/' + id, doc)) { if (c !== x.c || n !== x.n) touchRecent(n, c); closeSheet(); }
    };
    $('#if-del', b).onclick = async () => { const old = stripId(x); if (await del('shop/' + id)) { closeSheet(); toast(`${old.n} entfernt`, () => put('shop/' + id, old)); } };
  });
}
function orderSheet(sid) {
  const orderOf = st => { const base = st.order && st.order.length ? st.order.filter(c => CATNAME[c]) : DEFAULT_ORDER.slice(); return base.concat(DEFAULT_ORDER.filter(c => !base.includes(c))); };
  const render = () => {
    const st = S.stores.find(s => s.id === sid); if (!st) return '';
    const order = orderOf(st);
    return `<p class="hint">So sortiert der Planer die Liste bei ${esc(st.name)} ${esc(st.place || '')}. Stellt die Bereiche in die Reihenfolge, in der ihr durch den Markt lauft.</p><div class="list">${order.map((c, i) => `<div class="orderrow"><span style="display:flex;gap:9px;align-items:center"><i style="width:12px;height:12px;border-radius:4px;background:${CATCOL[c]};display:inline-block;flex:none"></i>${esc(catLabel(c))}</span><button type="button" data-mv="${i}" data-dir="-1" aria-label="${esc(catLabel(c))} nach oben" ${i === 0 ? 'disabled' : ''}>${ICON.up}</button><button type="button" data-mv="${i}" data-dir="1" aria-label="${esc(catLabel(c))} nach unten" ${i === order.length - 1 ? 'disabled' : ''}>${ICON.down}</button></div>`).join('')}</div>`;
  };
  openSheet('Gang-Reihenfolge', '<div id="ord"></div>', b => {
    const box = $('#ord', b); box.innerHTML = render();
    box.onclick = async ev => {
      const btn = ev.target.closest('[data-mv]'); if (!btn || S.readOnly) return;
      const st = S.stores.find(s => s.id === sid); if (!st) return;
      const order = orderOf(st); const i = +btn.dataset.mv, j = i + (+btn.dataset.dir);
      if (j < 0 || j >= order.length) return;
      const tmp = order[i]; order[i] = order[j]; order[j] = tmp;
      await put('stores/' + sid, Object.assign(stripId(st), { order }));
    };
  });
  S.sheet.refresh = () => { const el = $('#ord'); if (el) el.innerHTML = render(); };
}
function weekShopSheet(ws) {
  const so = { fr: 0, km: 1, main: 2 };
  const meals = S.meals.filter(m => m.day >= ws && m.day <= addDays(ws, 6) && m.rid && recipeById(m.rid)).sort((a, b) => a.day.localeCompare(b.day) || so[slotOf(a)] - so[slotOf(b)]);
  const byDay = groupBy(meals, 'day');
  const items = aggregate([].concat(...meals.map(m => scaleIng(recipeById(m.rid), m.serv).map(i => Object.assign(i, { src: recipeById(m.rid).title })))));
  const html = `<p class="hint">${Object.keys(byDay).sort().map(d => `${esc(WDS[dow(d)])}: ${byDay[d].map(m => esc(m.title)).join(', ')}`).join(' · ')}</p><p class="hint">${S.stock.length ? 'Was laut Vorrat schon da ist, hat keinen Haken. ' : ''}Haken weg bei allem, was ihr schon habt.</p><div class="list">${items.map((it, i) => ingRow(it, i, 'data-ii', false, stockInfo(it))).join('')}</div><div class="actions needs-write"><button type="button" class="btn warm" id="wk-add">Auf die Einkaufsliste</button></div>`;
  openSheet('Zutaten der Woche', html, b => {
    $('#wk-add', b).onclick = async () => {
      const sel = $$('[data-ii]', b).filter(x => x.checked).map(x => items[+x.dataset.ii]);
      if (sel.length) await addItems(sel);
      for (const m of meals) if (!m.listed) await put('meals/' + m.id, Object.assign(stripId(m), { listed: true }));
      closeSheet(); toast(sel.length ? `${sel.length} Zutaten auf der Liste` : 'Nichts hinzugefügt');
    };
  });
}

/* ---------- Essen & Rezepte ---------- */
/* Tipp auf einen Tag im Wochenplan: Rezept geplant → Rezept ansehen, sonst auswählen */
function openPlanned(day, slot) {
  const m = mealOf(day, slot);
  if (m && m.rid && recipeById(m.rid)) recipeSheet(m.rid, { day, slot });
  else mealSheet(day, slot);
}
/* Auswahl für einen Tag und eine Mahlzeit; gezeigt werden nur Rezepte der passenden Liste */
function mealSheet(day, slot) {
  slot = slot === 'fr' || slot === 'km' ? slot : 'main';
  const key = mealKey(day, slot);
  const m = mealOf(day, slot);
  let serv = (m && m.serv) || 2;
  const list = S.recipes.filter(r => inList(r, slot)).sort((a, b) => (b.fav ? 1 : 0) - (a.fav ? 1 : 0) || byTitle(a, b));
  const ph = slot === 'fr' ? 'z. B. Brötchen vom Bäcker' : slot === 'km' ? 'z. B. Reste, Obst' : 'z. B. Reste, Essen gehen';
  const hasRec = !!(m && m.rid && recipeById(m.rid));
  const html = `<p class="hint" style="margin-top:0">${m && m.title ? `Geplant: <b>${esc(m.title)}</b>` : 'Noch nichts geplant.'}</p>
${m ? `<div class="actions" style="margin-top:8px">${hasRec ? `<button type="button" class="btn alt" data-act="openrecipe" data-id="${esc(m.rid)}" data-day="${esc(day)}">Rezept ansehen</button>` : ''}<button type="button" class="btn ghost needs-write" id="ms-del">Aus dem Plan nehmen</button></div>` : ''}
<div class="stepper needs-write" style="margin:14px 0 10px"><button type="button" data-st="-1" aria-label="Weniger Portionen">−</button><span id="ms-serv">${serv} Portionen</span><button type="button" data-st="1" aria-label="Mehr Portionen">+</button></div>
<label class="field needs-write"><span>Etwas Eigenes eintragen</span><div class="quick" style="margin:0"><input id="ms-free" placeholder="${ph}" value="${m && !m.rid && m.title ? esc(m.title) : ''}"><button type="button" class="iconbtn" id="ms-freeok" aria-label="Übernehmen">${ICON.check}</button></div></label>
<label class="field"><span>${hasRec ? 'Anderes Rezept wählen' : 'Rezept wählen'}${slot === 'main' ? '' : ` <small class="opt">aus der Liste „${esc(slotLabel(slot))}“</small>`}</span><input id="ms-q" type="search" placeholder="Suchen …"></label>
<div class="list" id="ms-list"></div>`;
  openSheet(`${slotLabel(slot)} · ${fmtShort(day)}`, html, b => {
    const draw = () => { const q = $('#ms-q', b).value.trim().toLowerCase(); $('#ms-list', b).innerHTML = list.filter(r => !q || r.title.toLowerCase().includes(q)).map(r => { const t = recTimeTxt(r); return `<button type="button" class="rcard needs-write" data-rid="${esc(r.id)}"><b>${r.fav ? '★ ' : ''}${esc(r.title)}</b><small>${t ? esc(t) + ' · ' : ''}${(r.ing || []).length} ${(r.ing || []).length === 1 ? 'Zutat' : 'Zutaten'}</small></button>`; }).join('') || `<div class="empty">${list.length ? 'Kein Rezept gefunden.' : 'In dieser Liste sind noch keine Rezepte.'}</div>`; };
    draw(); $('#ms-q', b).oninput = draw;
    $('#ms-free', b).onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); $('#ms-freeok', b).click(); } };
    b.onclick = async ev => {
      const st = ev.target.closest('[data-st]'); if (st) { serv = Math.max(1, Math.min(12, serv + (+st.dataset.st))); $('#ms-serv', b).textContent = serv + ' Portionen'; if (m && m.rid) await put('meals/' + key, Object.assign(stripId(m), { serv })); return; }
      const r = ev.target.closest('[data-rid]');
      if (r) { const rec = recipeById(r.dataset.rid); if (rec && await put('meals/' + key, mealDoc(day, slot, { rid: rec.id, title: rec.title, serv, by: meId(), at: nowIso(), listed: false }))) { closeSheet(); toast(`${fmtShort(day)}: ${rec.title}`); } return; }
      if (ev.target.closest('#ms-freeok')) { const v = $('#ms-free', b).value.trim(); if (!v) return; if (await put('meals/' + key, mealDoc(day, slot, { rid: null, title: v, serv: null, by: meId(), at: nowIso(), listed: false }))) closeSheet(); return; }
      if (ev.target.closest('#ms-del')) { const old = m && stripId(m); if (await del('meals/' + key)) { closeSheet(); if (old) toast('Entfernt', () => put('meals/' + key, old)); } }
    };
  });
}
function recipeSheet(id, opt) {
  const r0 = recipeById(id); if (!r0) return;
  /* Aus dem Wochenplan geöffnet: Tag merken, solange dort noch dieses Rezept steht */
  const day = (opt && opt.day) || null;
  const slot = opt && (opt.slot === 'fr' || opt.slot === 'km') ? opt.slot : 'main';
  const key = day ? mealKey(day, slot) : null;
  const pm = () => { const m = day ? mealOf(day, slot) : null; return m && m.rid === id ? m : null; };
  /* „In den Wochenplan“: als welche Mahlzeit? Vorgabe ist die gerade offene Rezeptliste, sonst die erste Liste des Rezepts */
  let pslot = inList(r0, S.recList || 'main') ? (S.recList || 'main') : recLists(r0)[0];
  let serv = (pm() && pm().serv) || r0.serv || 2, pickDay = false;
  const render = () => {
    const r = recipeById(id); if (!r) return '<div class="empty">Das Rezept wurde gelöscht.</div>';
    const m = pm();
    const ing = scaleIng(r, serv);
    const days = []; for (let i = 0; i < 14; i++) days.push(addDays(today(), i));
    const mt = haveActive() ? haveMatcher(haveList()) : null;
    const cookN = cookPlan(ing).length;
    const meta = [recTimeTxt(r)].concat(recCats(r)).filter(Boolean).join(' · ');
    const head = `${r.img && r.img.id ? `<div class="rhead"><img src="${esc(blobUrl(r.img))}" alt="Foto: ${esc(r.title)}"><button type="button" class="linkbtn needs-write" id="rs-imgdel">Foto entfernen</button></div>` : ''}${meta ? `<p class="hint" style="margin:0 2px 6px">${esc(meta)}</p>` : ''}<div class="actions rphoto"><a class="chipbtn" href="${esc(webImgUrl(r))}" target="_blank" rel="noopener">${ICON.image} Fotos im Netz ansehen</a>${S.assets && !APP ? `<label class="chipbtn filebtn needs-write">${ICON.camera} ${r.img ? 'Foto ändern' : 'Eigenes Foto'}<input type="file" accept="image/*" id="rs-file"></label>` : ''}</div>`;
    const plan = m ? `<div class="card plancard"><div class="pl">${ICON.cal}<span><b>${slot === 'main' ? 'Geplant' : `Als ${esc(slotLabel(slot))} geplant`} für ${esc(fmtLong(day))}</b>${m.listed ? '<small>✓ Die Zutaten stehen schon auf der Einkaufsliste.</small>' : ''}</span></div><div class="plact needs-write"><button type="button" class="linkbtn" id="rs-swap">Anderes Gericht</button><button type="button" class="linkbtn" id="rs-unplan">Aus dem Plan nehmen</button></div></div>` : '';
    return plan + head + nwLine(r) + `<div class="stepper"><button type="button" data-st="-1" aria-label="Weniger Portionen">−</button><span>${serv} Portionen</span><button type="button" data-st="1" aria-label="Mehr Portionen">+</button></div>
<div class="sec"><h3>Zutaten</h3><span class="cnt">Haken = kaufen</span></div>
<div class="list">${ing.map((i, k) => ingRow(i, k, 'data-ri', !!mt && !pantry(i.n) && mt(i.n).length > 0, stockInfo(i))).join('') || '<div class="empty">Keine Zutaten eingetragen.</div>'}</div>
<div class="actions needs-write"><button type="button" class="btn warm" id="rs-add">Auf die Einkaufsliste</button>${m ? '' : '<button type="button" class="btn alt" id="rs-plan">In den Wochenplan</button>'}</div>
${cookN ? `<div class="actions needs-write" style="margin-top:8px"><button type="button" class="chipbtn" id="rs-cook">${ICON.jar} Gekocht? ${cookN} ${cookN === 1 ? 'Zutat' : 'Zutaten'} aus dem Vorrat abziehen</button></div>` : ''}
${pickDay ? `<div class="card" style="margin-top:10px"><b>An welchem Tag?</b>${recLists(r).length > 1 ? `<div class="seg" style="margin-top:8px" role="group" aria-label="Als welche Mahlzeit?">${recLists(r).map(l => `<button type="button" data-ps="${l}" aria-pressed="${pslot === l}">${esc(slotLabel(l))}</button>`).join('')}</div>` : `<small class="hint" style="display:block;margin-top:2px">als ${esc(slotLabel(pslot))}</small>`}<div class="seg" style="margin-top:8px">${days.map(d => `<button type="button" data-pd="${d}">${esc(relDay(d))}</button>`).join('')}</div></div>` : ''}
${r.steps ? `<div class="sec"><h3>Zubereitung</h3></div><div class="card" style="white-space:pre-wrap;line-height:1.55">${esc(r.steps)}</div>` : ''}
${r.air ? `<div class="sec"><h3>Im Airfryer</h3></div><div class="card aircard"><div style="white-space:pre-wrap;line-height:1.55">${esc(r.air)}</div><p class="hint" style="margin:8px 0 0">Zeiten können je nach Gerät etwas abweichen.</p></div>` : ''}
<div class="actions needs-write"><button type="button" class="btn ghost" id="rs-fav">${r.fav ? '★ Favorit' : '☆ Favorit'}</button><button type="button" class="btn ghost" data-act="editrecipe" data-id="${esc(id)}">Bearbeiten</button><button type="button" class="btn danger" id="rs-del">Rezept löschen</button></div>`;
  };
  openSheet(r0.title, '<div id="rs"></div>', b => {
    const box = $('#rs', b); box.innerHTML = render();
    box.onchange = ev => { if (ev.target.id === 'rs-file' && ev.target.files && ev.target.files[0]) setRecipePhoto(id, ev.target.files[0]); };
    box.onclick = async ev => {
      const r = recipeById(id); if (!r) return;
      if (ev.target.closest('#rs-imgdel')) { removeRecipePhoto(id); return; }
      if (ev.target.closest('#rs-nw')) { nwSheet(id, opt); return; }
      if (ev.target.closest('#rs-nwest')) { nwEstimateNow(id); return; }
      const st = ev.target.closest('[data-st]');
      if (st) {
        const nv = Math.max(1, Math.min(12, serv + (+st.dataset.st))); if (nv === serv) return;
        serv = nv; box.innerHTML = render();
        const pmeal = pm(); if (pmeal && !S.readOnly) await put('meals/' + key, Object.assign(stripId(pmeal), { serv }));
        return;
      }
      if (ev.target.closest('#rs-add')) {
        const ing = scaleIng(r, serv); const sel = $$('[data-ri]', box).filter(x => x.checked).map(x => Object.assign(ing[+x.dataset.ri], { src: [r.title] }));
        if (!sel.length) { toast('Nichts ausgewählt'); return; }
        await addItems(sel);
        const pmeal = pm(); if (pmeal && !pmeal.listed) await put('meals/' + key, Object.assign(stripId(pmeal), { listed: true }));
        closeSheet(); toast(`${sel.length} Zutaten für ${r.title} auf der Liste`); return;
      }
      if (ev.target.closest('#rs-swap')) { mealSheet(day, slot); return; }
      if (ev.target.closest('#rs-cook')) {
        const n = await cookDeduct(scaleIng(r, serv));
        if (n) setTimeout(() => { if ($('#rs') === box) box.innerHTML = render(); }, 350);
        return;
      }
      if (ev.target.closest('#rs-unplan')) {
        const pmeal = pm(); if (!pmeal) return; const old = stripId(pmeal);
        if (await del('meals/' + key)) { closeSheet(); toast(`${fmtShort(day)}: aus dem Plan genommen`, () => put('meals/' + key, old)); }
        return;
      }
      if (ev.target.closest('#rs-plan')) { pickDay = !pickDay; box.innerHTML = render(); return; }
      const ps = ev.target.closest('[data-ps]');
      if (ps) { pslot = ps.dataset.ps; box.innerHTML = render(); return; }
      const pd = ev.target.closest('[data-pd]');
      if (pd) { const d = pd.dataset.pd; if (await put('meals/' + mealKey(d, pslot), mealDoc(d, pslot, { rid: id, title: r.title, serv, by: meId(), at: nowIso(), listed: false }))) { closeSheet(); toast(`${fmtShort(d)}${pslot === 'main' ? '' : ` (${slotLabel(pslot)})`}: ${r.title}`); } return; }
      if (ev.target.closest('#rs-fav')) { await put('recipes/' + id, Object.assign(stripId(r), { fav: !r.fav })); return; }
      if (ev.target.closest('#rs-del')) { const old = stripId(r); if (await del('recipes/' + id)) { closeSheet(); toast(`${old.title} gelöscht`, () => put('recipes/' + id, old)); } }
    };
  });
  S.sheet.refresh = () => { const el = $('#rs'); if (el && !el.contains(document.activeElement)) el.innerHTML = render(); };
}
function recipeForm(id) {
  const r = id ? recipeById(id) : null;
  const picked = r ? recCats(r) : [];
  /* Listen: Hauptgerichte, Frühstück, Kleine Mahlzeit – ein Rezept kann in mehreren stehen */
  const lists = r ? recLists(r).slice() : [S.essen === 'rezepte' && S.recList ? S.recList : 'main'];
  const catChips = () => { const list = allRcats().filter(c => c !== RCAT_FAST); picked.forEach(c => { if (!list.includes(c)) list.push(c); }); return list.map(c => `<button type="button" data-pc="${esc(c)}" aria-pressed="${picked.includes(c)}">${esc(c)}</button>`).join(''); };
  const ingText = r ? (r.ing || []).map(i => [i.a != null ? fmtNum(i.a) : '', i.u || '', i.n].filter(Boolean).join(' ')).join('\n') : '';
  const html = `<label class="field"><span>Name</span><input id="rf-title" value="${esc(r ? r.title : '')}" placeholder="z. B. Lasagne" ${r ? '' : 'autofocus'}></label>
<label class="field"><span>Für wie viele Portionen?</span><input type="number" inputmode="numeric" min="1" max="12" id="rf-serv" value="${r ? r.serv || 2 : 2}"></label>
<div class="field"><span>In welche Liste?</span><div class="catpick" id="rf-lists">${RLISTS.map(([k, lab]) => `<button type="button" data-pl="${k}" aria-pressed="${lists.includes(k)}">${esc(lab)}</button>`).join('')}</div></div>
<label class="field"><span>Zutaten – eine pro Zeile</span><textarea id="rf-ing" placeholder="250 g Spaghetti&#10;1 Dose gehackte Tomaten&#10;2 Zwiebeln&#10;Salz">${esc(ingText)}</textarea></label>
<div class="prev" id="rf-prev"></div>
<label class="field"><span>Zubereitung (optional)</span><textarea id="rf-steps">${esc(r ? r.steps || '' : '')}</textarea></label>
<div class="row2"><label class="field"><span>Zeit insgesamt <small class="opt">Min.</small></span><input type="number" inputmode="numeric" min="1" max="600" id="rf-time" value="${r && recTime(r) ? recTime(r) : ''}" placeholder="z. B. 25"></label>
<label class="field"><span>Davon Arbeit <small class="opt">Min.</small></span><input type="number" inputmode="numeric" min="1" max="600" id="rf-work" value="${r && +r.work > 0 ? +r.work : ''}" placeholder="optional"></label></div>
<p class="hint" style="margin:-4px 2px 10px">Arbeit = was ihr selbst tut, während Ofen oder Airfryer laufen dürfen.</p>
<div class="field"><span>Kategorien (optional)</span><div class="catpick" id="rf-cats">${catChips()}</div>
<div class="quick" style="margin-top:8px"><label class="sr" for="rf-newcat">Eigene Kategorie</label><input id="rf-newcat" placeholder="Eigene Kategorie, z. B. Grillen" enterkeyhint="done"><button type="button" class="iconbtn" id="rf-addcat" aria-label="Kategorie hinzufügen">${ICON.plus}</button></div>
<p class="hint" style="margin:6px 2px 0">„Schnelle Küche“ kommt automatisch dazu, wenn die Zeit höchstens 30 Minuten beträgt.</p></div>
<label class="field"><span>Airfryer-Variante (optional)</span><textarea id="rf-air" placeholder="z. B. Bei 200 °C 12 Minuten garen, nach der Hälfte wenden.">${esc(r ? r.air || '' : '')}</textarea></label>
<div class="actions"><button type="button" class="btn" id="rf-save">Speichern</button></div>`;
  openSheet(r ? 'Rezept bearbeiten' : 'Neues Rezept', html, b => {
    const prev = () => { const lines = $('#rf-ing', b).value.split('\n').map(parseIng).filter(Boolean); $('#rf-prev', b).innerHTML = lines.slice(0, 30).map(i => `<span>${esc([fmtQty(i.a, i.u), i.n].filter(Boolean).join(' '))} · ${esc(catLabel(i.c))}</span>`).join(''); };
    $('#rf-ing', b).oninput = prev; prev();
    $('#rf-lists', b).onclick = ev => {
      const x = ev.target.closest('[data-pl]'); if (!x) return; const k = x.dataset.pl; const i = lists.indexOf(k);
      if (i >= 0 && lists.length === 1) { toast('Mindestens eine Liste braucht das Rezept.'); return; }
      if (i >= 0) lists.splice(i, 1); else lists.push(k); x.setAttribute('aria-pressed', String(i < 0));
    };
    $('#rf-cats', b).onclick = ev => { const x = ev.target.closest('[data-pc]'); if (!x) return; const c = x.dataset.pc; const i = picked.indexOf(c); if (i >= 0) picked.splice(i, 1); else picked.push(c); x.setAttribute('aria-pressed', String(i < 0)); };
    const addCat = () => { const inp = $('#rf-newcat', b); const c = rcatName(inp.value); inp.value = ''; if (!c || c === RCAT_FAST) return; if (!picked.includes(c)) picked.push(c); $('#rf-cats', b).innerHTML = catChips(); };
    $('#rf-addcat', b).onclick = addCat;
    $('#rf-newcat', b).onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); addCat(); } };
    $('#rf-save', b).onclick = async () => {
      const title = $('#rf-title', b).value.trim(); if (!title) { $('#rf-title', b).classList.add('bad'); $('#rf-title', b).focus(); return; }
      const ing = $('#rf-ing', b).value.split('\n').map(parseIng).filter(Boolean).map(i => ({ a: i.a, u: i.u, n: i.n, c: i.c }));
      const time = Math.max(0, Math.min(600, parseInt($('#rf-time', b).value, 10) || 0)) || null;
      const work = Math.max(0, Math.min(600, parseInt($('#rf-work', b).value, 10) || 0)) || null;
      if (work && time && work > time) { $('#rf-work', b).classList.add('bad'); $('#rf-work', b).focus(); toast('Die Arbeit dauert länger als die Zeit insgesamt.'); return; }
      const meal = RLISTS.map(x => x[0]).filter(k => lists.includes(k));
      const doc = Object.assign(r ? stripId(r) : { by: meId(), at: nowIso(), fav: false }, { title, serv: Math.max(1, Math.min(12, parseInt($('#rf-serv', b).value, 10) || 2)), ing, steps: $('#rf-steps', b).value.trim(), tags: picked.slice(), air: $('#rf-air', b).value.trim() || null, time, work, meal });
      /* andere Zutaten oder Portionen: geschätzte Nährwerte neu schätzen lassen, eigene bleiben */
      if (r && r.nw && r.nw.src !== 'hand' && (JSON.stringify(r.ing || []) !== JSON.stringify(ing) || (+r.serv || 2) !== doc.serv)) delete doc.nw;
      const rid = id || nid();
      if (await put('recipes/' + rid, doc)) { closeSheet(); toast(r ? 'Rezept gespeichert' : `${title} angelegt`); if (!r) { S.essen = 'rezepte'; if (!meal.includes(S.recList || 'main')) { S.recList = meal[0]; S.recCat = ''; saveRecFilter(); } schedule(); } }
    };
  });
}

/* ---------- Album ---------- */
function albumSheet() {
  const render = () => {
    const un = (S.album && S.album.unlocked) || {}; const wear = S.album && S.album.wear;
    return `<p class="hint">${esc(catName())} sammelt Accessoires, wenn ihr dranbleibt. Tippt auf eins, damit sie es trägt.</p><div class="album">${ALBUM.map((a, i) => { const ok = !!un[a.k]; return `<div class="acard${ok ? '' : ' lock'}${wear === a.k ? ' wear' : ''}">${catSit('al' + i, { mood: ok ? 'happy' : 'closed', acc: a.k })}<b>${esc(a.name)}</b><small>${ok ? (un[a.k] === today() ? 'Heute freigeschaltet' : 'Seit ' + esc(fmtShort(un[a.k]))) : esc(a.how)}</small>${ok ? `<button type="button" class="btn ${wear === a.k ? 'warm' : 'alt'} needs-write" data-wear="${a.k}">${wear === a.k ? 'Trägt sie gerade' : 'Anziehen'}</button>` : ''}</div>`; }).join('')}</div>${wear ? '<div class="actions needs-write"><button type="button" class="btn ghost" data-wear="">Ohne Accessoire</button></div>' : ''}`;
  };
  openSheet('Sammelalbum', '<div id="alb"></div>', b => {
    const box = $('#alb', b); box.innerHTML = render();
    box.onclick = async ev => { const x = ev.target.closest('[data-wear]'); if (!x || S.readOnly) return; const al = S.album || {}; await put('config/album', { unlocked: al.unlocked || {}, wear: x.dataset.wear || null }); };
  });
  S.sheet.refresh = () => { const el = $('#alb'); if (el) el.innerHTML = render(); };
}

/* ---------- Einstellungen ---------- */
function drawGoogle() {
  const box = $('#st-g'); if (!box) return;
  const gc = cfg().gcal || {}; const confs = gc.cals || {}; const st = S.sstate || {};
  const cals = (st.cals || []).slice();
  for (const id of Object.keys(confs)) if (!cals.some(c => c.id === id)) cals.push({ id, name: confs[id].name || id });
  if (!S.owner) { box.innerHTML = `<p class="hint">Den Abgleich mit Google übernimmt ${esc(genOf(memberName('niklas')))} Planer.${st.at ? ` Letzter Stand: ${esc(relLow(dstr(new Date(st.at))))}, ${esc(timeOf(st.at))} Uhr.` : ''}</p>`; return; }
  let h = syncLine();
  if (cals.length) {
    h += '<p class="hint">Welche Kalender soll der Planer zeigen, und wem gehören sie?</p>';
    h += cals.map(cal => { const cf = confs[cal.id] || {}; const isHome = gc.home === cal.id; return `<div class="calrow"><label class="check" style="margin:0"><input type="checkbox" data-gshow="${esc(cal.id)}" ${isHome || cf.show ? 'checked' : ''} ${isHome ? 'disabled' : ''}><span>${esc(cf.name || cal.name)}${isHome ? '<small>Euer gemeinsamer Kalender</small>' : ''}</span></label>${isHome ? '' : `<select data-gwho="${esc(cal.id)}" aria-label="Wem gehört ${esc(cal.name)}?">${[['niklas', memberName('niklas')], ['isabell', memberName('isabell')], ['both', 'Beide'], ['info', 'Info']].map(o => `<option value="${o[0]}" ${(cf.who || 'info') === o[0] ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</select>`}</div>`; }).join('');
    h += `<label class="field"><span>Gemeinsamer Kalender („Zuhause“)</span><select id="st-home"><option value="">– noch keiner –</option>${cals.map(cal => `<option value="${esc(cal.id)}" ${gc.home === cal.id ? 'selected' : ''}>${esc(cal.name)}</option>`).join('')}</select></label>`;
  }
  h += `<details style="margin-top:10px"><summary style="font-weight:800;cursor:pointer;min-height:40px">So legst du „Zuhause“ an</summary><ol class="hint" style="padding-left:20px"><li>calendar.google.com am PC öffnen.</li><li>Links bei „Weitere Kalender“ auf + tippen, dann „Neuen Kalender erstellen“, Name „Zuhause“.</li><li>In den Einstellungen des Kalenders unter „Für bestimmte Personen freigeben“ ${esc(memberName('isabell'))} mit „Änderungen an Terminen vornehmen“ hinzufügen.</li><li>Hier „Jetzt abgleichen“ antippen – der Planer findet den Kalender dann selbst.</li></ol></details>`;
  box.innerHTML = h;
}
/* ---------- Konto (nur in der eigenen App) ---------- */
function accountSec() {
  const A = window.uzAccount; if (!A) return '';
  const own = A.isOwner(); const pm = A.partner();
  return `<div class="setsec"><h3>Konto</h3><p class="hint">Angemeldet als <b>${esc(A.email())}</b></p>
${own ? `<label class="field"><span>Zugang für die zweite Person</span><input type="email" id="st-partner" value="${esc(pm)}" placeholder="E-Mail-Adresse" autocomplete="off"></label><p class="hint">${pm ? 'Mit genau dieser E-Mail meldet sich die zweite Person an. Feld leeren, um den Zugang zu entfernen.' : 'Trag die E-Mail ein, mit der die zweite Person ein Konto anlegt.'}</p>` : ''}
<div class="actions"><button type="button" class="btn alt" id="st-out">Abmelden</button></div></div>`;
}
function wireAccount(b) {
  const A = window.uzAccount; if (!A) return;
  const pi = $('#st-partner', b);
  if (pi) pi.onchange = async () => {
    try { await A.setPartner(pi.value); toast(pi.value.trim() ? 'Zugang freigeschaltet' : 'Zugang entfernt'); }
    catch (e) { pi.classList.add('bad'); toast(e && e.code === 'bad_email' ? 'Die E-Mail sieht nicht richtig aus.' : 'Das hat nicht geklappt. Bist du online?'); }
  };
  $('#st-out', b).onclick = () => A.signOut();
}
function settingsSheet() {
  const g = goal(), wc = wasteCfg();
  const stores = S.stores.slice().sort((a, b) => (STORE_ORDER[a.id] || 9) - (STORE_ORDER[b.id] || 9));
  const html = `<div class="setsec" style="margin-top:2px"><h3>Du</h3><div class="field"><span>Wer benutzt dieses Gerät?</span><div class="seg" data-seg="me">${[['niklas', memberName('niklas')], ['isabell', memberName('isabell')]].map(o => segBtn(o, meId())).join('')}</div></div>
<label class="check"><input type="checkbox" id="st-anim" ${myPrefs().anim === false ? '' : 'checked'}><span>Animationen zeigen</span></label></div>
<div class="setsec needs-write"><h3>Namen</h3><div class="row2"><label class="field"><span>Person 1</span><input id="st-n1" value="${esc(memberName('niklas'))}"></label><label class="field"><span>Person 2</span><input id="st-n2" value="${esc(memberName('isabell'))}"></label></div><label class="field"><span>Name der Katze</span><input id="st-cat" value="${esc(catName())}"></label></div>
<div class="setsec needs-write"><h3>Teamziel</h3><div class="row2"><label class="field"><span>Leckerli fürs Glas</span><input type="number" inputmode="numeric" min="10" max="2000" id="st-target" value="${esc(g.target)}"></label><label class="field"><span>Belohnung</span><input id="st-reward" value="${esc(g.reward)}"></label></div><button type="button" class="btn alt" data-act="album">Sammelalbum ansehen</button></div>
<div class="setsec needs-write"><h3>Müllabfuhr</h3><div class="field"><span>Wer stellt raus?</span><div class="seg" data-seg="wwho">${[['any', 'Egal wer'], ['rotate', 'Abwechselnd'], ['niklas', memberName('niklas')], ['isabell', memberName('isabell')]].map(o => segBtn(o, wc.who)).join('')}</div></div><label class="field"><span>Erinnerung am Vorabend um</span><input type="time" id="st-wtime" value="${esc(wc.time)}"></label>${Object.keys(WASTE).map(k => `<label class="check" style="margin:6px 0"><input type="checkbox" data-swt="${k}" ${wc.types[k] !== false ? 'checked' : ''}><span style="display:flex;gap:8px;align-items:center">${binSvg(k)} ${esc(WASTE[k].name)}</span></label>`).join('')}</div>
<div class="setsec"><h3>Märkte &amp; Prospekte</h3>${stores.map(st => `<div class="card" style="margin:10px 0"><b>${esc(st.name)} ${esc(st.place || '')}</b><label class="field needs-write"><span>Link zum Prospekt</span><input data-surl="${esc(st.id)}" value="${esc(st.url || '')}" inputmode="url"></label><button type="button" class="chipbtn needs-write" data-act="order" data-id="${esc(st.id)}">Gang-Reihenfolge anpassen</button></div>`).join('') || '<p class="hint">Noch keine Märkte eingetragen.</p>'}</div>
<div class="setsec"><h3>Google Kalender</h3><div id="st-g"></div></div>
${APP ? accountSec() : ''}
<div class="setsec"><h3>Gut zu wissen</h3><p class="hint">${APP ? 'Eure Daten liegen in eurem eigenen Firebase-Projekt. Sehen und ändern können sie nur die Konten, die im Haushalt freigeschaltet sind.' : 'Alles, was ihr hier eintragt – auch Finanzen und Belegfotos –, sehen nur Personen, die den Planer bearbeiten dürfen. Teilt ihn deshalb nur per E-Mail-Einladung mit „Kann bearbeiten“, nicht über „Jeder mit dem Link“.'}</p></div>`;
  openSheet('Einstellungen', html, b => {
    wireSeg(b, async (name, v) => {
      if (name === 'me') await saveMe({ member: v });
      if (name === 'wwho') { if (await saveCfg({ waste: { who: v } })) syncSoon(); }
    });
    $('#st-anim', b).onchange = async ev => { document.body.classList.toggle('noanim', !ev.target.checked); await saveMe({ anim: ev.target.checked }); };
    $('#st-n1', b).onchange = ev => { const v = ev.target.value.trim(); if (v) saveCfg({ members: { niklas: { name: v } } }); };
    $('#st-n2', b).onchange = ev => { const v = ev.target.value.trim(); if (v) saveCfg({ members: { isabell: { name: v } } }); };
    $('#st-cat', b).onchange = ev => { const v = ev.target.value.trim(); if (v) saveCfg({ cat: { name: v } }); };
    $('#st-target', b).onchange = ev => { const v = parseInt(ev.target.value, 10); if (v >= 10) saveCfg({ goal: { target: Math.min(2000, v) } }); };
    $('#st-reward', b).onchange = ev => { const v = ev.target.value.trim(); if (v) saveCfg({ goal: { reward: v } }); };
    $('#st-wtime', b).onchange = ev => { if (ev.target.value) saveCfg({ waste: { time: ev.target.value } }).then(syncSoon); };
    $$('[data-swt]', b).forEach(x => { x.onchange = () => saveCfg({ waste: { types: { [x.dataset.swt]: x.checked } } }).then(syncSoon); });
    $$('[data-surl]', b).forEach(x => { x.onchange = () => { const st = S.stores.find(s => s.id === x.dataset.surl); if (st) put('stores/' + st.id, Object.assign(stripId(st), { url: x.value.trim() })); }; });
    const gbox = $('#st-g', b);
    gbox.addEventListener('change', async ev => {
      const t = ev.target;
      if (t.dataset.gshow) { const id = t.dataset.gshow; const nm = (((S.sstate || {}).cals || []).find(c => c.id === id) || {}).name || ''; await saveCfg({ gcal: { cals: { [id]: { show: t.checked, name: (calConf(id).name || nm) } } } }); syncSoon(); }
      else if (t.dataset.gwho) { await saveCfg({ gcal: { cals: { [t.dataset.gwho]: { who: t.value } } } }); }
      else if (t.id === 'st-home') { await saveCfg({ gcal: { home: t.value || null } }); syncSoon(); }
    });
    drawGoogle();
    if (APP) wireAccount(b);
  });
  S.sheet.refresh = () => { const el = $('#st-g'); if (el && !el.contains(document.activeElement)) drawGoogle(); };
}

/* ---------- Sonntagsplanung ---------- */
function wizard() {
  if (S.readOnly) return;
  S.wiz = { step: 1, start: planStart(), items: [], slot: 'main' };
  openSheet('Wochenplanung', '<div id="wiz"></div>', b => {
    renderWiz();
    b.onchange = async ev => {
      const sel = ev.target.closest('[data-wmeal]'); const sl = (S.wiz && S.wiz.slot) || 'main';
      if (sel) {
        const d = sel.dataset.wmeal, v = sel.value, fin = $(`[data-wfree="${d}"]`, b);
        if (v === '__free') { fin.hidden = false; fin.focus(); return; }
        fin.hidden = true;
        if (!v) { if (mealOf(d, sl)) await del('meals/' + mealKey(d, sl)); return; }
        const r = recipeById(v); if (r) await put('meals/' + mealKey(d, sl), mealDoc(d, sl, { rid: v, title: r.title, serv: r.serv || 2, by: meId(), at: nowIso(), listed: false }));
        return;
      }
      const fr = ev.target.closest('[data-wfree]');
      if (fr) { const d = fr.dataset.wfree, v = fr.value.trim(); if (v) await put('meals/' + mealKey(d, sl), mealDoc(d, sl, { rid: null, title: v, serv: null, by: meId(), at: nowIso(), listed: false })); else if (mealOf(d, sl)) await del('meals/' + mealKey(d, sl)); }
    };
    b.onclick = async ev => {
      const w = S.wiz; if (!w) return;
      const nav = ev.target.closest('[data-wnav]');
      if (nav) {
        if (nav.dataset.wadd) {
          const sel = $$('[data-wi]', b).filter(x => x.checked).map(x => w.items[+x.dataset.wi]);
          if (sel.length) { await addItems(sel); toast(`${sel.length} Zutaten auf der Liste`); }
          for (let i = 0; i < 7; i++) for (const sl of MSLOTS) { const m = mealOf(addDays(w.start, i), sl[0]); if (m && m.rid && !m.listed) await put('meals/' + m.id, Object.assign(stripId(m), { listed: true })); }
        }
        w.step = +nav.dataset.wnav; renderWiz(); $('.sheet').scrollTop = 0; return;
      }
      const ws = ev.target.closest('[data-wslot]');
      if (ws) { w.slot = ws.dataset.wslot; renderWiz(); return; }
      const ww = ev.target.closest('[data-wwho]');
      if (ww) { const t = S.tasks.find(x => x.id === ww.dataset.wwho); if (t) { await put('tasks/' + t.id, Object.assign(stripId(t), { who: ww.dataset.v })); syncSoon(); } return; }
      if (ev.target.closest('[data-wfinish]')) { const start = w.start; const ok = await saveCfg({ planned: start }); closeSheet(); if (ok) celebrate(meId(), `Woche geplant – ${catName()} ist stolz auf euch!`); }
    };
  });
  S.sheet.refresh = () => { if (S.wiz && S.wiz.step >= 3) renderWiz(); };
}
function renderWiz() {
  const w = S.wiz; const box = $('#wiz'); if (!w || !box) return;
  const days = []; for (let i = 0; i < 7; i++) days.push(addDays(w.start, i));
  let h = `<div class="steps" aria-label="Schritt ${w.step} von 4">${[1, 2, 3, 4].map(i => `<i class="${i <= w.step ? 'on' : ''}"></i>`).join('')}</div>`;
  if (w.step === 1) {
    const sl = w.slot || 'main';
    h += `<h3 class="wh">Was gibt's zu essen?</h3><p class="hint">Woche ab ${esc(fmtLong(w.start))}. Wählt für jeden Tag ein Rezept oder schreibt etwas Eigenes – oben wechselt ihr zwischen den Mahlzeiten.</p>`;
    h += `<div class="seg wizslot" role="group" aria-label="Mahlzeit">${MSLOTS.map(([k, lab]) => `<button type="button" data-wslot="${k}" aria-pressed="${sl === k}">${esc(lab)}</button>`).join('')}</div>`;
    const recs = S.recipes.filter(r => inList(r, sl)).sort(byTitle);
    const ph = sl === 'fr' ? 'z. B. Brötchen vom Bäcker' : sl === 'km' ? 'z. B. Reste, Obst' : 'z. B. Reste, Essen gehen';
    h += days.map(d => { const m = mealOf(d, sl); const free = m && !m.rid && m.title; return `<div class="field"><span>${esc(fmtShort(d))}</span><select data-wmeal="${d}" aria-label="${esc(slotLabel(sl))} am ${esc(fmtLong(d))}"><option value="">– nichts geplant –</option>${recs.map(r => `<option value="${esc(r.id)}" ${m && m.rid === r.id ? 'selected' : ''}>${esc(r.title)}</option>`).join('')}<option value="__free" ${free ? 'selected' : ''}>Eigener Text …</option></select><input class="inp" data-wfree="${d}" placeholder="${ph}" value="${free ? esc(m.title) : ''}" ${free ? '' : 'hidden'}></div>`; }).join('');
    h += '<div class="actions"><button type="button" class="btn" data-wnav="2">Weiter</button></div>';
  } else if (w.step === 2) {
    const meals = [].concat(...days.map(d => MSLOTS.map(sl => mealOf(d, sl[0])))).filter(m => m && m.rid && recipeById(m.rid) && !m.listed);
    w.items = aggregate([].concat(...meals.map(m => scaleIng(recipeById(m.rid), m.serv).map(i => Object.assign(i, { src: recipeById(m.rid).title })))));
    h += '<h3 class="wh">Was muss eingekauft werden?</h3>';
    h += w.items.length ? `<p class="hint">${S.stock.length ? 'Was laut Vorrat schon da ist, hat keinen Haken. ' : ''}Haken weg bei allem, was ihr schon habt.</p><div class="list">${w.items.map((it, i) => ingRow(it, i, 'data-wi', false, stockInfo(it))).join('')}</div>` : '<p class="empty">Keine neuen Zutaten – entweder steht schon alles auf der Liste oder es sind keine Rezepte geplant.</p>';
    h += `<div class="actions"><button type="button" class="btn alt" data-wnav="1">Zurück</button><button type="button" class="btn" data-wnav="3" ${w.items.length ? 'data-wadd="1"' : ''}>${w.items.length ? 'Auf die Liste und weiter' : 'Weiter'}</button></div>`;
  } else if (w.step === 3) {
    const end = addDays(w.start, 6);
    const ts = S.tasks.filter(t => !t.done && t.title && t.due && t.due >= w.start && t.due <= end).sort((a, b) => a.due.localeCompare(b.due) || byTitle(a, b));
    const wt = wasteTasks().filter(t => t.due >= w.start && t.due <= end);
    const pts = { niklas: 0, isabell: 0 };
    for (const t of ts) { const x = taskWho(t); const p = t.pts || 1; if (x === 'niklas' || x === 'isabell') pts[x] += p; if (x === 'both') { pts.niklas += p; pts.isabell += p; } }
    h += `<h3 class="wh">Wer macht was?</h3><p class="hint">Verteilt die Aufgaben der Woche. Leckerli bisher: ${esc(memberName('niklas'))} ${pts.niklas} · ${esc(memberName('isabell'))} ${pts.isabell}</p>`;
    h += ts.length ? `<div class="list">${ts.map(t => `<div class="card" style="padding:12px 14px"><b>${esc(t.title)}</b><p class="hint" style="margin:2px 0 8px">${esc(relDay(t.due))}${t.time ? ', ' + esc(t.time) + ' Uhr' : ''} · ${t.pts || 1} Leckerli</p><div class="seg">${[['niklas', memberName('niklas')], ['isabell', memberName('isabell')], ['both', 'Beide'], ['any', 'Egal']].map(o => `<button type="button" data-wwho="${esc(t.id)}" data-v="${o[0]}" aria-pressed="${(t.who || 'any') === o[0]}">${esc(o[1])}</button>`).join('')}</div></div>`).join('')}</div>` : '<p class="empty">Diese Woche stehen keine Aufgaben mit Datum an.</p>';
    if (wt.length) h += `<p class="hint" style="margin-top:12px">Müll: ${wt.map(t => `${esc(WASTE[t.waste.t].name)} ${esc(relDay(t.due).toLowerCase() === 'heute' ? 'heute Abend' : fmtShort(t.due) + ' abends')}`).join(', ')} · ${esc(whoLabel(wasteCfg().who))}</p>`;
    h += '<div class="actions"><button type="button" class="btn alt" data-wnav="2">Zurück</button><button type="button" class="btn" data-wnav="4">Weiter</button></div>';
  } else {
    const its = calItems(w.start, addDays(w.start, 6)).filter(i => i.kind !== 'task');
    const g = groupBy(its, 'day');
    h += '<h3 class="wh">Termine der Woche</h3>';
    h += its.length ? days.filter(d => g[d]).map(d => `<div class="aday">${esc(fmtLong(d))}</div><div class="agenda">${g[d].sort(itemSort).map(it => aItem(it, true)).join('')}</div>`).join('') : '<p class="empty">Keine Termine – eine ruhige Woche.</p>';
    h += '<div class="actions"><button type="button" class="btn alt" data-wnav="3">Zurück</button><button type="button" class="btn warm" data-wfinish="1">Woche ist geplant</button></div>';
  }
  box.innerHTML = h;
}
