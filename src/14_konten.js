/* ---------- Konten unter Finanzen: der Haushalt plus eigene Konten (z. B. Baukonto, Urlaub) ----------
   Ein Konto ist ein Dokument konten/<id>: Name, Farbe, Ziel (kein Ziel, Sparziel oder Budget), Bereiche.
   Seine Einträge liegen wie alle anderen unter money/ und tragen das Feld konto = ID des Kontos:
   - Ausgabe (kind 'exp'): bezahlt von Niklas oder Isabell (geteilt wie im Haushalt) oder „vom Konto“ (payer 'konto')
   - Einzahlung (kind 'ein'): jemand zahlt Geld aufs Konto ein
   Was ihr euch gegenseitig schuldet, rechnet der Planer über alle Konten. Ausgaben vom Konto und
   Einzahlungen ändern daran nichts. Einträge ohne (gültiges) Konto gehören zum Haushalt. */
const KCOLS = [['#C99419', 'Gold'], ['#7A5440', 'Braun'], ['#3E8FB0', 'Blau'], ['#8E5BB5', 'Lila'], ['#5E9B4F', 'Grün'], ['#C4513A', 'Rot']];
const AREACOLS = ['#3E8FB0', '#7A5440', '#8E5BB5', '#5E9B4F', '#D9742E', '#C4513A', '#2C8A8F', '#C99419', '#4F6D8F', '#D8456B'];
const KGOALS = [['none', 'Kein Ziel'], ['spar', 'Sparziel'], ['budget', 'Budget']];
const fmtEur0 = c => (Math.round((c || 0) / 100)).toLocaleString('de-DE', { style: 'currency', currency: 'EUR', minimumFractionDigits: 0, maximumFractionDigits: 0 });
const kontoList = () => (S.konten || []).slice().sort((a, b) => String(a.at || '').localeCompare(String(b.at || '')) || String(a.name || '').localeCompare(String(b.name || ''), 'de'));
const kontoOf = id => (id ? (S.konten || []).find(k => k.id === id) || null : null);
const kontoName = id => (id ? ((kontoOf(id) || {}).name || 'Konto') : 'Haushalt');
const kontoCol = k => (k && KCOLS.some(c => c[0] === k.col) ? k.col : KCOLS[0][0]);
/* Konto eines Eintrags; null = Haushalt (auch, wenn es das Konto nicht mehr gibt) */
const kOf = x => (x && x.konto && kontoOf(x.konto) ? x.konto : null);
const kAreas = k => (k && Array.isArray(k.areas) ? k.areas.filter(a => typeof a === 'string' && a.trim()) : []);
const areaCol = (k, a) => { const i = kAreas(k).indexOf(a); return i < 0 ? '#8B9995' : AREACOLS[i % AREACOLS.length]; };
const monLabel = ym => { const p = String(ym).split('-').map(Number); return `${MON[p[1] - 1]} ${p[0]}`; };
const monthsTo = ym => { const p = String(ym).split('-').map(Number); const c = today().slice(0, 7).split('-').map(Number); return (p[0] * 12 + p[1]) - (c[0] * 12 + c[1]); };
function parseMonth(v) {
  const s = String(v == null ? '' : v).trim(); if (!s) return '';
  const ok = (y, m) => (m >= 1 && m <= 12 && y >= 2000 && y <= 2100 ? `${y}-${pad(m)}` : null);
  let m = s.match(/^(\d{4})-(\d{1,2})$/); if (m) return ok(+m[1], +m[2]);
  m = s.match(/^(\d{1,2})\s*[./-]\s*(\d{4})$/); if (m) return ok(+m[2], +m[1]);
  return null;
}
function kontoStats(id) {
  const st = { ein: 0, from: { niklas: 0, isabell: 0 }, vomKonto: 0, spent: 0, byArea: {}, rows: [] };
  for (const x of S.money) {
    if (x.kind === 'da' || kOf(x) !== id) continue;
    st.rows.push(x);
    if (x.kind === 'ein') { const a = x.amt || 0; st.ein += a; if (st.from[x.from] != null) st.from[x.from] += a; }
    else if (x.kind === 'exp' && x.amt != null) {
      st.spent += x.amt; const c = x.cat || ''; st.byArea[c] = (st.byArea[c] || 0) + x.amt;
      if (x.payer === 'konto') st.vomKonto += x.amt;
    }
  }
  st.stand = st.ein - st.vomKonto;
  return st;
}

