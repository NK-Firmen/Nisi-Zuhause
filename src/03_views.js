/* ---------- Gesamtdarstellung ---------- */
function renderAll() {
  document.body.classList.toggle('ro', !!S.readOnly);
  document.body.classList.toggle('noanim', myPrefs().anim === false);
  renderBand();
  renderTopNote();
  if (S.avail !== 'ok') return;
  runStanding();
  runRecipePack();
  runNutriFill();
  if (S.tab === 'heute') renderHeute();
  else if (S.tab === 'kal') renderKal();
  else if (S.tab === 'einkauf') renderShop();
  else if (S.tab === 'essen') renderEssen();
  else if (S.tab === 'mehr') renderMehr();
  updateBadge();
  if (S.sheet && typeof S.sheet.refresh === 'function') { try { S.sheet.refresh(); } catch (e) { console.error(e); } }
}
function renderTopNote() {
  const el = $('#topnote'); let h = '';
  if (APP && (S.avail === 'none' || S.avail === 'nodb')) {
    h = '<div class="card" style="margin-top:8px"><b>Die App konnte eure Daten nicht laden.</b><p class="hint">Bitte schließe sie und öffne sie neu. Bist du online?</p></div>';
  } else if (S.avail === 'none' || S.avail === 'nodb') {
    h = `<div class="card" style="margin-top:8px"><b>Hier wohnen eure gemeinsamen Daten.</b><p class="hint">Damit der Planer sie laden kann, musst du bei Claude angemeldet sein und Zugriff auf diese Seite haben. ${S.avail === 'none' ? 'Öffne den Planer bitte über seinen Claude-Link.' : 'Wenn Niklas dich per E-Mail eingeladen hat, melde dich mit genau dieser Adresse an.'}</p></div>`;
  } else if (S.avail === 'wait' && S.slow) {
    h = '<div class="note">Eure Daten lassen gerade auf sich warten. Bist du online?</div>';
  } else if (S.avail === 'ok' && S.slow && !(S.loaded.has('tasks') && S.loaded.has('cfg'))) {
    h = '<div class="note">Eure Daten sind gerade nicht erreichbar – was du siehst, ist vielleicht nicht aktuell.</div>';
  }
  if (S.readOnly) h += '<div class="note">Du kannst den Planer ansehen, aber nichts ändern.</div>';
  if (el.innerHTML !== h) el.innerHTML = h;
}
function renderBand() {
  const h = new Date().getHours();
  const greet = h < 5 ? 'Gute Nacht' : h < 11 ? 'Guten Morgen' : h < 17 ? 'Hallo' : h < 22 ? 'Guten Abend' : 'Gute Nacht';
  const nm = S.avail === 'ok' ? memberName(meId()) : '';
  const titles = { heute: nm ? `${greet}, ${nm}!` : `${greet}!`, kal: 'Kalender', einkauf: 'Einkauf', essen: 'Essen & Rezepte', mehr: 'Mehr', geld: 'Finanzen', vertraege: 'Verträge & Fristen', pinnwand: 'Pinnwand', listen: 'Checklisten', vorrat: 'Vorrat' };
  $('#hello').textContent = titles[S.sub || S.tab] || 'Unser Zuhause';
  let sub = fmtLong(today());
  if (S.tab === 'einkauf') { const n = S.shop.filter(x => !x.k).length; sub = n ? `${n} ${n === 1 ? 'Sache' : 'Sachen'} auf der Liste` : 'Die Liste ist leer'; }
  if (S.tab === 'essen') { const m = mealOf(today()); sub = m && m.title ? `Heute gibt's: ${m.title}` : 'Heute ist noch nichts geplant'; }
  if (S.tab === 'mehr' && S.avail === 'ok') sub = mehrSub();
  $('#subline').textContent = sub;
  $('#prog').hidden = S.tab !== 'heute';
  if (S.tab === 'heute') updateProgress();
}
let pgPose = null, pgRatio = -1, moveTimer = null;
function updateProgress() {
  const p = progress();
  $('#pg-done').textContent = p.done; $('#pg-all').textContent = p.all;
  const r = p.all ? p.done / p.all : 0;
  $('#pg-pct').textContent = p.all ? Math.round(r * 100) + ' %' : '–';
  $('#pg-fill').style.width = (r * 100) + '%';
  $('#pg-track').classList.toggle('full', p.all > 0 && r >= 1);
  const pose = p.all === 0 || r === 0 ? 'curl' : r >= 1 ? 'sleep' : 'walk';
  const cat = $('#pg-cat');
  if (pose !== pgPose) { cat.className = 'cat ' + pose; cat.innerHTML = pose === 'curl' ? catCurl('pg') : pose === 'sleep' ? catSleep('pg') : catWalk('pg'); pgPose = pose; }
  cat.style.left = pose === 'sleep' ? 'calc(100% - 158px)' : pose === 'curl' ? '0px' : `calc((100% - 132px) * ${r.toFixed(3)})`;
  if (pose === 'walk' && pgRatio >= 0 && r !== pgRatio) { cat.classList.add('moving'); clearTimeout(moveTimer); moveTimer = setTimeout(() => cat.classList.remove('moving'), 1150); }
  pgRatio = r;
  const n = catName();
  $('#pg-mood').textContent = S.avail !== 'ok' ? `${n} wartet auf eure Daten.`
    : p.all === 0 ? `Heute ist nichts fällig – ${n} döst.`
    : r === 0 ? `${n} schläft noch. Die erste erledigte Aufgabe weckt sie!`
    : r >= 1 ? `Alles geschafft! ${n} liegt in der Sonne.`
    : r >= 0.5 ? `Über die Hälfte – ${n} riecht schon ihr Futter.`
    : `${n} ist auf dem Weg zum Napf.`;
}

