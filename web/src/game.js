// Game state and simulation. All people are invented.
import { REGIONS, OFFICES, TOPICS, MALE, FEMALE, SURN, COUNTRIES, MONTHS } from './data.js';

export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
const START = Date.UTC(2027, 0, 1);
export const TERM_DAYS = 7 * 365;

export function dateOf(day) {
  const d = new Date(START + day * 86400000);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), wd: d.getUTCDay() };
}
export function dateStr(day) { const t = dateOf(day); return `${t.y}-yil ${t.d}-${MONTHS[t.m]}`; }
export function durStr(n) {
  if (n >= 365 && n % 365 === 0) return (n / 365) + ' yil';
  if (n >= 28 && n % 30 === 0) return (n / 30) + ' oy';
  if (n >= 7 && n % 7 === 0) return (n / 7) + ' hafta';
  return n + ' kun';
}
export const money = t => t >= 1 ? (Math.round(t * 10) / 10).toString().replace('.', ',') + ' trln so\'m' : Math.round(t * 1000) + ' mlrd so\'m';

let uid = 0;
const newId = p => p + Date.now().toString(36) + (uid++).toString(36);

// a person; honesty/skill/loyalty/mood are 0..1
export function makePerson(o = {}) {
  const female = o.female ?? Math.random() < 0.22;
  let sur = o.sur || pick(SURN);
  if (female && !/a$/.test(sur)) sur += 'a';
  return {
    id: o.id || newId('p'), first: o.first || pick(female ? FEMALE : MALE), sur, female,
    rank: o.rank || '', prev: o.prev || '', post: null, title: '',
    honesty: o.honesty ?? rnd(0.25, 0.95), skill: o.skill ?? rnd(0.3, 0.92), loyalty: o.loyalty ?? rnd(0.4, 0.9), mood: 0.7,
    hue: Math.floor(rnd(360)), age: o.age || Math.floor(rnd(38, 64)), done: 0, failed: 0, warned: 0
  };
}
export const fullName = p => p ? `${p.first} ${p.sur}` : '—';
export const shortName = p => p ? (p.rank ? p.rank[0].toUpperCase() + p.rank.slice(1) + ' ' : '') + p.sur : '—';
export const trait = p => {
  const t = [];
  if (p.skill > 0.75) t.push('tajribali'); else if (p.skill < 0.42) t.push('tajribasi kam');
  if (p.honesty > 0.75) t.push('halol'); else if (p.honesty < 0.38) t.push('shubhali');
  if (p.loyalty < 0.45) t.push('o\'jar'); if (p.mood < 0.35) t.push('ruhi tushgan');
  return t.join(', ') || "o'rtacha";
};

export function postTitle(key) {
  if (key.startsWith('hokim:')) return REGIONS.find(r => r.id === key.slice(6)).head;
  if (key.startsWith('x:')) return key.slice(2);
  const o = OFFICES.find(o => o.key === key); return o ? o.title : key;
}

export function newGame() {
  const S = {
    v: 1, day: 0, term: 1, over: false,
    stats: { approval: 61, gdp: 5.9, infl: 8.4, unemp: 6.1, edu: 60, health: 56, eco: 42, safety: 66, corrupt: 48, intl: 62 },
    tax: { qqs: 12, daromad: 12, foyda: 15, aksiz: 100, mulk: 1.5 },
    pay: { maosh: 100, pensiya: 100, stipendiya: 100 },
    spend: { talim: 4.2, sogliq: 2.7, mudofaa: 1.8, infra: 3.3, ijtimoiy: 4.1, boshqaruv: 2.4 },
    cash: 18, debt: 420, lastRev: 0, lastExp: 0,
    regions: {}, people: {}, posts: {}, tasks: [], bills: [], news: [], inbox: [], world: {}, decrees: [], hist: [], anchor: 0, seen: {}
  };
  for (const r of REGIONS) S.regions[r.id] = { mood: Math.round(rnd(46, 72)), infra: rnd(35, 70), water: rnd(35, 75), edu: rnd(45, 70), health: rnd(40, 68), visits: 0 };
  S.regions.QR.mood = 44; S.regions.QR.water = 25; S.regions.TK.mood = 64;
  for (const o of OFFICES) appoint(S, o.key, makePerson({ rank: o.mil ? pick(['general-mayor', 'general-leytenant', 'general-polkovnik']) : '' }), true);
  for (const r of REGIONS) appoint(S, 'hokim:' + r.id, makePerson({ female: Math.random() < 0.08 }), true);
  for (const c of COUNTRIES) S.world[c.id] = { rel: c.rel, trade: c.trade, leader: makePerson({ female: Math.random() < 0.15 }), deals: 0 };
  addNews(S, 'Prezident janob Orion qasamyod qildi', "Yangi saylangan Prezident Oliy Majlis palatalarining qo'shma majlisida qasamyod qildi va 7 yillik vakolat muddati boshlandi.", 'good', true); S.news[0].shown = true;
  return S;
}

