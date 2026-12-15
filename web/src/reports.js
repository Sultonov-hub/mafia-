// What officials say in reports, what inspections find, random events in the country, and press questions.
import { REGIONS, TOPICS, COUNTRIES, MALE, SURN, ORGS } from './data.js';
import { hokim, holder, fullName, shortName, addInbox, addNews, moodRegion, durStr, money, pick, rnd, clamp, makePerson } from './game.js';
const R = id => REGIONS.find(r => r.id === id);
const A = pick;
const n = (a, b) => Math.floor(rnd(a, b));

const DONE = {
  yol: () => `${n(40, 260)} kilometr yo'l to'liq ta'mirlandi, ${n(3, 15)} ta ko'prik yangilandi`,
  suv: () => `${n(8, 60)} ming xonadonga toza ichimlik suvi yetkazildi, ${n(30, 180)} kilometr quvur yotqizildi`,
  talim: () => `${n(6, 40)} ta maktab ta'mirlandi, ${n(1, 5)} ming o'quvchi o'rni yaratildi`,
  oliy: () => `universitetlarda ${n(5, 30)} ta yangi laboratoriya ochildi`,
  sogliq: () => `${n(3, 18)} ta shifoxona zamonaviy uskunalar bilan jihozlandi`,
  qurilish: () => `${n(4, 40)} ta ko'p qavatli uy qurib bitkazildi, ${n(300, 3000)} oila yangi uyga ko'chdi`,
  energiya: () => `${n(5, 40)} ta transformator podstansiyasi yangilandi, uzilishlar ${n(30, 70)} foizga kamaydi`,
  iqtisod: () => `${n(4, 25)} ta korxona ishga tushdi, ${n(800, 9000)} ta yangi ish o'rni yaratildi`,
  ekologiya: () => `${n(50, 900)} ming tup daraxt ekildi, chiqindi poligonlari tartibga keltirildi`,
  qishloq: () => `${n(2, 20)} ming gektar yer sug'orish tarmog'iga ulandi`,
  xavfsizlik: () => `jinoyatchilik ${n(8, 25)} foizga kamaydi, ${n(20, 120)} ta mahallaga kuzatuv kameralari o'rnatildi`,
  mudofaa: () => `harbiy qismlarda rejadagi barcha tadbirlar bajarildi`,
  madaniyat: () => `${n(3, 15)} ta madaniyat obyekti ta'mirlanib, xalqqa topshirildi`,
  sport: () => `${n(4, 25)} ta sport majmuasi foydalanishga topshirildi`,
  ijtimoiy: () => `${n(10, 90)} ming oilaga ijtimoiy yordam yetkazildi`
};
const EXCUSE = ["pudratchi tashkilot materiallarni kechiktirdi", "ob-havo sharoiti ishga xalaqit berdi", "mablag' o'z vaqtida kelib tushmadi", "malakali ishchilar yetishmadi", "loyiha-smeta hujjatlarini qayta ishlashga to'g'ri keldi", "texnika yetarli bo'lmadi"];

export function reportScene(S, t) {
  const p = S.people[t.who]; if (!p) return [];
  const what = t.topic ? DONE[t.topic]() : 'topshiriqdagi barcha vazifalar bajarildi';
  const where = t.region ? R(t.region).loc + ' ' : '';
  let text, emo;
  if (t.said >= 95) { text = `Janob Prezident, topshirig'ingiz to'liq bajarildi! ${where}${what}. Aholi juda mamnun.`; emo = 'proud'; }
  else if (t.said >= 60) { text = `Janob Prezident, topshiriq ${t.said} foiz bajarildi. ${where}${what.replace(/^\d+/, m => Math.round(m * t.said / 100))}. Lekin ${A(EXCUSE)}. Qolgan ishlarni yakunlash uchun yana ${n(2, 4) * 5} kun so'rayman.`; emo = 'worried'; }
  else { text = `Janob Prezident... uzr so'rayman, topshiriq faqat ${t.said} foiz bajarildi. Asosiy sabab: ${A(EXCUSE)}. Aybimni tan olaman.`; emo = 'sad'; }
  return [{ who: p.id, text, emo }];
}

