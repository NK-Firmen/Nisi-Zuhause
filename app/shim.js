/* Unser Zuhause als eigene App: stellt dem Planer dieselben Bausteine bereit wie die Claude-Version
   (db, user, assets, sample, mcp) – hier über Firebase, Gemini und Google Kalender. */
import { initializeApp } from 'firebase/app';
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  sendEmailVerification, sendPasswordResetEmail, signOut, reload, connectAuthEmulator,
} from 'firebase/auth';
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager, memoryLocalCache, connectFirestoreEmulator,
  doc, collection, query, where, orderBy, limit, onSnapshot, getDoc, getDocs, setDoc, updateDoc, deleteDoc,
  addDoc, FieldPath, writeBatch,
} from 'firebase/firestore';
import { getAI, getGenerativeModel, GoogleAIBackend } from 'firebase/ai';

const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const lsSet = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* egal */ } };

/* ---------- Google: Rückkehr von der Anmeldung (vor allem anderen) ---------- */
const G_SCOPES = 'https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/calendar.calendarlist.readonly';
let gBack = null;   /* 'ok' | 'retry' | Fehlertext */
(function readGoogleReturn() {
  const h = location.hash.slice(1);
  if (!/(^|&)(access_token|error)=/.test(h)) return;
  const p = new URLSearchParams(h);
  const want = lsGet('uz-g-state'); lsSet('uz-g-state', null);
  const back = lsGet('uz-g-back') || ''; lsSet('uz-g-back', null);
  const silent = lsGet('uz-g-silent') === '1'; lsSet('uz-g-silent', null);
  try { history.replaceState(null, '', location.pathname + location.search + (back ? '#' + back : '')); } catch (e) { location.hash = back; }
  if (!want || p.get('state') !== want) { gBack = 'Die Google-Anmeldung ließ sich nicht zuordnen. Bitte nochmal versuchen.'; return; }
  if (p.get('access_token')) {
    const sec = parseInt(p.get('expires_in') || '3600', 10) || 3600;
    lsSet('uz-g-token', JSON.stringify({ t: p.get('access_token'), exp: Date.now() + (sec - 90) * 1000 }));
    lsSet('uz-g-ok', '1'); gBack = 'ok'; return;
  }
  const err = p.get('error') || '';
  if (silent && /interaction_required|login_required|consent_required|account_selection_required/.test(err)) gBack = 'retry';
  else gBack = err === 'access_denied' ? 'Du hast den Zugriff auf Google Kalender nicht erlaubt.' : 'Die Google-Anmeldung hat nicht geklappt.';
})();