/* ---------- Aufgaben ---------- */
function renderHeute() {
  const t0 = today(); const all = openTasks();
  const late = [], tod = [], soon = [], nodate = [];
  for (const t of all) {
    if (!t.due) { nodate.push(t); continue; }
    if (t.due < t0) late.push(t); else if (t.due === t0) tod.push(t); else if (t.due <= addDays(t0, 7)) soon.push(t);
  }
  const sortT = (a, b) => String(a.due || '').localeCompare(String(b.due || '')) || String(a.time || '99').localeCompare(String(b.time || '99')) || String(a.title).localeCompare(String(b.title), 'de');
  [late, tod, soon, nodate].forEach(x => x.sort(sortT));
  const doneToday = S.log.filter(e => e.day === t0).sort((a, b) => String(b.at).localeCompare(String(a.at)));
  const sec = (title, arr, o) => (arr.length ? `<div class="sec"><h3>${title}</h3><span class="cnt">${arr.length}</span></div><div class="list">${arr.map(t => taskRow(t, o || {})).join('')}</div>` : '');
  let h = planCard() + pinNote();
  if (!S.loaded.has('tasks')) h += '<div class="empty">Lade eure Aufgaben …</div>';
  else if (!all.length && !doneToday.length) h += '<div class="empty">Noch keine Aufgaben. Tipp oben zum Beispiel „Bad putzen jeden Samstag“ ein.</div>';
  h += sec('Überfällig', late, { showDue: true }) + sec('Heute', tod) + fristSection() + sec('Die nächsten Tage', soon, { showDue: true }) + sec('Ohne Datum', nodate);
  if (doneToday.length) h += `<div class="sec"><h3>Heute erledigt</h3><span class="cnt">${doneToday.length}</span></div><div class="list">${doneToday.map(doneRow).join('')}</div>`;
  h += teamCard();
  h += '<div class="actions"><button type="button" class="btn ghost" data-act="alltasks">Alle Aufgaben verwalten</button></div>';
  $('#heute-dyn').innerHTML = h;
}
function whoChip(w, extra) {
  if (!w || w === 'any') return '';
  return `<span class="who" style="--c:${WHO_COL[w] || 'var(--info)'}"><i></i>${esc(whoLabel(w))}${extra || ''}</span>`;
}
function taskRow(t, o) {
  const w = taskWho(t);
  const meta = [];
  if (t.waste) meta.push('Abholung ' + relLow(t.waste.d));
  if (o.showDue && t.due && !t.waste) meta.push(relDay(t.due));
  if (t.time) meta.push(t.time + ' Uhr');
  if (!t.waste && t.rep && t.rep.k !== 'none') meta.push(repText(t.rep));
  if (t.note) meta.push(t.note.length > 40 ? t.note.slice(0, 40) + '…' : t.note);
  const late = t.due && t.due < today();
  return `<div class="trow${late ? ' late' : ''}"><button type="button" class="chk needs-write" data-act="done" data-id="${esc(t.id)}" aria-label="${esc(t.title)} abhaken">${ICON.paw}</button>`
    + `<button type="button" class="tmain" data-act="${t.waste ? 'wasteinfo' : 'edittask'}" data-id="${esc(t.id)}"><span class="tt">${t.waste ? binSvg(t.waste.t) : ''}${esc(t.title)}</span>`
    + `<span class="tm">${whoChip(w, t.who === 'rotate' ? ' ist dran' : '')}${meta.map(m => `<span>${esc(m)}</span>`).join('<span aria-hidden="true">·</span>')}</span></button></div>`;
}
function doneRow(e) {
  const stamp = S.justDone && S.justDone.lid === e.id && Date.now() - S.justDone.at < 1600 ? ' stamp' : '';
  return `<div class="trow done"><button type="button" class="chk needs-write${stamp}" data-act="undone" data-id="${esc(e.id)}" aria-label="${esc(e.title)} wieder öffnen">${ICON.paw}</button>`
    + `<div class="tmain"><span class="tt">${esc(e.title)}</span><span class="tm">${whoChip(e.by)}<span>${esc(timeOf(e.at))} Uhr</span><span aria-hidden="true">·</span><span>+${e.pts || 1} Leckerli</span></span></div></div>`;
}
function planCard() {
  const ps = planStart(); const d = dow(today());
  if (!S.loaded.has('cfg') || cfg().planned === ps || !(d >= 5 || d === 1)) return '';
  return `<div class="card plan">${catSit('pl', { mood: 'open' })}<div><b>Sonntagsplanung</b><p class="hint" style="margin:3px 0 10px">Essen, Einkauf, Aufgaben und Termine für die Woche ab ${esc(fmtShort(ps))} – in fünf Minuten.</p><button type="button" class="btn warm needs-write" data-act="wizard">Woche planen</button></div></div>`;
}
function teamCard() {
  const st = stats(); const g = goal(); const target = g.target || 100;
  const r = Math.min(1, st.pts / target); const reached = st.pts >= target;
  const wear = S.album && S.album.wear;
  const maxW = Math.max(1, st.week.niklas, st.week.isabell);
  const bar = k => `<div class="bar"><span>${esc(memberName(k))}</span><span class="b"><span style="width:${(st.week[k] / maxW) * 100}%;--c:${WHO_COL[k]}"></span></span><span>${st.week[k]}</span></div>`;
  return `<div class="sec"><h3>Teamziel</h3><span class="cnt">${st.streak ? `${st.streak} ${st.streak === 1 ? 'Tag' : 'Tage'} in Folge` : ''}</span></div>
<div class="card team"><div class="jarwrap">${jarSvg('t', r)}<div class="jarcat">${catSit('tm', { mood: reached ? 'happy' : 'open', acc: wear })}</div></div>
<div><p class="big">${Math.min(st.pts, target)} <span>/ ${target} Leckerli</span></p><p class="hint" style="margin:2px 0 0">${reached ? `Geschafft! Zeit für: <b>${esc(g.reward)}</b>` : `Noch ${target - st.pts} bis: <b>${esc(g.reward)}</b>`}</p>
${reached ? '<button type="button" class="btn warm needs-write" style="margin-top:10px" data-act="redeem">Belohnung eingelöst</button>' : ''}
<p class="hint" style="margin:12px 0 0">Diese Woche gesammelt</p><div class="bars">${bar('niklas')}${bar('isabell')}</div>
<div class="actions" style="margin-top:12px"><button type="button" class="btn alt" data-act="album">Sammelalbum</button><button type="button" class="btn alt needs-write" data-act="wizard">Woche planen</button></div></div></div>`;
}

