/* ---------- Einkauf: Kategorien & Katalog ---------- */
const CATS = [
  ['obst', 'Obst & Gemüse', '#6BAA4F'], ['brot', 'Brot & Backwaren', '#C98A4B'], ['kuehl', 'Milch, Joghurt & Eier', '#6FA8D6'],
  ['kaese', 'Käse', '#E4B93C'], ['fleisch', 'Fleisch, Wurst & Fisch', '#D0614F'], ['trocken', 'Nudeln, Reis & Konserven', '#B9925E'],
  ['backen', 'Backen, Öl & Gewürze', '#A47A5C'], ['fruehstueck', 'Frühstück & Aufstriche', '#D98B3A'], ['suess', 'Süßes & Snacks', '#D86A9A'],
  ['getraenke', 'Getränke', '#4E9FB5'], ['tk', 'Tiefkühl', '#7FB4E0'], ['drogerie', 'Drogerie', '#9B7AC4'],
  ['haushalt', 'Haushalt & Putzen', '#5F9C8F'], ['tier', 'Für Katzi', '#E8893C'], ['sonst', 'Sonstiges', '#8B9995'],
];
const CATNAME = Object.fromEntries(CATS.map(c => [c[0], c[1]]));
const CATCOL = Object.fromEntries(CATS.map(c => [c[0], c[2]]));
const DEFAULT_ORDER = CATS.map(c => c[0]);
const catLabel = c => (c === 'tier' ? `Für ${catName()}` : (CATNAME[c] || 'Sonstiges'));
const CATALOG_SRC = {
  obst: 'Äpfel|Bananen|Birnen|Weintrauben|Erdbeeren|Heidelbeeren|Himbeeren|Orangen|Mandarinen|Zitronen|Limetten|Kiwi|Mango|Ananas|Avocado|Tomaten|Kirschtomaten|Gurke|Salatgurke|Paprika|Zucchini|Aubergine|Karotten|Möhren|Kartoffeln|Süßkartoffeln|Zwiebeln|Rote Zwiebeln|Knoblauch|Ingwer|Brokkoli|Blumenkohl|Spinat|Feldsalat|Eisbergsalat|Rucola|Kopfsalat|Champignons|Pilze|Lauch|Frühlingszwiebeln|Sellerie|Kürbis|Petersilie|Basilikum|Schnittlauch|Rosmarin|Thymian|Koriander|Dill|Minze|Radieschen|Rotkohl|Weißkohl|Kohlrabi|Spargel|Salat',
  brot: 'Brot|Brötchen|Toast|Vollkornbrot|Baguette|Croissants|Laugenbrezel|Knäckebrot|Tortilla-Wraps|Wraps|Burger-Brötchen|Aufbackbrötchen|Kuchen',
  kuehl: 'Milch|Hafermilch|Butter|Margarine|Joghurt|Naturjoghurt|Griechischer Joghurt|Quark|Skyr|Sahne|Schmand|Saure Sahne|Crème fraîche|Eier|Frischkäse|Pudding|Buttermilch|Kefir|Hefe|Pizzateig|Blätterteig|Tortellini|Gnocchi|Tofu',
  kaese: 'Käse|Gouda|Mozzarella|Parmesan|Feta|Reibekäse|Cheddar|Camembert|Brie|Emmentaler|Halloumi|Hüttenkäse|Burrata',
  fleisch: 'Hackfleisch|Rinderhack|Hähnchenbrust|Hähnchenschenkel|Putenbrust|Schnitzel|Rindfleisch|Steak|Bratwurst|Würstchen|Wiener Würstchen|Schinken|Kochschinken|Salami|Speck|Aufschnitt|Leberwurst|Lachs|Thunfisch|Garnelen|Frikadellen|Gyros|Chorizo|Mett',
  trocken: 'Nudeln|Spaghetti|Penne|Fusilli|Lasagneplatten|Reis|Basmatireis|Risottoreis|Couscous|Bulgur|Linsen|Kichererbsen|Kidneybohnen|Mais|Gehackte Tomaten|Passierte Tomaten|Tomatenmark|Kokosmilch|Brühe|Gemüsebrühe|Suppe|Ravioli|Pesto|Tomatensoße|Currypaste|Sojasoße|Ketchup|Mayonnaise|Senf|Essiggurken|Oliven',
  backen: 'Mehl|Zucker|Puderzucker|Backpulver|Vanillezucker|Öl|Olivenöl|Sonnenblumenöl|Rapsöl|Essig|Balsamico|Salz|Pfeffer|Paprikapulver|Currypulver|Zimt|Oregano|Chilipulver|Kreuzkümmel|Muskat|Gewürze|Speisestärke|Kakao|Haferflocken|Nüsse|Mandeln|Rosinen|Sesam',
  fruehstueck: 'Müsli|Cornflakes|Marmelade|Honig|Nutella|Erdnussbutter|Kaffee|Kaffeebohnen|Kaffeepads|Tee|Kakaopulver|Porridge',
  suess: 'Schokolade|Chips|Kekse|Gummibärchen|Salzstangen|Erdnüsse|Popcorn|Müsliriegel|Bonbons|Cracker|Studentenfutter',
  getraenke: 'Wasser|Mineralwasser|Sprudel|Saft|Apfelsaft|Orangensaft|Cola|Limo|Eistee|Bier|Wein|Rotwein|Weißwein|Sekt|Spezi|Apfelschorle|Sirup',
  tk: 'TK-Pizza|Pizza|Tiefkühlgemüse|Pommes|Rahmspinat|Tiefkühlbeeren|Eis|Eiswürfel|Fischstäbchen|TK-Kräuter|Baguettes',
  drogerie: 'Shampoo|Duschgel|Zahnpasta|Zahnbürste|Deo|Seife|Handseife|Bodylotion|Creme|Rasierer|Wattepads|Wattestäbchen|Taschentücher|Abschminktücher|Sonnencreme|Pflaster|Tampons|Binden|Haargummis|Lippenpflege',
  haushalt: 'Toilettenpapier|Küchenrolle|Spülmittel|Spülmaschinentabs|Waschmittel|Weichspüler|Müllbeutel|Allzweckreiniger|Badreiniger|WC-Reiniger|Glasreiniger|Schwämme|Alufolie|Frischhaltefolie|Backpapier|Gefrierbeutel|Batterien|Kerzen|Teelichter|Servietten|Entkalker|Klarspüler',
  tier: 'Katzenfutter|Nassfutter|Trockenfutter|Katzenstreu|Katzen-Leckerli|Katzenmilch|Katzengras',
};
const PLURAL = { zwiebeln: 'zwiebel', 'rote zwiebeln': 'rote zwiebel', karotten: 'karotte', möhren: 'möhre', tomaten: 'tomate', kartoffeln: 'kartoffel', eier: 'ei', paprikaschoten: 'paprika', zitronen: 'zitrone', limetten: 'limette', äpfel: 'apfel', bananen: 'banane', knoblauchzehen: 'knoblauch', champignons: 'champignon', gurken: 'gurke', zucchinis: 'zucchini', auberginen: 'aubergine', 'tortilla-wraps': 'wraps', brötchen: 'brötchen' };
const normName = n => { const l = String(n || '').toLowerCase().trim().replace(/\s+/g, ' '); return PLURAL[l] || l; };
const CATALOG = {}; const CATALOG_NAMES = [];
for (const c of Object.keys(CATALOG_SRC)) for (const n of CATALOG_SRC[c].split('|')) { const k = normName(n); if (!CATALOG[k]) { CATALOG[k] = c; CATALOG_NAMES.push(n); } }
const KEYRULES = [
  [/katz|streu|leckerli/, 'tier'], [/^tk[- ]|tiefk|gefror|pommes|pizza/, 'tk'], [/saft|wasser|cola|limo|bier|wein|sekt|schorle|getränk|sprudel/, 'getraenke'],
  [/käse|gouda|mozzarella|parmesan|feta/, 'kaese'], [/milch|joghurt|quark|sahne|butter|skyr|schmand|^eier?$/, 'kuehl'],
  [/fleisch|hack|hähnchen|hühn|pute|wurst|schinken|salami|speck|lachs|fisch|steak|schnitzel/, 'fleisch'], [/brot|brötchen|toast|croissant|bagel|wrap/, 'brot'],
  [/nudel|spaghetti|reis$|dose|konserve|bohnen|linsen|soße|sauce|tomatenmark|brühe|pesto/, 'trocken'], [/mehl|zucker|öl$|essig|gewürz|pulver|^salz|pfeffer/, 'backen'],
  [/müsli|marmelade|honig|kaffee|^tee|aufstrich/, 'fruehstueck'], [/schoko|chips|keks|gummi|bonbon|snack|riegel/, 'suess'],
  [/shampoo|dusch|zahn|deo|seife|creme|lotion|pflaster|taschentuch/, 'drogerie'], [/reiniger|spül|wasch|müll|folie|papier|tabs|schwamm|batterie|kerze/, 'haushalt'],
  [/apfel|äpfel|banane|beere|salat|gurke|tomate|paprika|zwiebel|kartoffel|möhre|karotte|kohl|kraut|pilz|obst|gemüse|zitrone|kräuter|knoblauch|lauch|zucchini/, 'obst'],
];
const POPULAR = ['Milch', 'Brot', 'Eier', 'Butter', 'Bananen', 'Äpfel', 'Tomaten', 'Gurke', 'Käse', 'Joghurt', 'Kaffee', 'Nudeln', 'Zwiebeln', 'Katzenfutter', 'Katzenstreu', 'Toilettenpapier'];
const rk = n => normName(n).replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'x';
function detectCat(name) {
  const l = normName(name);
  const rc = S.recent.find(x => x.id === rk(name));
  if (rc && rc.c && CATNAME[rc.c]) return rc.c;
  if (CATALOG[l]) return CATALOG[l];
  for (const r of KEYRULES) if (r[0].test(l)) return r[1];
  return 'sonst';
}
const STAPLES = ['salz', 'pfeffer', 'öl', 'olivenöl', 'sonnenblumenöl', 'rapsöl', 'zucker', 'mehl', 'wasser', 'essig', 'paprikapulver', 'oregano', 'zimt', 'currypulver', 'kreuzkümmel', 'chilipulver', 'muskat', 'rosmarin', 'thymian', 'backpulver', 'brühe', 'gemüsebrühe'];
/* Proteinpulver hält lange: kommt nicht bei jedem Shake auf die Liste, sondern über den Vorrat */
const isStaple = n => { const l = normName(n); return STAPLES.includes(l) || /^(salz|pfeffer)\b/.test(l) || /proteinpulver|whey|flexpresso/.test(l); };