export function appoint(S, key, p, silent) {
  const old = S.posts[key] && S.people[S.posts[key]];
  if (old) { old.post = null; old.prev = old.title; old.title = ''; }
  if (p.post) { delete S.posts[p.post]; p.prev = p.title; }
  S.people[p.id] = p; p.post = key; p.title = postTitle(key); S.posts[key] = p.id; p.since = S.day; p.mood = Math.max(p.mood, 0.75);
  return old;
}
export function dismiss(S, p) { if (!p || !p.post) return; delete S.posts[p.post]; p.prev = p.title; p.title = ''; p.post = null; p.out = S.day; }
export const holder = (S, key) => S.people[S.posts[key]] || null;
export const hokim = (S, rid) => holder(S, 'hokim:' + rid);

export function addNews(S, head, text, tone = 'neutral', breaking = false) {
  S.news.unshift({ day: S.day, head, text, tone, breaking }); if (S.news.length > 60) S.news.length = 60;
}
export function addInbox(S, m) { m.id = newId('m'); m.day = S.day; S.inbox.push(m); return m; }

// ---- economy (trln so'm per month; game values) ----
export function monthRevenue(S) {
  const g = 1 + S.stats.gdp / 100 * (S.day / 365), T = S.tax;
  const el = (r, base) => r / base * (1 - Math.max(0, r - base) / base * 0.35); // high rates lose some base
  return g * (7.0 * el(T.qqs, 12) + 4.2 * el(T.daromad, 12) + 3.1 * el(T.foyda, 15) + 2.0 * T.aksiz / 100 + 0.9 * T.mulk / 1.5 + 3.4);
}
export function monthSpend(S) {
  const sp = S.spend, pay = S.pay;
  let s = sp.talim + sp.sogliq + sp.mudofaa + sp.infra + sp.boshqaruv + sp.ijtimoiy * (pay.pensiya / 100);
  s += 3.1 * (pay.maosh / 100 - 1) + 0.15 * (pay.stipendiya / 100 - 1) + S.debt * 0.0045;
  for (const t of S.tasks) if (t.status === 'active' && t.cost) s += t.cost / Math.max(1, (t.due - t.created) / 30);
  return s;
}

// one day passes; returns list of things that happened (for UI)
export function tick(S, EV) {
  S.day++;
  const out = [];
  // tasks
  for (const t of S.tasks) {
    if (t.status !== 'active') continue;
    if (S.day >= t.due) { finishTask(S, t); out.push(t); }
  }
  // bills move through parliament
  for (const b of S.bills) if (['palata', 'senat'].includes(b.stage) && S.day >= b.next) voteBill(S, b);
  // pending appointments needing approval
  for (const t of S.tasks) if (t.status === 'approval' && S.day >= t.due) approveAppointment(S, t);
  // month
  if (dateOf(S.day).d === 1) { monthly(S); S.tasks = S.tasks.filter(t => t.status === 'active' || t.status === 'approval' || S.day - t.due < 400); }
  // random events
  if (EV && Math.random() < 0.2 && S.inbox.filter(m => m.kind === 'event').length < 5) EV(S);
  // world drift
  if (S.day % 30 === 15) worldMonth(S);
  // elections
  if (S.day >= TERM_DAYS * S.term && !S.electionHeld) election(S);
  return out;
}