/* ---------- Oberfläche für Anmeldung und Einrichtung ---------- */
const GATE_CSS = `
#uz-gate{position:fixed;inset:0;z-index:9999;background:var(--bg,#FFF7EE);overflow:auto;display:flex;justify-content:center;padding:max(28px,env(safe-area-inset-top)) 20px 40px;font:inherit;color:var(--ink,#1F2D2B)}
#uz-gate[hidden]{display:none}
#uz-gate .gbox{width:100%;max-width:420px}
#uz-gate h1{font-size:30px;font-weight:900;margin:22px 0 6px;color:var(--teal,#1E6B6E)}
#uz-gate h2{font-size:20px;font-weight:900;margin:22px 0 6px}
#uz-gate p{margin:6px 0;line-height:1.45;font-weight:600}
#uz-gate .muted{color:var(--muted,#6B7775);font-size:14.5px}
#uz-gate label{display:grid;gap:6px;margin:14px 0;font-weight:800;font-size:14.5px}
#uz-gate input[type=email],#uz-gate input[type=password],#uz-gate input[type=text]{min-height:50px;border-radius:14px;border:2px solid var(--line,#E6DCCF);padding:0 14px;font:inherit;font-size:17px;background:#fff;color:inherit}
#uz-gate .gbtn{display:block;width:100%;min-height:52px;border:0;border-radius:16px;background:var(--teal,#1E6B6E);color:#fff;font:inherit;font-weight:900;font-size:17px;margin-top:16px}
#uz-gate .gbtn.alt{background:var(--card2,#F3E9DC);color:var(--ink,#1F2D2B)}
#uz-gate .gbtn[disabled]{opacity:.6}
#uz-gate .glink{border:0;background:none;color:var(--teal2,#23807F);font:inherit;font-weight:900;font-size:15px;padding:10px 2px;min-height:44px}
#uz-gate .gerr{background:#FCE4DE;color:#9A2B16;border-radius:12px;padding:10px 12px;font-weight:700;margin-top:12px}
#uz-gate .gerr:empty{display:none}
#uz-gate .gcard{background:var(--card,#fff);border-radius:18px;padding:14px 16px;margin-top:14px;box-shadow:0 1px 3px rgba(0,0,0,.06)}
#uz-gate .gfile{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
#uz-gate .gfile input{font-size:15px}
#uz-gate .gbar{height:10px;border-radius:9px;background:var(--card2,#F3E9DC);overflow:hidden;margin-top:12px}
#uz-gate .gbar span{display:block;height:100%;width:0;background:var(--teal2,#23807F);transition:width .3s}
#uz-upd{position:fixed;left:12px;right:12px;bottom:calc(84px + env(safe-area-inset-bottom));z-index:9998;background:#1F2D2B;color:#fff;border-radius:16px;padding:12px 14px;display:flex;gap:12px;align-items:center;justify-content:space-between;font-weight:800;box-shadow:0 6px 24px rgba(0,0,0,.25)}
#uz-upd button{border:0;border-radius:12px;background:var(--orange,#DA7A2C);color:#fff;font:inherit;font-weight:900;min-height:42px;padding:0 14px}
`;
let gate = null;
function ensureGate() {
  if (gate) return gate;
  const st = document.createElement('style'); st.textContent = GATE_CSS; document.head.appendChild(st);
  gate = document.createElement('div'); gate.id = 'uz-gate'; gate.setAttribute('role', 'dialog'); gate.setAttribute('aria-modal', 'true');
  document.body.appendChild(gate);
  return gate;
}
const domReady = new Promise(r => (document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', r, { once: true }) : r()));
async function show(html, mount) {
  await domReady; const g = ensureGate();
  g.innerHTML = `<div class="gbox">${html}</div>`; g.hidden = false; g.scrollTop = 0;
  if (mount) mount(g);
  const f = g.querySelector('[autofocus]'); if (f) setTimeout(() => f.focus(), 60);
}
const hideGate = () => { if (gate) { gate.hidden = true; gate.innerHTML = ''; } };
const head = sub => `<h1>Unser Zuhause</h1>${sub ? `<p class="muted">${sub}</p>` : ''}`;
function authErr(e) {
  const c = (e && e.code) || '';
  if (/invalid-credential|wrong-password|user-not-found|invalid-login/.test(c)) return 'E-Mail oder Passwort stimmen nicht.';
  if (/invalid-email/.test(c)) return 'Die E-Mail-Adresse sieht nicht richtig aus.';
  if (/email-already-in-use/.test(c)) return 'Für diese E-Mail gibt es schon ein Konto. Melde dich an.';
  if (/weak-password/.test(c)) return 'Das Passwort ist zu kurz – mindestens 8 Zeichen.';
  if (/too-many-requests/.test(c)) return 'Zu viele Versuche. Bitte kurz warten.';
  if (/network/.test(c)) return 'Keine Verbindung. Bist du online?';
  return 'Das hat nicht geklappt' + (c ? ` (${c.replace('auth/', '')})` : '') + '.';
}

/* ---------- Konfiguration ---------- */
async function loadConfig() {
  try { const r = await fetch('./firebase-config.json', { cache: 'no-store' }); if (r.ok) { const c = await r.json(); if (c && c.apiKey) return c; } } catch (e) { /* offline */ }
  try { const c = JSON.parse(lsGet('uz-config') || 'null'); if (c && c.apiKey) return c; } catch (e) { /* egal */ }
  return null;
}

/* ---------- Firestore: Pfade wie im Planer, abgelegt unter haushalte/<id>/ ---------- */
/* Firestore kennt keine Listen in Listen – solche Werte werden als {__a: [...]} gespeichert */
function enc(v) {
  if (Array.isArray(v)) return v.map(x => (Array.isArray(x) ? { __a: enc(x) } : enc(x)));
  if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v)) if (v[k] !== undefined) o[k] = enc(v[k]); return o; }
  return v;
}
function dec(v) {
  if (Array.isArray(v)) return v.map(dec);
  if (v && typeof v === 'object') {
    const ks = Object.keys(v);
    if (ks.length === 1 && ks[0] === '__a' && Array.isArray(v.__a)) return v.__a.map(dec);
    if (typeof v.toDate === 'function' && typeof v.seconds === 'number') return v.toDate().toISOString();
    const o = {}; for (const k of ks) o[k] = dec(v[k]); return o;
  }
  return v;
}
/* update() führt verschachtelte Objekte zusammen, wie im Planer gewohnt */
function flat(obj, base, out) {
  for (const k of Object.keys(obj)) {
    const v = obj[k]; if (v === undefined) continue;
    const p = base.concat(k);
    if (v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length) flat(v, p, out);
    else out.push(new FieldPath(...p), enc(v));
  }
  return out;
}
function mapErr(e) {
  const c = String((e && e.code) || '');
  const code = /permission-denied|unauthenticated|not-found|invalid-argument|failed-precondition/.test(c) ? 'invalid_argument'
    : /resource-exhausted/.test(c) ? 'resource_exhausted' : /unavailable|deadline/.test(c) ? 'unavailable' : (c || 'unknown');
  return { code, message: (e && e.message) || String(e), raw: c };
}
/* Offline bestätigt Firestore erst, wenn wieder Netz da ist – der Planer soll nicht warten */
function guard(p) {
  return new Promise((res, rej) => {
    let done = false;
    p.then(() => { done = true; res(); }, e => { const m = mapErr(e); if (!done) { done = true; rej(m); } else window.dispatchEvent(new CustomEvent('uz-write-error', { detail: m })); });
    setTimeout(() => { if (!done) { done = true; res(); } }, 3500);
  });
}
function mkDb(fs, prefix) {
  const snapDoc = s => ({ id: s.id, exists: s.exists(), data: () => (s.exists() ? dec(s.data()) : undefined), metadata: s.metadata });
  const snapCol = s => ({ docs: s.docs.map(snapDoc), size: s.size, empty: s.empty });
  const docRef = path => {
    const r = doc(fs, prefix + path);
    return {
      id: r.id, path,
      get: async () => snapDoc(await getDoc(r)),
      set: d => guard(setDoc(r, enc(d))),
      update: d => { const args = flat(d || {}, [], []); return args.length ? guard(updateDoc(r, ...args)) : Promise.resolve(); },
      delete: () => guard(deleteDoc(r)),
      onSnapshot: (next, err) => onSnapshot(r, s => next(snapDoc(s)), e => err && err(mapErr(e))),
      collection: sub => colRef(path + '/' + sub, []),
    };
  };
  const colRef = (path, cons) => {
    const q = () => (cons.length ? query(collection(fs, prefix + path), ...cons) : collection(fs, prefix + path));
    return {
      path,
      doc: id => docRef(path + '/' + (id || doc(collection(fs, prefix + path)).id)),
      where: (f, op, v) => colRef(path, cons.concat(where(f, op, v))),
      orderBy: (f, dir) => colRef(path, cons.concat(orderBy(f, dir))),
      limit: n => colRef(path, cons.concat(limit(n))),
      get: async () => snapCol(await getDocs(q())),
      onSnapshot: (next, err) => onSnapshot(q(), s => next(snapCol(s)), e => err && err(mapErr(e))),
    };
  };
  return { doc: docRef, collection: p => colRef(p, []) };
}

