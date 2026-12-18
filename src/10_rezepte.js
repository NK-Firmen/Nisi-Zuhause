/* ---------- Rezepte: Filter „Was ist noch da?“, „Bis 30 Min.“, Fotos ---------- */
const recTime = r => { if (r && +r.time > 0) return +r.time; const m = ((r && r.tags) || []).map(x => String(x).match(/^(\d+)\s*Min/)).find(Boolean); return m ? +m[1] : null; };
const isTimeTag = t => /^\d+\s*Min\.?$/.test(String(t).trim());
const recTags = r => (r.tags || []).filter(t => !isTimeTag(t) && t !== 'Startrezept');
/* Kategorien: in r.tags gespeichert, „Schnelle Küche“ ergibt sich aus der Zeit */
const RCAT_FAST = 'Schnelle Küche';
const RCATS = [RCAT_FAST, 'Herzhaft', 'Süß', 'Shakes', 'Fertiggerichte', 'Airfryer', 'Meal Prep', 'Suppen', 'Salate', 'Gesund', 'Fitness', 'Vegetarisch', 'Fisch', 'Pasta', 'Ofen & Aufläufe', 'Hausmannskost', 'Asiatisch'];
/* Rezeptlisten: Hauptgerichte (alle bisherigen Rezepte), Frühstück, Kleine Mahlzeit; Feld meal am Rezept */
const RLISTS = [['main', 'Hauptgerichte'], ['fr', 'Frühstück'], ['km', 'Kleine Mahlzeit']];
const recLists = r => { const l = Array.isArray(r && r.meal) ? r.meal.filter(x => x === 'main' || x === 'fr' || x === 'km') : []; return l.length ? l : ['main']; };
const inList = (r, l) => recLists(r).includes(l || 'main');
const curList = () => (S.recList === 'fr' || S.recList === 'km' ? S.recList : 'main');
/* „5 Min. Arbeit · 15 Min. gesamt“, wenn Ofen oder Airfryer länger laufen; sonst nur die Zeit */
const recTimeTxt = r => { const t = recTime(r); const w = +(r && r.work) > 0 ? +r.work : null; if (w && t && w < t) return `${w} Min. Arbeit · ${t} Min. gesamt`; return t ? `${t} Min.` : null; };
const RCAT_ALIAS = { herzhaft: 'Herzhaft', süß: 'Süß', suess: 'Süß', shakes: 'Shakes', shake: 'Shakes', 'schnelle küche': RCAT_FAST, fertiggericht: 'Fertiggerichte', fertiggerichte: 'Fertiggerichte', 'tk-gerichte': 'Fertiggerichte', 'meal prep': 'Meal Prep', mealprep: 'Meal Prep', 'meal-prep': 'Meal Prep', prep: 'Meal Prep', preppen: 'Meal Prep', vorkochen: 'Meal Prep', 'zum vorkochen': 'Meal Prep', einfrieren: 'Meal Prep', suppe: 'Suppen', suppen: 'Suppen', eintopf: 'Suppen', salat: 'Salate', salate: 'Salate', gesund: 'Gesund', fitness: 'Fitness', airfryer: 'Airfryer', 'air fryer': 'Airfryer', heißluftfritteuse: 'Airfryer', vegetarisch: 'Vegetarisch', veggie: 'Vegetarisch', fisch: 'Fisch', pasta: 'Pasta', nudeln: 'Pasta', 'ofen & aufläufe': 'Ofen & Aufläufe', ofen: 'Ofen & Aufläufe', auflauf: 'Ofen & Aufläufe', aufläufe: 'Ofen & Aufläufe', hausmannskost: 'Hausmannskost', asiatisch: 'Asiatisch' };
const rcatName = t => { const s = String(t || '').trim().replace(/\s+/g, ' ').slice(0, 30); if (!s) return ''; return RCAT_ALIAS[s.toLowerCase()] || s.charAt(0).toUpperCase() + s.slice(1); };
const isFast = r => { const t = recTime(r); return !!t && t <= 30; };
const recCats = r => { const out = []; for (const t of recTags(r)) { const c = rcatName(t); if (c && c !== RCAT_FAST && !out.includes(c)) out.push(c); } return out; };
const inRcat = (r, c) => (c === RCAT_FAST ? isFast(r) : recCats(r).includes(c));
function allRcats() {
  const own = [];
  for (const r of S.recipes) for (const c of recCats(r)) if (!RCATS.includes(c) && !own.includes(c)) own.push(c);
  return RCATS.concat(own.sort((a, b) => a.localeCompare(b, 'de')));
}
function renderCatBar() {
  const bar = $('#rec-cats'); if (!bar) return;
  const cnt = new Map(); const add = c => cnt.set(c, (cnt.get(c) || 0) + 1); const main = curList() === 'main';
  /* „Schnelle Küche“ nur bei den Hauptgerichten – Frühstück und Kleine Mahlzeit sind ohnehin schnell */
  for (const r of S.recipes) { if (!inList(r, curList())) continue; if (main && isFast(r)) add(RCAT_FAST); recCats(r).forEach(add); }
  const cats = allRcats().filter(c => cnt.get(c) || c === S.recCat);
  if (S.recCat && !cats.includes(S.recCat)) cats.push(S.recCat); /* gewählte Kategorie bleibt sichtbar, damit man sie abwählen kann */
  const sl = bar.scrollLeft;
  bar.innerHTML = `<button type="button" data-cat="" aria-pressed="${!S.recCat}">Alle</button>` + cats.map(c => `<button type="button" data-cat="${esc(c)}" aria-pressed="${S.recCat === c}">${esc(c)}<small>${cnt.get(c) || 0}</small></button>`).join('');
  if (bar.dataset.init) bar.scrollLeft = sl;
  else { bar.dataset.init = '1'; const on = S.recCat && bar.querySelector('[aria-pressed="true"]'); if (on) bar.scrollLeft = Math.max(0, on.offsetLeft - 16); }
}
const webImgUrl = r => 'https://www.google.com/search?tbm=isch&q=' + encodeURIComponent(`${r.title} Rezept`);
/* Vergleichsform: klein, ß → ss, Akzente weg */
const nrm = s => String(s || '').toLowerCase().trim().replace(/\s+/g, ' ').replace(/ß/g, 'ss').replace(/[èéêë]/g, 'e').replace(/[àáâ]/g, 'a').replace(/[îï]/g, 'i').replace(/[ôó]/g, 'o').replace(/ç/g, 'c');
/* Grundzutaten, die in fast jeder Küche stehen, zählen als vorhanden */
const PANTRY_RE = /pulver|räucherpaprika|chili-?flocken|kräuter der provence|italienische kräuter|kümmel|majoran|oregano|zimt|muskat|safran|lorbeer|nelken|pfefferkörner|pfeffer$|salz$|mehl$|vanillezucker|puderzucker|brauner zucker|rohrzucker|stärke$|natron|soja(sosse|sauce)|ketjap|fischsosse|worcester|tabasco|balsamico|essig$|senf$|senfkörner|ketchup|mayonnaise|^mayo$|(^| )honig$|brühe|fond$|gewürz$|gewürzmischung|(^| )öl( |$)|öl$|^butter$|butterschmalz|^margarine$/;
const pantry = n => isStaple(n) || PANTRY_RE.test(nrm(n));
const PASTA = ['nudel', 'spaghetti', 'penne', 'fusilli', 'farfalle', 'tagliatelle', 'linguine', 'makkaroni', 'maccheroni', 'rigatoni', 'orecchiette', 'spirelli', 'conchiglie', 'pasta'];
const CHICKEN = ['hähnchen', 'hühnchen', 'huhn', 'chicken'];
const FUNGI = ['champignon', 'egerling', 'pilz', 'pfifferling', 'shiitake', 'kräuterseitling'];
const CARROT = ['karotte', 'möhre', 'mohrrübe'];
const SPRING = ['frühlingszwiebel', 'lauchzwiebel'];
const HAVE_SYN = {
  nudeln: PASTA, nudel: PASTA, pasta: PASTA,
  käse: ['käse', 'gouda', 'cheddar', 'emmentaler', 'parmesan', 'grana padano', 'pecorino'],
  hähnchen: CHICKEN, hühnchen: CHICKEN, huhn: CHICKEN, chicken: CHICKEN, geflügel: CHICKEN.concat(['pute']),
  hack: ['hack'], hackfleisch: ['hack'], rinderhack: ['hack'], gehacktes: ['hack'],
  fisch: ['fisch', 'lachs', 'seelachs', 'kabeljau', 'forelle', 'pangasius', 'scholle', 'zander', 'dorade', 'barsch', 'hering', 'matjes', 'makrele', 'sardine'],
  wurst: ['wurst', 'würstchen', 'salami', 'cevapcici', 'chorizo', 'kabanos'], würstchen: ['würstchen', 'wurst'],
  pilze: FUNGI, pilz: FUNGI, champignons: ['champignon', 'egerling'], champignon: ['champignon', 'egerling'],
  möhren: CARROT, möhre: CARROT, karotten: CARROT, karotte: CARROT,
  kartoffeln: ['kartoffel', 'drilling'], kartoffel: ['kartoffel', 'drilling'],
  salat: ['salat', 'rucola', 'rauke'], speck: ['speck', 'bacon', 'pancetta'],
  brokkoli: ['brokkoli', 'broccoli'], dosentomaten: ['gehackte tomate', 'passierte tomate', 'stückige tomate', 'geschälte tomate', 'pizzatomate'],
  frühlingszwiebeln: SPRING, frühlingszwiebel: SPRING, lauchzwiebeln: SPRING, lauchzwiebel: SPRING,
  eier: ['ei'], ei: ['ei'], milch: ['milch'],
};
/* Ähnlich klingende, aber andere Zutaten */
const HAVE_NOT = {
  hack: /gehackte\b/, salat: /salatgurke|salatcreme|salatkerne/, zwiebel: /frühlingszwiebel|lauchzwiebel|röstzwiebel|perlzwiebel/,
  kartoffel: /süsskartoffel/, tomate: /tomatenmark/, gurke: /gewürzgurke|essiggurke|senfgurke|cornichon/, erbse: /kichererbse/,
  lauch: /knoblauch|bärlauch|lauchzwiebel/, reis: /preisel|reisnudel|reispapier|milchreis/, nudel: /schupfnudel|glasnudel|reisnudel/,
  sahne: /saure sahne|sauerrahm/, käse: /frischkäse|hüttenkäse|ziegenkäse|schafskäse/, apfel: /apfelmus|apfelsaft/,
  chili: /chilisosse|chilisauce|chili-sosse|chili-sauce/, bohne: /kaffeebohne/,
};
const WORD_RE = { ei: /^ei(er|ern|gelb|weiss)?$/, milch: /^(voll|frisch|h-)?milch$/ };
function haveTerms(h) {
  const t = nrm(h); if (HAVE_SYN[t]) return HAVE_SYN[t];
  let one = PLURAL[t] || t;
  if (one === t && t.length > 4 && t.endsWith('n')) one = t.slice(0, -1);
  else if (one === t && t.length > 5 && t.endsWith('s') && !t.endsWith('ss')) one = t.slice(0, -1);
  return HAVE_SYN[one] || [one];
}
const haveLabel = s => { const t = String(s || '').trim().replace(/\s+/g, ' '); return t ? t.charAt(0).toUpperCase() + t.slice(1) : ''; };
function haveMatcher(list) {
  const groups = list.map(h => ({ label: h, terms: haveTerms(h) }));
  return n => {
    const l = nrm(n); const words = l.split(/[\s,()/-]+/).filter(Boolean);
    return groups.filter(g => g.terms.some(s => (WORD_RE[s] ? words.some(w => WORD_RE[s].test(w)) : l.includes(s) && !(HAVE_NOT[s] && HAVE_NOT[s].test(l)))));
  };
}
/* Fehlt Fleisch oder Fisch, wiegt das doppelt – das ist meist die Hauptzutat */
function recipeMatch(r, matcher) {
  const used = new Set(); const miss = []; let w = 0;
  for (const i of r.ing || []) {
    if (!i || !i.n || pantry(i.n)) continue;
    const g = matcher(i.n);
    if (g.length) g.forEach(x => used.add(x.label));
    else if (!miss.includes(i.n)) { miss.push(i.n); w += i.c === 'fleisch' ? 2 : 1; }
  }
  return { used: Array.from(used), miss, w };
}
/* Was zählt als „noch da“: eingetippte Zutaten plus (wenn gewünscht) alles im Vorrat */
const stockHave = () => (S.stockOn !== false ? S.stock.filter(s => s.a == null || s.a > 0).map(s => s.n) : []);
function haveList() {
  const seen = new Set(); const out = [];
  for (const h of S.have.concat(stockHave())) { const k = String(h).toLowerCase(); if (!seen.has(k)) { seen.add(k); out.push(h); } }
  return out;
}
const haveActive = () => !!(S.haveOn && haveList().length);
function saveRecFilter() { try { localStorage.setItem('uz-rezfilter', JSON.stringify({ cat: S.recCat || '', haveOn: !!S.haveOn, have: S.have, rnd: !!S.recRnd, stock: S.stockOn !== false, list: curList() })); } catch (e) { /* egal */ } }
function loadRecFilter() {
  let o = {}; try { o = JSON.parse(localStorage.getItem('uz-rezfilter') || '{}') || {}; } catch (e) { o = {}; }
  S.recCat = typeof o.cat === 'string' ? o.cat.slice(0, 30) : (o.fast ? RCAT_FAST : ''); S.haveOn = !!o.haveOn; S.have = Array.isArray(o.have) ? o.have.filter(x => typeof x === 'string' && x.trim()).slice(0, 30) : [];
  S.recRnd = !!o.rnd; S.stockOn = o.stock !== false; S.recList = o.list === 'fr' || o.list === 'km' ? o.list : 'main';
}
/* Zufällige Reihenfolge: fester Schlüssel je Rezept und Mischung. Neue oder gelöschte
   Rezepte bringen die übrige Reihenfolge nicht durcheinander; jedes Öffnen mischt neu. */