/* ---------- Ansicht ---------- */
function kontoBar() {
  const cur = kontoOf(S.konto) ? S.konto : null;
  const chip = (id, name, col) => `<button type="button" class="kchip" data-act="konto" data-id="${esc(id || '')}" aria-pressed="${(id || null) === cur}" style="--c:${col}"><i></i><span>${esc(name)}</span></button>`;
  return `<nav class="kbar" aria-label="Konten">${chip(null, 'Haushalt', 'var(--teal2)')}${kontoList().map(k => chip(k.id, k.name || 'Konto', kontoCol(k))).join('')}<button type="button" class="kchip kadd needs-write" data-act="kontonew" aria-label="Neues Konto anlegen">${ICON.plus}</button></nav>`;
}
/* Hinweis auf Belege, bei denen der Betrag noch fehlt */
function pendNote(pend) {
  if (!pend.length) return '';
  return `<div class="note pendnote"><span>${pend.length === 1 ? 'Ein Beleg wartet' : pend.length + ' Belege warten'} noch auf den Betrag.${S.sample ? '' : ' Tippt ihn an, um ihn selbst einzutragen.'}</span>${S.sample ? `<button type="button" class="btn needs-write" data-act="readpending" ${S.reading ? 'disabled' : ''}>${S.reading ? `${KI} liest …` : `Mit ${KI} auslesen`}</button>` : ''}</div>`;
}
function areaRows(k, st) {
  const ks = Object.keys(st.byArea).filter(a => st.byArea[a] > 0).sort((a, b) => st.byArea[b] - st.byArea[a]);
  return ks.map(a => { const c = a ? areaCol(k, a) : '#8B9995'; return `<div class="bud"><span class="bl"><i style="--c:${c}"></i>${esc(a || 'Ohne Bereich')}</span><span class="bv">${fmtEur(st.byArea[a])}</span><span class="bb"><span style="width:${(st.byArea[a] / st.spent * 100).toFixed(1)}%;background:${c}"></span></span></div>`; }).join('');
}
function renderKonto(id) {
  const k = kontoOf(id); const st = kontoStats(id); const col = kontoCol(k); const nm = k.name || 'Konto';
  const goal = k.goal === 'spar' || k.goal === 'budget' ? k.goal : 'none';
  const target = k.target > 0 ? k.target : 0;
  const edit = `<button type="button" class="iconbtn alt needs-write" data-act="kontoedit" data-id="${esc(id)}" aria-label="Konto „${esc(nm)}“ bearbeiten">${ICON.sliders}</button>`;
  const head = (label, first) => `<div class="khead"><p class="hint" style="margin:0">${esc(label)}</p>${first ? edit : ''}</div>`;
  const stand = first => `<div class="card kcard" style="--c:${col}">${head(goal === 'spar' ? 'Auf dem Konto' : `${nm} · auf dem Konto`, first)}
<p class="kstand${st.stand < 0 ? ' neg' : ''}">${fmtEur(st.stand)}</p>
<div class="kfrom">${['niklas', 'isabell'].map(p => `<div><small>${esc(memberName(p))} hat eingezahlt</small><b>${fmtEur(st.from[p])}</b></div>`).join('')}</div>
${st.vomKonto ? `<p class="hint" style="margin:10px 0 0">Vom Konto bezahlt: ${fmtEur(st.vomKonto)}</p>` : ''}
<div class="actions kact needs-write"><button type="button" class="chipbtn" data-act="einnew" data-id="${esc(id)}">${ICON.plus} Einzahlung</button><button type="button" class="chipbtn" data-act="kexp" data-id="${esc(id)}">${ICON.plus} Ausgabe</button></div></div>`;
  let h = '';
  if (goal === 'spar') {
    const saved = st.ein; const r = target ? saved / target : 0; const left = Math.max(0, target - saved);
    let note = '';
    if (target && saved >= target) note = 'Geschafft – euer Sparziel ist erreicht!';
    else if (target && k.until && monthsTo(k.until) > 0) {
      const p = k.until.split('-').map(Number);
      note = `Noch ${fmtEur0(Math.ceil(left / monthsTo(k.until) / 100) * 100)} im Monat, dann klappt es bis ${MON[p[1] - 1]}${p[0] === +today().slice(0, 4) ? '' : ' ' + p[0]}.`;
    } else if (target) note = `Bis zum Ziel fehlen noch ${fmtEur0(left)}.`;
    h += `<div class="card kgoal" style="--c:${col}">${head(`Sparziel · ${nm}`, true)}<p class="big">${fmtEur0(saved)} <span>von ${fmtEur0(target)}</span></p>
<span class="kprog"><span style="width:${Math.min(100, r * 100).toFixed(1)}%"></span></span>
<div class="kgl"><span>${Math.min(100, Math.floor(r * 100))} % geschafft</span>${k.until ? `<span>bis ${esc(monLabel(k.until))}</span>` : ''}</div>
${note ? `<p class="note knote">${esc(note)}</p>` : ''}</div>`;
    h += stand(false);
  } else {
    h += stand(true);
    if (goal === 'budget') {
      const r = target ? st.spent / target : 0; const left = target - st.spent;
      const bc = r > 1 ? 'var(--danger)' : r > 0.9 ? 'var(--orange)' : col;
      h += `<div class="card kgoal" style="--c:${col}"><p class="hint" style="margin:0">Budget · ${esc(nm)}</p><p class="big">${fmtEur0(st.spent)} <span>von ${fmtEur0(target)}</span></p>
<span class="kprog"><span style="width:${Math.min(100, r * 100).toFixed(1)}%;background:${bc}"></span></span>
<p class="hint" style="margin:6px 0 0">${Math.floor(r * 100)} % ausgegeben · ${left >= 0 ? `noch ${fmtEur0(left)} übrig` : `${fmtEur0(-left)} über dem Budget`}</p>${areaRows(k, st)}</div>`;
    }
  }
  if (goal !== 'budget' && Object.keys(st.byArea).some(a => a && st.byArea[a] > 0)) h += `<div class="card kgoal"><p class="hint" style="margin:0">Ausgegeben</p><p class="big">${fmtEur(st.spent)}</p>${areaRows(k, st)}</div>`;
  h += daCard(id);
  h += pendNote(st.rows.filter(x => x.kind === 'exp' && x.amt == null));
  const rows = st.rows.slice().sort((a, b) => String(b.day).localeCompare(String(a.day)) || String(b.at || '').localeCompare(String(a.at || '')));
  const lim = 30 + (S.kMore || 0);
  h += `<div class="sec"><h3>Einträge</h3><span class="cnt">${rows.length ? 'alle Monate' : ''}</span></div>`;
  h += rows.length ? `<div class="list">${rows.slice(0, lim).map(moneyRow).join('')}</div>${rows.length > lim ? `<div class="actions"><button type="button" class="chipbtn" data-act="kmore">Ältere anzeigen (${rows.length - lim})</button></div>` : ''}`
    : `<div class="card empty2">${catSit('kt', { mood: 'open' })}<p>Noch nichts auf dem Konto. Tippt auf „Einzahlung“, wenn ihr Geld zurücklegt, oder auf +, wenn ihr etwas bezahlt habt.</p></div>`;
  return h;
}