/* ---------- Belegfotos: verkleinert direkt in der Datenbank (Firestore: höchstens 1 MB je Eintrag) ---------- */
const PX = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
const blobToB64 = b => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(',')[1] || ''); fr.onerror = rej; fr.readAsDataURL(b); });
const b64ToBlob = (d, t) => { const bin = atob(d); const a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return new Blob([a], { type: t || 'image/jpeg' }); };
async function fitImage(blob) {
  if (blob.size <= 620 * 1024 && /jpeg|png|webp/.test(blob.type)) return blob;
  for (const [max, q] of [[1600, 0.78], [1400, 0.7], [1200, 0.62], [1000, 0.55]]) {
    try {
      const bmp = await createImageBitmap(blob, { imageOrientation: 'from-image' });
      const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); if (bmp.close) bmp.close();
      const out = await new Promise(r => c.toBlob(r, 'image/jpeg', q));
      if (out && out.size <= 620 * 1024) return out;
    } catch (e) { break; }
  }
  if (blob.size > 700 * 1024) throw { code: 'too_large' };
  return blob;
}
function mkAssets(fs, prefix) {
  const urls = new Map(), blobs = new Map(), loading = new Map();
  const fill = id => { const u = urls.get(id); if (!u) return; document.querySelectorAll(`[data-fid="${CSS.escape(id)}"]`).forEach(el => { if (el.tagName === 'IMG') el.src = u; else el.href = u; }); };
  const load = id => {
    if (!loading.has(id)) loading.set(id, getDoc(doc(fs, prefix + 'files/' + id)).then(s => {
      if (!s.exists()) throw { code: 'not_found' };
      const d = s.data(); const b = b64ToBlob(d.d, d.t); blobs.set(id, b); urls.set(id, URL.createObjectURL(b)); fill(id); return b;
    }).catch(e => { loading.delete(id); throw e; }));
    return loading.get(id);
  };
  return {
    upload: async blob => {
      const b = await fitImage(blob); const ref = doc(collection(fs, prefix + 'files'));
      await guard(setDoc(ref, { t: b.type || 'image/jpeg', d: await blobToB64(b), at: new Date().toISOString() }));
      blobs.set(ref.id, b); urls.set(ref.id, URL.createObjectURL(b));
      return { id: ref.id };
    },
    delete: id => guard(deleteDoc(doc(fs, prefix + 'files/' + id))),
    url: id => { if (urls.has(id)) return urls.get(id); load(id).catch(() => {}); return PX; },
    blob: id => (blobs.has(id) ? Promise.resolve(blobs.get(id)) : load(id)),
  };
}