/* ---------- Mengen & Zutaten ---------- */
const UNITMAP = { g: 'g', gr: 'g', gramm: 'g', kg: 'kg', ml: 'ml', l: 'l', liter: 'l', el: 'EL', tl: 'TL', prise: 'Prise', prisen: 'Prise', stk: 'Stk.', 'stk.': 'Stk.', stück: 'Stk.', dose: 'Dose', dosen: 'Dose', pck: 'Pck.', 'pck.': 'Pck.', packung: 'Pck.', packungen: 'Pck.', päckchen: 'Pck.', becher: 'Becher', bund: 'Bund', zehe: 'Zehe', zehen: 'Zehe', scheibe: 'Scheibe', scheiben: 'Scheibe', glas: 'Glas', gläser: 'Glas', flasche: 'Flasche', flaschen: 'Flasche', tasse: 'Tasse', tassen: 'Tasse', msp: 'Msp.', 'msp.': 'Msp.', handvoll: 'Handvoll', zweig: 'Zweig', zweige: 'Zweig', kugel: 'Kugel', würfel: 'Würfel', blatt: 'Blatt', blätter: 'Blatt', stange: 'Stange', stangen: 'Stange', kopf: 'Kopf', beutel: 'Beutel', netz: 'Netz' };
function parseNum(t) {
  const uni = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3 };
  if (uni[t] != null) return uni[t];
  let total = 0;
  for (const part of String(t).trim().split(/\s+/)) {
    if (part.includes('/')) { const q = part.split('/').map(Number); if (q[1]) total += q[0] / q[1]; } else total += parseFloat(part.replace(',', '.')) || 0;
  }
  return total || null;
}
function parseIng(line) {
  let s = String(line || '').trim().replace(/^[-–•*·]\s*/, '').replace(/\s+/g, ' ');
  if (!s) return null;
  let a = null, u = null;
  const m = s.match(/^(\d+(?:[.,]\d+)?(?:\s+\d+\/\d+)?|\d+\/\d+|[½¼¾⅓⅔])(?:\s*[-–]\s*\d+(?:[.,]\d+)?)?\s*(?:x\s+)?/i);
  if (m && m[0].trim()) { a = parseNum(m[1]); s = s.slice(m[0].length); }
  const um = s.match(/^([A-Za-zÄÖÜäöüß.]+)\s+/);
  if (um && UNITMAP[um[1].toLowerCase()]) { u = UNITMAP[um[1].toLowerCase()]; s = s.slice(um[0].length); }
  let n = s.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/^(etwas|n\.\s?b\.|nach belieben)\s+/i, '').trim();
  if (!n) return null;
  n = n.charAt(0).toUpperCase() + n.slice(1);
  return { a, u, n, c: detectCat(n) };
}
function unitBase(u) { if (u === 'g') return ['g', 1]; if (u === 'kg') return ['g', 1000]; if (u === 'ml') return ['ml', 1]; if (u === 'l') return ['ml', 1000]; return [u || '', 1]; }
/* Mehrzahl für Einheiten in der Anzeige: „3 Dosen“ statt „3 Dose“ */
const UPLURAL = { Dose: 'Dosen', Flasche: 'Flaschen', Glas: 'Gläser', Rolle: 'Rollen', Tasse: 'Tassen', Zehe: 'Zehen', Scheibe: 'Scheiben', Kugel: 'Kugeln', Stange: 'Stangen', Tafel: 'Tafeln', Packung: 'Packungen', Knolle: 'Knollen' };
function fmtQty(a, u) {
  if (a == null || a === '') return u && u !== 'Stk.' ? u : '';
  let x = a, uu = u || '';
  if (uu === 'g' && a >= 1000) { x = a / 1000; uu = 'kg'; } else if (uu === 'ml' && a >= 1000) { x = a / 1000; uu = 'l'; }
  if (x > 1 && UPLURAL[uu]) uu = UPLURAL[uu];
  return `${fmtNum(x)}${uu ? ' ' + uu : ''}`;
}
function mergeQty(a1, u1, a2, u2) {
  if (a1 == null && a2 == null) return { a: null, u: u1 || u2 || null };
  if (a1 == null) return { a: a2, u: u2 || null };
  if (a2 == null) return { a: a1, u: u1 || null };
  const b1 = unitBase(u1), b2 = unitBase(u2);
  if (b1[0] !== b2[0]) return null;
  return { a: a1 * b1[1] + a2 * b2[1], u: b1[0] === 'g' ? 'g' : b1[0] === 'ml' ? 'ml' : (u1 || null) };
}
function aggregate(list) {
  const map = new Map();
  for (const it of list) {
    const key = normName(it.n) + '|' + unitBase(it.u)[0];
    const ex = map.get(key);
    if (ex) { const mq = mergeQty(ex.a, ex.u, it.a, it.u); if (mq) { ex.a = mq.a; ex.u = mq.u; } if (it.src && !ex.src.includes(it.src)) ex.src.push(it.src); }
    else map.set(key, { n: it.n, a: it.a, u: it.u, c: it.c || detectCat(it.n), src: it.src ? [it.src] : [] });
  }
  return Array.from(map.values());
}
const recipeById = id => S.recipes.find(r => r.id === id);
function scaleIng(r, serv) { if (!r) return []; const f = (serv || r.serv || 2) / (r.serv || 2); return (r.ing || []).map(i => ({ n: i.n, u: i.u || null, c: i.c, a: i.a == null ? null : Math.round(i.a * f * 100) / 100 })); }
const onList = n => S.shop.some(x => !x.k && normName(x.n) === normName(n));