// President's own words by tone
export function presidentLine(tone, t, p) {
  const good = t && t.said >= 95, nm = p ? p.sur : '';
  if (tone === 'angry') return good ? A([`Bajarilgan bo'lsa yaxshi, ${nm}. Lekin men tekshiraman! Agar bitta yolg'on chiqsa, o'zingizdan ko'ring!`]) : A([`Bu nima degani, ${nm}?! Xalq sizdan natija kutyapti, siz esa bahona to'qiyapsiz! Yana bir marta shunday bo'lsa, stolingizni bo'shatasiz!`, `Uyat, ${nm}! Men sizga ishonib topshirgan edim. Qanaqa ish bu?! O'n kun beraman — natija bo'lmasa, javob berasiz!`, `Yetar bahonalar! Siz o'sha kreslo uchun emas, xalq uchun o'tiribsiz. Ertadan boshlab har kuni hisobot berasiz!`]);
  if (tone === 'strict') return good ? `Qabul qildim. Endi bu natijani saqlab qolish sizning vazifangiz. Har oy hisobot berib turasiz.` : A([`${nm}, kamchiliklar uchun sizga hayfsan e'lon qilaman. Muddatni o'n kunga uzaytiraman — bu oxirgi imkoniyat.`, `Tushundim. Lekin bu qabul qilib bo'lmaydigan natija. Har uch kunda shaxsan menga hisobot berasiz.`]);
  return good ? A([`Barakalla, ${nm}! Xalq sizdan rozi, men ham rozi. Shu ruhda davom eting!`, `Ofarin! Mana shunday ishlash kerak. Jamoangizga mendan salom va minnatdorchilik yetkazing!`]) : A([`Qiyin bo'lganini tushunaman, ${nm}. Lekin men sizga ishonaman. Yana o'n besh kun beraman — siz uddalaysiz!`, `Hech qisi yo'q, xatodan hamma o'rganadi. Asosiysi — taslim bo'lmang. Xalq sizga umid bilan qarayapti!`]);
}
export function officialReply(tone, t, p) {
  const good = t && t.said >= 95;
  if (tone === 'angry') { p.mood = clamp(p.mood - 0.25, 0, 1); return p.loyalty < 0.4 ? { text: `Janob Prezident, men ham inson... bor kuchimni beryapman. Lekin talablaringizni bajaraman.`, emo: 'angry' } : { text: good ? `Tushundim, janob Prezident! Har bir raqam haqiqat, istalgan payt tekshirishingiz mumkin.` : `Kechirasiz, janob Prezident! Kechayu kunduz ishlaymiz, bunday holat boshqa takrorlanmaydi!`, emo: 'scared' }; }
  if (tone === 'strict') { p.mood = clamp(p.mood - 0.08, 0, 1); p.skill = clamp(p.skill + 0.03, 0, 1); return { text: `Tushundim, janob Prezident. Barchasini nazoratga oldim, muntazam hisobot beraman.`, emo: 'serious' }; }
  p.mood = clamp(p.mood + 0.22, 0, 1); p.loyalty = clamp(p.loyalty + 0.05, 0, 1);
  return { text: good ? `Rahmat, janob Prezident! Sizning qo'llab-quvvatlashingiz bizga qanot bag'ishlaydi!` : `Ishonchingiz uchun rahmat, janob Prezident! Sizni uyaltirib qo'ymaymiz, so'z beraman!`, emo: 'grateful' };
}