/* ---------- Kalender ---------- */
function extIdSet() { const s = new Set(); for (const x of S.ext) for (const ev of (x.ev || [])) s.add(ev.id); return s; }
function evSpan(ev) {
  if (ev.ad) { const d1 = ev.s; let d2 = ev.e ? addDays(ev.e, -1) : ev.s; if (d2 < d1) d2 = d1; return { d1, d2, time: null, endTime: null }; }
  const s = new Date(ev.s), e = ev.e ? new Date(ev.e) : s;
  if (isNaN(s)) return { d1: '9999-12-31', d2: '9999-12-31' };
  const d1 = dstr(s); let d2 = dstr(e);
  if (e.getHours() === 0 && e.getMinutes() === 0 && d2 > d1) d2 = addDays(d2, -1);
  return { d1, d2, time: `${pad(s.getHours())}:${pad(s.getMinutes())}`, endTime: `${pad(e.getHours())}:${pad(e.getMinutes())}` };
}
function calConf(id) { const g = cfg().gcal || {}; return (g.cals || {})[id] || {}; }
function calItems(from, to) {
  const out = []; const g = cfg().gcal || {}; const home = g.home || null; const ids = extIdSet();
  for (const e of S.events) {
    if (e.del || !e.day) continue;
    const ed = e.endDay || e.day;
    if (ed < from || e.day > to) continue;
    if (e.g && e.g.id && !e.dirty && ids.has(e.g.id)) continue;
    for (let d = maxDay(e.day, from); d <= ed && d <= to; d = addDays(d, 1)) out.push({ day: d, time: e.allDay ? null : e.start, end: e.allDay ? null : e.endT, title: e.title, kind: 'event', c: WHO_COL[e.who || 'both'], src: e.who === 'niklas' || e.who === 'isabell' ? memberName(e.who) : 'Zuhause', id: e.id, pending: !(e.g && e.g.id) || !!e.dirty });
  }
  const local = new Map(S.events.map(e => [e.id, e]));
  for (const x of S.ext) {
    const isHome = home && x.cal === home; const conf = calConf(x.cal);
    if (!isHome && conf.show === false) continue;
    const who = isHome ? 'both' : (conf.who || 'info');
    for (const ev of (x.ev || [])) {
      if (ev.mk && (ev.mk.startsWith('t:') || ev.mk.startsWith('w:') || ev.mk.startsWith('f:'))) continue;
      if (ev.mk && ev.mk.startsWith('e:')) { const l = local.get(ev.mk.slice(2)); if (l && (l.dirty || l.del)) continue; }
      const sp = evSpan(ev);
      if (sp.d2 < from || sp.d1 > to) continue;
      for (let d = maxDay(sp.d1, from); d <= sp.d2 && d <= to; d = addDays(d, 1)) out.push({ day: d, time: d === sp.d1 ? sp.time : null, end: d === sp.d1 ? sp.endTime : null, title: ev.t, kind: 'gcal', c: WHO_COL[who], src: isHome ? 'Zuhause' : (conf.name || x.name || 'Google'), gid: ev.id, cal: x.cal, holiday: who === 'info' });
    }
  }
  for (const t of S.tasks) {
    if (t.done || !t.due || !t.title) continue;
    const project = t.rep && t.rep.k !== 'none' && t.rep.k !== 'daily' && !(t.rep.k === 'interval' && (t.rep.n || 1) < 2);
    let d = t.due, guard = 0;
    while (d && d <= to && guard++ < 60) {
      if (d >= from) out.push({ day: d, time: t.time || null, title: t.title, kind: 'task', c: 'var(--teal2)', src: 'Aufgabe' + (taskWho(t) !== 'any' ? ' · ' + whoLabel(taskWho(t)) : ''), id: t.id, future: d !== t.due });
      if (!project) break;
      d = nextDue(t.rep, d);
    }
  }
  for (const p of wasteDates()) if (p[0] >= from && p[0] <= to) out.push({ day: p[0], time: null, title: WASTE[p[1]].name, kind: 'waste', c: WASTE[p[1]].color, src: 'Müllabfuhr', wt: p[1], id: `w:${p[0]}:${p[1]}` });
  for (const m of S.meals) if (slotOf(m) === 'main' && m.day >= from && m.day <= to && m.title) out.push({ day: m.day, time: null, title: 'Essen: ' + m.title, kind: 'meal', c: 'var(--orange)', src: 'Essensplan', id: m.day });
  for (const d of deadlineList()) if (d.date >= from && d.date <= to) out.push({ day: d.date, time: null, title: d.kind === 'con' ? `Kündigungsfrist: ${d.name}` : d.title, kind: 'frist', c: '#7A5CB8', src: d.src, id: d.id });
  return out;
}
const KIND_ORDER = { waste: 0, frist: 0, gcal: 1, event: 1, task: 2, meal: 3 };
function itemSort(a, b) { if (!a.time && b.time) return -1; if (a.time && !b.time) return 1; if (a.time && b.time && a.time !== b.time) return a.time < b.time ? -1 : 1; return (KIND_ORDER[a.kind] - KIND_ORDER[b.kind]) || String(a.title).localeCompare(String(b.title), 'de'); }
function dotsFor(its) { const seen = []; for (const i of its) { if (!seen.includes(i.c)) seen.push(i.c); if (seen.length >= 4) break; } return seen.map(c => `<i style="--c:${c}"></i>`).join(''); }
function aItem(it, still) {
  const act = { event: 'openevent', gcal: 'opengcal', task: 'edittask', meal: 'openmeal', waste: 'wasteinfo', frist: 'opencon' }[it.kind];
  const tm = it.time ? `${it.time}${it.end && it.end !== it.time ? `<br><small>bis ${it.end}</small>` : ''}` : (it.kind === 'waste' ? binSvg(it.wt) : 'ganztags');
  const extra = (it.pending ? ' · wird übertragen' : '') + (it.future ? ' · nächste Runde' : '');
  const inner = `<span class="tm2">${tm}</span><span><b>${esc(it.title)}</b><small>${esc(it.src || '')}${esc(extra)}</small></span>`;
  if (still === true) return `<div class="aitem" style="--c:${it.c}">${inner}</div>`;
  return `<button type="button" class="aitem" style="--c:${it.c}" data-act="${act}" data-id="${esc(it.id || '')}" data-gid="${esc(it.gid || '')}" data-cal="${esc(it.cal || '')}" data-day="${esc(it.day)}">${inner}</button>`;
}
function syncLine() {
  const st = S.sstate || {}; const g = cfg().gcal || {};
  const when = st.at ? `${relLow(dstr(new Date(st.at)))}, ${timeOf(st.at)} Uhr` : '';
  if (S.owner) {
    if (!S.mcp) return `<div class="syncline"><span>${APP ? 'Google Kalender ist für die App noch nicht eingerichtet.' : 'Google-Abgleich ist in dieser Ansicht nicht verfügbar.'}</span></div>`;
    const err = S.syncErr || st.err;
    const btn = `<button type="button" class="chipbtn" data-act="syncnow" ${S.syncing ? 'disabled' : ''}>${ICON.sync} ${S.syncing ? 'Gleiche ab …' : st.ok ? 'Jetzt abgleichen' : 'Mit Google verbinden'}</button>`;
    const info = S.syncing ? 'Google Kalender wird abgeglichen …' : st.ok ? `Google: abgeglichen ${esc(when)}` : 'Verbinde einmal mit deinem Google Kalender.';
    const home = !g.home && st.ok ? '<br><small>Kalender „Zuhause“ noch nicht gefunden – leg ihn in Google an und teile ihn mit Isabell.</small>' : '';
    return `<div class="syncline"><span>${info}${err ? `<br><span class="err">${esc(err)}</span>` : ''}${home}</span>${btn}</div>`;
  }
  return st.at ? `<div class="syncline"><span>Termine aus Google: Stand ${esc(when)}<br><small>Den Abgleich übernimmt ${esc(genOf(memberName('niklas')))} Planer.</small></span></div>` : '';
}
function renderKal() {
  const t0 = today();
  if (!S.calMonth) S.calMonth = t0.slice(0, 7);
  if (!S.calDay) S.calDay = t0;
  const ym = S.calMonth.split('-').map(Number);
  const gridStart = startOfWeek(`${S.calMonth}-01`);
  const days = []; for (let i = 0; i < 42; i++) days.push(addDays(gridStart, i));
  const byDay = groupBy(calItems(days[0], days[41]), 'day');
  let h = `<div class="calhead"><button type="button" class="iconbtn alt" data-act="calprev" aria-label="Voriger Monat">${ICON.left}</button><h3>${MON[ym[1] - 1]} ${ym[0]}</h3><button type="button" class="iconbtn alt" data-act="calnext" aria-label="Nächster Monat">${ICON.right}</button></div>`;
  h += `<div class="mgrid">${WDS.slice(1).map(w => `<span class="wd">${w}</span>`).join('')}${days.map(d => {
    const its = (byDay[d] || []).filter(i => !i.holiday || true);
    return `<button type="button" class="dcell${d.slice(0, 7) !== S.calMonth ? ' out' : ''}${d === t0 ? ' today' : ''}${d === S.calDay ? ' sel' : ''}" data-act="calday" data-d="${d}" aria-label="${esc(fmtLong(d))}${its.length ? `, ${its.length} Einträge` : ''}"><span>${parseD(d).getDate()}</span><span class="dots">${dotsFor(its)}</span></button>`;
  }).join('')}</div>`;
  h += `<div class="caltools"><button type="button" class="chipbtn" data-act="caltoday">Heute</button><button type="button" class="chipbtn needs-write" data-act="newevent">${ICON.plus} Termin</button><button type="button" class="chipbtn needs-write" data-act="ics">${ICON.file} Kalender-Datei importieren</button></div>`;
  h += syncLine();
  const from = S.calDay, to = addDays(S.calDay, 6);
  const g = groupBy(calItems(from, to), 'day');
  for (let i = 0; i < 7; i++) {
    const d = addDays(from, i); const its = (g[d] || []).sort(itemSort);
    if (!its.length && i > 0) continue;
    h += `<div class="aday">${esc(relDayLong(d))}</div>`;
    h += its.length ? `<div class="agenda">${its.map(aItem).join('')}</div>` : '<div class="empty" style="padding:6px 0 0;text-align:left">Nichts eingetragen.</div>';
  }
  $('#kal-dyn').innerHTML = h;
}