function monthly(S) {
  const rev = monthRevenue(S), exp = monthSpend(S); S.lastRev = rev; S.lastExp = exp;
  S.cash += rev - exp; if (S.cash < 0) { S.debt += -S.cash + 2; S.cash = 2; addNews(S, 'Davlat qarzi oshdi', "Budjet taqchilligi tufayli hukumat yangi qarz jalb qildi.", 'bad'); }
  const st = S.stats, T = S.tax, P = S.pay;
  const taxLoad = (T.qqs - 12) * 0.9 + (T.daromad - 12) * 1.1 + (T.foyda - 15) * 0.5 + (T.aksiz - 100) * 0.04;
  st.gdp = clamp(st.gdp + (5.6 - taxLoad * 0.12 + S.spend.infra * 0.05 + (S.world.cn.rel + S.world.ru.rel + S.world.kz.rel - 200) * 0.004 - st.gdp) * 0.25 + rnd(-0.25, 0.25), -6, 12);
  st.infl = clamp(st.infl + (12 * Math.log(P.maosh / 100) + 8 * Math.log(P.pensiya / 100) + (S.cash < 5 ? 2 : 0) + Math.max(0, S.debt - 450) / 150 + 7.6 - st.infl) * 0.2 + rnd(-0.2, 0.2), 1, 40);
  st.unemp = clamp(st.unemp + (6.5 - st.gdp * 0.25 - st.unemp) * 0.1 + rnd(-0.1, 0.1), 2, 25);
  st.edu = clamp(st.edu + (S.spend.talim - 4.2) * 1.2 + (P.maosh - 100) * 0.02 + rnd(-0.6, 0.6));
  st.health = clamp(st.health + (S.spend.sogliq - 2.7) * 1.5 + rnd(-0.6, 0.6));
  st.eco = clamp(st.eco + rnd(-0.7, 0.4));
  st.corrupt = clamp(st.corrupt + rnd(-0.4, 0.6));
  // people's mood follows money in pocket
  const pocket = 6 * Math.log(P.maosh / 100) + 5 * Math.log(P.pensiya / 100) - taxLoad * 0.25 - (st.infl - 8) * 0.9 - (st.unemp - 6) * 0.8 + (st.gdp - 5) * 0.4 - Math.max(0, S.debt - 450) / 120;
  for (const r of REGIONS) { const R = S.regions[r.id]; R.mood = clamp(R.mood + pocket * 0.15 + (58 - R.mood) * 0.05 + (R.water - 50) * 0.02 + (R.infra - 50) * 0.015 + rnd(-1.5, 1.5)); }
  recalcApproval(S);
  S.hist.push({ day: S.day, a: Math.round(st.approval), g: st.gdp, c: S.cash }); if (S.hist.length > 90) S.hist.shift();
}
export function recalcApproval(S) {
  let w = 0, s = 0; for (const r of REGIONS) { s += S.regions[r.id].mood * r.pop; w += r.pop; }
  S.stats.approval = clamp(s / w * 0.85 + S.stats.intl * 0.05 + (100 - S.stats.corrupt) * 0.1);
}
export function moodRegion(S, rid, d) { if (!rid) { for (const r of REGIONS) S.regions[r.id].mood = clamp(S.regions[r.id].mood + d * rnd(0.6, 1.1)); } else S.regions[rid].mood = clamp(S.regions[rid].mood + d); recalcApproval(S); }

function worldMonth(S) {
  for (const c of COUNTRIES) { const w = S.world[c.id]; w.rel = clamp(w.rel + (c.rel - w.rel) * 0.05 + rnd(-1, 1)); }
  S.stats.intl = clamp(COUNTRIES.reduce((a, c) => a + S.world[c.id].rel, 0) / COUNTRIES.length);
}

