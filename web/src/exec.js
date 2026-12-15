// Carries out the President's orders and writes what each official answers.
import { REGIONS, OFFICES, TOPICS, COUNTRIES } from './data.js';
import { makePerson, appoint, dismiss, holder, hokim, fullName, shortName, postTitle, addNews, newTask, newBill, moodRegion, applyChange, durStr, money, pick, rnd, clamp, recalcApproval } from './game.js';

const NEED = { yol: 45, suv: 30, qurilish: 90, talim: 20, oliy: 25, sogliq: 20, energiya: 25, iqtisod: 60, ekologiya: 40, qishloq: 30, xavfsizlik: 15, mudofaa: 30, madaniyat: 25, sport: 25, ijtimoiy: 15 };
const COST = { yol: 1.2, suv: 0.7, qurilish: 2.0, talim: 0.4, oliy: 0.3, sogliq: 0.5, energiya: 0.9, iqtisod: 0.6, ekologiya: 0.4, qishloq: 0.4, xavfsizlik: 0.2, mudofaa: 0.6, madaniyat: 0.2, sport: 0.3, ijtimoiy: 0.5 };
const TAXN = { qqs: "Qo'shilgan qiymat solig'i", daromad: "Jismoniy shaxslar daromad solig'i", foyda: "Foyda solig'i", aksiz: 'Aksiz', mulk: "Mol-mulk solig'i" };
const PAYN = { maosh: 'Byudjet tashkilotlari xodimlari ish haqi', pensiya: 'Pensiyalar', stipendiya: 'Stipendiyalar' };
export const RANKSAY = r => r ? r[0].toUpperCase() + r.slice(1) : '';
const R = id => REGIONS.find(r => r.id === id);
const A = arr => pick(arr);