// ---- inspection findings ----
export function inspectResult(S, t) {
  const lead = S.people[t.who], h = t.region ? hokim(S, t.region) : null;
  const dishonest = h ? h.honesty < 0.45 : Math.random() < 0.4;
  const roll = Math.random() + (dishonest ? 0.35 : 0) + S.stats.corrupt / 300;
  const obj = t.object || (t.topic ? TOPICS[t.topic].name.toLowerCase() + ' sohasi' : 'tashkilotlar');
  const boss = makePerson({ female: Math.random() < 0.3 }); S.people[boss.id] = boss; boss.title = `${obj} rahbari`; boss.post = null;
  let res;
  if (roll > 0.95) { const sum = (rnd(0.4, 9)).toFixed(1).replace('.', ','); res = { kind: 'korrupsiya', boss: boss.id, text: `Janob Prezident, tekshiruv yakunlandi. ${t.region ? R(t.region).loc + ' ' : ''}${obj}da jiddiy qonunbuzarliklar aniqlandi: ${sum} milliard so'mlik mablag' talon-toroj qilingan. Bunga ${fullName(boss)} va yana ${n(2, 7)} nafar mansabdor aloqador. Hujjatlar to'liq qo'limizda.`, emo: 'serious' }; S.stats.corrupt = clamp(S.stats.corrupt + 1); }
  else if (roll > 0.55) res = { kind: 'kamchilik', boss: boss.id, text: `Janob Prezident, ${obj}da tekshiruv o'tkazildi. Talon-toroj aniqlanmadi, lekin jiddiy kamchiliklar bor: ${A(["isitish tizimi ishlamaydi", "mutaxassislar yetishmaydi", "binolar avariya holatida", "jihozlar eskirgan", "hujjatlar tartibsiz yuritilgan"])}, ${A(["ajratilgan mablag' maqsadsiz sarflangan", "rahbariyat muammolarni yashirgan", "aholi murojaatlari javobsiz qolgan"])}.`, emo: 'worried' };
  else res = { kind: 'yaxshi', boss: boss.id, text: `Janob Prezident, ${obj} to'liq o'rganildi. Jiddiy qonunbuzarlik aniqlanmadi. Mayda kamchiliklar joyida bartaraf etildi. Jamoa yaxshi ishlayapti.`, emo: 'calm' };
  // lies discovered
  const lied = S.tasks.filter(x => x.lie && !x.caught && x.region === t.region && t.region);
  if (lied.length) { const x = lied[0]; x.caught = true; const liar = S.people[x.who]; res.text += ` Yana bir muhim holat: ${liar ? shortName(liar) : 'mas\'ul'}ning hisobotida ko'rsatilgan ishlarning faqat ${x.progress} foizi haqiqatda bajarilgan. Hisobot soxta bo'lgan.`; res.liar = x.who; }
  t.result = res; return res;
}