// ---- tasks ----
export function newTask(S, o) {
  const t = Object.assign({ id: newId('t'), created: S.day, status: 'active', progress: 0 }, o);
  S.tasks.push(t); return t;
}
function finishTask(S, t) {
  const p = S.people[t.who];
  const days = t.due - t.created, need = t.need || 20;
  if (t.kind === 'inspect') { t.status = 'reported'; addInbox(S, { kind: 'inspect', task: t.id, who: t.who }); return; }
  let sc = 0.3 + (p ? p.skill * 0.42 + p.honesty * 0.08 + p.mood * 0.15 : 0.3) + (t.cost ? 0.12 : 0) + rnd(-0.18, 0.18) - Math.max(0, (need - days) / need) * 0.45;
  if (!p || !p.post) sc -= 0.25;
  t.progress = Math.round(clamp(sc, 0.12, 1) * 100);
  t.lie = p && p.honesty < 0.36 && t.progress < 90 && Math.random() < 0.55;
  t.said = t.lie ? 100 : t.progress;
  t.status = 'reported';
  if (p) { if (t.progress >= 95) p.done++; else if (t.progress < 60) p.failed++; }
  const fx = t.progress / 100;
  if (t.region) { const R = S.regions[t.region]; R.mood = clamp(R.mood + (fx - 0.55) * 14); if (t.topic === 'suv') R.water = clamp(R.water + fx * 25); if (t.topic === 'yol') R.infra = clamp(R.infra + fx * 18); if (t.topic === 'talim') R.edu = clamp(R.edu + fx * 10); if (t.topic === 'sogliq') R.health = clamp(R.health + fx * 10); }
  else moodRegion(S, null, (fx - 0.55) * 4);
  if (t.topic === 'talim' || t.topic === 'oliy') S.stats.edu = clamp(S.stats.edu + fx * 2);
  if (t.topic === 'sogliq') S.stats.health = clamp(S.stats.health + fx * 2);
  if (t.topic === 'ekologiya') S.stats.eco = clamp(S.stats.eco + fx * 3);
  if (t.topic === 'iqtisod') S.stats.gdp = clamp(S.stats.gdp + fx * 0.3, -6, 12);
  recalcApproval(S);
  addInbox(S, { kind: 'report', task: t.id, who: t.who });
}

function approveAppointment(S, t) {
  const p = S.people[t.who]; const by = t.body;
  const yes = Math.random() < 0.55 + S.stats.approval / 250 + p.skill * 0.15;
  t.status = 'done';
  if (yes) { appoint(S, t.post, p); addNews(S, `${by} ${p.sur} nomzodini ma'qulladi`, `${fullName(p)} ${postTitle(t.post)} lavozimiga tasdiqlandi.`, 'good'); addInbox(S, { kind: 'note', who: p.id, text: `Janob Prezident, ${by} nomzodimni ma'qulladi. Ishonchingizni oqlayman!`, emo: 'grateful' }); }
  else { addNews(S, `${by} nomzodni rad etdi`, `${fullName(p)} nomzodi ${postTitle(t.post)} lavozimiga yetarli ovoz to'play olmadi. Prezident yangi nomzod kiritishi kerak.`, 'bad'); addInbox(S, { kind: 'note', who: S.posts.admin, text: `Janob Prezident, ${by} ${p.sur} nomzodini rad etdi. Yangi nomzodni farmonda yozib kiritishingiz mumkin.`, emo: 'calm' }); }
}