/* ---------- Gemini statt Claude (Firebase AI Logic, kostenloser Rahmen) ---------- */
function mkSample(app, cfg) {
  const ai = getAI(app, { backend: new GoogleAIBackend() });
  const list = [lsGet('uz-ai-model'), ...(cfg.aiModels || []), 'gemini-3.6-flash', 'gemini-3.8-flash', 'gemini-3.5-flash-lite'].filter((m, i, a) => m && a.indexOf(m) === i);
  const aiErr = e => {
    const s = String((e && (e.code || '')) + ' ' + ((e && e.message) || '')).toLowerCase();
    const cd = (e && e.customErrorData) || {};
    /* nur echte Limits (429): „generateContent“ in der Adresse zählt nicht als „rate“ */
    if (cd.status === 429 || /\[429\b|\b429\b|resource[ _-]?exhausted|quota|rate[ _-]?limit/.test(s)) {
      const det = (JSON.stringify(cd.errorDetails || []) + ' ' + s).toLowerCase();
      return { code: /perday|per_day|per day|daily/.test(det) ? 'quota_day' : 'rate_limited' };
    }
    if (/api-not-enabled|not enabled|has not been used|permission/.test(s)) return { code: 'not_granted' };
    if (/safety|blocked|empty/.test(s)) return { code: 'empty_completion' };
    if (/network|fetch|offline/.test(s)) return { code: 'upstream_error' };
    return { code: 'upstream_error', message: (e && e.message) || '' };
  };
  const notFound = e => { const s = String((e && e.message) || '').toLowerCase(); const st = e && e.customErrorData && e.customErrorData.status; return st === 404 || /not found|is not supported|unknown model|no longer available/.test(s); };
  return {
    limits: async () => ({ images: { maxCount: 10, maxInputBytes: 15e6, mediaTypes: ['image/jpeg', 'image/png', 'image/webp'] } }),
    json: async (prompt, opts) => {
      const parts = [{ text: prompt }];
      for (const b of (opts && opts.images) || []) parts.push({ inlineData: { mimeType: b.type || 'image/jpeg', data: await blobToB64(b) } });
      let last = null;
      for (const m of list) {
        try {
          const model = getGenerativeModel(ai, { model: m, generationConfig: { responseMimeType: 'application/json', temperature: 0.1 } });
          const res = await model.generateContent({ contents: [{ role: 'user', parts }] });
          const txt = String(res.response.text() || '').trim().replace(/^```(?:json)?\s*|\s*```$/g, '');
          lsSet('uz-ai-model', m);
          if (!txt) throw { code: 'empty_completion' };
          try { return JSON.parse(txt); } catch (x) { throw { code: 'invalid_json' }; }
        } catch (e) {
          if (e && (e.code === 'invalid_json' || e.code === 'empty_completion')) throw e;
          last = e; if (!notFound(e)) throw aiErr(e);
          if (lsGet('uz-ai-model') === m) lsSet('uz-ai-model', null);
        }
      }
      throw aiErr(last);
    },
  };
}

/* ---------- Google Kalender über die eigene Google-Anmeldung ---------- */
function mkCalendar(cfg) {
  const API = 'https://www.googleapis.com/calendar/v3';
  const tz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Berlin'; } catch (e) { return 'Europe/Berlin'; } })();
  const token = () => { try { const o = JSON.parse(lsGet('uz-g-token') || 'null'); return o && o.t && o.exp > Date.now() ? o.t : null; } catch (e) { return null; } };
  const connect = interactive => {
    const st = Math.random().toString(36).slice(2) + Date.now().toString(36);
    lsSet('uz-g-state', st); lsSet('uz-g-back', location.hash.slice(1)); lsSet('uz-g-silent', interactive ? null : '1');
    const p = new URLSearchParams({ client_id: cfg.googleClientId, redirect_uri: location.origin + location.pathname.replace(/index\.html$/, ''), response_type: 'token', scope: G_SCOPES, include_granted_scopes: 'true', state: st });
    if (!interactive) p.set('prompt', 'none');
    location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + p.toString());
  };
  const iso = s => { const d = new Date(String(s).length <= 10 ? s + 'T00:00:00' : s); return d.toISOString(); };
  const body = inp => {
    const b = {};
    if (inp.summary != null) b.summary = inp.summary;
    if (inp.description != null) b.description = inp.description;
    if (inp.location != null) b.location = inp.location;
    if (inp.startTime) b.start = inp.allDay ? { date: inp.startTime.slice(0, 10) } : { dateTime: inp.startTime.slice(0, 19), timeZone: tz };
    if (inp.endTime) b.end = inp.allDay ? { date: inp.endTime.slice(0, 10) } : { dateTime: inp.endTime.slice(0, 19), timeZone: tz };
    if (Array.isArray(inp.overrideReminders)) b.reminders = { useDefault: false, overrides: inp.overrideReminders.map(r => ({ method: r.method || 'popup', minutes: Math.max(0, Math.round(r.minutes || 0)) })) };
    return b;
  };
  async function call(method, path, params, data) {
    const t = token(); if (!t) throw { code: 'needs_reauth' };
    const u = new URL(API + path); for (const [k, v] of Object.entries(params || {})) if (v != null && v !== '') u.searchParams.set(k, v);
    let r;
    try { r = await fetch(u, { method, headers: Object.assign({ Authorization: 'Bearer ' + t }, data ? { 'Content-Type': 'application/json' } : {}), body: data ? JSON.stringify(data) : undefined }); }
    catch (e) { throw { code: 'server_unavailable' }; }
    if (r.status === 204) return {};
    const j = await r.json().catch(() => ({}));
    if (r.ok) return j;
    const msg = (j.error && j.error.message) || r.statusText || '';
    if (r.status === 401) { lsSet('uz-g-token', null); throw { code: 'needs_reauth' }; }
    if (r.status === 404 || r.status === 410) throw { code: 'tool_error', message: msg };
    if (r.status === 403 && /insufficient|scope/i.test(msg)) { lsSet('uz-g-token', null); throw { code: 'needs_reauth' }; }
    if (r.status === 429 || r.status >= 500 || /rate limit/i.test(msg)) throw { code: 'upstream_error', message: msg };
    throw { code: 'tool_error', message: msg };
  }
  const enc2 = s => encodeURIComponent(s);
  const tools = {
    list_calendars: async () => { const j = await call('GET', '/users/me/calendarList', { maxResults: 250 }); return { calendars: (j.items || []).map(c => ({ id: c.id, summary: c.summaryOverride || c.summary, primary: !!c.primary, accessRole: c.accessRole })) }; },
    list_events: async i => { const j = await call('GET', `/calendars/${enc2(i.calendarId)}/events`, { timeMin: iso(i.startTime), timeMax: iso(i.endTime), singleEvents: 'true', orderBy: 'startTime', maxResults: Math.min(250, i.pageSize || 250), pageToken: i.pageToken }); return { events: j.items || [], nextPageToken: j.nextPageToken || null }; },
    create_event: async i => call('POST', `/calendars/${enc2(i.calendarId)}/events`, { sendUpdates: 'none' }, body(i)),
    update_event: async i => call('PATCH', `/calendars/${enc2(i.calendarId)}/events/${enc2(i.eventId)}`, { sendUpdates: 'none' }, body(i)),
    delete_event: async i => call('DELETE', `/calendars/${enc2(i.calendarId)}/events/${enc2(i.eventId)}`, { sendUpdates: 'none' }),
  };
  return {
    callTool: async (server, tool, input) => { const f = tools[tool]; if (!f) throw { code: 'tool_error', message: 'unbekannt: ' + tool }; return f(input || {}); },
    ready: () => !!token(),
    connect: () => connect(lsGet('uz-g-ok') !== '1'),
    back: gBack,
  };
}