const newRecSeed = () => { let s; do { s = (Math.random() * 4294967296) >>> 0; } while (s === S.recSeed); return s; };
function rndKey(id) {
  let h = (2166136261 ^ S.recSeed) >>> 0;
  for (const ch of String(id)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return h >>> 0;
}
function renderSortChips() {
  const b = $('#f-rnd'), again = $('#f-remix'); if (!b) return;
  b.setAttribute('aria-pressed', String(!!S.recRnd));
  if (again) again.hidden = !S.recRnd;
}
function addHave(raw) {
  const parts = String(raw || '').split(/,|;|\bund\b|\n/i).map(haveLabel).filter(Boolean);
  let added = 0;
  for (const p of parts) { if (!S.have.some(x => x.toLowerCase() === p.toLowerCase())) { S.have.push(p.slice(0, 40)); added++; } }
  if (added) { saveRecFilter(); schedule(); }
  return added;
}
const HAVE_DEFAULTS = ['Nudeln', 'Reis', 'Kartoffeln', 'Eier', 'Hackfleisch', 'Hähnchen', 'Zwiebeln', 'Paprika', 'Tomaten', 'Zucchini', 'Champignons', 'Sahne', 'Käse', 'Brokkoli', 'Lachs', 'Speck', 'Spinat', 'Mozzarella'];
function haveVocab() {
  const seen = new Map();
  for (const n of HAVE_DEFAULTS) seen.set(n.toLowerCase(), n);
  for (const r of S.recipes) for (const i of r.ing || []) { if (i && i.n && !pantry(i.n)) { const k = String(i.n).toLowerCase(); if (!seen.has(k)) seen.set(k, i.n); } }
  return Array.from(seen.values());
}
function renderHaveBox() {
  const box = $('#have-dyn'); if (!box) return;
  $('#have-box').hidden = !S.haveOn;
  $('#f-have').setAttribute('aria-pressed', String(!!S.haveOn));
  if (!S.haveOn) { box.innerHTML = ''; return; }
  const q = ($('#have-in').value || '').trim().toLowerCase();
  const chosen = new Set(S.have.map(x => x.toLowerCase()));
  const pool = q ? haveVocab().filter(n => n.toLowerCase().includes(q)).sort((a, b) => (a.toLowerCase().startsWith(q) ? 0 : 1) - (b.toLowerCase().startsWith(q) ? 0 : 1) || a.length - b.length) : HAVE_DEFAULTS;
  const hl = haveList(); const cov = hl.length ? haveMatcher(hl) : null;
  const sn = S.stock.filter(x => x.a == null || x.a > 0).length; /* schon abgedeckt, z. B. „Hackfleisch“ bei „Hack“ */
  const sugg = pool.filter(n => !chosen.has(n.toLowerCase()) && !(cov && cov(n).length)).slice(0, q ? 8 : 12);
  box.innerHTML = (S.have.length ? `<div class="hchips">${S.have.map((h, i) => `<button type="button" class="hchip" data-hrm="${i}" aria-label="${esc(h)} entfernen"><b>${esc(h)}</b><span aria-hidden="true">×</span></button>`).join('')}${S.have.length > 1 ? '<button type="button" class="linkbtn" data-hclear="1">Alle entfernen</button>' : ''}</div>` : '')
    + (sugg.length ? `<div class="hsugg">${sugg.map(n => `<button type="button" data-hadd="${esc(n)}">+ ${esc(n)}</button>`).join('')}</div>` : '')
    + (sn ? `<label class="check hstock"><input type="checkbox" id="have-stock"${S.stockOn !== false ? ' checked' : ''}><span>Vorrat mitzählen<small>${sn} ${sn === 1 ? 'Sache' : 'Sachen'} aus eurem Vorrat</small></span></label>` : '')
    + '<p class="hint" style="margin:8px 2px 0">Grundzutaten wie Salz, Öl, Butter, Mehl, Zucker, Gewürze, Senf oder Sojasoße zählen als vorhanden.</p>';
}

/* ---------- Liste ---------- */
function recipeCard(r, m) {
  const t = recTime(r);
  const meta = [`${r.serv || 2} Portionen`, t ? recTimeTxt(r) : null].concat(recCats(r).slice(0, 3)).filter(Boolean).join(' · ');
  const thumb = r.img && r.img.id
    ? `<button type="button" class="rthumb" data-act="openrecipe" data-id="${esc(r.id)}" tabindex="-1" aria-hidden="true"><img src="${esc(blobUrl(r.img))}" alt="" loading="lazy"></button>`
    : `<a class="rthumb web" href="${esc(webImgUrl(r))}" target="_blank" rel="noopener" aria-label="Fotos von ${esc(r.title)} im Netz ansehen">${ICON.image}<small>Fotos</small></a>`;
  const match = m ? `<small class="rmatch">${m.used.length ? `<span class="ok">✓ ${esc(m.used.join(', '))}</span>` : ''}${m.miss.length ? `${m.used.length ? ' · ' : ''}<span class="miss">fehlt: ${esc(m.miss.slice(0, 4).join(', '))}${m.miss.length > 4 ? ` +${m.miss.length - 4}` : ''}</span>` : `${m.used.length ? ' · ' : ''}<span class="ok">alles da!</span>`}</small>` : '';
  return `<div class="rcard2">${thumb}<button type="button" class="rmain" data-act="openrecipe" data-id="${esc(r.id)}"><b>${r.fav ? '★ ' : ''}${esc(r.title)}</b><small>${esc(meta)}</small>${match}</button></div>`;
}
function renderRecipes() {
  $$('#rec-lists button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.l === curList())));
  renderHaveBox(); renderCatBar(); renderSortChips();
  const q = ($('#rec-q').value || '').trim().toLowerCase();
  const base = S.recipes.filter(r => inList(r, curList()));
  let list = base.filter(r => (!q || String(r.title).toLowerCase().includes(q) || (r.ing || []).some(i => String(i.n).toLowerCase().includes(q)))
    && (!S.recCat || inRcat(r, S.recCat)));
  /* Zufällig: ganz gemischt, auch Favoriten. Sonst Favoriten zuerst, dann A–Z. */
  const keys = S.recRnd ? new Map(list.map(r => [r.id, rndKey(r.id)])) : null;
  const order = (a, b) => (keys ? keys.get(a.id) - keys.get(b.id) || byTitle(a, b) : (b.fav ? 1 : 0) - (a.fav ? 1 : 0) || byTitle(a, b));
  let rows;
  if (haveActive()) {
    const mt = haveMatcher(haveList());
    rows = list.map(r => ({ r, m: recipeMatch(r, mt) })).filter(x => x.m.used.length)
      .sort((a, b) => a.m.w - b.m.w || b.m.used.length - a.m.used.length || order(a.r, b.r));
  } else rows = list.sort(order).map(r => ({ r, m: null }));
  const n = rows.length;
  const info = (q || S.recCat || haveActive()) && base.length
    ? `<p class="hint rres">${n === 1 ? '1 Rezept passt' : `${n} Rezepte passen`}${haveActive() ? ' – oben steht, was am wenigsten fehlt' : ''}.</p>` : '';
  const emptyTxt = !base.length ? (curList() === 'main' ? 'Noch keine Rezepte.' : 'In dieser Liste sind noch keine Rezepte.') : haveActive() ? 'Kein Rezept passt zu diesen Zutaten. Nehmt eine Zutat raus oder probiert eine andere.' : S.recCat && !q ? 'In dieser Kategorie ist noch kein Rezept.' : 'Kein Rezept gefunden.';
  let h = info + (n ? `<div class="list" style="margin-top:8px">${rows.map(x => recipeCard(x.r, x.m)).join('')}</div>` : `<div class="empty">${emptyTxt}</div>`);
  h += '<div class="actions needs-write"><button type="button" class="btn" data-act="newrecipe">' + ICON.plus + ' Neues Rezept</button></div>';
  $('#essen-dyn').innerHTML = h;
}

/* ---------- Eigenes Foto zum Rezept ---------- */
async function setRecipePhoto(id, file) {
  if (!S.assets || !file) return;
  toast('Foto wird hochgeladen …');
  const blob = await shrinkImage(file, 1400, 0.82);
  let up;
  try { up = await S.assets.upload(blob); } catch (e) { console.warn(e); toast('Das Hochladen hat nicht geklappt.'); return; }
  const r = recipeById(id); const old = r && r.img && r.img.id;
  if (await patch('recipes/' + id, { img: { id: up.id } })) { toast('Foto gespeichert'); if (old && old !== up.id) S.assets.delete(old).catch(() => {}); }
}
async function removeRecipePhoto(id) {
  const r = recipeById(id); const old = r && r.img && r.img.id; if (!old) return;
  if (await patch('recipes/' + id, { img: null })) { toast('Foto entfernt'); if (S.assets) S.assets.delete(old).catch(() => {}); }
}