/* ---------- Blätter ---------- */
function kontoSheet(id) {
  const k = id ? kontoOf(id) : null;
  if (id && !k) { toast('Dieses Konto gibt es nicht mehr.'); return; }
  const others = kontoList().filter(o => o.id !== id);
  const used = others.map(kontoCol);
  const f = k ? plain(stripId(k)) : { name: '', col: (KCOLS.find(c => !used.includes(c[0])) || KCOLS[0])[0], goal: 'none', target: null, until: '', areas: [] };
  const st = { col: kontoCol(f), goal: ['spar', 'budget'].includes(f.goal) ? f.goal : 'none', areas: kAreas(f).slice() };
  const html = `<label class="field"><span>Name</span><input id="kf-name" value="${esc(f.name || '')}" placeholder="z. B. Baukonto, Urlaub" maxlength="30" autocomplete="off" ${k ? '' : 'autofocus'}></label>
<div class="field"><span>Farbe</span><div class="kcols" data-seg="col">${KCOLS.map(c => `<button type="button" data-v="${c[0]}" aria-pressed="${st.col === c[0]}" style="--c:${c[0]}" aria-label="${c[1]}"></button>`).join('')}</div></div>
<div class="field"><span>Ziel</span><div class="seg" data-seg="goal">${KGOALS.map(o => segBtn(o, st.goal)).join('')}</div></div>
<div id="kf-goalx"><div class="row2" id="kf-row"><label class="field"><span>Betrag</span><span class="money"><input id="kf-target" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${f.target ? esc(fmtAmt(f.target)) : ''}"><span aria-hidden="true">€</span></span></label>
<label class="field" id="kf-untilf"><span>Bis wann? <small class="opt">optional</small></span><input type="month" id="kf-until" value="${esc(f.until || '')}" placeholder="MM.JJJJ"></label></div>
<p class="hint" id="kf-gh" style="margin-top:-6px"></p></div>
<div class="field"><span>Bereiche <small class="opt">optional</small></span><div class="ktags" id="kf-tags"></div>
<div class="kadd2"><input id="kf-area" placeholder="z. B. Handwerker" maxlength="30" autocomplete="off" enterkeyhint="done" aria-label="Neuer Bereich"><button type="button" class="chipbtn" id="kf-addarea">${ICON.plus} Bereich</button></div>
<p class="hint">Damit seht ihr, wofür das Geld draufgeht – z. B. Handwerker, Material oder Unterkunft.</p></div>
<div class="actions needs-write"><button type="button" class="btn" id="kf-save">${k ? 'Speichern' : 'Konto anlegen'}</button>${k ? '<button type="button" class="btn danger" id="kf-del">Konto löschen</button>' : ''}</div>
<div id="kf-delbox"></div>`;
  openSheet(k ? 'Konto bearbeiten' : 'Neues Konto', html, b => {
    const drawGoal = () => {
      $('#kf-goalx', b).hidden = st.goal === 'none';
      $('#kf-untilf', b).hidden = st.goal !== 'spar';
      $('#kf-row', b).classList.toggle('one', st.goal !== 'spar');
      $('#kf-gh', b).textContent = st.goal === 'spar' ? 'Das Konto zeigt euch dann, wie viel ihr jeden Monat zurücklegen müsst.' : 'Ihr seht dann, wie viel vom Budget noch übrig ist.';
    };
    const drawTags = () => {
      $('#kf-tags', b).innerHTML = st.areas.length ? st.areas.map((a, i) => `<span class="ktag" style="--c:${AREACOLS[i % AREACOLS.length]}"><i></i>${esc(a)}<button type="button" data-arm="${i}" aria-label="${esc(a)} entfernen">${ICON.x}</button></span>`).join('') : '<p class="hint" style="margin:0">Noch keine Bereiche.</p>';
    };
    const addArea = quiet => {
      const i = $('#kf-area', b); const v = i.value.trim().replace(/\s+/g, ' ').slice(0, 30);
      if (!v) return true;
      if (st.areas.some(a => a.toLowerCase() === v.toLowerCase())) { if (!quiet) toast(`„${v}“ gibt es schon.`); i.value = ''; return true; }
      if (st.areas.length >= 12) { toast('Mehr als 12 Bereiche gehen nicht.'); return false; }
      st.areas.push(v); i.value = ''; drawTags();
      if (!quiet) i.focus();
      return true;
    };
    wireSeg(b, (name, v) => { if (name === 'col') st.col = v; else if (name === 'goal') { st.goal = v; drawGoal(); } });
    drawGoal(); drawTags();
    b.onclick = ev => {
      const rm = ev.target.closest('[data-arm]');
      if (rm) { st.areas.splice(+rm.dataset.arm, 1); drawTags(); return; }
      if (ev.target.closest('#kf-addarea')) addArea(false);
    };
    b.oninput = ev => { if (['kf-name', 'kf-target', 'kf-until'].includes(ev.target.id)) ev.target.classList.remove('bad'); };
    $('#kf-area', b).addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); addArea(false); } });
    $('#kf-save', b).onclick = async () => {
      const nIn = $('#kf-name', b); const name = nIn.value.trim().replace(/\s+/g, ' ');
      const bad = (el, msg) => { el.classList.add('bad'); el.focus(); toast(msg); };
      if (!name) { bad(nIn, 'Wie soll das Konto heißen?'); return; }
      if (name.toLowerCase() === 'haushalt') { bad(nIn, '„Haushalt“ gibt es schon – nehmt einen anderen Namen.'); return; }
      if (others.some(o => String(o.name || '').toLowerCase() === name.toLowerCase())) { bad(nIn, 'Ein Konto mit diesem Namen gibt es schon.'); return; }
      let target = null, until = '';
      if (st.goal !== 'none') {
        const tIn = $('#kf-target', b); target = parseMoney(tIn.value);
        if (!target) { bad(tIn, st.goal === 'spar' ? 'Wie viel wollt ihr sparen?' : 'Wie hoch ist das Budget?'); return; }
      }
      if (st.goal === 'spar') {
        const uIn = $('#kf-until', b); until = parseMonth(uIn.value);
        if (until == null) { bad(uIn, 'Bitte den Monat so eintragen: 07.2027'); return; }
      }
      if (!addArea(true)) return;
      const doc = Object.assign(k ? stripId(k) : { by: meId(), at: nowIso() }, { name, col: st.col, goal: st.goal, target, until, areas: st.areas.slice(), edBy: meId(), edAt: nowIso() });
      const key = id || nid();
      if (!(await put('konten/' + key, doc))) return;
      closeSheet(); S.konto = key; S.kMore = 0;
      toast(k ? 'Gespeichert' : `Konto „${name}“ angelegt`);
      schedule();
    };
    if (k) $('#kf-del', b).onclick = () => {
      const ents = S.money.filter(m => m.kind !== 'da' && m.konto === id);
      const rules = S.money.filter(m => m.kind === 'da' && m.konto === id);
      const parts = [ents.length ? `${ents.length} ${ents.length === 1 ? 'Eintrag' : 'Einträge'}` : '', rules.length ? `${rules.length} ${rules.length === 1 ? 'Dauerauftrag' : 'Daueraufträge'}` : ''].filter(Boolean);
      const owe = ents.some(e => e.kind === 'exp' && e.payer !== 'konto' && e.split && e.split.o > 0);
      $('#kf-delbox', b).innerHTML = `<div class="note kdel"><p>${parts.length ? `Damit verschwinden auch ${parts.join(' und ')}.` : 'Auf dem Konto ist nichts eingetragen.'}${owe ? ' Was ihr euch durch diese Ausgaben schuldet, fällt dann weg.' : ''}</p><button type="button" class="btn danger" id="kf-del2">Ja, „${esc(k.name || 'Konto')}“ löschen</button></div>`;
      $('#kf-del2', b).scrollIntoView({ block: 'nearest' });
      $('#kf-del2', b).onclick = async () => {
        const kold = stripId(k); const olds = rules.concat(ents).map(m => [m.id, stripId(m)]);
        closeSheet(); S.konto = null; schedule();
        /* erst die Daueraufträge, damit währenddessen nichts Neues eingetragen wird */
        let ok = (await Promise.all(rules.map(m => del('money/' + m.id)))).every(Boolean);
        if (ok) ok = (await Promise.all(ents.map(m => del('money/' + m.id)))).every(Boolean);
        if (ok) ok = await del('konten/' + id);
        if (!ok) { toast('Löschen hat nicht ganz geklappt – bitte nochmal versuchen.'); return; }
        let undone = false;
        toast(`Konto „${kold.name || 'Konto'}“ gelöscht`, async () => {
          undone = true;
          await put('konten/' + id, kold);
          await Promise.all(olds.map(o => put('money/' + o[0], o[1])));
          S.konto = id; schedule();
        });
        const pics = [].concat(...olds.map(o => rcList(o[1]).map(r => r.id)));
        if (pics.length && S.assets) setTimeout(() => {
          if (undone) return;
          for (const aid of pics) if (!S.money.some(m => rcList(m).some(r => r.id === aid))) S.assets.delete(aid).catch(() => {});
        }, 9000);
      };
    };
  });
}
/* Einzahlung aufs Konto */
function einSheet(id, kid) {
  const x = id ? S.money.find(m => m.id === id && m.kind === 'ein') : null;
  if (id && !x) { toast('Diese Einzahlung gibt es nicht mehr.'); return; }
  const ks = kontoList(); if (!ks.length && !x) { toast('Legt zuerst ein Konto an.'); return; }
  /* gibt es das Konto nicht mehr, lässt sich die Einzahlung trotzdem öffnen und löschen */
  const st = { konto: kOf(x) || (kontoOf(kid) ? kid : ks.length ? ks[0].id : null), from: x ? (x.from === 'isabell' ? 'isabell' : 'niklas') : meId() };
  const html = `${daNote(x)}${ks.length > 1 ? `<div class="field"><span>Auf welches Konto?</span><div class="seg" data-seg="konto">${ks.map(k => segBtn([k.id, k.name || 'Konto'], st.konto)).join('')}</div></div>` : ''}
<label class="field"><span>Betrag</span><span class="money"><input id="ef-amt" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${x ? esc(fmtAmt(x.amt)) : ''}" ${x ? '' : 'autofocus'}><span aria-hidden="true">€</span></span></label>
<div class="field"><span>Wer zahlt ein?</span><div class="seg" data-seg="from">${['niklas', 'isabell'].map(p => segBtn([p, memberName(p)], st.from)).join('')}</div><p class="hint" id="ef-h"></p></div>
<label class="field"><span>Datum</span><input type="date" id="ef-day" value="${esc((x && x.day) || today())}"></label>
<label class="field"><span>Notiz</span><input id="ef-note" value="${esc((x && x.note) || '')}" placeholder="optional"></label>
<div class="actions needs-write"><button type="button" class="btn" id="ef-save">${x ? 'Speichern' : 'Einzahlung eintragen'}</button>${x ? '<button type="button" class="btn danger" id="ef-del">Löschen</button>' : ''}</div>`;
  openSheet(x ? 'Einzahlung' : 'Neue Einzahlung', html, b => {
    const hint = () => { $('#ef-h', b).textContent = st.konto ? `Geht aufs Konto „${kontoName(st.konto)}“ – ändert nichts daran, was ihr euch schuldet.` : 'Das Konto dieser Einzahlung gibt es nicht mehr.'; };
    wireSeg(b, (name, v) => { if (name === 'konto') st.konto = v; else if (name === 'from') st.from = v; hint(); });
    hint();
    b.oninput = ev => { if (ev.target.id === 'ef-amt') ev.target.classList.remove('bad'); };
    $('#ef-save', b).onclick = async () => {
      const aIn = $('#ef-amt', b); const amt = parseMoney(aIn.value);
      if (!amt) { aIn.classList.add('bad'); aIn.focus(); toast('Wie viel wurde eingezahlt?'); return; }
      if (!kontoOf(st.konto)) { toast('Legt zuerst ein Konto an.'); return; }
      const doc = Object.assign(x ? stripId(x) : { kind: 'ein', title: '', by: meId(), at: nowIso() }, { kind: 'ein', konto: st.konto, amt, from: st.from, day: $('#ef-day', b).value || today(), note: $('#ef-note', b).value.trim(), edBy: meId(), edAt: nowIso() });
      if (!(await put('money/' + (id || nid()), doc))) return;
      closeSheet(); S.konto = st.konto;
      toast(x ? 'Gespeichert' : `${fmtEur(amt)} aufs Konto „${kontoName(st.konto)}“ eingezahlt`);
      schedule();
    };
    if (x) $('#ef-del', b).onclick = async () => { const old = stripId(x); if (await del('money/' + id)) { closeSheet(); toast('Einzahlung gelöscht', () => put('money/' + id, old)); } };
  });
}