// ---- bills ----
export function newBill(S, o) {
  const b = Object.assign({ id: newId('b'), day: S.day, stage: 'palata', next: S.day + 3 + Math.floor(rnd(3)), votes: null, pop: 0 }, o);
  S.bills.unshift(b); addNews(S, 'Qonun loyihasi Oliy Majlisga kiritildi', `Prezident «${b.title}» qonun loyihasini qonunchilik tashabbusi tartibida Qonunchilik palatasiga kiritdi.`, 'neutral');
  return b;
}
function voteBill(S, b) {
  const spk = holder(S, b.stage === 'palata' ? 'spiker' : 'senat');
  const base = 0.5 + (S.stats.approval - 50) / 160 + (b.pop || 0) / 100 + (spk ? (spk.loyalty - 0.6) * 0.2 : 0) + rnd(-0.08, 0.08);
  const n = b.stage === 'palata' ? 150 : 65;
  const yes = Math.round(n * clamp(base, 0.12, 0.95)), no = Math.round((n - yes) * rnd(0.5, 0.85)), abst = n - yes - no;
  const pass = yes > n / 2;
  if (b.stage === 'palata') {
    b.v1 = { yes, no, abst, n };
    if (pass) { b.stage = 'senat'; b.next = S.day + 3 + Math.floor(rnd(4)); addNews(S, `Qonunchilik palatasi «${b.title}» loyihasini qabul qildi`, `${yes} deputat yoqlab, ${no} deputat qarshi ovoz berdi. Loyiha Senatga yuborildi.`, 'neutral'); }
    else { b.stage = 'rad'; addNews(S, `Deputatlar «${b.title}» loyihasini rad etdi`, `Qonunchilik palatasida loyiha yetarli ovoz to'plamadi: ${yes} yoqlab, ${no} qarshi.`, 'bad'); addInbox(S, { kind: 'note', who: S.posts.spiker, text: `Janob Prezident, «${b.title}» loyihasi palatada o'tmadi: ${yes} ta ovoz yoqlab, ${no} ta qarshi. Deputatlar loyihani qayta ishlashni taklif qilmoqda.`, emo: 'calm' }); }
  } else {
    b.v2 = { yes, no, abst, n };
    if (pass) { b.stage = 'imzo'; addNews(S, `Senat «${b.title}» qonunini ma'qulladi`, `Senatorlarning ${yes} nafari yoqladi. Qonun imzolash uchun Prezidentga yuborildi.`, 'neutral'); addInbox(S, { kind: 'sign', bill: b.id, who: S.posts.senat }); }
    else { b.stage = 'rad'; addNews(S, `Senat «${b.title}» qonunini rad etdi`, `Qonun Qonunchilik palatasiga qaytarildi.`, 'bad'); }
  }
}
export function signBill(S, b) {
  b.stage = 'kuchda'; b.signed = S.day;
  if (b.apply) applyChange(S, b.apply);
  if (b.multi) for (const c of b.multi) applyChange(S, { tax: c.tax, value: c.value });
  addNews(S, `Prezident «${b.title}» qonunini imzoladi`, b.text || '', 'good', true);
}
export function vetoBill(S, b) { b.stage = 'veto'; addNews(S, `Prezident «${b.title}» qonunini qaytardi`, "Qonun takliflar bilan Oliy Majlisga qayta ko'rib chiqish uchun qaytarildi.", 'neutral'); }

export function applyChange(S, a) {
  if (a.tax) { const old = S.tax[a.tax]; S.tax[a.tax] = clamp(a.value, 0, a.tax === 'aksiz' ? 300 : a.tax === 'mulk' ? 10 : 45); const d = S.tax[a.tax] - old; moodRegion(S, null, -d * (a.tax === 'aksiz' ? 0.15 : 1.4)); }
  if (a.pay) { const old = S.pay[a.pay]; S.pay[a.pay] = clamp(a.value, 50, 400); moodRegion(S, null, 25 * Math.log(S.pay[a.pay] / old)); }
}

function election(S) {
  S.electionHeld = true;
  const share = clamp(S.stats.approval * 1.05 + rnd(-6, 6), 5, 97);
  S.lastElection = Math.round(share * 10) / 10;
  if (share > 50 && S.term < 2) { S.term = 2; S.electionHeld = false; addNews(S, 'Prezident qayta saylandi', `Markaziy saylov komissiyasi ma'lumotiga ko'ra janob Orion ${S.lastElection}% ovoz bilan ikkinchi muddatga saylandi.`, 'good', true); addInbox(S, { kind: 'election', win: true, share: S.lastElection }); }
  else { S.over = true; addInbox(S, { kind: 'election', win: false, share: S.lastElection, limit: S.term >= 2 && share > 50 }); }
}