/* ---------- Wiederholungen ---------- */
function monthDay(y, m, md) { const last = new Date(y, m + 1, 0).getDate(); return dstr(new Date(y, m, Math.min(md, last))); }
function firstDue(rep, from) {
  if (!rep || rep.k === 'none') return from;
  if (rep.k === 'weekly') { const days = rep.days && rep.days.length ? rep.days : [dow(from)]; for (let i = 0; i < 7; i++) { const d = addDays(from, i); if (days.includes(dow(d))) return d; } return from; }
  if (rep.k === 'monthly') { const b = parseD(from); const md = rep.md || b.getDate(); const c = monthDay(b.getFullYear(), b.getMonth(), md); return c >= from ? c : monthDay(b.getFullYear(), b.getMonth() + 1, md); }
  return from;
}
function nextDue(rep, base) {
  if (!rep || rep.k === 'none') return null;
  if (rep.k === 'daily') return addDays(base, 1);
  if (rep.k === 'interval') return addDays(base, Math.max(1, rep.n || 1));
  if (rep.k === 'weekly') { const days = rep.days && rep.days.length ? rep.days : [dow(base)]; for (let i = 1; i <= 7; i++) { const d = addDays(base, i); if (days.includes(dow(d))) return d; } return addDays(base, 7); }
  if (rep.k === 'monthly') { const n = Math.max(1, rep.n || 1); const b = parseD(base); const md = rep.md || b.getDate(); let c = monthDay(b.getFullYear(), b.getMonth(), md); if (c <= base) c = monthDay(b.getFullYear(), b.getMonth() + n, md); return c; }
  return null;
}
function repText(rep) {
  if (!rep || rep.k === 'none') return 'Einmalig';
  if (rep.k === 'daily') return 'Täglich';
  if (rep.k === 'interval') { const n = rep.n || 1; if (n === 1) return 'Täglich'; if (n % 7 === 0) return n === 7 ? 'Wöchentlich' : `Alle ${n / 7} Wochen`; return `Alle ${n} Tage`; }
  if (rep.k === 'weekly') { const d = (rep.days || []).slice().sort((x, y) => x - y); if (d.length === 7) return 'Täglich'; if (d.length === 1) return 'Jeden ' + WD[d[0]]; if (!d.length) return 'Wöchentlich'; return d.map(x => WDS[x]).join(', '); }
  if (rep.k === 'monthly') { const n = rep.n || 1; return (n === 1 ? 'Monatlich' : n === 3 ? 'Alle 3 Monate' : `Alle ${n} Monate`) + (rep.md ? ` am ${rep.md}.` : ''); }
  return '';
}