// who is meant, creating new people the President names
export function resolve(S, ref, post) {
  if (!ref) return null;
  if (ref.id && !ref.rename) return S.people[ref.id];
  if (ref.id && ref.rename) { const p = S.people[ref.id]; p.sur = ref.rename.sur; if (ref.rename.first) p.first = ref.rename.first; return p; }
  const m = ref.m;
  // the text names a post held by someone else → the President calls that holder by this name
  if (post && S.posts[post] && !ref.forNew) { const p = S.people[S.posts[post]]; p.sur = m.sur; if (m.first) p.first = m.first; if (m.rank) p.rank = m.rank; return p; }
  const p = makePerson({ sur: m.sur.replace(/a$/, ''), female: /(ova|eva)$/.test(m.sur), first: m.first || undefined, rank: m.rank, prev: m.desc && !/^(ma'sul|janob)/i.test(m.desc) ? m.desc : '' });
  if (/(ova|eva)$/.test(m.sur)) p.sur = m.sur;
  S.people[p.id] = p; return p;
}

// one line of text describing what the game understood (shown before signing)
export function describe(S, a) {
  const nm = r => r && r.id ? shortName(S.people[r.id]) : r && r.m ? (r.m.rank ? RANKSAY(r.m.rank) + ' ' : r.m.desc ? r.m.desc + ' ' : '') + r.m.sur : '?';
  switch (a.type) {
    case 'dismiss': return `Lavozimdan ozod qilish: ${nm(a.target)}${a.post ? ' (' + postTitle(a.post) + ')' : ''}` + (a.repl ? ` → o'rniga ${nm(a.repl)}` : '');
    case 'appoint': return `Tayinlash: ${nm(a.person)} → ${postTitle(a.post)}` + (needsApproval(a.post) ? ` (${needsApproval(a.post)} tasdig'i kerak)` : '');
    case 'tax': { const ch = taxChanges(S, a); return 'Soliq kodeksiga o\'zgartirish (qonun loyihasi): ' + ch.map(c => `${TAXN[c.tax]} ${fmt(S.tax[c.tax], c.tax)} → ${fmt(c.value, c.tax)}`).join('; '); }
    case 'pay': return `Prezident farmoni: ${a.group ? a.group + ' ' : ''}${PAYN[a.pay].toLowerCase()} ${a.pct > 0 ? '+' : ''}${a.pct}%`;
    case 'task': { const p = S.people[a.who.id] || null; return `Topshiriq${a.topic ? ' (' + TOPICS[a.topic].name + ')' : ''}${a.region ? ', ' + R(a.region).name : ''} • muddat ${durStr(a.days)} • mas'ul: ${a.who.rename ? a.who.rename.sur : shortName(p)}${p ? ', ' + p.title : ''}`; }
    case 'inspect': return `Ishchi guruh / tekshiruv: ${a.object || (a.topic ? TOPICS[a.topic].name : 'holat')}${a.region ? ', ' + R(a.region).name : ''} • ${durStr(a.days)}`;
    case 'fund': return `Budjetdan ${money(a.amount)} ajratish${a.region ? ': ' + R(a.region).name : ''}${a.topic ? ' (' + TOPICS[a.topic].name + ')' : ''}`;
    case 'law': return `Qonunchilik tashabbusi: «${a.title}» qonun loyihasi Qonunchilik palatasiga`;
    case 'foreign': { const c = COUNTRIES.find(c => c.id === a.country); return { visit: `Davlat tashrifi: ${c.name}`, deal: `${c.name} bilan savdo-iqtisodiy kelishuv`, talks: `${c.name} bilan muzokaralar`, protest: `${c.name} elchisiga norozilik notasi`, aid: `${c.name}ga insonparvarlik yordami` }[a.act]; }
    case 'visit': return `Hududga tashrif: ${R(a.region).name}`;
    case 'award': return `Taqdirlash: ${nm(a.target)}`;
    case 'warn': return `Hayfsan: ${nm(a.target)}`;
    case 'extend': return `Muddatni ${durStr(a.days)} uzaytirish`;
    case 'tone': return a.tone === 'kind' ? "Rag'batlantiruvchi so'z" : 'Qattiq tanbeh';
    case 'ask': return 'Aniqlashtirish kerak';
    default: return 'Tushunarsiz buyruq';
  }
}
const fmt = (v, t) => t === 'aksiz' ? Math.round(v) + '% (indeks)' : (Math.round(v * 10) / 10 + '%').replace('.', ',');
function taxChanges(S, a) {
  const list = a.tax === 'all' ? ['qqs', 'daromad', 'foyda'] : [a.tax];
  return list.map(t => {
    const cur = S.tax[t]; let v;
    if (a.mode === 'abs') v = a.value;
    else if (a.value === 0) v = 0;
    else if (a.tax === 'all' || t === 'aksiz' || a.value > cur / 2) v = cur * (1 + a.dir * a.value / 100);
    else v = cur + a.dir * a.value;
    return { tax: t, value: Math.max(0, Math.round(v * 10) / 10) };
  });
}
export function needsApproval(post) { return post === 'bosh' ? 'Qonunchilik palatasi' : (post === 'prokuror' || post === 'hisob') ? 'Senat' : null; }

// scenes: [{who, text, emo, side?}] — side 'me' = the President speaks
export function execute(S, a, ctx = {}) {
  const sc = [], say = (p, text, emo = 'calm') => sc.push({ who: p && p.id, text, emo }), me = (text, emo = 'calm') => sc.push({ me: true, text, emo });
  const admin = holder(S, 'admin');
  switch (a.type) {
    case 'dismiss': {
      let t = resolve(S, a.target, a.post);
      if (t && !t.post) { const key = a.post || genericPost(t); if (!S.posts[key] || a.post) appoint(S, key, t, true); }
      if (!t.post && t.title) { const ttl = t.title; t.prev = ttl; t.title = ''; addNews(S, `${ttl[0].toUpperCase() + ttl.slice(1)} ishdan olindi`, `Prezident topshirig'i bilan ${fullName(t)} egallab turgan lavozimidan ozod qilindi.`, 'good', true); say(t, `Tushundim... Xatolarim uchun javob beraman.`, 'sad'); if (ctx.region) moodRegion(S, ctx.region, 3); break; }
      if (!t.post) { say(admin, `Janob Prezident, ${shortName(t)} hozir hech qanday davlat lavozimida ishlamaydi.`, 'calm'); if (a.repl) say(admin, "Yangi nomzodni qaysi lavozimga tayinlashni aniq yozing.", 'calm'); break; }
      const key = t.post, title = t.title;
      dismiss(S, t); t.loyalty *= 0.5;
      addNews(S, `${shortName(t)} lavozimidan ozod etildi`, `Prezident farmoni bilan ${fullName(t)} ${title} lavozimidan ozod qilindi.`, 'neutral', true);
      if (t.loyalty < 0.25 || t.honesty < 0.35) say(t, A([`Janob Prezident, bu adolatdan emas! Men bor kuchimni berdim. Lekin qaroringizni qabul qilaman.`, `Tushundim... Ko'p yillik xizmatimdan keyin shunaqa bo'ladi deb o'ylamagandim.`]), 'angry');
      else say(t, A([`Qaroringizni hurmat qilaman, janob Prezident. Ishonch uchun rahmat. Xatolarim uchun uzr so'rayman.`, `Tushunaman, janob Prezident. Ishni yangi rahbarga tartibli topshiraman.`]), 'sad');
      if (key.startsWith('hokim:')) moodRegion(S, key.slice(6), S.regions[key.slice(6)].mood < 50 ? 5 : -1);
      if (a.repl) sc.push(...execute(S, { type: 'appoint', post: key, person: Object.assign({}, a.repl, { forNew: true }) }));
      else if (admin) say(admin, `Janob Prezident, ${title} lavozimi hozircha bo'sh. Vazifani vaqtincha o'rinbosari bajaradi. Yangi nomzodni farmonda yozing.`, 'calm');
      break;
    }
    case 'appoint': {
      const p = resolve(S, Object.assign({}, a.person, { forNew: true }));
      const body = needsApproval(a.post);
      if (body) {
        newTask(S, { kind: 'appoint', status: 'approval', who: p.id, post: a.post, body, due: S.day + 3 });
        say(p, `Janob Prezident, nomzodimni ilgari surganingiz uchun minnatdorman. ${body} oldida dasturimni himoya qilaman.`, 'grateful');
        addNews(S, `${p.sur} nomzodi ${body}ga kiritildi`, `Prezident ${fullName(p)} nomzodini ${postTitle(a.post)} lavozimiga ko'rib chiqish uchun ${body}ga yubordi.`, 'neutral');
      } else {
        const old = appoint(S, a.post, p);
        if (old && old.id !== p.id) { addNews(S, `${shortName(old)} boshqa ishga o'tkazildi`, `${fullName(old)} ${postTitle(a.post)} lavozimidan ozod etildi.`, 'neutral'); }
        if (a.post.startsWith('hokim:')) { const r = R(a.post.slice(6)); addNews(S, `${r.name}ga yangi rahbar`, `Prezident ${fullName(p)}ni ${r.head} etib tayinladi. Nomzod xalq deputatlari ${r.id === 'QR' ? "Jo'qorg'i Kengesi" : 'viloyat Kengashi'} sessiyasida ma'qullandi.`, 'good', true); }
        else addNews(S, `${p.sur} ${p.title} etib tayinlandi`, `Prezident farmoni bilan ${fullName(p)}${p.prev ? ' (avval: ' + p.prev + ')' : ''} ${p.title} lavozimiga tayinlandi.`, 'good', true);
        say(p, A([`Katta ishonch uchun rahmat, janob Prezident! ${p.title} sifatida bor kuchimni beraman. Birinchi hisobotimni bir oyda taqdim etaman.`, `Janob Prezident, ishonchingizni oqlayman. Bugundan ishga kirishaman, birinchi navbatda muammoli joylarni o'rganib chiqaman.`]), 'grateful');
      }
      break;
    }
    case 'tax': {
      const ch = taxChanges(S, a), up = ch.some(c => c.value > S.tax[c.tax]);
      const title = ch.length > 1 ? "Soliq stavkalarini o'zgartirish to'g'risida" : `${TAXN[ch[0].tax]} stavkasini o'zgartirish to'g'risida`;
      const b = newBill(S, { title, text: ch.map(c => `${TAXN[c.tax]}: ${fmt(c.value, c.tax)}`).join('; '), pop: up ? -12 - ch.length * 3 : 10, applyList: ch });
      b.apply = null; b.multi = ch;
      const fin = holder(S, 'moliya'), spk = holder(S, 'spiker');
      say(fin, up ? `Janob Prezident, budjet daromadi oshadi, ammo narxlar ko'tarilishi va tadbirkorlar noroziligi xavfi bor. Hisob-kitobni tayyorlaymiz.` : `Janob Prezident, soliq yuki kamaysa biznes jonlanadi, lekin budjetdagi bo'shliqni qoplash uchun xarajatlarni qayta ko'rib chiqishimiz kerak.`, up ? 'worried' : 'calm');
      say(spk, `Loyiha Qonunchilik palatasiga kelib tushdi. Qo'mitalarda ko'rib chiqib, yaqin kunlarda ovozga qo'yamiz.`, 'calm');
      break;
    }
    case 'pay': {
      const old = S.pay[a.pay]; applyChange(S, { pay: a.pay, value: Math.round(old * (1 + a.pct / 100)) });
      const fin = holder(S, 'moliya');
      const cost = { maosh: 3.1, pensiya: 4.1, stipendiya: 0.15 }[a.pay] * a.pct / 100 * (a.group ? 0.35 : 1);
      if (a.group) { S.pay[a.pay] = old; S.spend[a.group === "o'qituvchilar" ? 'talim' : a.group === 'shifokorlar' ? 'sogliq' : 'mudofaa'] += cost; moodRegion(S, null, a.pct * 0.08); if (a.group === "o'qituvchilar") S.stats.edu = clamp(S.stats.edu + a.pct * 0.15); if (a.group === 'shifokorlar') S.stats.health = clamp(S.stats.health + a.pct * 0.15); }
      addNews(S, `${a.group ? a.group[0].toUpperCase() + a.group.slice(1) + 'ning maoshi' : PAYN[a.pay]} ${Math.abs(a.pct)}% ${a.pct > 0 ? 'oshiriladi' : 'kamaytiriladi'}`, `Prezident farmoni imzolandi. Bu budjetga oyiga taxminan ${money(Math.abs(cost))} ${a.pct > 0 ? "qo'shimcha xarajat" : 'tejamkorlik'} demakdir.`, a.pct > 0 ? 'good' : 'bad', true);
      say(fin, a.pct > 0 ? `Janob Prezident, farmon ijrosini ta'minlaymiz. Oyiga ${money(cost)} kerak bo'ladi — buni boshqa xarajatlarni maqbullashtirib topamiz.` : `Tejamkorlik budjetga yordam beradi, janob Prezident, lekin xalq bundan norozi bo'lishi mumkin.`, a.pct > 0 ? 'calm' : 'worried');
      break;
    }
    case 'task': {
      const p = resolve(S, a.who);
      const need = NEED[a.topic] || 20, cost = a.cost ?? (COST[a.topic] || 0.3) * (a.region ? 1 : 3);
      const t = newTask(S, { kind: 'task', who: p.id, region: a.region, topic: a.topic, due: S.day + a.days, need, cost, text: a.src, report: a.report });
      let line;
      if (a.days < need * 0.5) line = A([`Janob Prezident, ${durStr(a.days)} juda qisqa muddat. Lekin buyruq — buyruq, kecha-kunduz ishlaymiz.`, `Tushundim, janob Prezident. Muddat tig'iz, qo'shimcha texnika va odam jalb qilamiz.`]);
      else if (p.skill > 0.72) line = A([`Bajariladi, janob Prezident! Bugundan ishchi guruh tuzaman, har hafta holatni nazorat qilaman.`, `Topshiriq qabul qilindi. ${durStr(a.days)} ichida natijani o'zim shaxsan hisobot qilaman.`]);
      else if (p.honesty < 0.38) line = A([`Albatta, janob Prezident, hammasi joyida bo'ladi, xavotir olmang!`, `Hech qanday muammo yo'q, janob Prezident. Muddatidan oldin ham bitiramiz!`]);
      else line = A([`Bajariladi, janob Prezident. Rejani tuzib, ishni boshlaymiz.`, `Topshiriq qabul qilindi, janob Prezident. Natija haqida ${durStr(a.days)} ichida hisobot beraman.`]);
      if (!a.cost && cost >= 0.3) line += ` Buning uchun budjetdan taxminan ${money(cost)} kerak bo'ladi.`;
      say(p, line, a.days < need * 0.5 ? 'worried' : 'confident');
      if (a.report || Math.random() < 0.5) addNews(S, `Prezident topshirig'i: ${a.topic ? TOPICS[a.topic].name.toLowerCase() : 'muhim masala'}${a.region ? ' — ' + R(a.region).short : ''}`, `${a.src} Mas'ul: ${fullName(p)}, ${p.title}.`, 'neutral');
      break;
    }
    case 'inspect': {
      let lead = a.leader ? resolve(S, a.leader) : null;
      if (!lead) lead = /korrup|pora|o'g'ri|talon/.test(a.src.toLowerCase()) ? holder(S, 'prokuror') : /pul|mablag'|budjet|xarajat/.test(a.src.toLowerCase()) ? holder(S, 'hisob') : a.topic && holder(S, TOPICS[a.topic].min) || holder(S, 'admin');
      newTask(S, { kind: 'inspect', who: lead.id, region: a.region, topic: a.topic, object: a.object, due: S.day + a.days, text: a.src });
      say(lead, `Janob Prezident, ishchi guruh tuzildi. ${a.region ? R(a.region).loc : ''} ${a.object ? a.object + 'da' : ''} ${durStr(a.days)} davomida har bir hujjatni tekshirib, natijasini sizga shaxsan yetkazaman.`.replace(/\s+/g, ' '), 'confident');
      if (a.region) { const h = hokim(S, a.region); if (h && h.honesty < 0.4) say(h, `Janob Prezident, bizda hammasi tartibda, tekshiruvga hojat bormidi...`, 'worried'); }
      addNews(S, `${a.region ? R(a.region).short + ': ' : ''}keng ko'lamli tekshiruv boshlandi`, `Prezident topshirig'i bilan tuzilgan ishchi guruh ${a.object ? a.object + 'da ' : ''}o'rganish olib bormoqda.`, 'neutral');
      break;
    }
    case 'fund': {
      S.cash -= a.amount;
      if (a.region) { moodRegion(S, a.region, Math.min(9, a.amount * 6)); const Rg = S.regions[a.region]; if (a.topic === 'suv') Rg.water = clamp(Rg.water + a.amount * 20); if (a.topic === 'yol') Rg.infra = clamp(Rg.infra + a.amount * 15); }
      else moodRegion(S, null, Math.min(4, a.amount));
      const h = a.region ? hokim(S, a.region) : holder(S, a.topic ? TOPICS[a.topic].min : 'moliya');
      say(h, `Janob Prezident, ajratilgan ${money(a.amount)} uchun xalq nomidan rahmat! Har bir so'mni maqsadli sarflaymiz va hisobini beramiz.`, 'grateful');
      if (S.cash < 3) say(holder(S, 'moliya'), `Janob Prezident, zaxira juda kamayib qoldi: ${money(Math.max(0, S.cash))}. Yangi xarajatlarda ehtiyot bo'lishni so'rayman.`, 'worried');
      addNews(S, `${a.region ? R(a.region).short + 'ga' : 'Davlat budjetidan'} ${money(a.amount)} ajratildi`, a.src, 'good', a.amount >= 0.5);
      break;
    }
    case 'law': {
      newBill(S, { title: a.title, text: a.src, pop: 4 + rnd(-8, 8) });
      say(holder(S, 'spiker'), `Janob Prezident, «${a.title}» loyihasi qabul qilindi. Deputatlar uch o'qishda ko'rib chiqadi, keyin Senatga yuboramiz.`, 'calm');
      break;
    }
    case 'foreign': {
      const c = COUNTRIES.find(c => c.id === a.country), w = S.world[c.id], tiv = holder(S, 'tashqi');
      if (a.act === 'visit') {
        S.day += 2; w.rel = clamp(w.rel + rnd(5, 10)); w.trade *= 1.06; w.deals++;
        say(w.leader, `Hurmatli janob Orion, ${c.dat === c.name ? c.name : c.name}ga xush kelibsiz! Mamlakatlarimiz o'rtasidagi do'stlik va hamkorlikni yangi bosqichga olib chiqishga tayyormiz.`, 'friendly');
        say(tiv, `Janob Prezident, tashrif yakunida ${Math.floor(rnd(6, 18))} ta hujjat imzolandi, umumiy qiymati ${(rnd(1.2, 6)).toFixed(1).replace('.', ',')} mlrd dollarlik loyihalar.`, 'confident');
        addNews(S, `Prezident ${c.dat} davlat tashrifi bilan bordi`, `Oliy darajadagi muzokaralarda savdo, energetika va transport sohasidagi hamkorlik muhokama qilindi.`, 'good', true);
        S.stats.gdp = clamp(S.stats.gdp + 0.1, -6, 12);
      } else if (a.act === 'deal') {
        w.rel = clamp(w.rel + rnd(2, 5)); w.trade *= 1.1; w.deals++; S.stats.gdp = clamp(S.stats.gdp + 0.15, -6, 12);
        say(tiv, `Janob Prezident, ${c.name} tomoni bilan kelishuv loyihasi tayyorlanmoqda. Imzolangach, savdo hajmi 10 foizgacha oshishi kutilmoqda.`, 'confident');
        addNews(S, `${c.gen} bilan savdo kelishuvi`, `O'zbekiston va ${c.name} savdo-iqtisodiy hamkorlik bo'yicha kelishuvga erishdi.`, 'good');
      } else if (a.act === 'protest') {
        w.rel = clamp(w.rel - rnd(8, 14));
        say(tiv, `Janob Prezident, ${c.name} elchisi Tashqi ishlar vazirligiga chaqirildi va unga norozilik notasi topshirildi.`, 'serious');
        addNews(S, `${c.gen} elchisiga nota topshirildi`, `Tashqi ishlar vazirligi rasmiy norozilik bildirdi.`, 'bad', true);
      } else if (a.act === 'aid') {
        S.cash -= 0.25; w.rel = clamp(w.rel + rnd(4, 8)); S.stats.intl = clamp(S.stats.intl + 1);
        say(w.leader, `Janob Orion, og'ir kunlarda yordam qo'lini cho'zganingiz uchun xalqimiz nomidan rahmat!`, 'grateful');
        addNews(S, `${c.dat} insonparvarlik yordami yuborildi`, `Yordam yuklari maxsus reyslar bilan jo'natildi.`, 'good');
      } else {
        w.rel = clamp(w.rel + rnd(1, 4));
        say(w.leader, `Janob Orion, muloqot uchun rahmat. Muhim masalalarni birga hal qilishga tayyormiz.`, 'friendly');
        addNews(S, `${c.gen} rahbari bilan telefon orqali muloqot`, `Ikki tomonlama munosabatlarning dolzarb masalalari muhokama qilindi.`, 'neutral');
      }
      S.stats.intl = clamp(COUNTRIES.reduce((s, c) => s + S.world[c.id].rel, 0) / COUNTRIES.length);
      break;
    }
    case 'visit': {
      const r = R(a.region), Rg = S.regions[r.id], h = hokim(S, r.id); S.day += 1; Rg.visits++;
      moodRegion(S, r.id, rnd(4, 8));
      const prob = Rg.water < 40 ? "ichimlik suvi ta'minoti" : Rg.infra < 45 ? "yo'llar holati" : Rg.health < 45 ? 'tibbiyot muassasalari' : Rg.edu < 50 ? 'maktablar' : 'ish o\'rinlari';
      say(h, `Janob Prezident, ${r.name}ga xush kelibsiz! Viloyatda ${Math.round(Rg.mood)} foiz aholi hayotidan mamnun. Eng og'riqli masala — ${prob}. Shu bo'yicha yordamingizni so'raymiz.`, 'friendly');
      addNews(S, `Prezident ${r.short}da`, `Davlat rahbari ${r.name}da qurilish obyektlari bilan tanishdi va aholi bilan muloqot qildi.`, 'good', true);
      break;
    }
    case 'award': { const p = resolve(S, a.target); p.mood = 1; p.loyalty = clamp(p.loyalty + 0.15, 0, 1); say(p, `Janob Prezident, bu men uchun katta sharaf! Butun jamoam nomidan rahmat. Bundan ham yaxshi ishlaymiz!`, 'grateful'); addNews(S, `${shortName(p)} taqdirlandi`, `${fullName(p)} samarali faoliyati uchun davlat mukofoti bilan taqdirlandi.`, 'good'); break; }
    case 'warn': { const p = resolve(S, a.target); p.warned++; p.mood = clamp(p.mood - 0.2, 0, 1); p.skill = clamp(p.skill + 0.04, 0, 1); say(p, p.warned >= 3 ? `Janob Prezident, bu uchinchi hayfsanim... Agar ishonchingizni yo'qotgan bo'lsam, iste'fo arizamni berishga tayyorman.` : `Tushundim, janob Prezident. Kamchiliklarni zudlik bilan bartaraf etaman, boshqa takrorlanmaydi.`, 'sad'); addNews(S, `${shortName(p)}ga hayfsan`, `${fullName(p)}ga topshiriqlar ijrosidagi kamchiliklar uchun hayfsan e'lon qilindi.`, 'bad'); break; }
    case 'extend': { const t = ctx.task; if (t) { t.due = S.day + a.days; t.status = 'active'; t.created = S.day; } const p = S.people[ctx.who]; say(p, `Rahmat, janob Prezident! ${durStr(a.days)} ichida ishni to'liq yakunlaymiz, so'z beraman.`, 'grateful'); break; }
    case 'ask': say(admin, `Janob Prezident, aniqlashtirish kerak: ${a.q}`, 'calm'); break;
    case 'tone': break;
    default: say(admin, `Janob Prezident, buyrug'ingizni aniq tushunmadim. Masalan, shunday yozing: «Namangan viloyatida 2 oy ichida yangi maktab qurilsin, mas'ul — viloyat hokimi» yoki «QQS 2 foizga kamaytirilsin».`, 'calm');
  }
  return sc;
}
function genericPost(p) {
  if (/general/.test(p.rank)) return "x:Harbiy okrug qo'mondoni";
  if (p.rank) return 'x:' + RANKSAY(p.rank) + ', bo\'linma komandiri';
  if (p.prev) return 'x:' + p.prev;
  return 'x:Davlat xizmatchisi';
}