/* ---------- Einkauf ---------- */
function currentStore() { const id = S.store; return id ? S.stores.find(s => s.id === id) || null : null; }
const STORE_ORDER = { rewe: 1, edeka: 2, combi: 3 };
const storeName = id => { const s = S.stores.find(x => x.id === id); return s ? s.name : id; };
function renderShop() {
  const st = currentStore();
  const stores = S.stores.slice().sort((a, b) => (STORE_ORDER[a.id] || 9) - (STORE_ORDER[b.id] || 9) || String(a.name).localeCompare(String(b.name)));
  let h = `<div class="stores" role="group" aria-label="Markt">${stores.map(x => `<button type="button" aria-pressed="${!!st && st.id === x.id}" data-act="store" data-id="${esc(x.id)}">${esc(x.name)}${x.place ? `<small> ${esc(x.place)}</small>` : ''}</button>`).join('')}<button type="button" aria-pressed="${!st}" data-act="store" data-id="">Alle</button></div>`;
  h += `<div class="shoptools">${st && st.url ? `<a class="chipbtn" href="${esc(st.url)}" target="_blank" rel="noopener">${ICON.ext} Prospekt ${esc(st.name)}</a>` : ''}${st ? `<button type="button" class="chipbtn needs-write" data-act="order" data-id="${esc(st.id)}">Gang-Reihenfolge</button>` : ''}<button type="button" class="chipbtn" data-act="copylist">${ICON.copy} Liste kopieren</button></div>`;
  $('#shop-head').innerHTML = h;
  renderShopSugg();
  const base = st && st.order && st.order.length ? st.order.filter(c => CATNAME[c]) : DEFAULT_ORDER;
  const order = base.concat(DEFAULT_ORDER.filter(c => !base.includes(c)));
  const open = S.shop.filter(x => !x.k); const cart = S.shop.filter(x => x.k).sort((a, b) => String(b.kAt || '').localeCompare(String(a.kAt || '')));
  let L = '', done = '';
  if (S.lastShop && Date.now() - S.lastShop.at < 20 * 60 * 1000) done = `<div class="card shopdone">${catSit('sd', { mood: 'happy' })}<div><b>Gut eingekauft!</b><p class="hint" style="margin:3px 0 0">Tragt den Betrag gleich ein, dann wisst ihr, wer wem was schuldet.</p><div class="actions" style="margin-top:10px"><button type="button" class="btn warm needs-write" data-act="shopexp">Betrag eintragen</button><button type="button" class="btn ghost" data-act="shopnoexp">Nicht nötig</button></div></div></div>`;
  if (!S.loaded.has('shop')) L = '<div class="empty">Lade eure Liste …</div>';
  else if (!open.length && !cart.length) L = '<div class="empty">Die Liste ist leer. Was fehlt euch?</div>';
  const groups = groupBy(open, 'c');
  for (const c of order) {
    const arr = groups[c]; if (!arr || !arr.length) continue;
    arr.sort((a, b) => String(a.n).localeCompare(String(b.n), 'de'));
    L += `<div class="cathead" style="--c:${CATCOL[c]}"><i></i>${esc(catLabel(c))}<span class="cnt">${arr.length}</span></div><div class="list">${arr.map(itemRow).join('')}</div>`;
  }
  const other = open.filter(x => !CATNAME[x.c]);
  if (other.length) L += `<div class="cathead" style="--c:${CATCOL.sonst}"><i></i>Sonstiges<span class="cnt">${other.length}</span></div><div class="list">${other.map(itemRow).join('')}</div>`;
  if (cart.length) L += `<div class="sec"><h3>Im Wagen</h3><span class="cnt">${cart.length}</span></div><div class="list">${cart.map(itemRow).join('')}</div><div class="actions"><button type="button" class="btn needs-write" data-act="finishshop">${ICON.check} Einkauf abschließen</button></div>`;
  $('#shop-list').innerHTML = done + L;
}
function itemRow(x) {
  const q = fmtQty(x.a, x.u);
  const badges = (x.offer ? `<span class="badge">Angebot ${esc(storeName(x.offer.s))}${x.offer.p ? ' ' + esc(x.offer.p) : ''}</span>` : '') + (x.src && x.src.length ? `<span class="badge soft">${esc(x.src.slice(0, 2).join(', '))}</span>` : '');
  return `<div class="irow${x.k ? ' chk2' : ''}"><button type="button" class="chk sm needs-write${x.k ? ' on' : ''}" data-act="toggleitem" data-id="${esc(x.id)}" aria-label="${esc(x.n)} ${x.k ? 'zurück auf die Liste' : 'in den Wagen'}">${ICON.check}</button><button type="button" class="nm" data-act="edititem" data-id="${esc(x.id)}">${q ? `<span class="q">${esc(q)}</span> ` : ''}${esc(x.n)}${badges}${x.note ? `<small class="nt">${esc(x.note)}</small>` : ''}</button></div>`;
}
function renderShopSugg() {
  const box = $('#shop-sugg'); const tbox = $('#shop-tiles'); const v = ($('#shop-in') || {}).value || '';
  const onl = new Set(S.shop.filter(x => !x.k).map(x => normName(x.n)));
  if (v.trim()) {
    const p = parseIng(v); const q = normName(p ? p.n : v); const seen = new Set(); const cands = [];
    for (const r of S.recent.slice().sort((a, b) => (b.cnt || 0) - (a.cnt || 0))) { const nn = normName(r.n); if (nn.startsWith(q) && !seen.has(nn)) { seen.add(nn); cands.push(r.n); } }
    for (const n of CATALOG_NAMES) { if (cands.length >= 8) break; const nn = normName(n); if (nn.includes(q) && !seen.has(nn)) { seen.add(nn); cands.push(n); } }
    tbox.innerHTML = '';
    box.innerHTML = cands.length ? `<div class="sugg">${cands.slice(0, 8).map(n => `<button type="button" class="needs-write" data-act="addsugg" data-n="${esc(n)}">${esc(n)}${onl.has(normName(n)) ? ' ✓' : ''}</button>`).join('')}</div>` : '';
    return;
  }
  const custom = customTiles();
  const tiles = custom || autoTiles(true);
  box.innerHTML = '';
  const head = `<div class="sec"><h3>Schnell hinzufügen</h3><button type="button" class="linkbtn needs-write" data-act="editquick">Bearbeiten</button></div>`;
  tbox.innerHTML = head + (tiles.length ? `<div class="tiles needs-write">${tiles.map(n => { const on = !!custom && onl.has(normName(n)); return `<button type="button" class="tile${on ? ' on' : ''}" style="--c:${CATCOL[detectCat(n)]}" data-act="addsugg" data-n="${esc(n)}" ${on ? 'aria-label="' + esc(n) + ' steht schon auf der Liste"' : ''}>${esc(n)}${on ? ' ✓' : ''}</button>`; }).join('')}</div>` : '<p class="hint">Keine Kacheln – über „Bearbeiten“ könnt ihr eigene anlegen.</p>');
}