/* ---------- Haushalt: wer gehört dazu ---------- */
let F = null;   /* { app, auth, fs, cfg } */
let home = null;   /* { id, owner, emails } */
const myEmail = () => String((F.auth.currentUser && F.auth.currentUser.email) || '').toLowerCase();
async function findHome() {
  const s = await getDocs(query(collection(F.fs, 'haushalte'), where('emails', 'array-contains', myEmail())));
  if (s.empty) return null;
  const d = s.docs.slice().sort((a, b) => String(a.data().at || '').localeCompare(String(b.data().at || '')))[0];
  return Object.assign({ id: d.id }, d.data());
}

/* Daten aus dem bisherigen Planer übernehmen */
async function importData(hid, data, onStep) {
  const pre = `haushalte/${hid}/`;
  const docs = (data.docs || []).filter(x => x && typeof x.path === 'string' && x.data && typeof x.data === 'object' && x.path.split('/').length % 2 === 0);
  const files = (data.files || []).filter(f => f && f.id && f.d);
  const total = docs.length + files.length; let n = 0;
  for (let i = 0; i < docs.length; i += 100) {
    const b = writeBatch(F.fs);
    for (const x of docs.slice(i, i + 100)) b.set(doc(F.fs, pre + x.path), enc(x.data));
    await b.commit(); n += Math.min(100, docs.length - i); onStep(n, total);
  }
  for (const f of files) { await setDoc(doc(F.fs, pre + 'files/' + f.id), { t: f.t || 'image/jpeg', d: f.d, at: f.at || new Date().toISOString() }); n++; onStep(n, total); }
}

