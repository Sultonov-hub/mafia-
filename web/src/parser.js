// Understands the President's own words (Uzbek, Latin script, also ó/ğ spelling) and turns them into actions.
import { REGIONS, OFFICES, TOPICS, COUNTRIES, RANKS, ROLES_WORDS } from './data.js';

export function norm(t) {
  return String(t).replace(/[óÓ]/g, "o'").replace(/[ğĞ]/g, "g'").replace(/[ʻʼ‘’`´]/g, "'").replace(/o'/gi, m => m[0] + "'").replace(/\s+/g, ' ').trim();
}
const low = t => norm(t).toLowerCase();

const NUMW = { bir: 1, ikki: 2, uch: 3, "to'rt": 4, besh: 5, olti: 6, yetti: 7, sakkiz: 8, "to'qqiz": 9, "o'n": 10, "o'n besh": 15, yigirma: 20, "o'ttiz": 30, qirq: 40, ellik: 50, yuz: 100, yarim: 0.5 };
function numFrom(w) { if (w == null) return null; w = w.trim(); if (/^\d+([.,]\d+)?$/.test(w)) return parseFloat(w.replace(',', '.')); if (NUMW[w] != null) return NUMW[w]; const p = w.split(' '); if (p.length === 2 && NUMW[p[0]] === 10 && NUMW[p[1]]) return 10 + NUMW[p[1]]; return null; }

export function duration(t) {
  const l = low(t);
  let m = l.match(/(\d+(?:[.,]\d+)?|bir|ikki|uch|to'rt|besh|olti|yetti|sakkiz|to'qqiz|o'n besh|o'n|yigirma|o'ttiz|qirq|ellik|yarim)\s*(kun|hafta|oy|yil)/);
  if (m) { const n = numFrom(m[1]) || 1; return Math.max(1, Math.round(n * { kun: 1, hafta: 7, oy: 30, yil: 365 }[m[2]])); }
  if (/\b(ertaga)\b/.test(l)) return 1;
  if (/(zudlik|darhol|tezda|shoshilinch|bugunoq|kechiktirmasdan)/.test(l)) return 3;
  if (/(yil oxiri)/.test(l)) return null;
  if (/\bhaftada\b/.test(l)) return 7; if (/\boyda\b/.test(l)) return 30;
  return null;
}
export function moneyIn(t) {
  const m = low(t).match(/(\d+(?:[.,]\d+)?)\s*(trln|trillion|mlrd|milliard|mln|million)\s*(so'm|som|dollar|\$)?/);
  if (!m) return null;
  let v = parseFloat(m[1].replace(',', '.')) * ({ trln: 1, trillion: 1, mlrd: 1e-3, milliard: 1e-3, mln: 1e-6, million: 1e-6 }[m[2]]);
  if (m[3] && /dollar|\$/.test(m[3])) v *= 12.6;
  return v;
}
function percent(t) { const m = low(t).match(/(\d+(?:[.,]\d+)?)\s*(%|foiz)/); return m ? parseFloat(m[1].replace(',', '.')) : null; }

export function regionIn(t) {
  const l = low(t);
  let best = null, at = 1e9;
  for (const r of REGIONS) for (const k of r.keys) { const i = l.indexOf(k); if (i >= 0 && i < at && !(r.id === 'TK' && /toshkent viloyat/.test(l.slice(i, i + 20)))) { best = r; at = i; } }
  if (!best && /\btoshkent/.test(l)) best = /toshkent viloyat/.test(l) ? REGIONS[1] : REGIONS[0];
  return best;
}
export function topicIn(t) {
  const l = ' ' + low(t) + ' ';
  let best = null, n = 0;
  for (const [k, v] of Object.entries(TOPICS)) { let c = 0; for (const w of v.keys) if (l.includes(w)) c++; if (c > n) { n = c; best = k; } }
  return best;
}
export function countryIn(t) { const l = low(t); return COUNTRIES.find(c => c.keys.some(k => l.includes(k))) || null; }

// ---- people mentioned in text ----
const STOP = new Set(['sinov', 'ishlov', 'qarov', 'tilov', 'birov', 'xarov', 'yov', 'bilov', 'tov', 'nov', 'qov', 'jov', 'qoravulov', 'uylov', 'davlatov']);
const capW = w => w.split("'").map((s, i) => i === 0 ? s.charAt(0).toUpperCase() + s.slice(1) : s).join("'");
export function mentions(t) {
  const src = norm(t), out = [];
  const re = /([A-Za-z'\-]+)/g; let m; const words = [];
  while ((m = re.exec(src))) words.push({ w: m[1], i: m.index });
  for (let k = 0; k < words.length; k++) {
    const w = words[k].w, lw = w.toLowerCase().replace(/(ni|ga|ning|dan|da|ga|ka|qa|lar)$/, x => x);
    const base = lw.replace(/(ning|ni|ga|dan|da|ka|qa)$/, '');
    if (!/(ov|yev|ev|ova|yeva|eva|ova)$/.test(base) || base.length < 5 || STOP.has(base)) continue;
    if (/^(rejasidagi|tayinlov|yordamov)$/.test(base)) continue;
    // first name and description before it
    let first = null, rank = '', desc = [];
    let j = k - 1;
    if (j >= 0 && /^[A-Z]/.test(words[j].w) && !/(ov|ev|ova|eva)$/i.test(words[j].w) && !isDescWord(words[j].w)) { first = capW(words[j].w.toLowerCase()); j--; }
    for (let q = j; q >= Math.max(0, j - 5); q--) {
      const x = words[q].w.toLowerCase();
      if (/^(o'rniga|va|hamda|bunga|uning|keyin|esa|qilib|etib|lavozimiga|mas'ul|javobgar|bo'lib|sifatida|tayinlansin|tayinlang)$/.test(x)) break;
      desc.unshift(words[q].w);
    }
    const dl = desc.join(' ').toLowerCase();
    for (const r of RANKS) if (new RegExp('(^|\\s)' + r + '(\\s|$)').test(dl)) { rank = r; break; }
    out.push({ sur: capW(base), first, rank, desc: desc.join(' '), at: words[k].i, end: words[k].i + w.length });
  }
  return out;
}
function isDescWord(w) { const l = w.toLowerCase(); return RANKS.includes(l) || ROLES_WORDS.some(r => l.startsWith(r)) || /^(jahon|toshkent|davlat|milliy|respublika|viloyat|tuman|bosh|oliy|janob|xonim)/.test(l); }

// posts mentioned (offices + hokims), with positions
export function postsIn(t) {
  const l = low(t), out = [];
  for (const o of OFFICES) for (const k of o.keys) { let i = l.indexOf(k); while (i >= 0) { out.push({ key: o.key, at: i, end: i + k.length }); i = l.indexOf(k, i + 1); } }
  const re = /hokim/g; let m;
  while ((m = re.exec(l))) {
    const before = l.slice(Math.max(0, m.index - 45), m.index);
    let r = null, best = -1;
    for (const R of REGIONS) for (const k of R.keys) { const i = before.lastIndexOf(k); if (i > best && !(R.id === 'TK' && /toshkent viloyat/.test(before.slice(i)))) { best = i; r = R; } }
    if (!r && /toshkent viloyat/.test(before)) r = REGIONS[1];
    if (r) out.push({ key: 'hokim:' + r.id, at: m.index - (before.length - best), end: m.index + 6 });
    else if (!/hokimlik/.test(l.slice(m.index, m.index + 9))) out.push({ key: 'hokim:?', at: m.index, end: m.index + 6 });
  }
  let i = l.indexOf("vazirlar kengashi rais"); if (i >= 0 && /qoraqalpo/.test(l)) out.push({ key: 'hokim:QR', at: i, end: i + 20 });
  return out.sort((a, b) => a.at - b.at);
}

const DISMISS = /(bo'shatil|ishdan ol|ishdan bo'shat|lavozimidan ozod|vazifasidan ozod|ozod etil|ozod qilin|iste'foga|haydal|chetlatil|olib tashlan|lavozimidan ol|bo'shatib)/;
const APPOINT = /(tayinlan|tayinla|qo'yilsin|o'rniga|etib belgilan|lavozimiga)/;
const TAXW = [['qqs', /(qqs|qo'shilgan qiymat)/], ['daromad', /(daromad solig'|jismoniy shaxslar daromad)/], ['foyda', /(foyda solig')/], ['aksiz', /(aksiz)/], ['mulk', /(mol-mulk solig'|mulk solig'|yer solig')/]];

export function parse(S, text, ctx = {}) {
  const acts = [];
  const parts = [];
  for (const s of norm(text).split(/(?<=[.!?;])\s+|\n+/)) parts.push(...s.split(/(?<=[a-z'](?:sin|sinlar|silar))\s*,?\s+(?:va|hamda|keyin)\s+(?!(?:bunga|unga|buni|menga|mas'ul|shu|ushbu|ijro|uni|uning)\b)/i));
  for (let i = parts.length - 1; i >= 0; i--) { parts[i] = parts[i].trim(); if (!parts[i]) parts.splice(i, 1); }
  const st = {};
  for (const c of parts) {
    const got = clause(S, c, ctx, st);
    for (const a of got) { const prev = acts[acts.length - 1]; if (a.fromPrev && prev && prev.type === 'dismiss' && !prev.repl) { prev.repl = a.person; prev.src += ' ' + a.src; } else acts.push(a); }
  }
  return acts.length ? acts : [{ type: 'unknown', text }];
}

function personFrom(S, m) {
  const l = m.sur.toLowerCase().replace(/a$/, '');
  const found = Object.values(S.people).filter(p => p.sur.toLowerCase().replace(/a$/, '') === l);
  let cands = found; if (m.first) cands = found.filter(p => p.first.toLowerCase() === m.first.toLowerCase());
  const live = cands.find(p => p.post) || cands[0];
  return live ? { id: live.id, m } : { m, isNew: true };
}

function clause(S, c, ctx, st = {}) {
  const l = low(c), acts = [];
  const ms = mentions(c), ps = postsIn(c);
  const reg = regionIn(c), top = topicIn(c), days = duration(c), cash = moneyIn(c), pct = percent(c);
  const ref = () => ctx.who ? { id: ctx.who } : null;

  // --- dismissal (+ replacement) ---
  if (DISMISS.test(l)) {
    const cut = l.search(/o'rniga/); const before = cut >= 0 ? cut : l.length;
    const vAt = l.search(DISMISS);
    const tm = ms.filter(m => m.at < Math.max(vAt, 1) || (cut < 0 && m.at < before));
    const tp = ps.filter(p => p.at < Math.max(vAt + 1, 1));
    let target = null, post = tp.length ? tp[tp.length - 1].key : null;
    if (tm.length) target = personFrom(S, tm[tm.length - 1]);
    else if (post && post !== 'hokim:?' && S.posts[post]) target = { id: S.posts[post] };
    else if (ctx.boss && /(direktor|rahbar|mudir|boshlig|aybdor|mansabdor)/.test(l.slice(0, vAt))) target = { id: ctx.boss };
    else if (/\b(u|uni|uning|o'zi|bu odam|o'zingiz|siz)\b/.test(l.slice(0, vAt)) && ctx.who) target = ref();
    else if (ctx.who && !tm.length && !tp.length && vAt < 3) target = ref();
    else if (ctx.who && !tm.length && !tp.length && /\b(hokim|vazir)/.test(l.slice(0, vAt))) target = ref();
    let repl = null;
    if (cut >= 0) { const rm = ms.filter(m => m.at > cut); if (rm.length) repl = personFrom(S, rm[0]); }
    if (!target) { acts.push({ type: 'ask', text: c, q: 'Kimni lavozimidan ozod qilish kerakligini aniqroq yozing: ism-familiyasi yoki lavozimi (masalan, «Samarqand viloyati hokimi»).' }); return acts; }
    st.lastPost = post && post !== 'hokim:?' ? post : target.id && S.people[target.id] ? S.people[target.id].post : null; st.lastAct = !repl;
    acts.push({ type: 'dismiss', target, post: post === 'hokim:?' ? null : post, repl, src: c });
    return acts;
  }
  // --- appointment without dismissal ---
  if (/(tayinlan|tayinla|lavozimiga|etib belgilan)/.test(l) && ms.length) {
    const post = ps.find(p => p.key !== 'hokim:?');
    const cand = ms.filter(m => !(post && S.posts[post.key] && S.people[S.posts[post.key]].sur.toLowerCase() === m.sur.toLowerCase()));
    if (post && cand.length) { acts.push({ type: 'appoint', post: post.key, person: personFrom(S, cand[cand.length - 1]), src: c }); return acts; }
    if (!post && /o'rniga/.test(l) && st.lastPost && cand.length) { acts.push({ type: 'appoint', post: st.lastPost, person: personFrom(S, cand[cand.length - 1]), src: c, fromPrev: true }); return acts; }
    if (!post) { acts.push({ type: 'ask', text: c, q: `${cand[0] ? cand[0].sur : 'Nomzod'}ni qaysi lavozimga tayinlaymiz? Masalan: «... moliya vaziri etib tayinlansin».` }); return acts; }
  }
  // --- taxes ---
  if (/soliq|qqs|aksiz|boj/.test(l) && (pct != null || /bekor/.test(l))) {
    let tax = null; for (const [k, re] of TAXW) if (re.test(l)) { tax = k; break; }
    if (!TAXW.some(([, re]) => re.test(l)) && /daromad/.test(l)) tax = 'daromad';
    const up = /(oshir|osh|ko'tar|ortsin|ko'paytir|ortti)/.test(l), down = /(kamay|pasay|tushir|kamaytir|qisqartir|yengillashtir|bekor)/.test(l);
    const toAbs = /(qilib belgilan|ga tenglashtir|foiz bo'lsin|foiz etib|foizda belgilan|darajasida)/.test(l) && !up && !down;
    if (!tax) tax = 'all';
    acts.push({ type: 'tax', tax, mode: toAbs ? 'abs' : 'delta', value: /bekor/.test(l) ? 0 : pct, dir: down ? -1 : 1, rel: /foizga\b/.test(l) && !/punkt/.test(l), src: c });
    return acts;
  }
  // --- salaries, pensions, stipends ---
  if (/(maosh|ish haq|oylik|pensiya|nafaqa|stipendiya)/.test(l) && pct != null) {
    const pay = /pensiya|nafaqa/.test(l) ? 'pensiya' : /stipendiya/.test(l) ? 'stipendiya' : 'maosh';
    const down = /(kamay|pasay|qisqartir|tushir)/.test(l);
    const group = /(o'qituvchi|ustoz)/.test(l) ? "o'qituvchilar" : /(shifokor|vrach|hamshira|tibbiyot)/.test(l) ? 'shifokorlar' : /(harbiy|askar)/.test(l) ? 'harbiylar' : null;
    acts.push({ type: 'pay', pay, pct: down ? -pct : pct, group, src: c }); return acts;
  }
  // --- foreign affairs ---
  const ctry = countryIn(c);
  if (ctry && /(tashrif|safar|shartnoma|kelishuv|muzokara|elchi|hamkorlik|savdo|bitim|uchrash|qo'ng'iroq|yordam|investitsiya|sanksiya|norozilik)/.test(l)) {
    const act = /(elchi.*chaqir|norozilik|nota)/.test(l) ? 'protest' : /(tashrif|safar|uchrash)/.test(l) ? 'visit' : /(shartnoma|bitim|kelishuv|savdo)/.test(l) ? 'deal' : /yordam/.test(l) ? 'aid' : 'talks';
    acts.push({ type: 'foreign', country: ctry.id, act, src: c }); return acts;
  }
  // --- inspection / working group ---
  if (/(ishchi guruh|komissiya|tekshiruv|tekshirilsin|tekshiris|o'rganilsin|o'rganib chiq|audit|taftish|surishtir)/.test(l)) {
    const om = l.match(/((?:\d+\s*-?\s*son(?:li)?\s+|\d+\s*-\s*|[a-z']+\s+){0,2})(maktab|shifoxona|kasalxona|poliklinika|bozor|zavod|fabrika|universitet|institut|bog'cha|hokimlik|bank|kollej|litsey|mahalla|tuman|korxona|qurilish|ombor|vazirlik)/);
    let obj = om ? (om[1] + om[2]).replace(/\b(viloyati|viloyatidagi|shahridagi|tumanidagi|dagi|ning|da|va)\b/g, '').trim() : null;
    if (obj) obj = obj.split(' ').filter(w => !/^(viloyat|shahr|tuman|katta|keng|qattiq|chuqur|to'liq|toshkent|samarqand|buxoro|navoiy|xorazm|qashqadaryo|surxondaryo|jizzax|sirdaryo|namangan|andijon|farg'ona|qoraqalpog'iston)/.test(w)).join(' ');
    let leader = null; const lm = ms.find(m => /(rahbar|boshchilig|raislig|boshliq)/.test(l)) || ms[0]; if (lm) leader = personFrom(S, lm);
    const lp = ps.find(p => p.key !== 'hokim:?' && !(p.key.startsWith('hokim:') && !/(rahbar|boshchilig)/.test(l)));
    if (!leader && lp && S.posts[lp.key]) leader = { id: S.posts[lp.key] };
    acts.push({ type: 'inspect', region: reg ? reg.id : null, object: obj, topic: top, days: days || 10, leader, src: c }); return acts;
  }
  // --- law / bill ---
  if (/(qonun loyiha|qonun qabul|qonun ishlab|qonunni|qonunga o'zgartirish|qonun chiqar|kodeks)/.test(l)) {
    acts.push({ type: 'law', title: lawTitle(c), src: c, topic: top }); return acts;
  }
  // --- money allocation ---
  if (cash != null && /(ajrat|yo'naltir|berilsin|sarflan|moliyalashtir|ajratilsin)/.test(l) && !/(muddat|ichida|bitkaz|qurilsin|ta'mirlan)/.test(l)) {
    acts.push({ type: 'fund', amount: cash, region: reg ? reg.id : null, topic: top, src: c }); return acts;
  }
  // --- visit to a region ---
  if (reg && /(tashrif|boraman|safar|borib|ko'rib chiqaman)/.test(l) && !/(tekshir)/.test(l)) { acts.push({ type: 'visit', region: reg.id, src: c }); return acts; }
  // --- award / reprimand ---
  if (/(mukofot|orden|medal|taqdirla|rag'batlan|tashakkurnoma|faxriy)/.test(l)) { const p = ms.length ? personFrom(S, ms[0]) : (ps[0] && S.posts[ps[0].key] ? { id: S.posts[ps[0].key] } : ref()); if (p) { acts.push({ type: 'award', target: p, src: c }); return acts; } }
  if (/(hayfsan|ogohlantir|jazola|tanbeh|qattiq ogoh)/.test(l)) { const p = ms.length ? personFrom(S, ms[0]) : (ps[0] && S.posts[ps[0].key] ? { id: S.posts[ps[0].key] } : ref()); if (p) { acts.push({ type: 'warn', target: p, src: c }); return acts; } }
  // --- extend a deadline (in a reply) ---
  if (ctx.task && /(muddat|uzaytir|vaqt beril|qo'shimcha)/.test(l) && days) { acts.push({ type: 'extend', days, src: c }); return acts; }
  // --- generic task ---
  if (/[a-z']+(sin|singlar|silar|sinlar)\b|kerak|shart|topshiraman|buyuraman|majbur/.test(l)) {
    let who = null;
    const rAt = l.search(/(mas'ul|javobgar|zimmasiga|yuklatil|topshiril|nazorat)/);
    const pm = ms.length ? ms.reduce((a, b) => rAt < 0 ? b : Math.abs(b.at - rAt) < Math.abs(a.at - rAt) ? b : a) : null;
    if (pm) who = personFrom(S, pm);
    const pp = ps.filter(p => p.key !== 'hokim:?');
    if (who && who.isNew && pp.length) { const k = pp[0].key; if (S.posts[k]) who = { id: S.posts[k], rename: pm }; }
    if (!who && pp.length && S.posts[pp[0].key]) who = { id: S.posts[pp[0].key] };
    if (!who && reg) who = { id: S.posts['hokim:' + reg.id] };
    if (!who && top) { const k = TOPICS[top].min; if (S.posts[k]) who = { id: S.posts[k] }; }
    if (!who && ctx.who) who = ref();
    if (!who) who = { id: S.posts.bosh };
    acts.push({ type: 'task', who, region: reg ? reg.id : ctx.region || null, topic: top, days: days || 30, cost: cash, report: /hisobot/.test(l), src: c });
    return acts;
  }
  // --- tone-only replies (praise / scolding) ---
  if (ctx.who) {
    if (/(rahmat|barakalla|ofarin|zo'r|yaxshi ish|qoyil|tashakkur|ishonaman|davom eting|malades)/.test(l)) { acts.push({ type: 'tone', tone: 'kind', src: c }); return acts; }
    if (/(uyat|sharmanda|nega|qachon|bahona|javob berasiz|aqlingiz|tushunmayapsizmi|bo'lmaydi|yetar|intizom|shunaqa ish|qanaqa)/.test(l)) { acts.push({ type: 'tone', tone: 'angry', src: c }); return acts; }
  }
  acts.push({ type: 'unknown', text: c });
  return acts;
}

function lawTitle(c) {
  const m = norm(c).match(/[«"]([^»"]+)[»"]/); if (m) return m[1];
  let t = norm(c).replace(/^(yangi\s+)?qonun loyihasi( ishlab chiqilsin| tayyorlansin)?[:,-]?\s*/i, '').replace(/\s*(haqida|to'g'risida)?\s*qonun (loyihasi )?(ishlab chiqilsin|qabul qilinsin|tayyorlansin|chiqarilsin)\.?$/i, '').replace(/[.]$/, '');
  t = t.charAt(0).toUpperCase() + t.slice(1);
  if (t.length > 70) t = t.slice(0, 68).replace(/\s\S*$/, '') + '…';
  if (!/(to'g'risida|haqida)$/.test(t)) t += ' to\'g\'risida';
  return t;
}