/* ---------- Schnelleingabe verstehen ---------- */
const WDMAP = { montag: 1, dienstag: 2, mittwoch: 3, donnerstag: 4, freitag: 5, samstag: 6, sonnabend: 6, sonntag: 7 };
const NUMW = { ein: 1, eine: 1, einen: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6 };
function parseQuick(input) {
  let s = ' ' + String(input).replace(/\s+/g, ' ').trim() + ' ';
  const r = { rep: { k: 'none' }, due: null, time: null, who: null };
  const cut = (re, fn) => { const m = s.match(re); if (m) { fn(m); s = s.replace(m[0], ' '); return true; } return false; };
  const t0 = today();
  const wdAlt = Object.keys(WDMAP).join('|');
  cut(/\s(?:um\s)?(\d{1,2}):(\d{2})(?:\s?uhr)?(?=\s)/i, m => { if (+m[1] < 24 && +m[2] < 60) r.time = `${pad(+m[1])}:${m[2]}`; })
    || cut(/\s(?:um\s)?(\d{1,2})(?:\.(\d{2}))?\s?uhr(?=\s)/i, m => { if (+m[1] < 24) r.time = `${pad(+m[1])}:${m[2] || '00'}`; });
  for (const k of ['niklas', 'isabell']) { const nm = memberName(k); if (nm && cut(new RegExp(`\\s(?:für\\s|von\\s)?${escRe(nm)}(?=[\\s,.!])`, 'i'), () => { r.who = k; })) break; }
  if (!r.who) cut(/\s(zusammen|gemeinsam|beide)(?=\s)/i, () => { r.who = 'both'; });
  if (!r.who) cut(/\sabwechselnd(?=\s)/i, () => { r.who = 'rotate'; });
  const pick = str => str.toLowerCase().split(/\s*(?:,|und|&)\s*/).map(w => WDMAP[w.replace(/s$/, '')]).filter(Boolean);
  const done = cut(/\s(?:jeden\s+tag|täglich)(?=\s)/i, () => { r.rep = { k: 'daily' }; })
    || cut(new RegExp(`\\salle\\s+(\\d+|${Object.keys(NUMW).join('|')})\\s+(tage?n?|wochen?|monate?n?)(?=\\s)`, 'i'), m => {
      const n = +m[1] || NUMW[m[1].toLowerCase()] || 1; const u = m[2].toLowerCase();
      r.rep = u.startsWith('tag') ? { k: 'interval', n } : u.startsWith('woche') ? { k: 'interval', n: n * 7 } : { k: 'monthly', n };
    })
    || cut(new RegExp(`\\s(?:jeden|jede)\\s+((?:${wdAlt})(?:\\s*(?:,|und|&)\\s*(?:${wdAlt}))*)(?=\\s)`, 'i'), m => { r.rep = { k: 'weekly', days: pick(m[1]) }; })
    || cut(new RegExp(`\\s((?:${wdAlt})s(?:\\s*(?:,|und|&)\\s*(?:${wdAlt})s)*)(?=\\s)`, 'i'), m => { r.rep = { k: 'weekly', days: pick(m[1]) }; })
    || cut(/\s(?:jede\s+woche|wöchentlich)(?=\s)/i, () => { r.rep = { k: 'weekly', days: [] }; })
    || cut(/\s(?:jeden\s+monat|monatlich)(?=\s)/i, () => { r.rep = { k: 'monthly', n: 1 }; });
  void done;
  cut(/\sheute(?=\s)/i, () => { r.due = t0; })
    || cut(/\sübermorgen(?=\s)/i, () => { r.due = addDays(t0, 2); })
    || cut(/\smorgen(?=\s)/i, () => { r.due = addDays(t0, 1); })
    || cut(/\s(?:am\s+)?(\d{1,2})\.(\d{1,2})\.(\d{2,4})?(?=\s)/, m => {
      let y = m[3] ? +m[3] : parseD(t0).getFullYear(); if (y < 100) y += 2000;
      const d = dstr(new Date(y, +m[2] - 1, +m[1])); r.due = !m[3] && d < t0 ? dstr(new Date(y + 1, +m[2] - 1, +m[1])) : d;
    })
    || cut(new RegExp(`\\s(?:am\\s+|nächsten\\s+|kommenden\\s+)?(${wdAlt})(?=\\s)`, 'i'), m => {
      const w = WDMAP[m[1].toLowerCase()];
      if (r.rep.k === 'weekly' && !r.rep.days.length) { r.rep.days = [w]; return; }
      let d = t0; for (let i = 0; i < 7; i++) { if (dow(d) === w) break; d = addDays(d, 1); } r.due = d;
    });
  let title = s.replace(/\s+/g, ' ').trim();
  for (let i = 0; i < 3; i++) title = title.replace(/^(am|um|für|und|ab|jeden|jede|von|,)\s+/i, '').replace(/\s+(am|um|für|und|ab|jeden|jede|von)$/i, '').replace(/^[,.;:–-]+|[,.;:–-]+$/g, '').trim();
  r.title = title ? title.charAt(0).toUpperCase() + title.slice(1) : '';
  if (r.rep.k === 'weekly' && (!r.rep.days || !r.rep.days.length)) r.rep.days = [dow(r.due || t0)];
  if (r.rep.k !== 'none' && !r.due) r.due = firstDue(r.rep, t0);
  if (r.rep.k === 'monthly') r.rep.md = parseD(r.due || t0).getDate();
  return r;
}
function quickPreview(p) {
  const bits = [];
  if (p.rep.k !== 'none') bits.push(repText(p.rep));
  if (p.due) bits.push((p.rep.k !== 'none' ? 'ab ' : '') + relDay(p.due));
  if (p.time) bits.push(p.time + ' Uhr');
  if (p.who) bits.push(whoLabel(p.who));
  return bits.join(' · ');
}