function gateLogin(msg) {
  show(`${head('Euer gemeinsamer Planer für Aufgaben, Einkauf, Essen und Finanzen.')}
<h2>Anmelden</h2>
<form id="g-in" novalidate><label>E-Mail<input type="email" id="g-mail" autocomplete="username" required autofocus></label>
<label>Passwort<input type="password" id="g-pw" autocomplete="current-password" required></label>
<p class="gerr" id="g-err">${esc(msg || '')}</p><button class="gbtn" id="g-go">Anmelden</button></form>
<button class="glink" id="g-reset" type="button">Passwort vergessen?</button>
<div class="gcard"><p><b>Neu hier?</b></p><p class="muted">Leg ein Konto mit deiner E-Mail an. Danach bestätigst du sie einmal.</p><button class="gbtn alt" id="g-new" type="button">Konto erstellen</button></div>`, g => {
    const err = t => { g.querySelector('#g-err').textContent = t; };
    g.querySelector('#g-in').onsubmit = async ev => {
      ev.preventDefault(); const b = g.querySelector('#g-go'); b.disabled = true; err('');
      try { await signInWithEmailAndPassword(F.auth, g.querySelector('#g-mail').value.trim(), g.querySelector('#g-pw').value); }
      catch (e) { err(authErr(e)); b.disabled = false; }
    };
    g.querySelector('#g-reset').onclick = async () => {
      const m = g.querySelector('#g-mail').value.trim(); if (!m) { err('Trag oben deine E-Mail ein.'); return; }
      try { await sendPasswordResetEmail(F.auth, m); err(''); g.querySelector('#g-err').textContent = ''; show(`${head()}<h2>E-Mail ist unterwegs</h2><p>Wir haben dir einen Link zum Zurücksetzen an <b>${esc(m)}</b> geschickt. Schau auch im Spam-Ordner nach.</p><button class="gbtn" id="g-back" type="button">Zur Anmeldung</button>`, g2 => { g2.querySelector('#g-back').onclick = () => gateLogin(); }); }
      catch (e) { err(authErr(e)); }
    };
    g.querySelector('#g-new').onclick = () => gateRegister();
  });
}
function gateRegister() {
  show(`${head()}<h2>Konto erstellen</h2>
<form id="g-up" novalidate><label>E-Mail<input type="email" id="g-mail" autocomplete="username" required autofocus></label>
<label><span>Passwort <span class="muted">(mindestens 8 Zeichen)</span></span><input type="password" id="g-pw" autocomplete="new-password" minlength="8" required></label>
<p class="gerr" id="g-err"></p><button class="gbtn" id="g-go">Konto erstellen</button></form>
<button class="glink" id="g-back" type="button">Ich habe schon ein Konto</button>`, g => {
    const err = t => { g.querySelector('#g-err').textContent = t; };
    g.querySelector('#g-up').onsubmit = async ev => {
      ev.preventDefault(); const pw = g.querySelector('#g-pw').value;
      if (pw.length < 8) { err('Das Passwort braucht mindestens 8 Zeichen.'); return; }
      const b = g.querySelector('#g-go'); b.disabled = true; err('');
      try { const c = await createUserWithEmailAndPassword(F.auth, g.querySelector('#g-mail').value.trim(), pw); await sendEmailVerification(c.user).catch(() => {}); }
      catch (e) { err(authErr(e)); b.disabled = false; }
    };
    g.querySelector('#g-back').onclick = () => gateLogin();
  });
}
function gateVerify(u) {
  show(`${head()}<h2>Bitte E-Mail bestätigen</h2><p>Wir haben dir eine E-Mail an <b>${esc(u.email)}</b> geschickt. Tipp auf den Link darin – schau auch im Spam-Ordner nach. Danach hier weiter.</p>
<p class="gerr" id="g-err"></p><button class="gbtn" id="g-done" type="button">Ich habe bestätigt</button><button class="gbtn alt" id="g-again" type="button">E-Mail nochmal senden</button><button class="glink" id="g-out" type="button">Abmelden</button>`, g => {
    const err = t => { g.querySelector('#g-err').textContent = t; };
    g.querySelector('#g-done').onclick = async () => { try { await reload(F.auth.currentUser); await F.auth.currentUser.getIdToken(true); } catch (e) { /* egal */ } if (F.auth.currentUser.emailVerified) afterAuth(F.auth.currentUser); else err('Noch nicht bestätigt. Tipp zuerst auf den Link in der E-Mail.'); };
    g.querySelector('#g-again').onclick = async () => { try { await sendEmailVerification(F.auth.currentUser); err(''); g.querySelector('#g-again').textContent = 'Gesendet ✓'; } catch (e) { err(authErr(e)); } };
    g.querySelector('#g-out').onclick = () => signOut(F.auth);
  });
}
function gateNoHome(u) {
  show(`${head()}<h2>Noch kein Haushalt</h2>
<div class="gcard"><p><b>Du sollst einem Haushalt beitreten?</b></p><p class="muted">Dann muss die Person, die ihn angelegt hat, deine E-Mail <b>${esc(u.email)}</b> unter Einstellungen → Konto freischalten.</p><button class="gbtn alt" id="g-check" type="button">Nochmal prüfen</button></div>
<div class="gcard"><p><b>Haushalt neu anlegen</b></p><p class="muted">Du bist dann die Person, die andere freischaltet.</p>
<label><span>Daten aus dem bisherigen Planer <span class="muted">(Datei, optional)</span></span><span class="gfile"><input type="file" id="g-file" accept=".json,application/json"></span></label>
<label><span>E-Mail der zweiten Person <span class="muted">(optional, geht auch später)</span></span><input type="email" id="g-partner" autocomplete="off"></label>
<p class="gerr" id="g-err"></p><div class="gbar" id="g-bar" hidden><span></span></div><p class="muted" id="g-prog"></p>
<button class="gbtn" id="g-make" type="button">Haushalt anlegen</button></div>
<button class="glink" id="g-out" type="button">Abmelden</button>`, g => {
    const err = t => { g.querySelector('#g-err').textContent = t; };
    g.querySelector('#g-check').onclick = () => afterAuth(u);
    g.querySelector('#g-out').onclick = () => signOut(F.auth);
    g.querySelector('#g-make').onclick = async () => {
      const b = g.querySelector('#g-make'); err('');
      const pm = g.querySelector('#g-partner').value.trim().toLowerCase();
      if (pm && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(pm)) { err('Die zweite E-Mail sieht nicht richtig aus.'); return; }
      let data = null; const f = g.querySelector('#g-file').files[0];
      if (f) { try { data = JSON.parse(await f.text()); if (!data || !Array.isArray(data.docs)) throw 0; } catch (e) { err('Diese Datei kann ich nicht lesen. Nimm die Datei „zuhause-daten.json“.'); return; } }
      b.disabled = true; b.textContent = 'Lege an …';
      try {
        const emails = [myEmail()].concat(pm && pm !== myEmail() ? [pm] : []);
        const ref = await addDoc(collection(F.fs, 'haushalte'), { owner: u.uid, emails, at: new Date().toISOString() });
        if (data) {
          const bar = g.querySelector('#g-bar'); bar.hidden = false;
          await importData(ref.id, data, (n, t) => { bar.firstElementChild.style.width = Math.round(n / Math.max(1, t) * 100) + '%'; g.querySelector('#g-prog').textContent = `Übernehme eure Daten … ${n} von ${t}`; });
        }
        afterAuth(u);
      } catch (e) { console.warn(e); err('Das hat nicht geklappt: ' + (e && (e.code || e.message) || e)); b.disabled = false; b.textContent = 'Haushalt anlegen'; }
    };
  });
}