// ---- random events in the country ----
const EVENTS = [
  { topic: 'suv', w: 3, text: r => `Janob Prezident, ${r.loc} ${n(3, 12)} ta mahallada ichimlik suvi tanqisligi kuzatilmoqda. Aholi norozi, murojaatlar ko'paydi.`, head: r => `${r.short}: ichimlik suvi tanqisligi`, mood: -4, opts: r => [{ label: 'Hokimga topshiriq: 15 kunda hal qilinsin', act: { type: 'task', who: 'hokim', region: r.id, topic: 'suv', days: 15 } }, { label: "300 mlrd so'm ajratish", act: { type: 'fund', amount: 0.3, region: r.id, topic: 'suv' } }] },
  { topic: 'energiya', w: 2, season: [11, 0, 1], text: r => `Janob Prezident, ${r.loc} sovuq tufayli elektr va gaz ta'minotida uzilishlar bo'lmoqda. ${n(10, 60)} ming xonadon ta'sirlandi.`, head: r => `${r.short}da elektr va gaz uzilishlari`, mood: -6, opts: r => [{ label: 'Energetika vaziriga: 3 kunda tiklansin', act: { type: 'task', who: 'energiya', region: r.id, topic: 'energiya', days: 3 } }, { label: "Shoshilinch 200 mlrd so'm", act: { type: 'fund', amount: 0.2, region: r.id, topic: 'energiya' } }] },
  { topic: 'yol', w: 2, text: r => `Janob Prezident, ${r.loc} yo'llar ahvoli yomonligi bo'yicha aholi ijtimoiy tarmoqlarda keng muhokama qilmoqda.`, head: r => `${r.short}: yo'llar muammosi muhokamada`, mood: -3, opts: r => [{ label: "Hokimga: 1 oyda asosiy yo'llar ta'mirlansin", act: { type: 'task', who: 'hokim', region: r.id, topic: 'yol', days: 30 } }] },
  { topic: 'talim', w: 2, text: r => `Janob Prezident, ${r.loc} ${n(200, 900)} ta o'qituvchi o'rni bo'sh. Ba'zi maktablarda darslar o'tilmayapti.`, head: r => `${r.short}da o'qituvchilar yetishmayapti`, mood: -2, opts: r => [{ label: "Ta'lim vaziriga: 20 kunda hal qilinsin", act: { type: 'task', who: 'talim', region: r.id, topic: 'talim', days: 20 } }] },
  { topic: 'sogliq', w: 2, text: r => `Janob Prezident, ${r.loc} tuman shifoxonalarida dori-darmon yetishmovchiligi bor. Bemorlar dorini o'zi sotib olmoqda.`, head: r => `${r.short}: shifoxonalarda dori yetishmovchiligi`, mood: -3, opts: r => [{ label: "Sog'liqni saqlash vaziriga: 10 kunda", act: { type: 'task', who: 'sogliq', region: r.id, topic: 'sogliq', days: 10 } }, { label: 'Ishchi guruh yuborish', act: { type: 'inspect', region: r.id, topic: 'sogliq', object: 'tuman shifoxonalari', days: 7 } }] },
  { topic: 'iqtisod', w: 2, good: true, text: r => `Janob Prezident, xorijiy investor ${r.loc} ${A(['to\'qimachilik', 'avtomobil butlovchi qismlari', 'farmatsevtika', 'qurilish materiallari', 'oziq-ovqat'])} zavodi qurmoqchi. ${n(1, 4) * 500} ta ish o'rni yaratiladi. Imtiyoz so'ramoqda.`, head: r => `${r.short}da yangi zavod rejalashtirilmoqda`, mood: 0, opts: r => [{ label: "Qo'llab-quvvatlash (imtiyoz berish)", act: { type: 'invest', region: r.id } }, { label: 'Rad etish', act: { type: 'none' } }] },
  { topic: 'ekologiya', w: 1, text: r => `Janob Prezident, ${r.loc} chang bo'roni va havo ifloslanishi darajasi me'yordan ${n(2, 5)} barobar oshdi.`, head: r => `${r.short}: havo sifati yomonlashdi`, mood: -2, opts: r => [{ label: "Ekologiya vaziriga: 1 oyda choralar", act: { type: 'task', who: 'ekologiya', region: r.id, topic: 'ekologiya', days: 30 } }] },
  { topic: 'xavfsizlik', w: 1, disaster: true, text: r => `Janob Prezident, shoshilinch xabar! ${r.loc} kuchli sel kelib, ${n(100, 900)} ta uy zarar ko'rdi. Qurbonlar yo'q, aholi xavfsiz joyga ko'chirildi.`, head: r => `${r.short}da sel: yuzlab uylar zarar ko'rdi`, mood: -2, opts: r => [{ label: "Favqulodda 1 trln so'm ajratish", act: { type: 'fund', amount: 1, region: r.id, topic: 'qurilish' } }, { label: 'Hokimga: 1 oyda uylar tiklansin', act: { type: 'task', who: 'hokim', region: r.id, topic: 'qurilish', days: 30 } }, { label: 'Tezda hududga borish', act: { type: 'visit', region: r.id } }] },
  { topic: 'xavfsizlik', w: 1, text: r => `Janob Prezident, ${r.loc} hokim o'rinbosari ${A(SURN)} katta miqdorda pora olayotganda qo'lga olindi. Jamoatchilik keskin munosabat bildirmoqda.`, head: r => `${r.short}: hokim o'rinbosari pora bilan qo'lga olindi`, mood: -2, who: 'prokuror', opts: r => [{ label: 'Viloyatda keng tekshiruv', act: { type: 'inspect', region: r.id, object: 'viloyat hokimligi', days: 10 } }, { label: 'Hokimga hayfsan', act: { type: 'warn', target: 'hokim' } }] },
  { topic: 'sport', w: 1, good: true, nat: true, text: () => `Janob Prezident, xushxabar! Sportchilarimiz xalqaro turnirda ${n(2, 9)} ta oltin medal qo'lga kiritdi!`, head: () => `Sportchilarimiz xalqaro turnirda g'olib`, mood: 2, opts: () => [{ label: 'Sportchilarni tabriklash', act: { type: 'congrats' } }] },
  { topic: 'qishloq', w: 1, good: true, season: [8, 9], text: r => `Janob Prezident, ${r.loc} ${A(["g'alla", 'paxta', 'meva-sabzavot'])} hosili rejadan ${n(4, 15)} foiz ko'p bo'ldi.`, head: r => `${r.short}da mo'l hosil`, mood: 3, opts: () => [{ label: 'Dehqonlarni tabriklash', act: { type: 'congrats' } }] },
  { topic: 'iqtisod', w: 1, nat: true, who: 'bank', text: () => `Janob Prezident, jahon bozorida narxlar oshgani sababli oziq-ovqat mahsulotlari ${n(3, 9)} foizga qimmatladi. Inflyatsiya bosimi kuchaymoqda.`, head: () => 'Oziq-ovqat narxlari oshdi', mood: -3, infl: 0.6, opts: () => [{ label: 'Hukumatga: 15 kunda narxlar barqarorlashtirilsin', act: { type: 'task', who: 'bosh', topic: 'iqtisod', days: 15 } }] }
];
export function randomEvent(S) {
  const m = new Date(Date.UTC(2027, 0, 1) + S.day * 864e5).getUTCMonth();
  const pool = EVENTS.filter(e => !e.season || e.season.includes(m));
  const tot = pool.reduce((s, e) => s + e.w, 0); let x = rnd(tot), e = pool[0];
  for (const q of pool) { x -= q.w; if (x <= 0) { e = q; break; } }
  // unhappy regions get problems more often
  const regs = REGIONS.slice().sort((a, b) => S.regions[a.id].mood - S.regions[b.id].mood);
  const r = e.good ? pick(REGIONS) : Math.random() < 0.6 ? pick(regs.slice(0, 6)) : pick(REGIONS);
  const who = e.who ? S.posts[e.who] : e.nat ? S.posts.bosh : S.posts['hokim:' + r.id];
  if (e.mood) moodRegion(S, e.nat ? null : r.id, e.mood);
  if (e.infl) S.stats.infl += e.infl;
  addNews(S, e.head(r), e.text(r).replace(/^Janob Prezident,\s*(shoshilinch xabar!\s*|xushxabar!\s*)?/i, '').replace(/^./, c => c.toUpperCase()), e.good ? 'good' : 'bad', !!e.disaster);
  addInbox(S, { kind: 'event', who, region: e.nat ? null : r.id, text: e.text(r), opts: e.opts(r), emo: e.good ? 'friendly' : e.disaster ? 'worried' : 'serious' });
  // foreign invitations now and then
  if (Math.random() < 0.08) { const c = pick(COUNTRIES), org = pick(ORGS); addInbox(S, { kind: 'event', who: S.posts.tashqi, text: `Janob Prezident, ${org} sammitiga taklifnoma keldi. Sammit ${c.name}da o'tadi. Qatnashsangiz, bir nechta muhim kelishuvlarni imzolash mumkin.`, opts: [{ label: 'Sammitda qatnashish', act: { type: 'foreign', country: c.id, act: 'visit' } }, { label: "Bosh vazirni yuborish", act: { type: 'none', rel: c.id } }], emo: 'calm' }); }
}