/* ---------- Aufgaben, Müll, Statistik ---------- */
let _doneCache = { log: null, set: null };
function doneSet() { if (_doneCache.log !== S.log) _doneCache = { log: S.log, set: new Set(S.log.map(e => e.tid)) }; return _doneCache.set; }
function wasteDates() {
  const ty = wasteCfg().types; const out = [];
  for (const doc of S.waste) for (const p of (doc.d || [])) { if (WASTE[p[1]] && ty[p[1]] !== false) out.push([p[0], p[1]]); }
  out.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : 1));
  return out;
}
function wasteTasks() {
  const wc = wasteCfg(); const t0 = today(); const done = doneSet(); const res = [];
  wasteDates().forEach((p, i) => {
    const d = p[0], t = p[1];
    if (d < t0) return;
    const id = `w:${d}:${t}`;
    const who = wc.who === 'rotate' ? (i % 2 ? 'isabell' : 'niklas') : (wc.who || 'any');
    res.push({ id, title: `${WASTE[t].name} rausstellen`, due: addDays(d, -1), time: wc.time || '19:00', who, pts: 1, waste: { d, t }, done: done.has(id) });
  });
  return res;
}
function openTasks() {
  const t0 = today();
  const real = S.tasks.filter(t => !t.done && t.title);
  const w = wasteTasks().filter(t => !t.done && t.due <= addDays(t0, 7));
  return real.concat(w);
}
function progress() {
  const t0 = today(); let open = 0;
  for (const t of openTasks()) if (t.due && t.due <= t0) open++;
  const doneToday = S.log.filter(e => e.day === t0).length;
  return { done: doneToday, all: doneToday + open };
}
function stats(extra) {
  const t0 = today(), ws = startOfWeek(t0), g = goal();
  const log = extra ? S.log.concat([extra]) : S.log;
  let pts = 0, total = 0, dec = false; const week = { niklas: 0, isabell: 0 }; const days = new Set();
  for (const e of log) {
    const p = e.pts || 1; total++;
    if (e.at >= g.start) pts += p;
    if (e.day >= ws && week[e.by] != null) week[e.by] += p;
    days.add(e.day);
    if (e.day && e.day.slice(5, 7) === '12') dec = true;
  }
  let streak = 0; let d = days.has(t0) ? t0 : addDays(t0, -1);
  while (days.has(d)) { streak++; d = addDays(d, -1); }
  return { pts, total, week, streak, dec, goals: Math.max(0, (g.round || 1) - 1) };
}
const ALBUM = [
  { k: 'medaille', name: 'Erste Pfote', how: 'Die erste Aufgabe erledigen', ok: s => s.total >= 1 },
  { k: 'muetze', name: 'Mütze', how: '3 Tage am Stück etwas erledigen', ok: s => s.streak >= 3 },
  { k: 'schal', name: 'Schal', how: '7 Tage am Stück', ok: s => s.streak >= 7 },
  { k: 'brille', name: 'Sonnenbrille', how: '25 Aufgaben erledigen', ok: s => s.total >= 25 },
  { k: 'nikolaus', name: 'Nikolausmütze', how: 'Im Dezember etwas erledigen', ok: s => s.dec },
  { k: 'kranz', name: 'Blumenkranz', how: '14 Tage am Stück', ok: s => s.streak >= 14 },
  { k: 'fliege', name: 'Fliege', how: '50 Aufgaben erledigen', ok: s => s.total >= 50 },
  { k: 'krone', name: 'Krone', how: 'Das erste Teamziel schaffen', ok: s => s.goals >= 1 },
  { k: 'party', name: 'Partyhut', how: '100 Aufgaben erledigen', ok: s => s.total >= 100 },
  { k: 'cape', name: 'Heldencape', how: '30 Tage am Stück', ok: s => s.streak >= 30 },
];
function planStart() { const t = today(), d = dow(t); return d >= 5 ? addDays(t, 8 - d) : startOfWeek(t); }