/* ---------- window.claude für den Planer ---------- */
let ready, resolveReady;
ready = new Promise(r => { resolveReady = r; });
let services = null;
async function afterAuth(u) {
  if (!u) { gateLogin(); return; }
  if (!u.emailVerified) { gateVerify(u); return; }
  show(`${head()}<p class="muted">Einen Moment …</p>`);
  try { await u.getIdToken(true); } catch (e) { /* offline: mit altem Ausweis weiter */ }
  let h = null;
  try { h = await findHome(); } catch (e) {
    console.warn(e);
    const cached = JSON.parse(lsGet('uz-home') || 'null');
    if (cached && cached.uid === u.uid) h = cached.home;
    else { show(`${head()}<h2>Keine Verbindung</h2><p>Für die erste Anmeldung braucht die App Internet.</p><button class="gbtn" id="g-r" type="button">Nochmal versuchen</button>`, g => { g.querySelector('#g-r').onclick = () => afterAuth(u); }); return; }
  }
  if (!h) { gateNoHome(u); return; }
  home = h; lsSet('uz-home', JSON.stringify({ uid: u.uid, home: h }));
  const prefix = `haushalte/${h.id}/`;
  if (!services) {
    services = {
      db: mkDb(F.fs, prefix),
      user: {
        isOwner: async () => home.owner === u.uid, canEdit: async () => true, can: async () => true, id: async () => u.uid,
        me: async () => ({ id: u.uid, name: u.email, email: u.email, isOwner: home.owner === u.uid, canEdit: true }),
      },
      assets: mkAssets(F.fs, prefix),
      sample: mkSample(F.app, F.cfg),
      mcp: F.cfg.googleClientId ? mkCalendar(F.cfg) : null,
    };
    hideGate(); resolveReady(services);
  } else hideGate();
}