// ---- press conference questions from the current situation ----
export function pressQuestions(S) {
  const q = [];
  const worst = REGIONS.slice().sort((a, b) => S.regions[a.id].mood - S.regions[b.id].mood)[0];
  q.push({ text: `Janob Prezident, ${worst.loc} aholining noroziligi eng yuqori. Bu viloyat uchun qanday choralar ko'ryapsiz?`, region: worst.id, real: true });
  const late = S.tasks.find(t => t.status === 'reported' && t.progress < 60);
  if (late) { const p = S.people[late.who]; q.push({ text: `Janob Prezident, siz bergan topshiriq — ${late.topic ? TOPICS[late.topic].name.toLowerCase() : 'muhim masala'} bo'yicha — bajarilmadi. ${p ? shortName(p) : "Mas'ul"} javobgarlikka tortiladimi?`, who: late.who, real: true }); }
  if (S.stats.infl > 9) q.push({ text: `Narxlar oshib bormoqda, inflyatsiya ${S.stats.infl.toFixed(1).replace('.', ',')} foizga yetdi. Oddiy oilalar qanday himoya qilinadi?`, real: true });
  const tb = S.bills.find(b => b.multi && ['palata', 'senat', 'imzo'].includes(b.stage));
  if (tb) q.push({ text: `Janob Prezident, soliqlar o'zgarishi tadbirkorlarni xavotirga solmoqda. Bu qaror nimaga kerak?`, real: true });
  q.push({ text: A([`Yoshlar uchun ish o'rinlari bo'yicha qanday rejalar bor?`, `Xalqaro maydonda O'zbekistonning o'rni qanday o'zgaradi?`, `Korrupsiyaga qarshi kurashda qanday yangi choralar ko'rilmoqda?`]), real: false });
  return q.slice(0, 3);
}
export const JOURNALISTS = ['Gazeta muxbiri', 'Xalqaro axborot agentligi muxbiri', 'Teleradiokompaniya muxbiri', 'Iqtisodiy nashr muxbiri', 'Yoshlar telekanali muxbiri'];
