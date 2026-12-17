/* ---------- Abgleich mit Google Kalender (läuft nur in Niklas' Ansicht) ---------- */
const GC = 'Google Calendar';
const AUTH_CODES = ['needs_reauth', 'server_not_connected', 'not_in_manifest', 'blocked_by_policy', 'approval_required', 'selection_required', 'not_granted', 'capability_disabled', 'capability_removed', 'consent_required', 'server_not_found'];
function gErrText(e) {
  const c = e && e.code;
  const M = {
    needs_reauth: 'Die Google-Verbindung ist abgelaufen. Bitte in claude.ai unter Einstellungen → Connectors Google Kalender neu verbinden.',
    server_not_connected: 'Google Kalender ist in deinem Claude-Konto nicht verbunden (claude.ai → Einstellungen → Connectors).',
    selection_required: 'Bitte in Claude auswählen, welcher Google-Kalender-Connector genutzt werden soll.',
    approval_required: 'Der Planer braucht deine Erlaubnis für Google Kalender. Tipp auf „Mit Google verbinden“.',
    not_in_manifest: 'Google Kalender ist für diese Seite nicht freigegeben.',
    blocked_by_policy: 'Google Kalender ist hier durch eine Richtlinie gesperrt.',
    server_unavailable: 'Google antwortet gerade nicht. Später nochmal versuchen.',
    upstream_error: 'Google hat gerade nicht geantwortet. Später nochmal versuchen.',
    tool_error: 'Google meldet einen Fehler' + (e && e.message ? ': ' + String(e.message).slice(0, 140) : '.'),
    not_granted: 'Google-Abgleich ist in dieser Ansicht nicht verfügbar.',
    capability_disabled: 'Google-Abgleich ist in dieser Ansicht nicht verfügbar.',
  };
  if (APP && ['needs_reauth', 'approval_required', 'server_not_connected'].includes(c)) return 'Die Google-Verbindung ist abgelaufen. Tipp auf „Mit Google verbinden“.';
  return M[c] || `Der Abgleich hat nicht geklappt${c ? ' (' + c + ')' : ''}.`;
}
async function gcall(tool, input) {
  const r = await S.mcp.callTool(GC, tool, input, { cache: false });
  let p = r && r.payload !== undefined ? r.payload : r;
  if (typeof p === 'string') { try { p = JSON.parse(p); } catch (x) { /* Text bleibt Text */ } }
  return p;
}
const gidOf = p => (p && (p.id || (p.event && p.event.id) || p.eventId || (p.result && p.result.id))) || null;
const calKey = id => 'c' + hash(String(id));
function compactEv(ev, withLink) {
  const ad = !!(ev.start && ev.start.date);
  const s = ad ? ev.start.date : ((ev.start && ev.start.dateTime) || '');
  const e = ad ? ((ev.end && ev.end.date) || '') : ((ev.end && ev.end.dateTime) || '');
  const mk = String(ev.description || '').match(/uz:([tewf]):([A-Za-z0-9:._-]+)/);
  const o = { id: ev.id, t: String(ev.summary || '(ohne Titel)').slice(0, 140), s, e, ad, loc: String(ev.location || '').slice(0, 120), mk: mk ? mk[1] + ':' + mk[2] : '' };
  if (withLink && ev.htmlLink) o.link = ev.htmlLink;
  return o;
}
let autoSyncOn = false;
function maybeAutoSync() {
  if (autoSyncOn || !S.owner || !S.mcp || !S.sstate || !S.sstate.ok) return;
  autoSyncOn = true;
  setTimeout(() => syncGoogle(false), 1500);
  setInterval(() => { if (!document.hidden) syncGoogle(false); }, 15 * 60 * 1000);
}
function evInput(ev, home) {
  const who = ev.who === 'niklas' || ev.who === 'isabell' ? ` (${memberName(ev.who)})` : '';
  const desc = [ev.note || '', 'Aus „Unser Zuhause“', 'uz:e:' + ev.id].filter(Boolean).join('\n');
  if (ev.allDay) return { calendarId: home, summary: ev.title + who, startTime: ev.day + 'T00:00:00', endTime: addDays(ev.endDay || ev.day, 1) + 'T00:00:00', allDay: true, description: desc, notificationLevel: 'NONE' };
  const st = ev.start || '18:00';
  return { calendarId: home, summary: ev.title + who, startTime: `${ev.day}T${st}:00`, endTime: `${ev.day}T${ev.endT || addMin(st, 60)}:00`, description: desc, notificationLevel: 'NONE' };
}
function taskWant(t, home) {
  if (!t.title || t.done || !t.cal || !t.due) return null;
  if (t.due < today()) return t.g && t.g.id ? 'keep' : null;
  const w = taskWho(t);
  const summary = t.title + (w === 'niklas' || w === 'isabell' ? ` · ${memberName(w)}` : '');
  const desc = `Aufgabe aus „Unser Zuhause“${t.note ? '\n' + t.note : ''}\nuz:t:${t.id}`;
  const input = t.time
    ? { calendarId: home, summary, startTime: `${t.due}T${t.time}:00`, endTime: `${t.due}T${addMin(t.time, 30)}:00`, description: desc, overrideReminders: [{ method: 'popup', minutes: 0 }], notificationLevel: 'NONE' }
    : { calendarId: home, summary, startTime: `${t.due}T00:00:00`, endTime: `${addDays(t.due, 1)}T00:00:00`, allDay: true, description: desc, notificationLevel: 'NONE' };
  return { input, sig: hash(JSON.stringify([summary, t.due, t.time || '', t.note || ''])) };
}
function conWant(c, home) {
  let date, summary, rem;
  if (c.kind === 'frist') {
    if (c.done || !c.date) return null;
    if (c.date < today()) return c.g && c.g.id ? 'keep' : null;
    date = c.date; summary = `Frist: ${c.title}`; rem = +c.rem || 14;
  } else {
    const inf = conInfo(c);
    if (inf.state !== 'term' || !inf.dl || c.keep === inf.end) return null;
    date = inf.dl; summary = `Kündigungsfrist: ${c.title}`; rem = +c.rem || 30;
  }
  if (c.who === 'niklas' || c.who === 'isabell') summary += ` · ${memberName(c.who)}`;
  const minutes = Math.max(0, Math.min(28, rem) * 1440 - 540);
  const desc = `Aus „Unser Zuhause“${c.note ? '\n' + c.note : ''}\nuz:f:${c.id}`;
  const input = { calendarId: home, summary, startTime: `${date}T00:00:00`, endTime: `${addDays(date, 1)}T00:00:00`, allDay: true, description: desc, overrideReminders: [{ method: 'popup', minutes }], notificationLevel: 'NONE' };
  return { input, sig: hash(JSON.stringify([summary, date, rem, c.note || ''])) };
}
async function gdelete(cal, id) {
  try { await gcall('delete_event', { calendarId: cal, eventId: id, notificationLevel: 'NONE' }); }
  catch (e) { if (!(e && e.code === 'tool_error')) throw e; }
}
async function syncGoogle(manual) {
  if (!S.mcp || !S.owner || S.syncing || !S.db || S.readOnly) return;
  if (APP && !S.mcp.ready()) { if (manual) S.mcp.connect(); return; }   /* App: ohne gültige Google-Anmeldung erst neu verbinden */
  S.syncing = true; S.syncErr = ''; schedule();
  const errs = [];
  try {
    const p = await gcall('list_calendars', { pageSize: 250 });
    const cals = ((p && p.calendars) || []).filter(c => c && c.id).map(c => ({ id: c.id, name: String(c.summary || c.id).trim() }));
    const gc = cfg().gcal || {}; const confs = gc.cals || {};
    let home = gc.home || null;
    if (home && !cals.some(c => c.id === home)) home = null;
    if (!home) { const z = cals.find(c => /zuhause/i.test(c.name)); if (z) { home = z.id; await saveCfg({ gcal: { home } }); } }
    const from = addDays(today(), -14), to = addDays(today(), 90);
    const homeEvents = [];
    for (const c of cals) {
      const show = c.id === home || (confs[c.id] && confs[c.id].show === true);
      const key = calKey(c.id); const old = S.ext.find(x => x.id === key);
      if (!show) { if (old) await del('ext/' + key); continue; }
      let raw = []; let token = null, pages = 0;
      do {
        const inp = { calendarId: c.id, startTime: from + 'T00:00:00', endTime: to + 'T23:59:59', pageSize: 250, orderBy: 'startTime' };
        if (token) inp.pageToken = token;
        const r = await gcall('list_events', inp);
        for (const ev of ((r && r.events) || [])) if (ev && ev.id && ev.status !== 'cancelled') raw.push(ev);
        token = r && r.nextPageToken; pages++;
      } while (token && pages < 3);
      raw = raw.slice(0, 600);
      const evs = raw.map(ev => compactEv(ev, raw.length <= 250));
      if (c.id === home) homeEvents.push(...evs);
      const sig = hash(JSON.stringify(evs));
      if (!old || old.sig !== sig || old.from !== from || old.name !== c.name) await put('ext/' + key, { cal: c.id, name: c.name, ev: evs, sig, from, to, at: nowIso() });
    }
    for (const x of S.ext) if (!cals.some(c => calKey(c.id) === x.id)) await del('ext/' + x.id);
    if (home) await pushHome(home, homeEvents, errs);
    const prev = S.sstate || {}; const err = errs[0] || null;
    const stale = !prev.at || (Date.now() - new Date(prev.at).getTime()) > 30 * 60 * 1000;
    if (stale || !prev.ok || prev.err !== err || JSON.stringify(prev.cals || []) !== JSON.stringify(cals)) await put('sync/state', { at: nowIso(), ok: true, err, cals });
    S.syncErr = err || '';
    if (manual) toast(err ? 'Abgleich fertig – mit kleinen Problemen' : 'Google Kalender ist abgeglichen');
    maybeAutoSync();
  } catch (e) {
    console.warn('Google', e);
    S.syncErr = gErrText(e);
    const prev = S.sstate || {}; const auth = AUTH_CODES.includes(e && e.code);
    if (prev.err !== S.syncErr || (auth && prev.ok)) await put('sync/state', Object.assign({}, prev, { err: S.syncErr, ok: auth ? false : !!prev.ok }));
    if (manual) toast(S.syncErr);
  } finally { S.syncing = false; schedule(); }
}
async function pushHome(home, homeEvents, errs) {
  let budget = 30; const t0 = today();
  const byMarker = new Map(); for (const ev of homeEvents) if (ev.mk) byMarker.set(ev.mk, ev.id);
  const homeIds = new Set(homeEvents.map(ev => ev.id));
  const handle = e => { errs.push(gErrText(e)); if (AUTH_CODES.includes(e && e.code)) throw e; };
  const noId = () => { errs.push('Google hat keine Termin-Nummer zurückgegeben.'); };

  const ob = (S.outbox && S.outbox.del) || [];
  if (ob.length) {
    const left = [];
    for (const it of ob) {
      if (budget <= 0) { left.push(it); continue; }
      budget--;
      try { await gdelete(it.cal || home, it.id); } catch (e) { left.push(it); handle(e); }
    }
    await put('sync/outbox', { del: left });
  }

  for (const ev of S.events.slice()) {
    if (budget <= 0) break;
    if (ev.local) continue;
    try {
      if (ev.del) {
        if (ev.g && ev.g.id) { budget--; await gdelete(ev.g.cal || home, ev.g.id); }
        await del('events/' + ev.id); continue;
      }
      if (!(ev.g && ev.g.id)) {
        if ((ev.endDay || ev.day) < t0) continue;
        const adopt = byMarker.get('e:' + ev.id);
        if (adopt) { await patch('events/' + ev.id, { g: { id: adopt, cal: home }, dirty: false }); continue; }
        budget--;
        const id = gidOf(await gcall('create_event', evInput(ev, home)));
        if (id) await patch('events/' + ev.id, { g: { id, cal: home }, dirty: false }); else { noId(); break; }
      } else if (ev.dirty) {
        budget--;
        try { await gcall('update_event', Object.assign(evInput(ev, home), { eventId: ev.g.id, calendarId: ev.g.cal || home })); await patch('events/' + ev.id, { dirty: false }); }
        catch (e) { if (e && e.code === 'tool_error') await patch('events/' + ev.id, { g: null, dirty: false }); else throw e; }
      } else if ((ev.g.cal || home) === home && homeEvents.length && ev.day >= addDays(t0, -14) && ev.day <= addDays(t0, 90) && !homeIds.has(ev.g.id)) {
        await del('events/' + ev.id);
      }
    } catch (e) { handle(e); }
  }

  for (const t of S.tasks.slice()) {
    if (budget <= 0) break;
    const want = taskWant(t, home); const g = t.g || null;
    try {
      if (want === 'keep') continue;
      if (!want) { if (g && g.id) { budget--; await gdelete(g.cal || home, g.id); await patch('tasks/' + t.id, { g: null }); } continue; }
      if (!(g && g.id)) {
        const adopt = byMarker.get('t:' + t.id);
        if (adopt) { await patch('tasks/' + t.id, { g: { id: adopt, cal: home, sig: '' } }); continue; }
        budget--;
        const id = gidOf(await gcall('create_event', want.input));
        if (id) await patch('tasks/' + t.id, { g: { id, cal: home, sig: want.sig } }); else { noId(); break; }
      } else if (g.sig !== want.sig) {
        budget--;
        try { await gcall('update_event', Object.assign({}, want.input, { eventId: g.id, calendarId: g.cal || home })); await patch('tasks/' + t.id, { g: { id: g.id, cal: g.cal || home, sig: want.sig } }); }
        catch (e) { if (e && e.code === 'tool_error') await patch('tasks/' + t.id, { g: null }); else throw e; }
      }
    } catch (e) { handle(e); }
  }

  for (const c of S.contracts.slice()) {
    if (budget <= 0) break;
    const want = conWant(c, home); const g = c.g || null;
    try {
      if (want === 'keep') continue;
      if (!want) { if (g && g.id) { budget--; await gdelete(g.cal || home, g.id); await patch('contracts/' + c.id, { g: null }); } continue; }
      if (!(g && g.id)) {
        const adopt = byMarker.get('f:' + c.id);
        if (adopt) { await patch('contracts/' + c.id, { g: { id: adopt, cal: home, sig: '' } }); continue; }
        budget--;
        const id = gidOf(await gcall('create_event', want.input));
        if (id) await patch('contracts/' + c.id, { g: { id, cal: home, sig: want.sig } }); else { noId(); break; }
      } else if (g.sig !== want.sig) {
        budget--;
        try { await gcall('update_event', Object.assign({}, want.input, { eventId: g.id, calendarId: g.cal || home })); await patch('contracts/' + c.id, { g: { id: g.id, cal: g.cal || home, sig: want.sig } }); }
        catch (e) { if (e && e.code === 'tool_error') await patch('contracts/' + c.id, { g: null }); else throw e; }
      }
    } catch (e) { handle(e); }
  }

  const wc = wasteCfg(); const map = Object.assign({}, (S.wsync && S.wsync.map) || {}); let changed = false;
  const horizon = addDays(t0, 45); const want = new Map();
  wasteDates().forEach((p, i) => { const d = p[0], ty = p[1]; if (d <= t0 || d > horizon) return; const who = wc.who === 'rotate' ? (i % 2 ? 'isabell' : 'niklas') : wc.who; want.set(d + ty, { d, ty, who }); });
  try {
    for (const entry of want) {
      if (budget <= 0) break;
      const key = entry[0], it = entry[1];
      const putDay = addDays(it.d, -1), time = wc.time || '19:00';
      const summary = `${WASTE[it.ty].name} rausstellen` + (it.who === 'niklas' || it.who === 'isabell' ? ` · ${memberName(it.who)}` : '');
      const sig = hash(summary + time); const cur = map[key];
      if (cur && cur.id && cur.sig === sig) continue;
      const input = { calendarId: home, summary, startTime: `${putDay}T${time}:00`, endTime: `${putDay}T${addMin(time, 15)}:00`, description: `Abholung ${fmtLong(it.d)}${wc.org ? ' (' + wc.org + ')' : ''}\nuz:w:${key}`, overrideReminders: [{ method: 'popup', minutes: 0 }], notificationLevel: 'NONE' };
      try {
        if (cur && cur.id) { budget--; await gcall('update_event', Object.assign({}, input, { eventId: cur.id })); map[key] = { id: cur.id, sig }; changed = true; }
        else {
          const adopt = byMarker.get('w:' + key);
          if (adopt) { map[key] = { id: adopt, sig: '' }; changed = true; continue; }
          budget--;
          const id = gidOf(await gcall('create_event', input));
          if (id) { map[key] = { id, sig }; changed = true; } else { noId(); break; }
        }
      } catch (e) { if (e && e.code === 'tool_error' && cur) { delete map[key]; changed = true; } else handle(e); }
    }
    for (const key of Object.keys(map)) {
      const d = key.slice(0, 10);
      if (d <= t0) { delete map[key]; changed = true; continue; }
      if (!want.has(key) && d <= horizon && budget > 0) { budget--; await gdelete(home, map[key].id); delete map[key]; changed = true; }
    }
  } finally { if (changed) await put('sync/waste', { map }); }
}