/* ---------- Essen ---------- */
function renderEssen() {
  $$('#essen-seg button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === S.essen)));
  $('#essen-search').hidden = S.essen !== 'rezepte';
  if (S.essen === 'plan') renderWeek(); else if (S.essen === 'tb') renderDiary(); else renderRecipes();
}
/* Wochenplan: je Tag Frühstück, Kleine Mahlzeit und Hauptgericht. Das Hauptgericht liegt wie bisher unter meals/<Tag>,
   die anderen unter meals/<Tag>_fr bzw. meals/<Tag>_km mit Feld slot */
const MSLOTS = [['fr', 'Frühstück'], ['km', 'Kleine Mahlzeit'], ['main', 'Hauptgericht']];
const slotOf = m => (m && (m.slot === 'fr' || m.slot === 'km') ? m.slot : 'main');
const slotLabel = s => (MSLOTS.find(x => x[0] === s) || MSLOTS[2])[1];
const mealKey = (d, slot) => (slot === 'fr' || slot === 'km' ? `${d}_${slot}` : d);
const mealOf = (d, slot) => S.meals.find(m => m.day === d && slotOf(m) === (slot || 'main')) || null;
/* neues Dokument für einen Slot; beim Hauptgericht ohne Feld slot wie bisher */
const mealDoc = (d, slot, o) => Object.assign({ day: d }, slot === 'fr' || slot === 'km' ? { slot } : {}, o);
function renderWeek() {
  const ws = addDays(startOfWeek(today()), S.week * 7);
  const label = S.week === 0 ? 'Diese Woche' : S.week === 1 ? 'Nächste Woche' : S.week === -1 ? 'Letzte Woche' : `${fmtShort(ws)} – ${fmtShort(addDays(ws, 6))}`;
  let h = `<div class="calhead"><button type="button" class="iconbtn alt" data-act="weekprev" aria-label="Vorige Woche">${ICON.left}</button><h3>${esc(label)}</h3><button type="button" class="iconbtn alt" data-act="weeknext" aria-label="Nächste Woche">${ICON.right}</button></div><div class="list">`;
  for (let i = 0; i < 7; i++) {
    const d = addDays(ws, i); const dd = parseD(d);
    const ps = planDaySum(d);
    h += `<div class="wday${d === today() ? ' today' : ''}"><div class="d">${WDS[dow(d)]}<small>${dd.getDate()}.${dd.getMonth() + 1}.</small></div><div class="wslots">${MSLOTS.map(([sl, lab]) => {
      const m = mealOf(d, sl);
      const more = m && m.rid && m.serv ? `<small> · ${m.serv} Portionen${m.listed ? ' · auf der Liste' : ''}</small>` : '';
      const kc = planKcal(m);
      return `<button type="button" class="wslot ws-${sl}" data-act="pickmeal" data-d="${d}" data-slot="${sl}" aria-label="${esc(lab)} am ${esc(fmtLong(d))}: ${m && m.title ? esc(m.title) + (kc ? `, ca. ${fmtK(kc)} kcal pro Portion` : '') : 'noch nichts geplant'}"><span class="sl">${esc(lab)}</span><span class="m${m && m.title ? '' : ' empty'}">${m && m.title ? esc(m.title) + more : 'Noch nichts geplant'}</span>${kc ? `<span class="kc">ca. ${fmtK(kc)}</span>` : ''}${ICON.right}</button>`;
    }).join('')}${ps.known ? `<p class="wsum">ca. ${fmtK(ps.sum)} kcal pro Person${ps.open ? ` · ${ps.open} ohne Angabe` : ''}</p>` : ''}</div></div>`;
  }
  h += '</div>';
  const withR = S.meals.filter(m => m.day >= ws && m.day <= addDays(ws, 6) && m.rid && recipeById(m.rid));
  h += `<div class="actions"><button type="button" class="btn warm needs-write" data-act="weekshop" data-d="${ws}" ${withR.length ? '' : 'disabled'}>Zutaten der Woche auf die Liste</button></div>`;
  if (!withR.length) h += '<p class="hint" style="text-align:center">Plant Rezepte ein, dann kommen ihre Zutaten mit einem Tipp auf die Einkaufsliste.</p>';
  $('#essen-dyn').innerHTML = h;
}