/* ---------- Kalender-Dateien (.ics) ---------- */
function icsUnesc(v) { return String(v).replace(/\\n/gi, '\n').replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\\\/g, '\\'); }
function icsDate(v, P) {
  if (!v) return null;
  if ((P && P.VALUE === 'DATE') || /^\d{8}$/.test(v)) return { day: `${v.slice(0, 4)}-${v.slice(4, 6)}-${v.slice(6, 8)}`, time: null };
  const m = v.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z)?$/);
  if (!m) return null;
  const d = m[7] ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5])) : new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  return { day: dstr(d), time: `${pad(d.getHours())}:${pad(d.getMinutes())}` };
}
function parseICS(txt) {
  const lines = String(txt).replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '').split(/\r?\n/);
  const evs = []; let cur = null;
  for (const raw of lines) {
    const line = raw.trim();
    if (line === 'BEGIN:VEVENT') { cur = {}; continue; }
    if (line === 'END:VEVENT') { if (cur && cur.start) evs.push(cur); cur = null; continue; }
    if (!cur) continue;
    const i = line.indexOf(':'); if (i < 0) continue;
    const left = line.slice(0, i), val = line.slice(i + 1);
    const parts = left.split(';'); const N = parts[0].toUpperCase(); const P = {};
    for (const p of parts.slice(1)) { const j = p.indexOf('='); if (j > 0) P[p.slice(0, j).toUpperCase()] = p.slice(j + 1); }
    if (N === 'SUMMARY') cur.title = icsUnesc(val);
    else if (N === 'DESCRIPTION') cur.note = icsUnesc(val).slice(0, 500);
    else if (N === 'LOCATION') cur.loc = icsUnesc(val);
    else if (N === 'DTSTART') cur.start = icsDate(val, P);
    else if (N === 'DTEND') cur.end = icsDate(val, P);
    else if (N === 'RRULE') cur.rrule = val;
    else if (N === 'STATUS') cur.status = val;
    else if (N === 'EXDATE') { cur.ex = cur.ex || []; for (const v of val.split(',')) { const x = icsDate(v, P); if (x) cur.ex.push(x.day); } }
  }
  return evs;
}
function expandICS(evs, from, to) {
  const out = [];
  const BYD = { MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6, SU: 7 };
  for (const e of evs) {
    if (!e.start || e.status === 'CANCELLED') continue;
    const allDay = !e.start.time;
    let lenDays = 0;
    if (e.end && e.end.day > e.start.day) lenDays = diffDays(e.start.day, e.end.day) - (allDay ? 1 : 0);
    const mk = day => ({ title: e.title || '(ohne Titel)', day, endDay: lenDays > 0 ? addDays(day, lenDays) : null, allDay, start: e.start.time, endT: e.end && e.end.time ? e.end.time : null, note: e.note || '', loc: e.loc || '' });
    if (!e.rrule) { if (e.start.day <= to && (addDays(e.start.day, lenDays)) >= from) out.push(mk(e.start.day)); continue; }
    const R = {}; for (const p of e.rrule.split(';')) { const q = p.split('='); R[q[0].toUpperCase()] = q[1]; }
    const freq = R.FREQ, iv = Math.max(1, +R.INTERVAL || 1), count = +R.COUNT || 0;
    const until = R.UNTIL ? (icsDate(R.UNTIL.slice(0, 8), { VALUE: 'DATE' }) || {}).day : null;
    const byday = R.BYDAY ? R.BYDAY.split(',').map(x => BYD[x.replace(/^[+-]?\d+/, '')]).filter(Boolean).sort((a, b) => a - b) : null;
    const ex = e.ex || [];
    let n = 0, guard = 0;
    const take = d => { n++; if (d >= from && d <= to && !ex.includes(d)) out.push(mk(d)); };
    if (freq === 'WEEKLY' && byday && byday.length) {
      const ws0 = startOfWeek(e.start.day);
      let stop = false;
      for (let w = 0; !stop && guard < 1500; w += iv) {
        const wsd = addDays(ws0, w * 7);
        if (wsd > to || (until && wsd > until)) break;
        for (const bd of byday) {
          guard++;
          const d = addDays(wsd, bd - 1);
          if (d < e.start.day) continue;
          if ((until && d > until) || (count && n >= count) || d > to) { stop = true; break; }
          take(d);
        }
      }
      continue;
    }
    const b = parseD(e.start.day);
    for (let k = 0; guard++ < 1500; k++) {
      let d;
      if (freq === 'DAILY') d = addDays(e.start.day, k * iv);
      else if (freq === 'WEEKLY') d = addDays(e.start.day, k * 7 * iv);
      else if (freq === 'MONTHLY') d = monthDay(b.getFullYear(), b.getMonth() + k * iv, b.getDate());
      else if (freq === 'YEARLY') d = monthDay(b.getFullYear() + k * iv, b.getMonth(), b.getDate());
      else { take(e.start.day); break; }
      if ((until && d > until) || d > to || (count && n >= count)) break;
      take(d);
    }
  }
  return out;
}