window.claude = {
  use: async name => { const s = await ready; return name in s ? s[name] : null; },
};
/* Konto-Funktionen für die Einstellungen */
window.uzAccount = {
  email: () => (F && F.auth.currentUser ? F.auth.currentUser.email : ''),
  isOwner: () => !!(home && F && F.auth.currentUser && home.owner === F.auth.currentUser.uid),
  partner: () => (home ? (home.emails || []).find(e => e !== myEmail()) || '' : ''),
  setPartner: async email => {
    const m = String(email || '').trim().toLowerCase();
    if (m && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m)) throw { code: 'bad_email' };
    const emails = [myEmail()].concat(m && m !== myEmail() ? [m] : []);
    await updateDoc(doc(F.fs, 'haushalte/' + home.id), { emails });
    home.emails = emails; lsSet('uz-home', JSON.stringify({ uid: F.auth.currentUser.uid, home }));
  },
  signOut: async () => { lsSet('uz-home', null); lsSet('uz-g-token', null); await signOut(F.auth); location.reload(); },
  googleBack: () => gBack,
};

/* ---------- Start ---------- */
(async function start() {
  const cfg = await loadConfig();
  if (!cfg) { show(`${head()}<h2>Noch nicht eingerichtet</h2><p>Die Datei <b>firebase-config.json</b> fehlt neben der App. Trag dort die Daten deines Firebase-Projekts ein.</p>`); return; }
  lsSet('uz-config', JSON.stringify(cfg));
  const app = initializeApp(cfg);
  const auth = getAuth(app);
  let fs;
  if (cfg.emulator) {
    connectAuthEmulator(auth, `http://${cfg.emulator}:9099`, { disableWarnings: true });
    fs = initializeFirestore(app, { localCache: memoryLocalCache(), ignoreUndefinedProperties: true });
    connectFirestoreEmulator(fs, cfg.emulator, 8080);
  } else {
    try { fs = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }), ignoreUndefinedProperties: true }); }
    catch (e) { fs = initializeFirestore(app, { localCache: memoryLocalCache(), ignoreUndefinedProperties: true }); }
  }
  F = { app, auth, fs, cfg };
  if (gBack === 'retry' && cfg.googleClientId) { mkCalendar(cfg).connect(); return; }   /* stille Anmeldung ging nicht: einmal mit Nachfrage */
  let first = true;
  onAuthStateChanged(auth, u => {
    if (services && !u) { location.reload(); return; }
    if (!services || first) afterAuth(u);
    first = false;
  });
})();

/* ---------- Neue Version ---------- */
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('./sw.js').then(reg => {
    const offer = w => {
      domReady.then(() => {
        if ($('#uz-upd')) return;
        const el = document.createElement('div'); el.id = 'uz-upd';
        el.innerHTML = '<span>Neue Version da</span><button type="button">Neu laden</button>';
        el.querySelector('button').onclick = () => { w.postMessage('skip'); };
        document.body.appendChild(el);
      });
    };
    if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing; if (!w) return;
      w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); });
    });
    setInterval(() => reg.update().catch(() => {}), 30 * 60 * 1000);
  }).catch(() => {});
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloaded) { reloaded = true; location.reload(); } });
}
