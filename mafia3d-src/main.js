import { createScene } from './scene.js';
import { Sound } from './audio.js';
import { line } from './phrases.js';
import { Speech } from './speech.js';
import { LEVELS, THRESH, loadProfile, saveProfile, levelOf, progress, award, resizeImage } from './profile.js';

const $ = s => document.querySelector(s);
const rnd = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fill = (s, o) => s.replace(/\{(\w)\}/g, (m, k) => o[k] ?? m);

/* ================= ROLES ================= */
const ROLES = {
  tinch: { n: 'Tinch aholi', s: 'TA', t: 'town', d: 'Oddiy fuqaro. Kechasi uxlaydi, kunduzi mantiq va sezgi bilan mafiani topadi.' },
  komissar: { n: 'Komissar', s: 'K', t: 'town', d: 'Har kecha bir oʻyinchini tekshiradi: mafia yoki yoʻq.' },
  serjant: { n: 'Serjant', s: 'Sr', t: 'town', d: 'Komissarni taniydi va uning natijalarini koʻradi. Komissar oʻlsa — oʻrnini egallaydi.' },
  shifokor: { n: 'Shifokor', s: 'Sh', t: 'town', d: 'Har kecha bir kishini davolaydi. Ketma-ket ikki kecha bir odamni davolay olmaydi.' },
  detektiv: { n: 'Detektiv', s: 'D', t: 'town', d: 'Bir oʻyinchini kuzatadi va u kechasi kimning uyiga borganini bilib oladi.' },
  daydi: { n: 'Daydi', s: 'Dy', t: 'town', d: 'Guvoh. Bir uy yonida tunaydi va u yerga kim kelganini koʻradi.' },
  qoriqchi: { n: 'Qoʻriqchi', s: 'Q', t: 'town', d: 'Bir kishini qoʻriqlaydi. Unga hujum boʻlsa, oʻqni oʻzi oladi.' },
  mashuqa: { n: 'Maʼshuqa', s: 'Ma', t: 'town', d: 'Bir kishining yoniga boradi — u bu kecha hech narsa qila olmaydi.' },
  snayper: { n: 'Snayper', s: 'Sn', t: 'town', d: 'Butun oʻyinda faqat bir marta otadi. Xato — qimmatga tushadi.' },
  jurnalist: { n: 'Jurnalist', s: 'J', t: 'town', d: 'Ikki oʻyinchini solishtiradi: ular bir jamoadami yoki yoʻq.' },
  mer: { n: 'Mer', s: 'Me', t: 'town', d: 'Kunduzi oʻzini oshkor qilishi mumkin — shundan soʻng ovozi ikki hisoblanadi.' },
  folbin: { n: 'Folbin', s: 'F', t: 'town', d: 'Sehrli kristall orqali bir oʻyinchining aniq rolini koʻradi.' },
  sehrgar: { n: 'Sehrgar', s: 'Se', t: 'town', d: 'Butun oʻyinda bir marta oʻlgan oʻyinchini tiriltira oladi.' },
  ovchi: { n: 'Ovchi', s: 'O', t: 'town', d: 'Oʻldirilsa, soʻnggi oʻqi bilan bir kishini oʻzi bilan olib ketadi.' },
  don: { n: 'Don', s: 'Dn', t: 'mafia', d: 'Mafia boshligʻi. Qurbonni yakuniy tanlaydi va kimdir Komissarmi — tekshiradi.' },
  mafia: { n: 'Mafia', s: 'M', t: 'mafia', d: 'Don bilan birga har kecha bitta qurbon tanlaydi.' },
  advokat: { n: 'Advokat', s: 'A', t: 'mafia', d: 'Bir sherigini himoyalaydi — tekshiruvchilar uni «tinch» deb koʻradi.' },
  jodugar: { n: 'Jodugar', s: 'Jd', t: 'mafia', d: 'Har kecha bir kishini afsunlaydi — u ertasi kuni gapira olmaydi va ovoz bera olmaydi.' },
  manyak: { n: 'Manyak', s: 'Mn', t: 'maniac', d: 'Yolgʻiz qotil. Har kecha bir kishini oʻldiradi. Oxirida tirik qolsa — gʻolib.' },
  bori: { n: 'Boʻri', s: 'B', t: 'wolf', d: 'Toʻlin oy kechalarida (har ikkinchi kecha) qurbon oladi. Tungi oʻqlar unga taʼsir qilmaydi, lekin Komissar uni fosh qila oladi.' },
  telba: { n: 'Telba', s: 'T', t: 'jester', d: 'Yagona maqsadi — kunduzi ovoz bilan qatl etilish. Shunda u gʻalaba qozonadi.' },
  hamshira: { n: 'Hamshira', s: 'Hm', t: 'town', d: 'Shifokorning yordamchisi: har kecha bir kishini davolaydi (ketma-ket bir odamni emas).' },
  sudya: { n: 'Sudya', s: 'Su', t: 'town', d: 'Butun oʻyinda bir marta qatl hukmini bekor qila oladi.' },
  ruhoniy: { n: 'Ruhoniy', s: 'Rh', t: 'town', d: 'Bir kishini duo qiladi: u kechasi afsun, zahar, vampir tishlashi va tuhmatdan himoyalanadi.' },
  qoshni: { n: 'Qoʻshni', s: 'Qs', t: 'town', d: 'Oʻyin boshida bitta halol qoʻshnisini biladi.' },
  politsiya: { n: 'Politsiyachi', s: 'Po', t: 'town', d: 'Bir kishini kechaga hibsga oladi: u harakat qila olmaydi, siz esa u nimadir qilmoqchi boʻlganini bilasiz.' },
  aygoqchi: { n: 'Aygʻoqchi', s: 'Ay', t: 'town', d: 'Mafia suhbatini eshitadi: har kecha mafia kimni nishonga olganini biladi.' },
  faxriy: { n: 'Faxriy', s: 'Fx', t: 'town', d: 'Ikki marta hushyor tunaydi: oʻsha kechasi uyiga kelgan har kim oʻladi, oʻzi esa oʻlmaydi.' },
  oqsoqol: { n: 'Oqsoqol', s: 'Oq', t: 'town', d: 'Tajribali: birinchi tungi hujumdan omon qoladi.' },
  tergovchi: { n: 'Tergovchi', s: 'Tg', t: 'town', d: 'Bir kishini tekshiradi: u shu kecha kimgadir hujum qildimi yoki yoʻq.' },
  jarchi: { n: 'Jarchi', s: 'Jc', t: 'town', d: 'Bir marta bir kishining jamoasini ertalab butun shaharga eʼlon qiladi.' },
  egizak: { n: 'Egizak', s: 'E', t: 'town', d: 'Ikki egizak bir-birini taniydi va bir-biriga ishonadi.' },
  farishta: { n: 'Farishta', s: 'Fa', t: 'town', d: 'Bir kishini qanoti ostiga oladi: ertasi kuni uni qatl qilib boʻlmaydi.' },
  kinolog: { n: 'Kinolog', s: 'Kn', t: 'town', d: 'Iti bir uyni qoʻriqlaydi va u yerga hujum qilganni hidlab topadi.' },
  merosxor: { n: 'Merosxoʻr', s: 'Mx', t: 'town', d: 'Birinchi kecha bir kishini tanlaydi. U oʻlsa, uning rolini meros qilib oladi.' },
  psixolog: { n: 'Psixolog', s: 'Ps', t: 'town', d: 'Bir kishining aytgan roli rostmi yoki yolgʻonmi — aniqlaydi.' },
  killer: { n: 'Yollanma qotil', s: 'YQ', t: 'mafia', d: 'Mafia hujumini Qoʻriqchi toʻsa olmaydi, toki u tirik ekan.' },
  josus: { n: 'Josus', s: 'Js', t: 'mafia', d: 'Mafia uchun har kecha bir kishining aniq rolini oʻrganadi.' },
  firibgar: { n: 'Firibgar', s: 'Fr', t: 'mafia', d: 'Bir kishiga tuhmat qiladi: tekshiruvchilar uni shu kecha «mafia» deb koʻradi.' },
  zaharchi: { n: 'Zaharchi', s: 'Z', t: 'mafia', d: 'Zaharlaydi: qurbon keyingi kechasi oʻladi, agar oʻsha kecha davolanmasa.' },
  tozalovchi: { n: 'Tozalovchi', s: 'To', t: 'mafia', d: 'Bir marta mafia qurbonining rolini hammadan yashiradi.' },
  vampir: { n: 'Vampir', s: 'V', t: 'vamp', d: 'Yolgʻiz qotil. Har kecha qon soʻradi. Bir marta tungi hujumdan koʻrshapalak boʻlib qochadi.' },
  piroman: { n: 'Piroman', s: 'Pi', t: 'pyro', d: 'Uylarga benzin sepadi, keyin bir kechada hammasini yoqib yuboradi.' },
  ogri: { n: 'Oʻgʻri', s: 'Oʻ', t: 'thief', d: 'Har kecha birovning uyiga kirib, harakatini oʻgʻirlaydi va rolini bilib oladi. Oxirida tirik qolsa — yutadi.' },
  omon: { n: 'Omon qoluvchi', s: 'OQ', t: 'surv', d: 'Ikki marta zirh kiyib tunaydi. Oxirigacha tirik qolsa — yutadi.' },
  qasoskor: { n: 'Qasoskor', s: 'Qa', t: 'exe', d: 'Bitta nishoni bor. Shu odam kunduzi qatl etilsa — u gʻolib.' },
};
const ORDER = ['komissar', 'serjant', 'shifokor', 'hamshira', 'detektiv', 'daydi', 'qoriqchi', 'mashuqa', 'snayper', 'jurnalist', 'mer', 'folbin', 'sehrgar', 'ovchi', 'sudya', 'ruhoniy', 'qoshni', 'politsiya', 'aygoqchi', 'faxriy', 'oqsoqol', 'tergovchi', 'jarchi', 'egizak', 'farishta', 'kinolog', 'merosxor', 'psixolog', 'don', 'mafia', 'advokat', 'jodugar', 'killer', 'josus', 'firibgar', 'zaharchi', 'tozalovchi', 'manyak', 'bori', 'vampir', 'piroman', 'telba', 'ogri', 'omon', 'qasoskor', 'tinch'];
const TEAMN = { town: 'Shahar', mafia: 'Mafia', maniac: 'Yolgʻiz qotil', wolf: 'Yolgʻiz yirtqich', vamp: 'Yolgʻiz qotil', pyro: 'Yolgʻiz qotil', jester: 'Neytral', thief: 'Neytral', surv: 'Neytral', exe: 'Neytral' };
const TEAMC = { town: '#2e9a63', mafia: '#e0213f', maniac: '#8a55d0', wolf: '#6f8fb8', vamp: '#9b1d5a', pyro: '#e2681b', jester: '#d39a2c', thief: '#8d8d8d', surv: '#b7a46b', exe: '#c0507a' };
const TYPE = { komissar: 'check', serjant: 'check', shifokor: 'heal', detektiv: 'track', daydi: 'watch', qoriqchi: 'guard', mashuqa: 'block', snayper: 'shoot', jurnalist: 'compare', folbin: 'seer', sehrgar: 'revive', don: 'don', mafia: 'kill', advokat: 'lawyer', jodugar: 'curse', manyak: 'mkill', bori: 'wkill', hamshira: 'heal2', ruhoniy: 'bless', politsiya: 'arrest', faxriy: 'alert', tergovchi: 'killcheck', jarchi: 'herald', farishta: 'angel', kinolog: 'dog', merosxor: 'heir', psixolog: 'psych', killer: 'kill', josus: 'mseer', firibgar: 'frame', zaharchi: 'poison', tozalovchi: 'clean', vampir: 'vkill', piroman: 'pyro', ogri: 'steal', omon: 'vest' };
const SOLO = ['manyak', 'bori', 'vampir', 'piroman'];
const MAFIA_EXTRA = { lawyer: 1, curse: 1, mseer: 1, frame: 1, poison: 1, clean: 1 };
const MALE = ['Aziz', 'Jasur', 'Sardor', 'Bekzod', 'Otabek', 'Rustam', 'Javohir', 'Ulugʻbek', 'Sanjar', 'Doniyor', 'Temur', 'Shoxrux', 'Farrux', 'Akmal', 'Bobur', 'Islom', 'Anvar', 'Diyor', 'Ravshan', 'Sherzod', 'Elyor', 'Jamshid', 'Nodir', 'Hasan', 'Husan', 'Azamat', 'Bahrom', 'Qodir', 'Mirzo', 'Oybek', 'Zafar', 'Laziz', 'Murod'];
const FEMALE = ['Dilnoza', 'Malika', 'Nodira', 'Gulnora', 'Madina', 'Shahzoda', 'Zarina', 'Feruza', 'Lola', 'Kamola', 'Sevara', 'Nilufar', 'Mohira', 'Dildora', 'Munisa', 'Gulchehra', 'Shaxnoza', 'Barno', 'Oydin', 'Yulduz', 'Nargiza', 'Sabina', 'Iroda', 'Durdona', 'Charos', 'Marjona', 'Ozoda', 'Hilola', 'Dilfuza', 'Rayhona'];
const COLORS = ['#c8102e', '#1f6f8b', '#7a4fa0', '#b5651d', '#2e7d4f', '#a0306a', '#3d5a99', '#8a6d1f', '#5b7b2a', '#b04a3a', '#2a7f7a', '#6a4b8c', '#9a3b5b', '#41709a', '#7b5a3a', '#3b7d5c', '#8b3f8f', '#4f6d2f', '#a65c1f', '#2f5f8f'];
const PERS = ['kinoyali', 'jahldor', 'quvnoq', 'baqiroq', 'sokin', 'jizzaki', 'arazchi'];
const ANGRY = ['jahldor', 'baqiroq', 'jizzaki'];
const PRATE = { kinoyali: 0.95, jahldor: 1.08, quvnoq: 1.05, baqiroq: 1.1, sokin: 0.85, jizzaki: 1.15, arazchi: 0.9 };

const T = {
  mourn: ['Afsus, {v}… U yaxshi odam edi.', '{v}ni yoʻqotdik! Qotil shu stolda oʻtiribdi!', 'Yana bir qurbon — {v}. Yetar endi!', '{v} uchun albatta qasos olamiz!', '{v}… Kecha u bilan gaplashgan edim. Ishonolmayapman.', 'Yoʻq… {v} emas! Nega aynan u?!'],
  quiet: ['Bu kecha hamma tirik! Shifokorga rahmat!', 'Hech kim oʻlmadi… juda gʻalati.', 'Tinch kecha boʻldi, lekin xotirjam boʻlmanglar.'],
  accuse: ['Menimcha {t} shubhali. Kecha juda jim edi.', '{t}, nega koʻzingni olib qochyapsan?', 'Men {t}ga ovoz beraman. U nimanidir yashiryapti.', '{t}ning gaplari bir-biriga toʻgʻri kelmayapti!', 'Ichim sezyapti: {t} — mafia.', '{t} doim boshqalarni ayblaydi — bu bejiz emas.', '{t}, kecha qayerda edingiz? Rostini ayting!', 'Qarang, {t}ning qoʻllari titrayapti!'],
  neutral: ['Hali aniq bir narsa deya olmayman. Kuzatamiz.', 'Shoshilmaylik, xato qilsak mafia yutadi.', 'Kim kechasi gʻalati harakat qildi — oʻylab koʻringlar.', 'Men hozircha hech kimni ayblamayman.'],
  defend: ['Men tinch aholiman, vaqtni bekor sarflamang!', 'Nega aynan men? Hech qanday dalil yoʻq-ku!', 'Meni ayblayotganlarga qarang — ular mafia boʻlishi mumkin!', 'Qasamyod qilaman, men begunohman!', 'Meni qatl qilsangiz, mafia xursand boʻladi, xolos.'],
  jester: ['Balki men mafiadirman… balki yoʻq. Hi-hi.', 'Menga ovoz beringlar, qiziq boʻladi!', 'Kecha men kimnidir oʻldirdimmi? Esimda yoʻq…', 'Hammadan koʻra men shubhaliroqman, toʻgʻrimi?'],
  agree: ['Qoʻshilaman, {t} menga ham yoqmayapti.', 'Ha, men ham {t}ni kuzatyapman.', 'Toʻgʻri aytasiz, {t} shubhali.'],
  disagree: ['Yoʻq, {t} tinch — bunga ishonchim komil.', '{t}ni tinch qoʻying, haqiqiy mafia boshqa joyda.', '{t}ni ayblash — xato. Men unga ishonaman.'],
  pers: {
    'hazilkash': ['Agar men mafia boʻlganimda, allaqachon hammangizni qoʻrqitgan boʻlardim!', 'Kechasi kimdir xurrak otdi — balki oʻsha mafiadir?', 'Men faqat palov uchun keldim, qotilliklar emas!'],
    'asabiy': ['Qoʻrqyapman… navbatdagi qurbon men boʻlsam-chi?!', 'Hamma menga qarayapti, nega?!', 'Yuragim tars yorilib ketay deyapti…'],
    'vazmin': ['Faktlarga qaraylik: kim kimni ayblayapti — shuni eslab qoling.', 'Shoshilmang. Mafia aynan shoshqaloqlikni kutyapti.', 'Ovozlarni eslab qoling. Mafia oʻz sherigiga ovoz bermaydi.'],
    'qizgʻin': ['Bas! Bugun kimnidir albatta qatl qilamiz!', 'Gapirib oʻtirish yetar, harakat qilish kerak!', 'Men qoʻrqmayman! Mafia, eshityapsanmi?!'],
  },
  plea: ['Iltimos, eshitinglar! Men begunohman!', 'Qasamyod qilaman, onamning nomi bilan — men mafia emasman!', 'Meni oʻldirsangiz, ertaga yana bir begunoh oʻladi!', 'Bolalarim bor… iltimos, xato qilmanglar!', 'Koʻzimga qarang! Men sizlar bilan birgaman!', 'Haqiqiy qotil hozir kulib oʻtiribdi — men emas!'],
  jplea: ['Ha-ha! Meni qatl qiling, men tayyorman!', 'Ha, men aybdorman! Yoki yoʻq… Baribir ovoz bering!', 'Men sizlarga hech narsa isbotlamayman! Ha-ha!'],
};
const FAKE = [['hamshira', 'Men Hamshiraman! Har kecha kimnidir davolayman, menga tegmang!'], ['kinolog', 'Men Kinologman! Itim qotilni hidlaydi, meni qoʻyib turing!'], ['shifokor', 'Men Shifokorman! Meni qatl qilsangiz, hech kim qutqarilmaydi!'], ['qoriqchi', 'Men Qoʻriqchiman, adashyapsizlar! Har kecha sizlarni qoʻriqlayman!'], ['jurnalist', 'Men Jurnalistman, dalillarim bor — meni qoʻyib turing!'], ['detektiv', 'Men Detektivman! Ertaga qotilni koʻrsataman, meni oʻldirmang!'], ['sehrgar', 'Men Sehrgarman! Meni oʻldirsangiz, hech kim tirilmaydi!']];

/* ================= STATE ================= */
let G = null;
const P = id => G.players[id];
const me = () => G.players[0];
const team = p => ROLES[p.role].t;
const isBad = p => team(p) === 'mafia' || SOLO.includes(p.role);
const NEUTRAL_OK = ['jester', 'thief', 'surv', 'exe'];
const alive = () => G.players.filter(p => p.alive);
const bots = () => alive().filter(p => !p.human);
const komAlive = () => G.players.some(p => p.role === 'komissar' && p.alive);
const nm = id => P(id).name;
const tr = (b, s) => (b.k.trust[s] ?? 0.5) * 2;
const pickBy = (arr, f) => { let best = null, bs = -1e9; for (const p of arr) { const s = f(p) + Math.random() * 0.25; if (s > bs) { bs = s; best = p; } } return best; };
const score = (b, p) => { const k = b.k.known[p.id]; if (k === 'mafia') return 5; if (k === 'town' || k === 'ally') return -5; return b.k.sus[p.id] || 0; };
const canSpeak = p => p.alive && G.silenced !== p.id;

/* ================= DISTRIBUTION ================= */
function distribute(N) {
  const mt = N <= 10 ? 2 : N <= 14 ? 3 : Math.round(N * 0.18);
  const mord = ['don', 'advokat', 'jodugar', 'killer', 'josus', 'firibgar', 'zaharchi', 'tozalovchi'];
  const r = mord.slice(0, Math.max(1, mt - (mt >= 6 ? 1 : 0))); while (r.length < mt) r.push('mafia');
  const nord = [['telba', 10], ['manyak', 12], ['bori', 18], ['omon', 20], ['qasoskor', 22], ['vampir', 26], ['ogri', 30], ['piroman', 36]];
  const neu = nord.filter(([, k]) => N >= k).map(([x]) => x);
  const town = N - r.length - neu.length;
  const sp = ['komissar', 'shifokor', 'mashuqa', 'detektiv', 'qoriqchi', 'folbin', 'serjant', 'ovchi', 'snayper', 'jurnalist', 'mer', 'sehrgar', 'daydi', 'hamshira', 'sudya', 'politsiya', 'kinolog', 'ruhoniy', 'faxriy', 'oqsoqol', 'tergovchi', 'jarchi', 'farishta', 'aygoqchi', 'psixolog', 'qoshni', 'merosxor', 'egizak'];
  const civ = Math.max(1, Math.min(12, Math.round(town * 0.33)));
  const t = [];
  for (const x of sp) { const need = x === 'egizak' ? 2 : 1; if (t.length + need > town - civ) continue; for (let i = 0; i < need; i++) t.push(x); }
  while (t.length < town) t.push('tinch');
  return [...r, ...neu, ...t];
}

/* ================= UI BASICS ================= */
const sound = new Sound();
const speech = new Speech();
try { speech.mode = localStorage.getItem('mafia3d_voice') || 'all'; } catch (e) { }
let PROF = loadProfile();
let noSpeak = false;
const EMO_MANNER = { angry: 'angry', scared: 'worried', cry: 'upset', sad: 'upset', happy: 'joking', shocked: 'confused', smug: 'sceptical' };
const PERS_MANNER = { kinoyali: 'sceptical', jahldor: 'irritated', quvnoq: 'friendly', baqiroq: 'hurried', sokin: 'calm', jizzaki: 'irritated', arazchi: 'upset' };
function voiceOf(p, emo, kind, story, text) {
  if (!p) return { pitch: 0.68, rate: 0.86, voice: 'm1', role: 'narrator', manner: story ? 'tale' : 'book' };
  let manner = kind === 'last' ? 'tired' : EMO_MANNER[emo] || (p.role === 'oqsoqol' ? 'elderly' : PERS_MANNER[p.pers] || 'calm');
  if (text && /^(Rahmat|Ana!)/.test(text)) manner = 'grateful';
  const v = voiceOf0(p, emo, kind); v.voice = p.female ? 'f1' : 'm1'; v.role = 'emotional'; v.manner = manner; return v;
}
function voiceOf0(p, emo, kind) {
  let pitch = p.female ? 1.28 + (p.id % 3) * 0.06 : 0.86 + (p.id % 4) * 0.05, rate = PRATE[p.pers] || 1;
  if (emo === 'angry') rate += 0.08; if (emo === 'sad' || emo === 'cry') { rate -= 0.08; pitch -= 0.04; } if (emo === 'scared') { rate += 0.05; pitch += 0.05; }
  if (kind === 'last') { rate = 0.8; pitch -= 0.05; }
  return { pitch, rate: rate * (SPD === 'tez' ? 1.15 : SPD === 'sekin' ? 0.92 : 1) };
}
let QSET = 'yuqori'; try { QSET = localStorage.getItem('mafia3d_q') || 'yuqori'; } catch (e) { }
const scene = createScene($('#c'), $('#labels'), QSET);
$('#qual').value = QSET;
const logEl = $('#log');
let subT = null;
const avatarDot = p => p.human && PROF.avatar ? `<span class="dot" style="background:url(${PROF.avatar}) center/cover"></span>` : `<span class="dot" style="background:${p.col}">${esc(p.name[0])}</span>`;
let subN = 0;
function subtitle(name, col, text, cls, meta, hold) {
  const el = $('#sub'); el.className = 'show ' + (cls || ''); const my = ++subN;
  el.innerHTML = `<b style="--c:${col}">${esc(name)}${meta ? `<span class="to ${meta.def ? 'def' : ''}">${esc(meta.txt)}</span>` : ''}</b><p>${esc(text)}</p>`;
  clearTimeout(subT); subT = setTimeout(() => el.classList.remove('show'), hold ? 60000 : Math.max(2600, text.length * 70) * spd());
  return my;
}
// the voice for subtitle n has ended: keep it a moment longer, then hide (unless a newer line replaced it)
function subDone(n) { if (n !== subN) return; clearTimeout(subT); subT = setTimeout(() => { if (n === subN) $('#sub').classList.remove('show'); }, 900); }
function addChat(m) {
  const el = document.createElement('div'); el.className = 'msg ' + m.kind + (m.big ? ' big' : '') + (m.cls ? ' ' + m.cls : '');
  if (m.kind === 'bot' || m.kind === 'me' || m.kind === 'last') {
    const p = P(m.from);
    el.innerHTML = `${avatarDot(p)}<div><b>${esc(p.name)}${m.kind === 'last' ? ' · soʻnggi soʻz' : ''}</b><p>${esc(m.text)}</p></div>`;
    const emo = m.emo || 'neutral';
    let ms;
    let voiced = false;
    if (!noSpeak && !fast && speech.wants(m.kind)) { voiced = true; m._sid = speech.say(m.text, voiceOf(p, emo, m.kind, false, m.text), () => { m._done = true; subDone(m._sub); m._cb && m._cb(); }); ms = m.text.length * 75; }
    else ms = sound.speak(p.voice * (m.kind === 'last' ? 0.85 : 1), m.text, m.kind === 'last' ? 'sad' : emo, PRATE[p.pers] || 1);
    if (m.kind !== 'last') { scene.talk(p.id, Math.min(ms, 3400), !m.quick || true); scene.emote(p.id, emo, Math.max(2600, ms + 800)); }
    else scene.closeUp(p.id, 3500);
    scene.bubble(p.id, m.text, Math.max(2600, m.text.length * 60) * spd());
    const meta = m.to != null && P(m.to) ? { txt: `${m.act || 'gapiryapti'} → ${m.to === 0 ? 'Siz' : P(m.to).name}`, def: /himoya|qoʻllab|ishon/.test(m.act || '') } : null;
    if (m.to != null) scene.flagTarget(m.to, Math.max(3000, m.text.length * 70) * spd());
    m._sub = subtitle(p.name + (m.kind === 'last' ? ' — soʻnggi soʻz' : ''), p.col, m.text, m.kind, meta, voiced && !m._done);
    if (G && G.phase === 'defense' && m.from === G.nominee) { const tp = $('#trial p'); if (tp) tp.textContent = '«' + m.text + '»'; }
  } else if (m.kind === 'host') {
    el.innerHTML = `<span class="dot host">B</span><div><b>Boshlovchi</b><p>${esc(m.text)}</p></div>`;
    let ms;
    let voiced = false;
    if (!noSpeak && !fast && speech.wants('host')) { voiced = true; m._sid = speech.say(m.text, voiceOf(null, null, 'host', m.story), () => { m._done = true; subDone(m._sub); m._cb && m._cb(); }); ms = m.text.length * 80; }
    else ms = sound.speak(92, m.text, 'neutral', 0.9);
    scene.talk(-1, Math.min(ms, 6000), true);
    m._sub = subtitle('Boshlovchi', '#e0213f', m.text, 'host', null, voiced && !m._done);
  } else if (m.kind === 'vote') el.innerHTML = m.html;
  else el.innerHTML = `<p>${esc(m.text)}</p>`;
  logEl.appendChild(el); logEl.scrollTop = logEl.scrollHeight;
  if (m.kind === 'priv' || m.big) flashLog();
}
function flashLog() { $('#chatBtn').classList.add('ping'); setTimeout(() => $('#chatBtn').classList.remove('ping'), 1200); }
const sys = (text, big) => addChat({ kind: 'sys', text, big });
function evt(html, cls) { const e = $('#events'); const d = document.createElement('div'); d.className = cls || ''; d.innerHTML = html; e.prepend(d); while (e.children.length > 5) e.lastChild.remove(); }
function renderRoster() {
  const r = $('#roster'); if (!G || r.classList.contains('hide')) return;
  const sorted = G.players.slice().sort((a, b) => (b.alive - a.alive) || a.id - b.id);
  r.innerHTML = `<h4>Oʻyinchilar <button data-a="roster">Yopish</button></h4>` + sorted.map(p => {
    const v = visibleRole(p); const mk = G.marks[p.id]; const c = G.claims[p.id];
    const st = p.alive ? 'tirik' : p.deathKind === 'exec' ? `qatl, ${p.deadDay || ''}-kun` : `tunda oʻldi, ${p.deadDay || ''}-kecha`;
    const info = p.hidden && !p.alive ? 'roli nomaʼlum' : v ? ROLES[v].n : mk ? mk : c ? '«' + ROLES[c].n + '» deydi' : '';
    const pers = { kinoyali: 'kinoyali', jahldor: 'jahldor', quvnoq: 'quvnoq', baqiroq: 'baqiroq', sokin: 'sokin', jizzaki: 'jizzaki', arazchi: 'arazchi' }[p.pers];
    return `<div class="rs ${p.alive ? '' : p.deathKind === 'exec' ? 'e' : 'd'}"><i style="background:${p.human && PROF.avatar ? `url(${PROF.avatar}) center/cover` : p.col}"></i><div><b>${esc(p.name)}${p.human ? ' (siz)' : ''}</b><br><em>${esc(info)}${!p.human && pers ? (info ? ' · ' : '') + 'xarakteri: ' + pers : ''}</em></div><span class="st ${p.alive ? 'al' : ''}">${st}</span></div>`;
  }).join('');
}
let annT = null;
function announce(title, sub, color, ms = 2600) {
  const a = $('#announce');
  a.innerHTML = `<div class="ann" style="--c:${color || '#e0213f'}"><h2>${esc(title)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}</div>`;
  a.classList.remove('show'); void a.offsetWidth; a.classList.add('show');
  clearTimeout(annT); annT = setTimeout(() => a.classList.remove('show'), fast ? 700 : ms);
}

/* queue */
let Q = [], qT = null, fast = false;
const SPEEDS = { sekin: [1.6, 'Sekin'], orta: [1.15, 'Oʻrta'], tez: [0.7, 'Tez'] };
let SPD = 'orta'; try { SPD = localStorage.getItem('mafia3d_spd') || 'orta'; } catch (e) { }
const spd = () => (SPEEDS[SPD] || SPEEDS.orta)[0];
function enq(...items) { Q.push(...items); if (!qT) qT = setTimeout(pump, fast ? 40 : 500); }
function step(m) { if (m.fn) { m.fn(); return 0; } if (m.lazy) { m.text = lastWords(P(m.from), false); m.emo = 'sad'; const p = P(m.from); const t = alive().find(q => q.id !== p.id && !p.human && p.k.known[q.id] === 'mafia'); if (t && ['komissar', 'folbin', 'serjant', 'detektiv', 'tergovchi', 'kinolog', 'psixolog'].includes(p.role)) m.fx = () => { for (const b of bots()) if (team(b) !== 'mafia') b.k.known[t.id] = 'mafia'; G.heat[t.id] = (G.heat[t.id] || 0) + 3; }; } if (m.from != null && m.kind !== 'last' && (!P(m.from).alive || (m.kind === 'bot' && G.silenced === m.from))) return -1; addChat(m); if (m.fx) m.fx(); return 1; }
function pump() {
  qT = null; if (!G) return;
  if (!Q.length) { fast = false; onIdle(); return; }
  qT = -1; // busy: lines added while this one runs must not start a second, parallel queue
  const m = Q.shift(); const r = step(m);
  prefetchNext();
  if (m._sid && !fast) {
    const go = () => { if (m._gone) return; m._gone = true; clearTimeout(qT); m._cb = null; qT = setTimeout(pump, 380 * spd()); };
    if (m._done) qT = setTimeout(pump, 380 * spd()); else { m._cb = go; qT = setTimeout(go, Math.min(45000, (m.text || '').length * 220 + 9000)); }
    return;
  }
  const len = (m.text || '').length;
  const d = r === -1 ? 0 : m.wait != null ? m.wait * spd() : m.kind === 'vote' ? 300 * spd() : m.kind === 'sys' ? 1500 * spd() : m.fn ? 60 : (m.short ? 2200 : Math.max(3200, Math.min(7500, 2200 + len * 65))) * spd();
  qT = setTimeout(pump, fast ? 30 : d);
}
// voice settings for a queued line, exactly as addChat will use them
function voiceFor(m) {
  if (m.kind === 'host') return speech.wants('host') ? voiceOf(null, null, 'host', m.story) : null;
  if ((m.kind === 'bot' || m.kind === 'last') && m.from != null && !m.lazy && m.text) { const p = P(m.from); if (!p || !speech.wants(m.kind)) return null; return voiceOf(p, m.emo || 'neutral', m.kind, false, m.text); }
  return null;
}
function prefetchNext() {
  if (fast || noSpeak) return; let n = 0;
  for (const q of Q) { if (n >= 2) break; if (!q.text || q.fn) continue; const v = voiceFor(q); if (v && !q._pre) { q._pre = true; speech.prefetch(q.text, v); } n++; }
}
// run fn once nobody is speaking and the queue is empty
function whenQuiet(fn, t0 = Date.now()) { if (!G) return; if ((!Q.length && !qT) || Date.now() - t0 > 30000) { fn(); return; } setTimeout(() => whenQuiet(fn, t0), 250); }
function flush() { clearTimeout(qT); qT = null; noSpeak = true; speech.stop(); while (Q.length) step(Q.shift()); noSpeak = false; fast = false; }
function onIdle() { refresh(); if (G && G.auto && G.phase === 'day') setTimeout(goVote, 900); }
const say = (p, text, fx, emo, to, act) => enq({ kind: 'bot', from: p.id, text, fx, emo, to, act });
const hostSay = (text, fx, mode) => enq({ kind: 'host', text, fx, short: mode === 'short' });

/* ================= EFFECTS ON BOT MINDS ================= */
function accuseFx(s, t, w) {
  G.heat[t] = (G.heat[t] || 0) + 1; (G.todayAcc[t] ??= new Set()).add(s.id);
  if (isBad(P(t))) G.accuser[s.id] = (G.accuser[s.id] || 0) + 1;
  for (const b of bots()) { if (b.id === s.id || b.id === t) continue; b.k.sus[t] = (b.k.sus[t] || 0) + w * tr(b, s.id); }
  const tb = P(t); if (!tb.human && tb.alive) { tb.k.sus[s.id] = (tb.k.sus[s.id] || 0) + 0.12; scene.emote(t, rnd(['shocked', 'angry', 'scared']), 2500); }
}
function defendFx(s, t, w) {
  G.heat[t] = Math.max(0, (G.heat[t] || 0) - 0.5);
  for (const b of bots()) { if (b.id === s.id || b.id === t) continue; b.k.sus[t] = (b.k.sus[t] || 0) - w * tr(b, s.id); }
}
function claimFx(s, role, t, isM) {
  const prev = alive().filter(p => p.id !== s.id && G.claims[p.id] === role).map(p => p.id);
  G.claims[s.id] = role;
  const deadReal = G.players.find(p => !p.alive && p.role === role && role !== 'tinch' && role !== 'mafia');
  for (const b of bots()) {
    if (b.id === s.id) continue;
    if (team(b) !== 'mafia' && (deadReal || (b.role === role && role !== 'tinch'))) { b.k.known[s.id] = 'mafia'; continue; }
    if (prev.length) { b.k.sus[s.id] = (b.k.sus[s.id] || 0) + 0.25; for (const q of prev) b.k.sus[q] = (b.k.sus[q] || 0) + 0.25; }
    else b.k.sus[s.id] = (b.k.sus[s.id] || 0) - 0.2 * tr(b, s.id);
    if (t != null && t !== b.id) b.k.sus[t] = (b.k.sus[t] || 0) + (isM ? 0.45 : -0.35) * tr(b, s.id);
  }
  if (t != null && isM) { G.heat[t] = (G.heat[t] || 0) + 2; (G.todayAcc[t] ??= new Set()).add(s.id); }
  tags();
  return deadReal;
}
function mayorReveal(p) {
  G.mayorRev = true;
  for (const b of bots()) if (b.id !== p.id) b.k.known[p.id] = 'town';
  sys(`Shahar ${p.name}ning hujjatlarini tekshirdi: u haqiqatan ham Mer. Endi uning ovozi ikki hisoblanadi.`);
  sound.bell(); tags();
}
function onReveal(p) {
  if (isBad(p) && G.pardoned.has(p.id)) G.grudges.push({ type: 'blame', v: p });
  if (p.hidden) { tags(); return; }
  for (const b of G.players) if (!b.human && b.id !== p.id) b.k.known[p.id] = isBad(p) ? 'mafia' : 'town';
  if (p.role !== 'tinch' && p.role !== 'mafia') {
    for (const q of alive()) if (q.id !== p.id && G.claims[q.id] === p.role) {
      for (const b of bots()) if (team(b) !== 'mafia' && b.id !== q.id) b.k.known[q.id] = 'mafia';
      sys(`${q.name} ham oʻzini ${ROLES[p.role].n} deb atagan edi — demak u yolgʻonchi!`); scene.emote(q.id, 'scared', 4000);
    }
  }
  const c = G.claims[p.id];
  if (c && c !== p.role) { for (const q of alive()) if (G.claims[q.id] === c) for (const b of bots()) if (b.id !== q.id) b.k.sus[q.id] = (b.k.sus[q.id] || 0) - 0.4; }
  tags();
}

/* ================= TAGS / VISIBILITY ================= */
function visibleRole(p) {
  const m = me();
  if (p.hidden && !p.alive && G.phase !== 'end' && !p.human) return null;
  if (p.human || !p.alive || p.revived || G.phase === 'end') return p.role;
  if (team(m) === 'mafia' && team(p) === 'mafia') return p.role;
  if ((m.role === 'serjant' && p.role === 'komissar') || (m.role === 'komissar' && p.role === 'serjant')) return p.role;
  if (m.role === 'egizak' && p.role === 'egizak') return p.role;
  if (p.role === 'mer' && G.mayorRev) return p.role;
  return null;
}
function tags() {
  if (!G) return;
  renderRoster();
  for (const p of G.players) {
    const v = visibleRole(p);
    if (v) { scene.setTag(p.id, ROLES[v].n, team(p) === 'mafia' || SOLO.includes(v) ? 'm' : ''); continue; }
    const mk = G.marks[p.id];
    if (mk) { scene.setTag(p.id, mk, mk === 'Tinch' ? 't' : 'm'); continue; }
    if (p.hidden && !p.alive) { scene.setTag(p.id, 'Roli nomaʼlum', 'c'); continue; }
    const c = G.claims[p.id];
    scene.setTag(p.id, c ? '«' + ROLES[c].n + '»' : '', 'c');
  }
}

/* ================= NEW GAME ================= */
let custom = null; // role list from editor
function currentRoles() { return custom ? custom.slice() : distribute(+$('#n').value); }
function newGame() {
  sound.init();
  const roles = shuffle(currentRoles()), N = roles.length;
  const my = $('#myrole').value, myName = ((PROF.name || '').trim() || 'Siz').slice(0, 14);
  if (my !== 'random') {
    let i = roles.indexOf(my);
    if (i < 0) {
      if (ROLES[my].t === 'mafia') i = roles.indexOf('mafia');
      if (i < 0) i = roles.indexOf('tinch');
      if (i < 0) i = roles.findIndex(r => ROLES[r].t === 'town' && r !== 'komissar');
      if (i < 0) i = 0;
      roles[i] = my;
    }
    [roles[0], roles[i]] = [roles[i], roles[0]];
  }
  const pool = shuffle([...MALE.map(n => [n, false]), ...FEMALE.map(n => [n, true])]).filter(([n]) => n !== myName);
  G = {
    day: 0, phase: 'intro', claims: {}, heat: {}, accuser: {}, todayAcc: {}, marks: {}, mayorRev: false, lastHeal: null, lastCurse: null, sniperUsed: false, reviveUsed: false,
    used: new Set(), believers: {}, pardoned: new Set(), grudges: [], jesterWon: false, sel: {}, dsel: null, vsel: null, auto: false, silenced: null, silencedNext: null, lastDead: [], nominee: null, hunterQ: [],
    players: roles.map((r, i) => {
      const [name, female] = i ? pool[i - 1] : [myName, false];
      return { id: i, name, female, human: i === 0, role: r, alive: true, col: COLORS[i % COLORS.length], pers: rnd(PERS), voice: female ? 230 + Math.random() * 70 : 120 + Math.random() * 60, k: { sus: {}, trust: {}, known: {}, checked: {}, donChecked: {}, told: {}, lead: null, leadText: '', seen: {} } };
    }),
  };
  for (const b of G.players) {
    for (const o of G.players) if (o.id !== b.id) { b.k.sus[o.id] = 0.1 + Math.random() * 0.2; b.k.trust[o.id] = 0.5; }
    if (team(b) === 'mafia') for (const o of G.players) if (o.id !== b.id && team(o) === 'mafia') b.k.known[o.id] = 'ally';
  }
  const kom = G.players.find(p => p.role === 'komissar'), ser = G.players.find(p => p.role === 'serjant');
  if (kom && ser) { kom.k.known[ser.id] = 'town'; ser.k.known[kom.id] = 'town'; }
  const tw = G.players.filter(p => p.role === 'egizak'); if (tw.length === 2) { tw[0].k.known[tw[1].id] = 'town'; tw[1].k.known[tw[0].id] = 'town'; }
  for (const q of G.players.filter(p => p.role === 'qoshni')) { const nb = rnd(G.players.filter(p => p.id !== q.id && team(p) === 'town')); if (nb) { q.k.known[nb.id] = 'town'; q.neighbor = nb.id; } }
  for (const q of G.players.filter(p => p.role === 'qasoskor')) { const tg = rnd(G.players.filter(p => p.id !== q.id && team(p) === 'town')); if (tg) q.exeTarget = tg.id; }
  G.alertUses = {}; G.vestUses = {}; G.doused = new Set(); G.poison = []; G.cleanUsed = false; G.heraldUsed = false; G.judgeUsed = false; G.angel = null; G.vampBat = false; G.lastHeal2 = null; G.exeWon = false;
  Q = []; clearTimeout(qT); qT = null; fast = false;
  logEl.innerHTML = '';
  scene.build(G.players, true); scene.setPreview(false); scene.setNight(false); scene.spotlight(null);
  $('#startScr').classList.add('hide'); $('#hud').classList.remove('hide');
  sound.day();
  sys(`Oʻyin boshlandi: ${N} oʻyinchi stol atrofida.`, true);
  const c = {}; for (const r of roles) c[r] = (c[r] || 0) + 1;
  sys('Rollar: ' + ORDER.filter(r => c[r]).map(r => ROLES[r].n + (c[r] > 1 ? ' ×' + c[r] : '')).join(', ') + '.');
  if (me().neighbor != null) G.marks[me().neighbor] = 'Tinch';
  if (me().exeTarget != null) G.marks[me().exeTarget] = 'Nishon';
  tags(); refresh();
  setTimeout(() => { const R = ROLES[me().role]; announce('Siz — ' + R.n, TEAMN[R.t], TEAMC[R.t], 3200); sound.whoosh(); }, 300);
}

/* ================= NIGHT ================= */
function mySlots() {
  const m = me(), r = m.role, o = alive().filter(p => p.id !== 0);
  const nonM = o.filter(p => team(p) !== 'mafia');
  switch (r) {
    case 'komissar': return [{ k: 'target', label: 'Kimni tekshirasiz?', c: o }];
    case 'serjant': return komAlive() ? [] : [{ k: 'target', label: 'Komissar halok boʻlgan. Endi siz tekshirasiz — kimni?', c: o }];
    case 'shifokor': return [{ k: 'target', label: 'Kimni davolaysiz?' + (G.lastHeal != null ? ` (${nm(G.lastHeal)}ni bugun davolay olmaysiz)` : ''), c: alive().filter(p => p.id !== G.lastHeal) }];
    case 'detektiv': return [{ k: 'target', label: 'Kimni kuzatasiz?', c: o }];
    case 'daydi': return [{ k: 'target', label: 'Kimning uyi yonida tunaysiz?', c: o }];
    case 'qoriqchi': return [{ k: 'target', label: 'Kimni qoʻriqlaysiz?', c: o }];
    case 'mashuqa': return [{ k: 'target', label: 'Kimning yoniga borasiz?', c: o }];
    case 'snayper': return G.sniperUsed ? [] : [{ k: 'target', label: 'Bir martalik oʻq. Otasizmi? (tanlamasangiz — otmaysiz)', c: o, opt: true }];
    case 'jurnalist': return [{ k: 'target', label: 'Birinchi oʻyinchi', c: o }, { k: 'target2', label: 'Ikkinchi oʻyinchi', c: o }];
    case 'folbin': return [{ k: 'target', label: 'Kristall kimni koʻrsatsin?', c: o }];
    case 'sehrgar': { const dead = G.players.filter(p => !p.alive); return G.reviveUsed || !dead.length ? [] : [{ k: 'target', label: 'Kimni tiriltirasiz? (bir martalik, ixtiyoriy)', c: dead, opt: true }]; }
    case 'don': return [{ k: 'kill', label: 'Qurbon — yakuniy qaror sizda:', c: nonM }, { k: 'target', label: 'Kim Komissar ekanini tekshirasiz? (ixtiyoriy)', c: nonM, opt: true }];
    case 'mafia': return [{ k: 'kill', label: 'Qurbon uchun ovozingiz:', c: nonM }];
    case 'advokat': return [{ k: 'target', label: 'Qaysi sherigingizni himoyalaysiz?', c: alive().filter(p => team(p) === 'mafia') }, { k: 'kill', label: 'Qurbon uchun ovozingiz:', c: nonM }];
    case 'jodugar': return [{ k: 'target', label: 'Kimni afsunlaysiz? (ertaga gapira olmaydi)', c: nonM.filter(p => p.id !== G.lastCurse), opt: true }, { k: 'kill', label: 'Qurbon uchun ovozingiz:', c: nonM }];
    case 'manyak': return [{ k: 'target', label: 'Bu kecha kimni oʻldirasiz?', c: o }];
    case 'bori': return G.day % 2 === 0 ? [{ k: 'target', label: 'Toʻlin oy! Kimni ovlaysiz?', c: o }] : [];
    case 'hamshira': return [{ k: 'target', label: 'Kimni davolaysiz?', c: alive().filter(p => p.id !== G.lastHeal2) }];
    case 'ruhoniy': return [{ k: 'target', label: 'Kimni duo qilasiz?', c: alive() }];
    case 'politsiya': return [{ k: 'target', label: 'Kimni hibsga olasiz?', c: o }];
    case 'faxriy': { const u = G.alertUses[0] || 0; return u >= 2 ? [] : [{ k: 'target', label: `Hushyor tunaysizmi? (${2 - u} marta qoldi) — oʻzingizni tanlang`, c: [m], opt: true }]; }
    case 'tergovchi': return [{ k: 'target', label: 'Kimni tekshirasiz: u hujum qildimi?', c: o }];
    case 'jarchi': return G.heraldUsed ? [] : [{ k: 'target', label: 'Kimning jamoasini ertalab eʼlon qilasiz? (bir martalik, ixtiyoriy)', c: o, opt: true }];
    case 'farishta': return [{ k: 'target', label: 'Kimni qanotingiz ostiga olasiz? (ertaga qatl qilinmaydi)', c: alive() }];
    case 'kinolog': return [{ k: 'target', label: 'Itingiz kimning uyini qoʻriqlasin?', c: o }];
    case 'merosxor': return m.heir != null ? [] : [{ k: 'target', label: 'Kimning merosxoʻri boʻlasiz?', c: o }];
    case 'psixolog': return [{ k: 'target', label: 'Kimning gaplarini tahlil qilasiz?', c: o }];
    case 'killer': return [{ k: 'kill', label: 'Qurbon uchun ovozingiz (Qoʻriqchi sizni toʻxtata olmaydi):', c: nonM }];
    case 'josus': return [{ k: 'target', label: 'Kimning rolini oʻrganasiz?', c: nonM }, { k: 'kill', label: 'Qurbon uchun ovozingiz:', c: nonM }];
    case 'firibgar': return [{ k: 'target', label: 'Kimga tuhmat qilasiz?', c: nonM, opt: true }, { k: 'kill', label: 'Qurbon uchun ovozingiz:', c: nonM }];
    case 'zaharchi': return [{ k: 'target', label: 'Kimni zaharlaysiz? (ertasi kecha oʻladi)', c: nonM, opt: true }, { k: 'kill', label: 'Qurbon uchun ovozingiz:', c: nonM }];
    case 'tozalovchi': return [...(G.cleanUsed ? [] : [{ k: 'target', label: 'Bu kecha qurbon rolini yashirasizmi? Oʻzingizni tanlang (bir martalik)', c: [m], opt: true }]), { k: 'kill', label: 'Qurbon uchun ovozingiz:', c: nonM }];
    case 'vampir': return [{ k: 'target', label: 'Kimning qonini soʻrasiz?', c: o }];
    case 'piroman': { const d = [...G.doused].filter(id => P(id).alive); return [{ k: 'target', label: `Kimga benzin sepasiz? Oʻzingizni tanlasangiz — hamma ${d.length} ta uy yonadi`, c: [m, ...o.filter(p => !G.doused.has(p.id))] }]; }
    case 'ogri': return [{ k: 'target', label: 'Kimning uyiga kirasiz?', c: o }];
    case 'omon': { const u = G.vestUses[0] || 0; return u >= 2 ? [] : [{ k: 'target', label: `Zirh kiyasizmi? (${2 - u} marta qoldi) — oʻzingizni tanlang`, c: [m], opt: true }]; }
  }
  return [];
}
function mkFor(b) {
  const nonM = alive().filter(p => p.id !== b.id && team(p) !== 'mafia');
  return pickBy(nonM, p => (G.claims[p.id] ? 1 : 0) + (G.mayorRev && p.role === 'mer' ? 1.2 : 0) + (G.accuser[p.id] || 0) * 0.4 + (b.k.foundKom === p.id ? 3 : 0) + (p.human ? 0.15 : 0) + Math.random() * 0.5)?.id;
}
function botAct(b) {
  const o = alive().filter(p => p.id !== b.id), r = b.role;
  const imp = p => (G.claims[p.id] ? 1 : 0) + (G.mayorRev && p.role === 'mer' ? 1.2 : 0) + (G.accuser[p.id] || 0) * 0.4;
  const kill = () => G.mPlan != null && Math.random() < 0.85 ? G.mPlan : mkFor(b);
  switch (r) {
    case 'serjant': if (komAlive()) return null;
    // fallthrough
    case 'komissar': case 'folbin': { const c = o.filter(p => !b.k.checked[p.id] && !b.k.known[p.id]); return { type: r === 'folbin' ? 'seer' : 'check', target: (pickBy(c, p => score(b, p)) || rnd(o))?.id }; }
    case 'shifokor': return { type: 'heal', target: pickBy(alive().filter(p => p.id !== G.lastHeal), p => imp(p) + (p.id === b.id ? 0.5 : 0) - (b.k.known[p.id] === 'mafia' ? 5 : 0))?.id };
    case 'qoriqchi': return { type: 'guard', target: pickBy(o, p => imp(p) - (b.k.known[p.id] === 'mafia' ? 5 : 0))?.id };
    case 'mashuqa': return { type: 'block', target: pickBy(o, p => score(b, p))?.id };
    case 'detektiv': return { type: 'track', target: pickBy(o.filter(p => b.k.known[p.id] !== 'town'), p => score(b, p))?.id };
    case 'daydi': return { type: 'watch', target: pickBy(o, p => imp(p) + Math.random())?.id };
    case 'snayper': { if (G.sniperUsed) return null; const t = pickBy(o, p => score(b, p)); return t && score(b, t) >= 0.9 ? { type: 'shoot', target: t.id } : null; }
    case 'jurnalist': { const a = pickBy(o, p => score(b, p)); const c = o.filter(p => p !== a); const z = c.find(p => b.k.known[p.id] === 'town') || rnd(c); return a && z ? { type: 'compare', target: a.id, target2: z.id } : null; }
    case 'sehrgar': { if (G.reviveUsed || G.day < 2) return null; const pr = ['komissar', 'shifokor', 'folbin', 'detektiv', 'qoriqchi', 'serjant']; const d = G.players.filter(p => !p.alive && team(p) === 'town' && pr.includes(p.role)); if (!d.length || Math.random() < 0.3) return null; d.sort((x, y) => pr.indexOf(x.role) - pr.indexOf(y.role)); return { type: 'revive', target: d[0].id }; }
    case 'don': return { type: 'don', kill: kill(), target: pickBy(alive().filter(p => p.id !== b.id && team(p) !== 'mafia' && !b.k.donChecked[p.id]), imp)?.id };
    case 'mafia': return { type: 'kill', kill: kill() };
    case 'advokat': return { type: 'lawyer', target: pickBy(alive().filter(p => team(p) === 'mafia'), p => G.heat[p.id] || 0)?.id, kill: kill() };
    case 'jodugar': return { type: 'curse', target: pickBy(o.filter(p => team(p) !== 'mafia' && p.id !== G.lastCurse), p => imp(p) * 1.3 + (G.heat[p.id] ? 0 : 0.2))?.id, kill: kill() };
    case 'manyak': return { type: 'mkill', target: pickBy(o, p => imp(p) + Math.random() * 0.5)?.id };
    case 'bori': return G.day % 2 === 0 ? { type: 'wkill', target: pickBy(o, p => imp(p) + Math.random() * 0.6)?.id } : null;
    case 'hamshira': return { type: 'heal2', target: pickBy(alive().filter(p => p.id !== G.lastHeal2 && p.id !== G.lastHeal), p => imp(p) + Math.random() * 0.4 - (b.k.known[p.id] === 'mafia' ? 5 : 0))?.id };
    case 'ruhoniy': return { type: 'bless', target: pickBy(alive(), p => imp(p) + (p.id === b.id ? 0.3 : 0) - (b.k.known[p.id] === 'mafia' ? 5 : 0))?.id };
    case 'politsiya': return { type: 'arrest', target: pickBy(o, p => score(b, p))?.id };
    case 'faxriy': { const u = G.alertUses[b.id] || 0; return u < 2 && Math.random() < ((G.heat[b.id] || 0) > 1 || G.claims[b.id] ? 0.6 : 0.18) ? { type: 'alert', target: b.id } : null; }
    case 'tergovchi': return { type: 'killcheck', target: pickBy(o.filter(p => !b.k.known[p.id]), p => score(b, p))?.id };
    case 'jarchi': { if (G.heraldUsed || G.day < 2) return null; const t = pickBy(o.filter(p => !b.k.known[p.id] || b.k.known[p.id] === 'mafia'), p => score(b, p)); return t && score(b, t) > 0.45 ? { type: 'herald', target: t.id } : null; }
    case 'farishta': return { type: 'angel', target: pickBy(alive().filter(p => b.k.known[p.id] !== 'mafia'), p => (G.heat[p.id] || 0) * 0.5 + imp(p))?.id };
    case 'kinolog': return { type: 'dog', target: pickBy(o, p => imp(p) + Math.random())?.id };
    case 'merosxor': return b.heir == null ? { type: 'heir', target: pickBy(o, p => imp(p) + Math.random())?.id } : null;
    case 'psixolog': { const c = o.filter(p => G.claims[p.id] && !b.k.known[p.id]); return { type: 'psych', target: (pickBy(c, p => 1) || pickBy(o, p => score(b, p)))?.id }; }
    case 'killer': return { type: 'kill', kill: kill() };
    case 'josus': return { type: 'mseer', target: pickBy(alive().filter(p => team(p) !== 'mafia' && !b.k.donChecked[p.id]), imp)?.id, kill: kill() };
    case 'firibgar': return { type: 'frame', target: pickBy(o.filter(p => team(p) !== 'mafia'), p => imp(p) + (G.heat[p.id] || 0) * 0.3)?.id, kill: kill() };
    case 'zaharchi': return { type: 'poison', target: Math.random() < 0.6 ? mkFor(b) : null, kill: kill() };
    case 'tozalovchi': return { type: 'clean', target: !G.cleanUsed && G.day >= 2 && Math.random() < 0.4 ? b.id : null, kill: kill() };
    case 'vampir': return { type: 'vkill', target: pickBy(o, p => imp(p) + Math.random() * 0.6)?.id };
    case 'piroman': { const d = [...G.doused].filter(id => P(id).alive); if (d.length >= 3 || (d.length >= 2 && G.day >= 4)) return { type: 'pyro', target: b.id }; const t = pickBy(o.filter(p => !G.doused.has(p.id)), p => Math.random() + imp(p) * 0.3); return t ? { type: 'pyro', target: t.id } : null; }
    case 'ogri': return { type: 'steal', target: rnd(o)?.id };
    case 'omon': { const u = G.vestUses[b.id] || 0; return u < 2 && Math.random() < 0.35 ? { type: 'vest', target: b.id } : null; }
  }
  return null;
}
function startNight() {
  if (!G || (G.phase !== 'intro' && G.phase !== 'after')) return;
  G.day++; G.phase = 'night'; G.sel = {}; G.todayAcc = {};
  if (G.silenced != null) scene.setSilenced(G.silenced, false); G.silenced = null;
  for (const k in G.heat) G.heat[k] *= 0.4;
  scene.setNight(true); scene.spotlight(null); scene.focus(null); sound.night(); sound.whoosh();
  const full = G.day % 2 === 0;
  const mb = bots().filter(p => team(p) === 'mafia'); const don = mb.find(p => p.role === 'don');
  G.mPlan = mb.length ? mkFor(don || mb[0]) : null;
  G.botA = {}; for (const b of bots()) { const a = botAct(b); if (a) G.botA[b.id] = a; }
  if (me().alive && team(me()) === 'mafia') {
    const mates = mb.filter(p => p.alive);
    if (mates.length) {
      const lead = don || mates[0];
      const t = G.mPlan != null ? nm(G.mPlan) : null;
      setTimeout(() => { if (!G || G.phase !== 'night') return;
        addChat({ kind: 'priv', text: me().role === 'don' ? `🤫 ${lead.name}: Don, buyruq bering. Men ${t || 'kimnidir'}ni taklif qilaman.` : `🤫 ${lead.name}${lead.role === 'don' ? ' (Don)' : ''}: ${t ? `Bugun ${t}ni olamiz. Kunduzi meni qoʻllab tur, men seni himoya qilaman.` : 'Bugun jim turamiz.'}` });
      }, 1500);
    }
  }
  sys(`Kecha ${G.day}.${full ? ' Bu tun — toʻlin oy.' : ''}`, true);
  hostSay(L('host_night') + (full ? ' Bu tun — toʻlin oy…' : ''));
  announce(`Kecha ${G.day}`, full ? 'Toʻlin oy chiqdi…' : 'Shahar uxlaydi. Mafia uygʻonadi.', '#6f8fb8');
  if (full && G.players.some(p => p.role === 'bori' && p.alive)) setTimeout(() => sound.howl(), 1200);
  refresh();
  if (!me().alive) setTimeout(endNight, G.auto ? 900 : 2200);
}
function myAction() {
  const r = me().role, ty = TYPE[r]; if (!ty) return null; const s = G.sel;
  if (ty === 'don') return { type: 'don', kill: s.kill, target: s.target };
  if (ty === 'kill') return { type: 'kill', kill: s.kill };
  if (MAFIA_EXTRA[ty]) return { type: ty, target: s.target, kill: s.kill };
  if (s.target == null) return null;
  return { type: ty, target: s.target, target2: s.target2 };
}
function endNight() {
  if (!G || G.phase !== 'night') return;
  const A = { ...G.botA };
  if (me().alive) { const a = myAction(); if (a) A[0] = a; }
  G.phase = 'dawn'; refresh();
  const res = resolveNight(A);
  morning(res);
}
function resolveNight(A) {
  const res = [], visits = [], blocked = new Set(), lawyered = new Set(), healed = new Set(), blessed = new Set(), framed = new Set(), vested = new Set(), alerted = new Set();
  const story = { ev: [], acted: new Set(), blocked: 0 };
  const pm = (to, text) => res.push({ to, text });
  const isAlive = id => P(id).alive;
  for (const id in A) { const a = A[id], i = +id; if (!isAlive(i)) delete A[id]; }
  // 1. blockers (Maʼshuqa, Politsiyachi, Oʻgʻri)
  for (const id in A) { const a = A[id]; if (['block', 'arrest', 'steal'].includes(a.type) && a.target != null) { blocked.add(a.target); visits.push({ from: +id, to: a.target }); story.acted.add(P(+id).role); } }
  const act = id => !blocked.has(+id) || ['block', 'arrest', 'steal'].includes(A[id]?.type) && false;
  G.silencedNext = null; G.angel = null;
  for (const id in A) {
    const a = A[id], i = +id;
    if (['block', 'arrest', 'steal'].includes(a.type)) continue;
    if (!act(i)) { pm(i, 'Kechasi kimdir eshigingizni qulflab qoʻydi — bu kecha hech narsa qila olmadingiz.'); story.blocked++; continue; }
    story.acted.add(P(i).role);
    if (a.target != null && !['don', 'kill', 'revive', 'alert', 'vest', 'clean', 'heir'].includes(a.type) && !(a.type === 'pyro' && a.target === i)) visits.push({ from: i, to: a.target });
    if (a.target2 != null) visits.push({ from: i, to: a.target2 });
    if (a.type === 'lawyer' && a.target != null) lawyered.add(a.target);
    if (a.type === 'bless' && a.target != null) blessed.add(a.target);
    if (a.type === 'alert') { G.alertUses[i] = (G.alertUses[i] || 0) + 1; alerted.add(i); }
    if (a.type === 'vest') { G.vestUses[i] = (G.vestUses[i] || 0) + 1; vested.add(i); }
    if (a.type === 'angel' && a.target != null) G.angel = a.target;
    if (a.type === 'heir' && a.target != null) { P(i).heir = a.target; pm(i, `Siz ${nm(a.target)}ning merosxoʻri boʻldingiz.`); }
  }
  for (const id in A) { const a = A[id], i = +id; if (!act(i) || a.target == null) continue;
    if (a.type === 'heal') { healed.add(a.target); G.lastHeal = a.target; }
    if (a.type === 'heal2') { healed.add(a.target); G.lastHeal2 = a.target; }
    if (a.type === 'frame' && !blessed.has(a.target)) framed.add(a.target);
    if (a.type === 'curse' && !blessed.has(a.target)) { G.silencedNext = a.target; G.lastCurse = a.target; }
    if (a.type === 'poison' && !blessed.has(a.target)) G.poison.push({ t: a.target, night: G.day, by: i });
    if (a.type === 'pyro' && a.target !== i) G.doused.add(a.target);
  }
  // 2. mafia decision
  const mteam = alive().filter(p => team(p) === 'mafia');
  const don = mteam.find(p => p.role === 'don');
  let mk = null, ex = null;
  if (don && act(don.id) && A[don.id]?.kill != null) { mk = A[don.id].kill; ex = don.id; }
  else {
    const tal = {}; for (const p of mteam) { if (!act(p.id)) continue; const v = A[p.id]?.kill; if (v != null) tal[v] = (tal[v] || 0) + 1; }
    let best = -1; for (const k in tal) if (tal[k] > best) { best = tal[k]; mk = +k; }
    if (mk != null) ex = mteam.find(p => act(p.id) && A[p.id]?.kill === mk)?.id;
  }
  if (ex != null) visits.push({ from: ex, to: mk });
  const killerActive = mteam.some(p => p.role === 'killer' && act(p.id));
  const kills = [];
  if (mk != null) kills.push({ t: mk, by: 'mafia', from: ex });
  for (const id in A) {
    const a = A[id], i = +id; if (!act(i) || a.target == null) continue;
    if (a.type === 'mkill') kills.push({ t: a.target, by: 'manyak', from: i });
    if (a.type === 'wkill' && G.day % 2 === 0) kills.push({ t: a.target, by: 'bori', from: i });
    if (a.type === 'vkill' && !blessed.has(a.target)) kills.push({ t: a.target, by: 'vampir', from: i });
    if (a.type === 'shoot') { kills.push({ t: a.target, by: 'snayper', from: i }); G.sniperUsed = true; }
    if (a.type === 'pyro' && a.target === i) { for (const d of G.doused) if (isAlive(d) && d !== i) kills.push({ t: d, by: 'fire', from: i }); G.doused = new Set(); pm(i, 'Siz gugurt chaqdingiz… benzin sepilgan uylar yonmoqda!'); }
  }
  // poison from the previous night
  const keep = [];
  for (const z of G.poison) { if (z.night < G.day && isAlive(z.t)) { if (!healed.has(z.t)) kills.push({ t: z.t, by: 'poison', from: z.by }); else pm(z.t, 'Tanangizda zahar bor edi, lekin shifokor sizni saqlab qoldi!'); } else if (z.night === G.day) keep.push(z); }
  G.poison = keep;
  // veteran on alert: every visitor dies
  for (const v of visits) if (alerted.has(v.to) && v.from !== v.to && isAlive(v.from)) kills.push({ t: v.from, by: 'alert', from: v.to });
  const dead = new Map(), savedSet = new Set(), attackers = {}; let saved = 0;
  for (const k of kills) {
    (attackers[k.t] ??= new Set()).add(k.from);
    const t = k.t, tp = P(t); if (dead.has(t) || !tp.alive) continue;
    if (tp.role === 'bori' && k.by !== 'alert') { story.ev.push({ k: 'immune' }); continue; }
    if (alerted.has(t) && k.by !== 'poison') continue;
    if (vested.has(t)) { pm(t, 'Zirhingiz sizni oʻlimdan saqlab qoldi!'); story.ev.push({ k: 'vest' }); continue; }
    if (tp.role === 'vampir' && !G.vampBat && k.by !== 'alert') { G.vampBat = true; pm(t, 'Sizga hujum qilishdi, lekin siz koʻrshapalakka aylanib qochdingiz!'); story.ev.push({ k: 'bat' }); continue; }
    if (k.by !== 'alert' && k.by !== 'poison' && k.by !== 'fire') {
      const q = G.players.find(p => p.role === 'qoriqchi' && p.alive && A[p.id]?.type === 'guard' && act(p.id) && A[p.id].target === t && p.id !== t);
      if (q && !(k.by === 'mafia' && killerActive)) { if (healed.has(q.id)) { saved++; savedSet.add(q.id); story.ev.push({ k: 'guarded' }); } else { dead.set(q.id, k.by); story.ev.push({ k: 'guard', v: q.id }); } pm(q.id, `Siz ${nm(t)}ni qoʻriqladingiz va hujumni oʻzingizga oldingiz.`); continue; }
    }
    if (healed.has(t) && k.by !== 'alert') { saved++; savedSet.add(t); story.ev.push({ k: 'healed' }); continue; }
    if (tp.role === 'oqsoqol' && !tp.armorUsed && k.by !== 'alert') { tp.armorUsed = true; story.ev.push({ k: 'armor' }); pm(t, 'Sizga hujum qilishdi, lekin tajribangiz sizni qutqardi. Keyingi safar omad boʻlmasligi mumkin.'); saved++; continue; }
    dead.set(t, k.by);
  }
  // 3. information
  const ser = G.players.find(p => p.role === 'serjant' && p.alive);
  const seenAs = t => (lawyered.has(t.id) ? 'tinch' : framed.has(t.id) ? 'mafia' : t.role);
  const lead = (b, ids, text) => { if (b.human) return; for (const x of ids) b.k.sus[x] = Math.max(b.k.sus[x] || 0, 0.9); b.k.lead = ids; b.k.leadText = text; };
  for (const id in A) {
    const a = A[id], i = +id, actor = P(i); if (!act(i)) continue;
    if (a.type === 'arrest' || a.type === 'steal') { const t = P(a.target); const had = !!A[t.id] && A[t.id].type !== 'vest' && A[t.id].type !== 'alert';
      if (a.type === 'arrest') pm(i, `${t.name} hibsda tunadi. U ${had ? 'kechasi nimadir qilmoqchi edi!' : 'hech qayerga chiqmoqchi emas edi.'}`);
      else { pm(i, `Siz ${t.name}ning uyiga kirdingiz va bildingiz: u — ${ROLES[t.role].n}.`); if (!actor.human) actor.k.known[t.id] = isBad(t) ? 'mafia' : 'town'; }
      if (t.alive) pm(t.id, a.type === 'arrest' ? 'Sizni kechaga hibsga olishdi!' : 'Kechasi kimdir uyingizga kirib, rejangizni buzdi!'); }
    if (a.type === 'check' && a.target != null) {
      const t = P(a.target), sr = seenAs(t), wolf = t.role === 'bori', isM = ROLES[sr].t === 'mafia' || wolf;
      pm(i, `Tekshiruv natijasi: ${t.name} — ${wolf ? 'u odam emas, BOʻRI!' : isM ? 'MAFIA!' : 'mafia emas.'}`);
      if (actor.human) G.marks[t.id] = wolf ? 'Boʻri' : isM ? 'Mafia' : 'Tinch'; else { actor.k.known[t.id] = isM ? 'mafia' : 'town'; actor.k.checked[t.id] = 1; }
      if (actor.role === 'komissar' && ser) { pm(ser.id, `Komissar ${t.name}ni tekshirdi: ${isM ? 'MAFIA!' : 'mafia emas.'}`); if (ser.human) G.marks[t.id] = isM ? 'Mafia' : 'Tinch'; else ser.k.known[t.id] = isM ? 'mafia' : 'town'; }
    }
    if (a.type === 'seer' && a.target != null) {
      const t = P(a.target), sr = seenAs(t);
      pm(i, `Kristall koʻrsatdi: ${t.name} — ${ROLES[sr].n}.`);
      if (actor.human) G.marks[t.id] = ROLES[sr].n; else { actor.k.known[t.id] = (ROLES[sr].t === 'mafia' || SOLO.includes(sr)) ? 'mafia' : 'town'; actor.k.checked[t.id] = 1; actor.k.seen[t.id] = sr; }
    }
    if ((a.type === 'don' || a.type === 'mseer') && a.target != null) {
      const t = P(a.target), k = t.role === 'komissar';
      const txt = a.type === 'don' ? (k ? 'u KOMISSAR!' : 'Komissar emas.') : `u — ${ROLES[t.role].n}.`;
      for (const m of mteam) { if (m.human) pm(m.id, `${m.id === i ? 'Siz' : ROLES[actor.role].n} ${t.name}ni tekshirdi${m.id === i ? 'ngiz' : ''}: ${txt}`); else { m.k.donChecked[t.id] = 1; if (k) m.k.foundKom = t.id; } }
      if (team(me()) === 'mafia') { if (a.type === 'mseer') G.marks[t.id] = ROLES[t.role].n; else if (k) G.marks[t.id] = 'Komissar'; }
    }
    if (a.type === 'track' && a.target != null) {
      const t = a.target, went = [...new Set(visits.filter(v => v.from === t).map(v => v.to))];
      pm(i, went.length ? `${nm(t)} kechasi ${went.map(nm).join(', ')}ning uyiga bordi.` : `${nm(t)} kechasi uydan chiqmadi.`);
      const vic = went.find(x => dead.has(x)); if (vic != null) lead(actor, [t], `Men Detektivman! Kecha ${nm(t)} aynan ${nm(vic)}ning uyiga borgan — u qotil!`);
    }
    if (a.type === 'watch' && a.target != null) {
      const t = a.target, who = [...new Set(visits.filter(v => v.to === t && v.from !== i).map(v => v.from))];
      pm(i, who.length ? `${nm(t)}ning uyiga kechasi ${who.map(nm).join(', ')} keldi.` : `${nm(t)}ning uyiga hech kim kelmadi.`);
      if (!actor.human && dead.has(t) && who.length) { const l = who.filter(x => actor.k.known[x] !== 'town'); if (l.length) lead(actor, l, `Men Daydiman! Kecha ${nm(t)}ning uyi yonida tunadim — u yerga ${l.map(nm).join(' va ')} kelgan edi!`); }
    }
    if (a.type === 'dog' && a.target != null) {
      const t = a.target, who = [...(attackers[t] || [])].filter(x => x != null && x !== i && P(x).role !== 'snayper');
      pm(i, who.length ? `Itingiz hidladi: ${nm(t)}ga ${who.map(nm).join(', ')} hujum qildi!` : `Itingiz tinch yotdi: ${nm(t)}ga hech kim hujum qilmadi.`);
      if (who.length) lead(actor, who, `Men Kinologman! Itim kecha ${nm(t)}ning uyida ${who.map(nm).join(' va ')}ni hidlab topdi!`);
    }
    if (a.type === 'killcheck' && a.target != null) {
      const t = a.target, did = Object.values(attackers).some(set => set.has(t)) && !['snayper', 'faxriy'].includes(P(t).role);
      pm(i, `${nm(t)} bu kecha ${did ? 'kimgadir HUJUM QILDI!' : 'hech kimga hujum qilmadi.'}`);
      if (did) lead(actor, [t], `Men Tergovchiman! ${nm(t)} kecha qotillik qilgan — dalillarim bor!`); else if (!actor.human && !actor.k.known[t]) actor.k.sus[t] = (actor.k.sus[t] || 0) - 0.2;
    }
    if (a.type === 'psych' && a.target != null) {
      const t = P(a.target), c = G.claims[t.id];
      if (!c) pm(i, `${t.name} hali hech qanday rol aytmagan.`);
      else { const truth = c === t.role; pm(i, `${t.name} oʻzini ${ROLES[c].n} deb atagan — bu ${truth ? 'ROST' : 'YOLGʻON'}!`); if (actor.human) G.marks[t.id] = truth ? ROLES[c].n : 'Yolgʻonchi';
        else if (truth) actor.k.known[t.id] = ROLES[c].t === 'town' ? 'town' : 'mafia'; else lead(actor, [t.id], `Men Psixologman! ${t.name} oʻzini ${ROLES[c].n} deb yolgʻon gapiryapti!`); }
    }
    if (a.type === 'herald' && a.target != null && !G.heraldUsed) { G.heraldUsed = true; G.herald = a.target; }
    if (a.type === 'clean' && a.target != null && !G.cleanUsed && mk != null && dead.get(mk) === 'mafia') { G.cleanUsed = true; P(mk).hidden = true; for (const m of mteam) if (m.human) pm(m.id, `Tozalovchi ${nm(mk)}ning rolini yashirdi: u — ${ROLES[P(mk).role].n} edi.`); }
    if (a.type === 'heal' && actor.human && a.target != null) pm(i, savedSet.has(a.target) ? `Siz ${nm(a.target)}ni davoladingiz — va uni oʻlimdan qutqardingiz!` : `Siz ${nm(a.target)}ni davoladingiz.`);
    if (a.type === 'heal2' && actor.human && a.target != null) pm(i, savedSet.has(a.target) ? `Siz ${nm(a.target)}ni davoladingiz — va uni qutqardingiz!` : `Siz ${nm(a.target)}ni davoladingiz.`);
    if (a.type === 'shoot' && actor.human) pm(i, `Siz ${nm(a.target)}ga qarata oʻq uzdingiz.`);
    if (a.type === 'curse' && actor.human && a.target != null) pm(i, blessed.has(a.target) ? `${nm(a.target)} duo bilan himoyalangan ekan — afsun ishlamadi.` : `Siz ${nm(a.target)}ni afsunladingiz.`);
    if (a.type === 'poison' && actor.human && a.target != null) pm(i, blessed.has(a.target) ? `${nm(a.target)} duo bilan himoyalangan ekan — zahar ishlamadi.` : `Siz ${nm(a.target)}ni zaharladingiz. U ertasi kechasi oʻladi.`);
    if (a.type === 'frame' && actor.human && a.target != null) pm(i, `Siz ${nm(a.target)}ga tuhmat qildingiz.`);
    if (a.type === 'bless' && actor.human && a.target != null) pm(i, `Siz ${nm(a.target)}ni duo qildingiz.`);
    if (a.type === 'angel' && actor.human && a.target != null) pm(i, `${nm(a.target)} ertaga qanotingiz ostida boʻladi.`);
    if (a.type === 'alert' && actor.human) pm(i, 'Siz qurolingizni tayyorlab, butun tun hushyor oʻtirdingiz.');
    if (a.type === 'vest' && actor.human) pm(i, 'Siz zirh kiyib tunadingiz.');
    if (a.type === 'pyro' && actor.human && a.target !== i) pm(i, `Siz ${nm(a.target)}ning uyiga benzin sepdingiz.`);
    if (['wkill', 'vkill', 'mkill'].includes(a.type) && actor.human) pm(i, `Siz ${nm(a.target)}ga tashlandingiz.`);
  }
  for (const p of alive().filter(p => p.role === 'aygoqchi' && act(p.id))) { pm(p.id, mk != null ? `Mafia bu kecha ${nm(mk)}ni nishonga oldi.` : 'Mafia bu kecha hech kimni tanlamadi.'); if (!p.human && ex != null) { p.k.sus[ex] = (p.k.sus[ex] || 0) + 0.2; } }
  let revived = null;
  for (const id in A) { const a = A[id]; if (a.type === 'revive' && act(+id) && a.target != null && !G.reviveUsed && !P(a.target).alive && !dead.has(+id)) { revived = a.target; G.reviveUsed = true; } }
  if (G.silencedNext != null && dead.has(G.silencedNext)) G.silencedNext = null;
  return { dead: [...dead.entries()], saved, res, revived, story };
}

/* ================= MORNING ================= */
const ACT = { komissar: 'Komissar kimnidir tekshirdi', serjant: 'Serjant Komissarning ishini davom ettirdi', shifokor: 'Shifokor sumkasini olib bemor qidirdi', hamshira: 'Hamshira dori-darmon olib chiqdi', mashuqa: 'Maʼshuqa kimnidir mehmonga chaqirdi', detektiv: 'Detektiv kimningdir izidan tushdi', daydi: 'Daydi bir uyning devori ostida tunadi', qoriqchi: 'Qoʻriqchi kimnidir qoʻriqladi', folbin: 'Folbin sehrli kristaliga tikildi', jurnalist: 'Jurnalist yangi maqola uchun maʼlumot yigʻdi', politsiya: 'Politsiyachi kimnidir hibsga oldi', ruhoniy: 'Ruhoniy duo oʻqidi', kinolog: 'Kinolog itini qoʻyib yubordi', tergovchi: 'Tergovchi dalil qidirdi', psixolog: 'Psixolog kimningdir gaplarini tahlil qildi', jarchi: 'Jarchi muhim xabar tayyorladi', farishta: 'Farishta kimnidir qanoti ostiga oldi', sehrgar: 'Sehrgar qadimiy kitobini ochdi', josus: 'Josus kimnidir poyladi', firibgar: 'Firibgar tuhmat tayyorladi', jodugar: 'Jodugar afsun oʻqidi', zaharchi: 'Zaharchi zahar tayyorladi', ogri: 'Oʻgʻri kimningdir uyiga kirdi', piroman: 'Piroman benzin idishini koʻtardi', omon: 'Kimdir zirh kiydi', faxriy: 'Faxriy qurolini tozaladi' };
function nightStory(st) {
  const lines = [];
  const acted = [...st.acted].filter(r => ACT[r]); const pick = shuffle(acted).slice(0, 3);
  if (pick.length) lines.push(L('st_intro') + ' ' + pick.map(r => ACT[r]).join('. ') + '.');
  if (st.blocked) lines.push(L('st_block'));
  for (const e of shuffle(st.ev.filter(e => e.k !== 'guard'))) lines.push(L('st_' + e.k));
  return lines.slice(0, 4);
}
const STORY_KEY = { mafia: 'st_mafia', manyak: 'st_manyak', bori: 'st_bori', vampir: 'st_vampir', fire: 'st_fire', poison: 'st_poison', alert: 'st_alert', snayper: 'st_snayper' };
function vib(ms) { try { if (window.__vib !== false && navigator.vibrate) navigator.vibrate(ms); } catch (e) { } }
function killPlayer(p, kind) {
  p.deadDay = G.day;
  p.alive = false; if (!p.deathKind) p.deathKind = kind === 'exec' ? 'exec' : 'night'; scene.kill(p.id, kind); vib(kind === 'exec' ? [80, 60, 160] : [200]);
  if (kind === 'exec') sound.gavel(); else if (kind === 'bori') { sound.howl(); } else sound.shot();
  setTimeout(() => sound.gasp(), 350);
  for (const b of bots()) scene.emote(b.id, rnd(['shocked', 'sad', 'scared', 'shocked']), 3000);
}
function morning(r) {
  G.lastDead = r.dead.map(d => d[0]);
  const steps = [];
  steps.push({ fn: () => { G.phase = 'morning'; scene.setNight(false); sound.day(); sound.bell(); sys(`Tong otdi. Kun ${G.day}.`, true); refresh(); }, wait: 900 });
  steps.push({ kind: 'host', text: L('host_morning') });
  for (const t of nightStory(r.story || { ev: [], acted: new Set() })) steps.push({ kind: 'host', text: t, story: true });
  if (!r.dead.length) steps.push({ fn: () => { announce('Hamma tirik!', 'Bu kecha hech kim oʻlmadi', '#2e9a63'); for (const b of bots()) scene.emote(b.id, 'happy', 2500); }, wait: 300 }, { kind: 'host', text: L('host_nodeath') + ((r.story?.ev || []).length ? '' : ' ' + L('st_quietnight')) });
  for (const [id, by] of r.dead) {
    const p0 = P(id);
    const guardDeath = (r.story?.ev || []).some(e => e.k === 'guard' && e.v === id);
    steps.push({ kind: 'host', story: true, text: guardDeath ? L('st_guard', { v: p0.name }) : L(STORY_KEY[by] || 'host_death', { v: p0.name }) });
    steps.push({ fn: () => { const p = P(id); p.deathKind = 'night'; killPlayer(p, by); const R = ROLES[p.role]; const how = { bori: 'boʻri tomonidan tilka-pora qilindi', fire: 'uyi bilan birga yonib ketdi', poison: 'zahardan vafot etdi', vampir: 'qonsiz holda topildi', alert: 'Faxriyning uyiga kirib, otib tashlandi' }[by] || 'oʻldirildi';
      const roleTxt = p.hidden ? 'Uning roli nomaʼlum — kimdir izlarni tozalab ketgan' : `U — ${R.n} edi`;
      announce(`${p.name} ${by === 'fire' ? 'yonib ketdi' : 'oʻldirildi'}`, roleTxt, p.hidden ? '#888' : '#ff2a3d'); addChat({ kind: 'sys', text: `${p.name} tunda ${how}. ${roleTxt}.`, cls: 'red' }); evt(`Kecha ${G.day}: <b>${esc(p.name)}</b> ${by === 'fire' ? 'yonib ketdi' : 'oʻldirildi'}${p.hidden ? '' : ' · ' + R.n}`, 'red'); if (by === 'fire') scene.flash('#ff7a1a'); onReveal(p); }, wait: 2600 });
    steps.push({ kind: 'host', text: L('host_last', { v: p0.name }), short: true });
    steps.push({ kind: 'last', from: id, text: '', lazy: true });
  }
  if (r.saved) steps.push({ fn: () => sys('Kimdir bu kecha oʻlimdan qutulib qoldi.'), wait: 900 });
  if (r.revived != null) steps.push({ fn: () => { const p = P(r.revived); p.alive = true; p.revived = true; scene.revive(p.id); sound.magic(); announce(`${p.name} tirildi!`, 'Sehrgar oʻz sehrini ishlatdi', '#d39a2c'); sys(`Moʻjiza! Sehrgar ${p.name}ni tiriltirdi. U — ${ROLES[p.role].n}.`); evt(`<b>${esc(p.name)}</b> tiriltirildi`, 'vio'); for (const b of bots()) { scene.emote(b.id, 'shocked', 2500); b.k.known[p.id] = isBad(p) ? 'mafia' : 'town'; } scene.emote(p.id, 'happy', 4000); tags(); }, wait: 2800 });
  steps.push({ fn: () => { for (const x of r.res) if (x.to === 0) addChat({ kind: 'priv', text: x.text }); } , wait: 200 });
  steps.push({ fn: () => { if (G.herald != null) { const t = P(G.herald); G.herald = null; const bad = isBad(t); sys(`Jarchi butun shaharga eʼlon qildi: ${t.name} — ${bad ? 'YOVUZ kuchlar tarafida!' : team(t) === 'town' ? 'shahar tarafida.' : 'neytral.'}`, true); announce('Jarchi xabari', `${t.name} — ${bad ? 'yovuz!' : 'yovuz emas'}`, bad ? '#e0213f' : '#2e9a63'); sound.bell(); for (const b of bots()) if (b.id !== t.id) b.k.known[t.id] = bad ? 'mafia' : 'town'; if (bad) G.heat[t.id] = (G.heat[t.id] || 0) + 3; G.marks[t.id] = bad ? 'Yovuz' : 'Tinch'; tags(); } }, wait: 600 });
  steps.push({ fn: () => { if (G.silencedNext != null && P(G.silencedNext).alive) { G.silenced = G.silencedNext; scene.setSilenced(G.silenced, true); sys(`Jodugar ${nm(G.silenced)}ni afsunladi — u bugun soʻz ayta olmaydi va ovoz bera olmaydi.`); evt(`<b>${esc(nm(G.silenced))}</b> afsunlandi — bugun jim`, 'vio'); sound.magic(); } }, wait: 400 });
  steps.push({ fn: () => { G.hunterQ = G.lastDead.slice(); afterDeaths(() => { tags(); const w = checkWin(); if (w) { endGame(w); return; } G.phase = 'day'; G.dsel = null; if (!me().alive && G.lastDead.includes(0)) sys('Siz halok boʻldingiz. Endi oʻyinni tomosha qilasiz.'); genDay(); refresh(); }); } });
  enq(...steps);
}
// hunters take someone with them
function inherit(ids) {
  for (const id of ids) {
    const d = P(id);
    for (const h of G.players.filter(p => p.alive && p.role === 'merosxor' && p.heir === id)) {
      if (team(d) === 'town' && d.role !== 'tinch' && d.role !== 'merosxor') { h.role = d.role; h.heir = -1; if (h.human) { addChat({ kind: 'priv', text: `Siz ${d.name}ning merosini oldingiz: endi siz — ${ROLES[d.role].n}!` }); announce('Meros!', `Endi siz — ${ROLES[d.role].n}`, '#d39a2c'); } }
      else if (h.human) addChat({ kind: 'priv', text: `${d.name} vafot etdi, lekin undan sizga hech qanday kuch qolmadi.` });
    }
    for (const q of G.players.filter(p => p.alive && p.role === 'qasoskor' && p.exeTarget === id)) { q.role = 'telba'; if (q.human) { addChat({ kind: 'priv', text: `Nishoningiz ${d.name} kechasi oʻldi. Endi siz Telbasiz — qatl etilsangiz yutasiz!` }); refresh(); } }
  }
}
function afterDeaths(done) {
  const ids = G.hunterQ; G.hunterQ = [];
  inherit(ids.filter(id => !P(id).alive && !P(id).inherited)); ids.forEach(id => { P(id).inherited = true; });
  const h = ids.map(P).find(p => p.role === 'ovchi' && !p.alive && !p.hunted);
  if (!h) { done(); return; }
  h.hunted = true;
  const shoot = t => {
    if (t != null && P(t).alive) {
      const p = P(t); sys(`Ovchi ${h.name} soʻnggi oʻqini ${p.name}ga uzdi! ${p.name} — ${ROLES[p.role].n} edi.`, true);
      killPlayer(p, 'shot'); evt(`Ovchi <b>${esc(h.name)}</b> → <b>${esc(p.name)}</b>ni otdi · ${ROLES[p.role].n}`, 'red'); announce(`${p.name} otib tashlandi`, `Ovchining soʻnggi oʻqi · ${ROLES[p.role].n}`, TEAMC[team(p)]); onReveal(p); G.hunterQ = [t];
    } else sys(`Ovchi ${h.name} oʻq uzmadi.`);
    setTimeout(() => afterDeaths(done), fast ? 100 : 2400);
  };
  if (h.human) { G.phase = 'hunter'; G.hunterCb = shoot; G.vsel = null; startTimer(10, () => { if (G.phase === 'hunter') { G.phase = 'x'; shoot(G.vsel); } }); refresh(); return; }
  const t = pickBy(alive().filter(p => p.id !== h.id), p => score(h, p));
  setTimeout(() => shoot(t && score(h, t) > 0.35 ? t.id : null), fast ? 100 : 1200);
}

/* ================= DAY TALK ================= */
const L = (kind, vars = {}) => line(kind, vars, G.used);
function fakeClaim(p) {
  const opts = FAKE.filter(([r]) => !G.players.some(q => !q.alive && q.role === r));
  const f = rnd(opts); if (!f) { say(p, L('defend'), null, 'scared'); return; }
  say(p, f[1], () => { claimFx(p, f[0], null, false); counterClaim(f[0], p); }, 'angry');
}
function counterClaim(role, liar) {
  const real = bots().find(b => b.role === role && b.id !== liar.id && canSpeak(b));
  if (real && Math.random() < 0.85) enq({ kind: 'bot', from: real.id, emo: 'angry', text: `Yolgʻon! ${ROLES[role].n} — menman. ${liar.name} bizni aldayapti!`, fx: () => claimFx(real, role, liar.id, true) });
}
const investigator = b => b.role === 'komissar' || b.role === 'folbin' || (b.role === 'serjant' && !komAlive());
const persEmo = p => ANGRY.includes(p.pers) ? 'angry' : p.pers === 'quvnoq' ? 'happy' : p.pers === 'arazchi' ? 'sad' : p.pers === 'kinoyali' ? 'smug' : 'neutral';
// quarrel after an innocent was executed: insult -> retort -> someone calms
function quarrel(v, blamed) {
  const acc = blamed.filter(id => P(id).alive && canSpeak(P(id)));
  const angry = shuffle(bots().filter(b => canSpeak(b) && !acc.includes(b.id))).sort((a, b) => ANGRY.includes(b.pers) - ANGRY.includes(a.pers));
  if (!acc.length || !angry.length) return;
  hostSay(L('host_quarrel'), null, 'short');
  const n = Math.min(acc.length, 1 + (Math.random() < 0.6 ? 1 : 0));
  for (let i = 0; i < n; i++) {
    const t = P(acc[i]), s = angry[i % angry.length];
    say(s, L('insult', { t: t.name, v: v.name }), () => { for (const b of bots()) if (b.id !== t.id && b.id !== s.id) b.k.sus[t.id] = (b.k.sus[t.id] || 0) + 0.08; }, 'angry', t.id, 'gʻazablanyapti');
    if (!t.human) say(t, L('retort'), null, 'angry', s.id, 'javob qaytaryapti');
    if (Math.random() < 0.5) { const c = rnd(bots().filter(b => canSpeak(b) && b.id !== s.id && b.id !== t.id)); if (c) say(c, L('calm'), null, persEmo(c) === 'angry' ? 'angry' : 'neutral'); }
  }
}
// someone that was pardoned turned out to be bad: blame those who said they believed
function blameBelievers(v) {
  const bel = [...(G.believers[v.id] || [])].filter(id => P(id).alive && canSpeak(P(id)));
  if (!bel.length) return;
  const t = P(rnd(bel)); const s = rnd(bots().filter(b => canSpeak(b) && b.id !== t.id && !bel.includes(b.id)));
  if (!s) return;
  say(s, L('blame', { t: t.name, v: v.name }), () => { for (const b of bots()) if (b.id !== t.id) b.k.sus[t.id] = (b.k.sus[t.id] || 0) + 0.12; }, 'angry', t.id, 'kinoya qilyapti');
  if (!t.human) say(t, L('blameResp'), null, rnd(['sad', 'scared', 'angry']), s.id, 'oqlanyapti');
  else hostSay(`${t.name}, sizga savol: nega unga ishongandingiz?`);
}
function genDay() {
  const al = alive(), bs = shuffle(bots().filter(canSpeak)); if (!bs.length) return;
  hostSay(L('host_talk'));
  for (const g of G.grudges.splice(0)) { if (g.type === 'blame') blameBelievers(g.v); }
  const lastDead = G.lastDead.filter(id => !P(id).alive);
  if (lastDead.length) say(rnd(bs), L('mourn', { v: nm(rnd(lastDead)) }), null, rnd(['sad', 'cry', 'angry']));
  else say(rnd(bs), L('quiet'), null, 'happy');
  for (const b of bs) {
    if (investigator(b) && (!G.claims[b.id] || G.claims[b.id] === b.role || (b.role === 'serjant' && G.claims[b.id] === 'komissar'))) {
      const role = b.role === 'folbin' ? 'folbin' : 'komissar';
      const found = al.find(p => p.id !== b.id && b.k.known[p.id] === 'mafia' && !b.k.told[p.id]);
      if (found && Math.random() < 0.8) {
        b.k.told[found.id] = 1;
        const txt = role === 'folbin' ? `Men Folbinman! Kristallim koʻrsatdi: ${found.name} — ${ROLES[b.k.seen[found.id] || 'mafia'].n}! Unga ovoz bering!` : `Men Komissarman! ${found.name}ni tekshirdim — u MAFIA. Ovozni unga bering!`;
        hostSay(rnd([`${b.name} oʻrnidan turdi…`, `Diqqat! ${b.name} muhim gap aytmoqchi.`]));
        say(b, txt, () => claimFx(b, role, found.id, true), 'angry', found.id, 'fosh qilyapti');
        if (!found.human) { if (team(found) === 'mafia' && Math.random() < 0.5) say(found, `Yolgʻon! Haqiqiy ${ROLES[role].n} — menman. ${b.name}ning oʻzi mafia!`, () => claimFx(found, role, b.id, true), 'angry'); else say(found, L('defend'), null, 'scared'); }
      } else if (G.day >= 2 && Math.random() < 0.3) {
        const clear = al.find(p => p.id !== b.id && b.k.known[p.id] === 'town' && !b.k.told['c' + p.id]);
        if (clear) { b.k.told['c' + clear.id] = 1; say(b, `Men ${ROLES[role].n}man. ${clear.name} — tinch, unga tegmanglar.`, () => claimFx(b, role, clear.id, false)); }
      }
    }
    if (b.k.lead && Math.random() < 0.8) {
      const l = b.k.lead.filter(x => P(x).alive); b.k.lead = null;
      if (l.length) say(b, b.k.leadText, () => { G.claims[b.id] = b.role; for (const x of l) accuseFx(b, x, 0.35); tags(); }, 'angry', l[0], 'fosh qilyapti');
    }
  }
  const mer = bs.find(b => b.role === 'mer');
  if (mer && !G.mayorRev && ((G.heat[mer.id] || 0) > 1 || (G.day >= 2 && Math.random() < 0.3))) say(mer, 'Men Merman! Mana guvohnomam — endi ovozim ikki hisoblanadi.', () => mayorReveal(mer), 'happy');
  // turns
  const nT = Math.max(4, Math.min(7, 3 + Math.floor(al.length / 10)));
  const speakers = bs.slice(0, nT);
  for (const b of speakers) {
    if (Math.random() < 0.35) hostSay(L('host_floor', { t: b.name }), null, 'short');
    if (Math.random() < 0.15) { say(b, L(b.pers), null, persEmo(b)); continue; }
    if (b.role === 'qasoskor' && b.exeTarget != null && P(b.exeTarget).alive) { const t = P(b.exeTarget); say(b, L('accuse', { t: t.name }), () => accuseFx(b, t.id, 0.14), 'angry', t.id, 'ayblayapti'); continue; }
    if (b.role === 'telba') { say(b, L('jester'), () => { for (const o of bots()) if (o.id !== b.id) o.k.sus[b.id] = (o.k.sus[b.id] || 0) + 0.15; }, 'happy'); continue; }
    let t;
    if (team(b) === 'mafia') t = pickBy(al.filter(p => p.id !== b.id && team(p) !== 'mafia'), p => (G.heat[p.id] || 0) * 0.5 + (G.claims[p.id] ? 0.6 : 0) + (p.human ? 0.2 : 0));
    else { t = pickBy(al.filter(p => p.id !== b.id), p => score(b, p)); if (t && score(b, t) < 0.3) { say(b, L('neutral'), null, 'neutral'); continue; } }
    if (!t) continue;
    say(b, L('accuse', { t: t.name }), () => accuseFx(b, t.id, 0.12), 'angry', t.id, 'ayblayapti');
    // mafia plays as a team: a partner backs the accusation
    if (team(b) === 'mafia' && Math.random() < 0.5) { const mate = mateOf(b, t.id); if (mate) say(mate, L('agree', { t: t.name }), () => accuseFx(mate, t.id, 0.08), 'angry', t.id, 'ayblovni qoʻllayapti'); }
    // a mafia member under fire: a partner defends them and turns the blame back
    if (team(t) === 'mafia' && !t.human) { const mate = mateOf(t, b.id); if (mate && Math.random() < 0.65) { say(mate, rnd([`${t.name}ga tegmanglar, men uni yaxshi bilaman — u toza odam.`, `Yoʻq, ${t.name} emas. ${b.name}, nega aynan unga yopishib oldingiz?`, `${t.name}ni himoya qilaman. Shubhali odam — ${b.name}ning oʻzi!`]), () => { defendFx(mate, t.id, 0.08); accuseFx(mate, b.id, 0.05); }, 'angry', t.id, 'himoya qilyapti'); continue; } }
    // reply from the accused
    if (!t.human && canSpeak(t) && Math.random() < 0.6) {
      if (t.role === 'telba') say(t, L('jester'), null, 'happy');
      else if (team(t) === 'mafia' && !G.claims[t.id] && Math.random() < 0.25) fakeClaim(t);
      else if (t.pers === 'arazchi' && Math.random() < 0.6) say(t, L('sulk'), null, 'sad', b.id, 'arazlayapti');
      else if (t.pers === 'jizzaki' || t.pers === 'baqiroq') say(t, L('retort'), () => defendFx(t, t.id, 0.02), 'angry', b.id, 'jahl bilan javob beryapti');
      else say(t, L('defend'), () => defendFx(t, t.id, 0.03), rnd(['scared', 'angry', 'shocked']), b.id, 'javob beryapti');
    }
    // a third person joins
    if (Math.random() < 0.5) {
      const c = rnd(bots().filter(x => x.id !== b.id && x.id !== t.id && canSpeak(x)));
      if (c) { const sc = score(c, t);
        if (sc >= 0.4) say(c, L('agree', { t: t.name }), () => accuseFx(c, t.id, 0.06), 'angry', t.id, 'ayblovni qoʻllayapti');
        else if (sc < 0.15) { say(c, L('disagree', { t: t.name }), () => defendFx(c, t.id, 0.08), null, t.id, 'himoya qilyapti');
          if (ANGRY.includes(b.pers) || Math.random() < 0.3) { say(b, L('retort'), null, 'angry', c.id, 'tortishyapti'); if (Math.random() < 0.5) say(c, L('calm'), null, 'neutral'); } } }
    }
  }
  enq({ fn: () => {
    const hot = bots().filter(p => canSpeak(p) && (G.heat[p.id] || 0) >= 1.5).sort((a, b) => G.heat[b.id] - G.heat[a.id]).slice(0, 2);
    for (const p of hot) {
      if (p.role === 'telba') say(p, L('jester'), null, 'happy');
      else if (team(p) === 'mafia' && !G.claims[p.id] && Math.random() < 0.4) fakeClaim(p);
      else if (p.role === 'mer' && !G.mayorRev) say(p, 'Men Merman! Mana guvohnomam.', () => mayorReveal(p), 'shocked');
      else say(p, L('defend'), null, 'scared');
    }
    enq({ fn: () => hostSay(rnd(['Kim yana gapirmoqchi? Agar tayyor boʻlsangiz — ovoz berishga oʻtamiz.', 'Muhokama qizib ketdi. Tayyor boʻlsangiz, ovoz beramiz.', 'Vaqt tugayapti. Qaror qabul qilish kerak.'])) });
  } });
}

// another living mafia member who can speak (not the human, not excluded ids)
function mateOf(b, ...not) { return rnd(bots().filter(x => x.id !== b.id && !not.includes(x.id) && team(x) === 'mafia' && canSpeak(x))); }

/* ================= HUMAN TALK ================= */
function hSay(text, emo, to, act) { addChat({ kind: 'me', from: 0, text, emo, to, act }); }
function reactAccuse(t) {
  const p = P(t); if (p.human || !canSpeak(p)) return;
  if (p.role === 'telba') say(p, L('jester'), null, 'happy');
  else if (team(p) === 'mafia' && !G.claims[p.id] && Math.random() < 0.3) fakeClaim(p);
  else if (investigator(p) && (G.heat[t] || 0) >= 2) { const f = alive().find(q => p.k.known[q.id] === 'mafia'); const role = p.role === 'folbin' ? 'folbin' : 'komissar'; if (f) say(p, `Men ${ROLES[role].n}man! Meni emas, ${f.name}ni tekshiring — u MAFIA!`, () => claimFx(p, role, f.id, true), 'angry'); else say(p, `Men ${ROLES[role].n}man, meni qatl qilmang!`, () => claimFx(p, role, null, false), 'scared'); }
  else if (p.role === 'mer' && !G.mayorRev && (G.heat[t] || 0) >= 2) say(p, 'Men Merman! Mana guvohnomam.', () => mayorReveal(p), 'shocked');
  else say(p, L('defend'), null, rnd(['scared', 'angry']));
  const c = rnd(bots().filter(b => b.id !== t && canSpeak(b)));
  if (c && Math.random() < 0.7) { const s = score(c, p); if (s >= 0.45) say(c, L('agree', { t: p.name }), () => accuseFx(c, t, 0.06), 'angry', t, 'ayblovni qoʻllayapti'); else if (s < 0) say(c, L('disagree', { t: p.name }), () => defendFx(c, t, 0.1), null, t, 'himoya qilyapti'); }
}
function hAccuse(t, silent) { if (!silent) hSay(L('accuse', { t: nm(t) }), 'angry', t, 'ayblayapti'); accuseFx(me(), t, 0.15); reactAccuse(t); }
function hDefend(t, silent) { if (!silent) hSay(`${nm(t)} tinch odam, menga ishoning. Uni tinch qoʻyinglar.`); defendFx(me(), t, 0.12); const p = P(t); if (!p.human && canSpeak(p)) say(p, rnd(['Rahmat! Hech boʻlmasa bitta aqlli odam bor ekan.', 'Rahmat, doʻstim. Buni unutmayman.', 'Ana! Kimdir haqiqatni koʻryapti.']), null, 'happy'); }
function hClaim(t, isM) {
  hSay(isM ? `Men Komissarman! Kecha ${nm(t)}ni tekshirdim — u MAFIA!` : `Men Komissarman. ${nm(t)} — tinch, men tekshirganman.`, isM ? 'angry' : 'neutral');
  const deadReal = claimFx(me(), 'komissar', t, isM);
  if (deadReal) { const c = rnd(bots().filter(canSpeak)); if (c) say(c, `Komissar allaqachon halok boʻlgan-ku — ${deadReal.name} edi! ${me().name} yolgʻon gapiryapti!`, () => accuseFx(c, 0, 0.3), 'angry'); return; }
  if (me().role !== 'komissar') { const kom = bots().find(b => b.role === 'komissar' && canSpeak(b)); if (kom) { say(kom, `Yolgʻon! Komissar — menman. ${me().name} bizni chalgʻityapti!`, () => claimFx(kom, 'komissar', 0, true), 'angry'); return; } }
  const p = P(t);
  if (isM && !p.human) { if (team(p) === 'mafia' && canSpeak(p) && Math.random() < 0.45) say(p, `U Komissar emas! Haqiqiy Komissar — menman, ${me().name} esa mafia!`, () => claimFx(p, 'komissar', 0, true), 'angry'); else reactAccuse(t); }
}
function hTrueRole() { const r = me().role; hSay(`Men ${ROLES[r].n}man. Menga ishoninglar.`); claimFx(me(), r, null, false); if (r !== 'tinch') counterClaim(r, me()); }
function hText(txt) {
  hSay(txt);
  const norm = s => s.toLowerCase().replace(/[ʻʼ'‘’`]/g, '');
  const low = norm(txt);
  const hit = alive().filter(p => !p.human && low.includes(norm(p.name)));
  if (!hit.length) { const c = rnd(bots().filter(canSpeak)); if (c) say(c, rnd(['Kimni nazarda tutyapsiz? Ismini ayting.', 'Aniqroq gapiring, kimdan shubhalanyapsiz?', 'Fikringiz qiziq, lekin dalil kerak.', 'Hmm… davom eting.'])); return; }
  const neg = /(mafia|qotil|shubha|yolgon|don|manyak|ayb|oldir|ovoz ber|bori|jodu|ahmoq|sotqin)/.test(low), pos = /(tinch|ishon|toza|halol|begunoh)/.test(low);
  for (const p of hit) { if (neg) hAccuse(p.id, true); else if (pos) hDefend(p.id, true); else if (canSpeak(p)) say(p, rnd(['Ha, nima boʻldi? Menda gap yoʻq.', 'Mendan nima istaysiz?', 'Men shu yerdaman, savolingiz boʻlsa bering.'])); }
}

/* ================= VOTING ================= */
function goVote() {
  if (!G || G.phase !== 'day') return;
  flush(); G.phase = 'vote'; G.vsel = null;
  hostSay(L('host_vote'), null, 'short');
  if (!me().alive || G.silenced === 0) { runVote(null); return; }
  refresh();
}
const voters = () => alive().filter(p => G.silenced !== p.id);
function botVote(b) {
  const c = alive().filter(p => p.id !== b.id);
  if (team(b) === 'mafia') { if (G.mVote != null && P(G.mVote).alive && Math.random() < 0.9) return G.mVote; return pickBy(c.filter(p => team(p) !== 'mafia'), p => (G.heat[p.id] || 0) * 0.6 + (G.claims[p.id] === 'komissar' || G.claims[p.id] === 'folbin' ? 0.8 : 0))?.id; }
  if (SOLO.includes(b.role)) return pickBy(c, p => (G.heat[p.id] || 0) * 0.6)?.id;
  if (b.role === 'telba') return rnd(c)?.id;
  if (b.role === 'qasoskor' && b.exeTarget != null && P(b.exeTarget).alive) return b.exeTarget;
  return pickBy(c, p => score(b, p) + (G.heat[p.id] || 0) * 0.3)?.id;
}
const weight = p => G.mayorRev && p.role === 'mer' ? 2 : 1;
function drawBoard(groups, total, nw) {
  const vb = $('#vb'); vb.classList.remove('hide');
  const rows = Object.entries(groups).map(([id, arr]) => [+id, arr]).sort((a, b) => b[1].reduce((s, x) => s + x.w, 0) - a[1].reduce((s, x) => s + x.w, 0));
  vb.innerHTML = `<h4>Ovozlar <span>${total} ta</span></h4>` + rows.map(([id, arr]) => { const c = arr.reduce((s, x) => s + x.w, 0); return `<div class="vr"><b style="--c:${P(id).col}">${esc(nm(id))}</b><span class="vn">${c}</span><div class="vv">${arr.map(x => `<i class="${x.id === nw ? 'nw' : ''}">${esc(x.id === 0 ? 'Siz' : nm(x.id))}${x.w > 1 ? ' ×2' : ''}</i>`).join('')}</div></div>`; }).join('');
}
function runVote(my) {
  G.phase = 'voting'; refresh();
  // the mafia agree on one name and vote together (the Don decides)
  { const nonM = alive().filter(p => team(p) !== 'mafia'); const t = pickBy(nonM, p => (G.heat[p.id] || 0) * 0.6 + (G.claims[p.id] === 'komissar' || G.claims[p.id] === 'folbin' ? 0.8 : 0) + Math.random() * 0.3); G.mVote = t ? t.id : null; }
  const votes = []; for (const p of shuffle(voters())) { const v = p.human ? my : botVote(p); votes.push({ from: p.id, to: v ?? null }); }
  const groups = {}, tally = {}; let n = 0;
  drawBoard(groups, 0);
  for (const v of votes) {
    if (v.to == null) continue;
    enq({ fn: () => { const w = weight(P(v.from)); (groups[v.to] ??= []).push({ id: v.from, w }); tally[v.to] = (tally[v.to] || 0) + w; n++; drawBoard(groups, n, v.from); sound.click(); scene.emote(v.from, 'angry', 900); }, wait: 380 });
  }
  enq({ fn: () => finishNom(tally, votes, groups) });
}
function finishNom(tally, votes, groups) {
  G.lastVotes = votes;
  const arr = Object.entries(tally).map(([k, v]) => [+k, v]).sort((a, b) => b[1] - a[1]);
  const sum = arr.slice(0, 6).map(([id, c]) => `${nm(id)} — ${c} (${groups[id].map(x => x.id === 0 ? 'siz' : nm(x.id)).join(', ')})`).join('; ');
  addChat({ kind: 'sys', text: 'Ovozlar: ' + (sum || 'hech kim ovoz bermadi') + '.' });
  if (arr.length) hostSay(L('host_votesum') + ' ' + arr.slice(0, 3).map(([id, c]) => `${id === 0 ? 'Sizga' : nm(id) + 'ga'} ${c} ta ovoz${groups[id].length <= 4 ? ': ' + groups[id].map(x => x.id === 0 ? 'siz' : nm(x.id)).join(', ') : ''}`).join('. ') + '.');
  const mx = arr.length ? arr[0][1] : 0, top = arr.filter(a => a[1] === mx);
  if (!arr.length || top.length > 1) { hostSay(top.length > 1 ? `Ovozlar teng: ${top.map(t => nm(t[0])).join(' va ')}. Bugun hech kim sudga chiqmaydi.` : 'Hech kim ovoz bermadi.'); sound.sigh(); enq({ fn: () => { $('#vb').classList.add('hide'); afterDay(); } }); return; }
  const t = P(top[0][0]);
  hostSay(t.human ? `Eng koʻp ovozni siz oldingiz — ${mx} ta. Sizga 7 soniya beriladi. Oʻzingizni oqlang!` : `Eng koʻp ovozni ${t.name} oldi — ${mx} ta. ${t.name}, sizga 7 soniya beriladi. Oʻzingizni oqlang!`, null, 'short');
  enq({ fn: () => { $('#vb').classList.add('hide'); startDefense(t.id); } });
}
/* --- 7 second last word --- */
let timerI = null;
function startTimer(sec, done, sel) {
  clearInterval(timerI); const el = $(sel || '#timer'); let left = fast || (G && G.auto) ? Math.min(sec, 3) : sec;
  const total = left; el.classList.remove('hide');
  const draw = () => { el.querySelector('span').textContent = left; el.style.setProperty('--p', (left / total * 100) + '%'); };
  draw(); sound.heart();
  timerI = setInterval(() => { left--; if (left <= 0) { clearInterval(timerI); el.classList.add('hide'); done(); return; } draw(); sound.tick(); sound.heart(); }, 1000);
}
function stopTimer() { clearInterval(timerI); $('#timer').classList.add('hide'); }
function trialCard(p) { const t = $('#trial'); if (!p) { t.classList.add('hide'); scene.pin(null); return; } t.classList.remove('hide'); t.innerHTML = `<small>SUD · 7 SONIYA</small><h3>${p.human ? 'Oʻzingizni oqlang!' : esc(p.name) + ' oʻzini oqlamoqda'}</h3><div class="tn"><span>7</span></div><p>…</p>`; scene.pin(p.id, true); }
function beliefProb(b, n) {
  const k = b.k.known[n.id]; if (k === 'mafia') return 0.02; if (k === 'town' || k === 'ally') return 0.97;
  let p = 0.52 - score(b, n) * 0.5 - (G.heat[n.id] || 0) * 0.04 + (G.pleaPower || 0);
  if (b.pers === 'sokin') p += 0.06; if (ANGRY.includes(b.pers)) p -= 0.1; if (b.pers === 'quvnoq') p += 0.08; if (b.pers === 'kinoyali') p -= 0.05; if (b.pers === 'arazchi') p += (Math.random() - 0.5) * 0.2;
  return Math.max(0.05, Math.min(0.9, p));
}
function decideBeliefs(n) { G.belief = {}; for (const b of bots()) if (b.id !== n.id) G.belief[b.id] = Math.random() < beliefProb(b, n); }
function startDefense(id) {
  const p = P(id); G.nominee = id; G.phase = 'defense'; G.pleas = 0; G.pleaPower = 0; G.believers[id] = new Set();
  scene.spotlight(id); scene.closeUp(id, 7600); scene.emote(id, 'scared', 7000);
  trialCard(p);
  decideBeliefs(p);
  refresh();
  const T7 = (G.auto ? 3000 : 7000);
  if (!p.human) {
    for (const [txt, emo, fx] of defenseLines(p).slice(0, 2)) enq({ kind: 'bot', from: id, text: txt, emo, quick: true, fx: () => { if (G && G.phase === 'defense' && G.nominee === id) fx && fx(); } });
  }
  startTimer(7, () => whenQuiet(poll), '#trial .tn');
}
function defenseLines(p) {
  const L2 = [];
  const plea = (e) => [L('plea'), e || rnd(['cry', 'scared']), () => { G.pleaPower += 0.06; }];
  if (p.role === 'telba') { L2.push([L('jester'), 'happy']); L2.push(['Ha… balki men mafiadirman. Kim biladi?', 'smug', () => { G.pleaPower -= 0.15; }]); return L2; }
  const other = pickBy(alive().filter(q => q.id !== p.id && team(q) !== 'mafia'), q => (G.heat[q.id] || 0) + Math.random());
  if (team(p) === 'mafia') {
    L2.push(plea('cry'));
    const f = rnd(FAKE.filter(([r]) => !G.players.some(q => !q.alive && q.role === r)));
    if (f && Math.random() < 0.55) L2.push([f[1], 'angry', () => { claimFx(p, f[0], null, false); G.pleaPower += 0.1; counterClaim(f[0], p); }]);
    if (other) L2.push([`Haqiqiy mafia — ${other.name}! Unga qarang!`, 'angry', () => accuseFx(p, other.id, 0.1)]);
    return L2;
  }
  L2.push(plea());
  if (p.role !== 'tinch' && !NEUTRAL_OK.includes(team(p)) && !SOLO.includes(p.role)) {
    const found = alive().find(q => p.k.known[q.id] === 'mafia');
    L2.push([`Mayli, ochiq aytaman: men ${ROLES[p.role].n}man!${found ? ` Va ${found.name} — mafia!` : ''}`, 'angry', () => { claimFx(p, p.role, found ? found.id : null, !!found); G.pleaPower += 0.15; counterClaim(p.role, p); }]);
  } else L2.push([L('defend'), 'cry', () => { G.pleaPower += 0.05; }]);
  return L2;
}
function hPlea(kind, t) {
  if (G.phase !== 'defense' || G.nominee !== 0 || G.pleas >= 3) return; G.pleas++;
  const r = me().role;
  if (kind === 'plea') { hSay(L('plea'), 'cry'); G.pleaPower += 0.08; }
  if (kind === 'true') { hSay(`Ochiq aytaman: men ${ROLES[r].n}man!`, 'angry'); claimFx(me(), r, null, false); G.pleaPower += 0.12; if (r !== 'tinch') counterClaim(r, me()); }
  if (kind === 'kom') { hSay('Men Komissarman! Meni oʻldirsangiz, mafia yutadi!', 'angry'); claimFx(me(), 'komissar', null, false); G.pleaPower += 0.1; const kom = bots().find(b => b.role === 'komissar' && canSpeak(b)); if (kom && me().role !== 'komissar') { say(kom, 'Yolgʻon! Komissar — menman!', () => claimFx(kom, 'komissar', 0, true), 'angry'); G.pleaPower -= 0.25; } }
  if (kind === 'acc' && t != null) { hSay(`Haqiqiy mafia — ${nm(t)}! Uni ovozga qoʻying!`, 'angry'); accuseFx(me(), t, 0.15); G.pleaPower += 0.04; }
  decideBeliefs(me());
  refresh();
}
function botPoll(b, n) {
  if (b.id === n.id) return null;
  if (team(b) === 'mafia') return team(n) === 'mafia' ? Math.random() < 0.06 : Math.random() < 0.9;
  if (b.role === 'telba') return Math.random() < 0.5;
  if (b.role === 'qasoskor') return n.id === b.exeTarget || Math.random() < 0.5;
  if (SOLO.includes(b.role)) return Math.random() < 0.85;
  return !G.belief[b.id];
}
function poll() {
  if (!G || G.phase !== 'defense') return;
  flush(); G.phase = 'react'; trialCard(null); refresh();
  const nn = P(G.nominee);
  let pool = shuffle(bots().filter(b => b.id !== nn.id && canSpeak(b))).slice(0, 2);
  if (team(nn) === 'mafia') { const mate = mateOf(nn); if (mate && !pool.includes(mate) && Math.random() < 0.7) pool = [mate, ...pool].slice(0, 2); }
  for (const b of pool) {
    const bel = team(b) === 'mafia' ? (team(nn) === 'mafia' ? Math.random() < 0.9 : Math.random() < 0.3) : G.belief[b.id];
    if (bel) G.believers[nn.id].add(b.id);
    say(b, L(bel ? 'believe' : 'disbelieve'), null, bel ? 'sad' : 'angry', nn.id, bel ? 'ishonyapti' : 'ishonmayapti');
  }
  enq({ fn: poll2 });
}
function poll2() {
  if (!G || G.phase !== 'react') return;
  G.phase = 'poll'; G.pollMine = undefined; scene.spotlight(G.nominee);
  const n = P(G.nominee);
  const can = me().alive && G.silenced !== 0 && G.nominee !== 0;
  const el = $('#poll'); el.classList.remove('hide');
  el.innerHTML = `<div class="pq"><small>Yashirin ovoz berish</small><h3>${n.human ? 'Sizni rostdan ham qatl qilishsinmi?' : esc(n.name) + ' rostdan ham qatl etilsinmi?'}</h3>
    ${can ? `<div class="pb"><button class="yes" data-a="pyes">Ha, qatl</button><button class="no" data-a="pno">Yoʻq, kechirish</button></div><p class="pt">Kimligingizni hech kim bilmaydi</p>` : `<p class="pt">${G.nominee === 0 ? 'Shahar siz haqingizda qaror qilmoqda…' : 'Shahar ovoz bermoqda…'}</p>`}
    <div class="pr hide"><div><span>Ha</span><b id="py">0</b></div><div><span>Yoʻq</span><b id="pn">0</b></div></div></div>`;
  hostSay(n.human ? 'Shahar siz haqingizda ovoz bermoqda. Ovoz yashirin.' : `${n.name} rostdan ham qatl etilsinmi? Ovoz yashirin.`, null, 'short');
  refresh();
  if (can) startTimer(7, () => pollReveal()); else setTimeout(pollReveal, G.auto ? 600 : 2200);
}
function pollReveal() {
  if (!G || G.phase !== 'poll') return;
  stopTimer(); G.phase = 'pollres'; refresh();
  const n = P(G.nominee); let yes = 0, no = 0;
  for (const p of voters()) { if (p.id === n.id) continue; const v = p.human ? G.pollMine : botPoll(p, n); if (v == null) continue; if (v) yes += weight(p); else no += weight(p); }
  const el = $('#poll'); el.querySelector('.pb')?.remove(); el.querySelector('.pr').classList.remove('hide');
  const pt = el.querySelector('.pt'); if (pt) pt.textContent = 'Ovozlar sanalmoqda…';
  let y = 0, q = 0; const steps = Math.max(yes, no); let i = 0;
  const tick = setInterval(() => { i++; if (y < yes) y++; if (q < no) q++; $('#py').textContent = y; $('#pn').textContent = q; sound.tick(); if (i >= steps) { clearInterval(tick); setTimeout(() => verdict(n, yes, no), fast ? 100 : 900); } }, fast || G.auto ? 30 : Math.max(60, 1400 / Math.max(1, steps)));
  if (!steps) { clearInterval(tick); setTimeout(() => verdict(n, 0, 0), 600); }
}
function verdict(n, yes, no) {
  if (!G) return;
  $('#poll').classList.add('hide'); scene.spotlight(null);
  sys(`${n.name} taqdiri: qatl — ${yes}, kechirish — ${no}.`);
  let saveBy = null;
  if (yes > no && G.angel === n.id) saveBy = 'angel';
  const judge = alive().find(p => p.role === 'sudya');
  if (yes > no && !saveBy && judge && !G.judgeUsed && judge.id !== n.id) { const veto = judge.human ? G.judgeVeto : score(judge, n) <= -1; if (veto) { saveBy = 'judge'; G.judgeUsed = true; } }
  G.judgeVeto = false;
  if (saveBy) {
    if (saveBy === 'angel') { hostSay(`Osmondan nur tushdi! Farishta ${n.name}ni qanoti bilan qoplab, qatldan saqlab qoldi.`); announce(`${n.name} qutqarildi!`, 'Farishta qanotlari', '#f3e7b0'); sound.magic(); }
    else { hostSay(`Sudya ${judge.name} oʻrnidan turdi: «Hukm bekor qilinadi!» ${n.name} ozod.`); announce('Hukm bekor!', `Sudya ${judge.name} aralashdi`, '#d39a2c'); sound.gavel(); G.claims[judge.id] = 'sudya'; for (const b of bots()) if (b.id !== judge.id) b.k.known[judge.id] = 'town'; tags(); }
    G.pardoned.add(n.id);
    scene.emote(n.id, 'happy', 4000);
    enq({ fn: afterDay });
    return;
  }
  if (yes > no) {
    hostSay(rnd([`Shahar qaror qildi: ${n.name} qatl etiladi.`, `Hukm chiqarildi. ${n.name}, soʻnggi soʻzingiz?`, `Qatl! ${n.name}, sizga soʻnggi soʻz beriladi.`]), null, 'short');
    enq({ kind: 'last', from: n.id, text: lastWords(n, true), emo: isBad(n) ? 'smug' : 'cry' });
    enq({ fn: () => {
      killPlayer(n, 'exec'); n.deathKind = 'exec'; const R = ROLES[n.role];
      announce(`${n.name} qatl etildi`, `U — ${R.n} edi`, '#ffd23a', 3000);
      addChat({ kind: 'sys', text: `${n.name} ovoz bilan qatl etildi. U — ${R.n} edi.`, big: true, cls: 'yel' }); evt(`Kun ${G.day}: <b>${esc(n.name)}</b> qatl etildi · ${R.n}`, 'yel');
      onReveal(n);
      const acc = G.todayAcc[n.id] || new Set();
      for (const b of bots()) for (const s of acc) { if (s === b.id) continue; if (isBad(n)) b.k.trust[s] = (b.k.trust[s] ?? 0.5) + 0.2; else { b.k.trust[s] = Math.max(0.1, (b.k.trust[s] ?? 0.5) - 0.15); b.k.sus[s] = (b.k.sus[s] || 0) + 0.15; } }
      for (const b of bots()) for (const v of G.lastVotes || []) { if (v.from === b.id || v.from === n.id) continue; if (isBad(n)) b.k.sus[v.from] = (b.k.sus[v.from] || 0) + (v.to === n.id ? -0.1 : 0.22); else if (v.to === n.id) b.k.sus[v.from] = (b.k.sus[v.from] || 0) + 0.12; }
      for (const q of alive()) if (q.role === 'qasoskor' && q.exeTarget === n.id) { G.exeWon = true; sys(`${q.name} jilmaydi… U Qasoskor edi va nishoni qatl etildi!`); if (q.human) { setTimeout(() => endGame('exe'), 1500); return; } }
      if (n.role === 'telba') { G.jesterWon = true; hostSay('Telba aynan shuni xohlagan edi — u gʻalaba qozondi!'); scene.flash('#d39a2c'); if (n.human) { setTimeout(() => endGame('jester'), 1500); return; } }
      // reactions
      if (isBad(n)) { const c = rnd(bots().filter(canSpeak)); if (c) say(c, L('cheer'), null, 'happy'); for (const g of G.grudges.splice(0)) if (g.type === 'blame') blameBelievers(g.v); for (const b of bots()) scene.emote(b.id, team(b) === 'mafia' ? 'sad' : 'happy', 2500); }
      else if (team(n) === 'town') { const blamed = [...acc, ...((G.lastVotes || []).filter(v => v.to === n.id).map(v => v.from))].filter((x, i, a) => a.indexOf(x) === i && x !== n.id); quarrel(n, shuffle(blamed)); }
      enq({ fn: () => { G.hunterQ = [n.id]; afterDeaths(afterDay); } });
    } });
  } else {
    hostSay(rnd([`Shahar ${n.name}ni kechirdi. Bu toʻgʻri qarormidi — vaqt koʻrsatadi.`, `${n.name} ozod! Hozircha…`, `Kechirildi. ${n.name}, omadingiz keldi.`]));
    announce(`${n.name} kechirildi`, 'Shahar unga yana bir imkon berdi', '#2e9a63'); sound.sigh();
    G.pardoned.add(n.id); scene.emote(n.id, 'happy', 4000); evt(`Kun ${G.day}: <b>${esc(n.name)}</b> kechirildi (${yes}–${no})`, 'grn');
    if (!n.human && canSpeak(n)) say(n, rnd(['Rahmat! Ishonganingiz uchun rahmat!', 'Rahmat… Sizni uyaltirmayman.', 'Ana! Men aytgandim-ku!']), null, 'happy');
    const d = rnd(bots().filter(b => b.id !== n.id && canSpeak(b) && !G.believers[n.id]?.has(b.id)));
    if (d && Math.random() < 0.7) say(d, rnd([`Ertaga afsuslanasizlar. ${n.name}dan koʻzimni uzmayman.`, 'Xato qildik… sezib turibman.', `Mayli, lekin ${n.name} — hali shubhali.`]), null, 'angry');
    enq({ fn: afterDay });
  }
}
// what each role says before leaving — in its own voice, not a generic "I was a civilian"
const ROLE_LAST = {
  komissar: ['Har kecha tekshirdim, tunlarim uyqusiz oʻtdi.', 'Mening roʻyxatim hali tugamagan edi…', 'Serjant, ishni davom ettir!'],
  serjant: ['Komissarning ishini oxiriga yetkazolmadim.', 'Roʻyxat endi sizlarning qoʻlingizda.'],
  shifokor: ['Qancha odamni davoladim… oʻzimni esa saqlab qololmadim.', 'Endi sizlarni kim davolaydi?', 'Dori sumkam ochiq qoldi…'],
  hamshira: ['Shifokorga yordam berardim, endi u yolgʻiz qoldi.', 'Bintlarim hali tugamagan edi…'],
  detektiv: ['Izlarni kuzatib yurdim, ozgina qolgan edi.', 'Kim qayerga borganini bilaman… faqat endi kech.'],
  daydi: ['Devor tagida tunab, koʻp narsani koʻrdim.', 'Koʻchada yashardim, lekin shahar mening uyim edi.'],
  qoriqchi: ['Boshqalarni qoʻriqladim, oʻzimni esa qoʻriqlay olmadim.', 'Qalqonim endi sizlarga qoldi.'],
  mashuqa: ['Kechalari mehmonga borardim — kimnidir toʻxtatib qolardim.', 'Mening tashrifimni sogʻinasizlar.'],
  snayper: ['Mening oʻqim hali joyida edi…', 'Nishonni koʻrib turgandim, otishga ulgurmadim.'],
  jurnalist: ['Maqolam yarim yoʻlda qoldi.', 'Haqiqatni yozardim, endi uni sizlar yozinglar.'],
  mer: ['Shahar meniki edi, endi sizlarniki.', 'Ovozim ikki hisoblanardi — endi esa jim.'],
  folbin: ['Kristallim koʻp narsani koʻrsatdi…', 'Kelajakni koʻrardim, oʻzimnikini emas.'],
  sehrgar: ['Qadimiy kitobim yopildi.', 'Tiriltirish sehrim hali bor edi…'],
  ovchi: ['Ovchi hech qachon yolgʻiz ketmaydi!', 'Miltigʻim hali oʻqlangan.'],
  sudya: ['Hukmni bekor qila olardim… oʻzimnikini emas.', 'Adolat endi sizlarning qoʻlingizda.'],
  ruhoniy: ['Sizlar uchun duo qilardim. Alloh sizlarni asrasin.', 'Duolarim endi sizlarga hamroh boʻlsin.'],
  qoshni: ['Qoʻshnimga ishonardim — unga ishoninglar.', 'Qoʻshnichilik haqqi, ehtiyot boʻlinglar.'],
  politsiya: ['Hibsga olishga ulgurmadim…', 'Kishanlarim endi sizlarga kerak boʻladi.'],
  aygoqchi: ['Mafia shivirlashini eshitardim…', 'Ularning sirlarini bilardim. Quloq solib yuringlar.'],
  faxriy: ['Urushni koʻrgan odamman, bunisidan qoʻrqmayman.', 'Hushyor tunardim, bugun esa charchadim.'],
  oqsoqol: ['Bolalarim, men koʻp yashadim. Endi sizlar ehtiyot boʻlinglar.', 'Bir marta omon qolgandim, ikkinchisida yoʻq.'],
  tergovchi: ['Dalillar toʻplagandim, ozgina qolgandi.', 'Hujum qilganlarni izlardim.'],
  jarchi: ['Shaharga muhim xabarni aytishim kerak edi…', 'Mening ovozim jimidi.'],
  egizak: ['Egizagim, men sendan rozi edim. Endi sen davom et!', 'Ikkimiz bir jon edik…'],
  farishta: ['Qanotlarim boshqalarni qoplardi, oʻzimni emas.', 'Osmonga qaytyapman.'],
  kinolog: ['Itim yolgʻiz qoldi… unga qarab turinglar.', 'Itim qotilning hidini bilardi.'],
  merosxor: ['Merosim kimga qolar ekan…', 'Men birovning ishini davom ettirmoqchi edim.'],
  psixolog: ['Kim yolgʻon gapirayotganini koʻzidan bilardim.', 'Yolgʻonchilarni ajratishga ulgurmadim.'],
  tinch: ['Men oddiy odam edim, hech kimga yomonlik qilmadim.', 'Oilam bor edi, ishim bor edi… mafia hammasini oldi.', 'Men oddiy tinch fuqaro edim, sizlarga ishongandim.'],
  don: ['Oila hali yashaydi. Mening oʻrnimni boshqasi egallaydi.', 'Don ketadi, lekin oila qoladi.', 'Sizlar bitta Donni yengdingiz, xolos.'],
  mafia: ['Donimga sodiq edim, oxirigacha.', 'Oila meni unutmaydi.', 'Sherigim mening qasosimni oladi.'],
  advokat: ['Sheriklarimni himoya qilardim — oʻzimni esa yoʻq.', 'Mijozlarim meni sogʻinadi.'],
  jodugar: ['Afsunlarim hali tugamagan…', 'Mening laʼnatim sizlarda qoladi.'],
  killer: ['Pulim toʻlangan edi. Ishni boshqasi tugatadi.', 'Yollanma qotil hech qachon yolgʻiz ishlamaydi.'],
  josus: ['Sizlarning sirlaringizni bilardim.', 'Maʼlumotlarim oilaga yetib bordi.'],
  firibgar: ['Tuhmatlarim hali ishlaydi, koʻrasizlar.', 'Kim kimligini endi bilolmaysizlar.'],
  zaharchi: ['Zaharim hali kimningdir qonida.', 'Choyingizni ehtiyot boʻlib ichinglar.'],
  tozalovchi: ['Izlarni tozalardim. Hech narsa topolmaysizlar.'],
  manyak: ['Men yolgʻiz ov qilardim, yolgʻiz ketyapman.', 'Pichogʻim hali qonga toʻymagan edi.'],
  bori: ['Toʻlin oy qaytadi… men ham.', 'Uvillashimni eslab qolinglar.'],
  vampir: ['Qonimga toʻymagan edim…', 'Qorongʻulik meni qaytarib oladi.'],
  piroman: ['Benzin hidi hali uylaringizda.', 'Gugurtim yonmay qoldi…'],
  ogri: ['Oʻgʻirlaganlarim hali yashirin joyda.', 'Men faqat omon qolmoqchi edim.'],
  omon: ['Zirhim bu safar yordam bermadi.', 'Men shunchaki yashamoqchi edim.'],
  qasoskor: ['Qasosimni ololmadim…', 'Nishonim hali tirik — bu adolatsizlik.'],
  telba: ['Ha-ha… sizlar meni hech qachon tushunmadingiz.']
};
function lastWords(p, exec) {
  if (exec && p.role === 'telba') return 'Ha-ha! Men yutdim! Rahmat sizlarga!';
  const inv = ['komissar', 'folbin', 'serjant', 'detektiv', 'tergovchi', 'kinolog', 'psixolog'].includes(p.role);
  const found = !p.human && alive().find(q => q.id !== p.id && p.k.known[q.id] === 'mafia');
  if (inv && found) return L('lastInfo', { r: ROLES[p.role].n, t: found.name });
  // a body cleaned by the Tozalovchi must not reveal its role
  if (p.hidden) return team(p) === 'mafia' ? L(exec ? 'lastExecBad' : 'lastMafia') : L(exec ? 'lastExecTown' : 'lastTown');
  const n = ROLES[p.role].n, own = ROLE_LAST[p.role];
  const who = p.role === 'tinch' ? '' : rnd([`Men ${n} edim.`, `Ha, men ${n} edim.`, `Bilib qoʻyinglar: men ${n} edim.`]) + ' ';
  const mid = own ? rnd(own) : '';
  let end = '';
  if (team(p) === 'mafia') end = exec ? rnd(['', 'Baribir yutamiz.', 'Hali hammamizni topganingiz yoʻq.']) : rnd(['', 'Oila meni unutmaydi.']);
  else if (SOLO.includes(p.role) || NEUTRAL_OK.includes(team(p))) end = '';
  else end = exec ? rnd(['Xato qildingizlar… qotil hali orangizda.', 'Begunoh odamni qatl qildingiz. Bu vijdoningizda qolsin.', 'Mafia hozir kulyapti, bilasizlarmi?', 'Ertaga xatoingizni tushunasiz.']) : rnd(['Meni oʻldirganlarni topinglar!', 'Shaharni asranglar.', 'Qotil yoningizda oʻtiribdi.', 'Qasosimni olinglar.']);
  return (who + mid + ' ' + end).replace(/\s+/g, ' ').trim();
}
function afterDay() {
  if (!G) return; scene.spotlight(null); tags();
  const w = checkWin(); if (w) { endGame(w); return; }
  G.phase = 'after'; refresh();
  if (G.auto) setTimeout(startNight, 1200);
}
function checkWin() {
  const al = alive(), m = al.filter(p => team(p) === 'mafia').length, solos = al.filter(p => SOLO.includes(p.role));
  if (!al.length) return 'none';
  const core = al.filter(p => !NEUTRAL_OK.includes(team(p)));
  if (solos.length === 1 && m === 0 && core.length <= 2) return 'solo:' + solos[0].role;
  if (solos.length && m === 0 && al.length <= 2) return 'solo:' + solos[0].role;
  if (!solos.length && m === 0) return 'town';
  if (!solos.length && m >= core.length - m) return 'mafia';
  if (G.day > 45) return 'none';
  return null;
}
function endGame(w) {
  flush(); stopTimer(); trialCard(null); $('#poll').classList.add('hide'); $('#vb').classList.add('hide');
  G.phase = 'end'; scene.setNight(false); scene.spotlight(null); tags(); refresh();
  const mt = team(me());
  const soloR = w.startsWith('solo:') ? w.slice(5) : null;
  const isW = p => (w === 'town' && team(p) === 'town') || (w === 'mafia' && team(p) === 'mafia') || (soloR && p.role === soloR && p.alive) || (p.role === 'telba' && G.jesterWon) || (p.role === 'qasoskor' && G.exeWon) || ((p.role === 'ogri' || p.role === 'omon') && p.alive) || (w === 'jester' && p.human) || (w === 'exe' && p.human);
  const win = isW(me());
  const aw = award(PROF, win, me().alive); renderProfile();
  const W = { town: 'Shahar gʻalaba qozondi — yovuzlik yoʻq qilindi.', mafia: 'Mafia shaharni egalladi.', jester: 'Telba oʻz maqsadiga erishdi.', exe: 'Qasoskor oʻz maqsadiga erishdi.', none: 'Durang — gʻolib yoʻq.' }[w] || (soloR ? { manyak: 'Manyak yolgʻiz tirik qoldi.', bori: 'Boʻri shaharni ovlab boʻldi.', vampir: 'Vampir shaharni qonsiz qoldirdi.', piroman: 'Piroman shaharni kulga aylantirdi.' }[soloR] : '');
  hostSay(`Oʻyin tugadi! ${W}`);
  addChat({ kind: 'sys', text: W, big: true, cls: 'grn' }); win ? sound.win() : sound.lose();
  scene.setWin(G.players.filter(isW).map(p => p.id));
  for (const p of G.players) if (p.alive) scene.emote(p.id, isW(p) ? 'happy' : 'sad', 60000);
  if (aw.after > aw.before) setTimeout(() => { sound.win(); hostSay(`Tabriklayman! Siz yangi darajaga koʻtarildingiz: ${LEVELS[aw.after]}!`); }, 2000);
  setTimeout(() => openModal(`<div class="hd"><h2 style="color:${win ? '#2ee07a' : '#e0213f'}">${win ? 'Gʻalaba!' : 'Magʻlubiyat'}</h2><button data-a="close">Yopish</button></div>
   <p class="hint big">${W} Siz — ${ROLES[me().role].n} (${TEAMN[mt]}). Oʻyin ${G.day}-kunda tugadi.</p>
   <div class="gain ${aw.d >= 0 ? 'p' : 'm'}">${aw.d >= 0 ? '+' : ''}${aw.d.toFixed(1)} ball</div>
   ${aw.after > aw.before ? `<div class="lvup">Yangi daraja! ${aw.after + 1}-daraja: ${LEVELS[aw.after]}</div>` : `<p class="hint" style="text-align:center">${aw.after + 1}-daraja: ${LEVELS[aw.after]} · jami ${PROF.points.toFixed(1)} ball</p>`}
   <p class="legend"><i class="g"></i>Gʻoliblar <i class="r"></i>Tunda oʻldirilgan <i class="y"></i>Ovoz bilan qatl etilgan</p>
   <div class="fin">${G.players.map(p => `<div class="${isW(p) ? 'w' : p.deathKind === 'exec' ? 'e' : !p.alive ? 'd' : ''}"><b>${esc(p.name)}</b>${p.human ? ' (siz)' : ''}<br><span style="color:${TEAMC[team(p)]}">${ROLES[p.role].n}</span></div>`).join('')}</div>
   <div class="btns"><button class="pri big" data-a="again">Yana oʻynash</button><button class="big" data-a="menu">Bosh menyu</button></div>`), fast ? 300 : 2500);
}

/* ================= PANEL ================= */
const chips = (list, slot, selId) => `<div class="chips">${list.map(p => `<button class="chip ${selId === p.id ? 'on' : ''}" data-a="${slot}" data-id="${p.id}"><i style="background:${p.col}"></i>${esc(p.name)}${p.human ? ' (siz)' : ''}</button>`).join('')}</div>`;
const badge = r => `<span class="badge" style="background:${TEAMC[ROLES[r].t]}">${ROLES[r].s}</span>`;
function refresh() {
  if (!G) return;
  renderPanel(); pickState();
  const ph = { night: 'Kecha', dawn: 'Tong', morning: 'Tong', day: 'Kun', vote: 'Ovoz', voting: 'Ovoz', defense: 'Sud', react: 'Sud', poll: 'Sud', pollres: 'Sud', hunter: 'Ovchi', after: 'Shom', intro: 'Tanishuv', end: 'Yakun' }[G.phase] || '';
  $('#phase').textContent = G.phase === 'intro' ? 'Tanishuv' : G.phase === 'end' ? 'Oʻyin tugadi' : `${ph} ${G.day}`;
  $('#who').innerHTML = `${badge(me().role)}<span>${esc(ROLES[me().role].n)}${me().alive ? '' : ' · halok'}</span>`;
  $('#alive').textContent = `${alive().length}/${G.players.length} tirik`;
}
function pickState() {
  let pick = null, sel = [];
  const m = me();
  if (m.alive) {
    if (G.phase === 'night') { const sl = mySlots(); pick = [...new Set(sl.flatMap(s => s.c.filter(p => p.alive).map(p => p.id)))]; sel = Object.values(G.sel).filter(x => x != null); }
    else if (G.phase === 'day') { pick = null; sel = G.dsel != null ? [G.dsel] : []; }
    else if (G.phase === 'vote' || (G.phase === 'defense' && G.nominee === 0)) { pick = alive().filter(p => !p.human).map(p => p.id); sel = G.vsel != null ? [G.vsel] : []; }
  }
  if (G.phase === 'hunter') { pick = alive().map(p => p.id); sel = G.vsel != null ? [G.vsel] : []; }
  scene.setPick(pick, onPick); scene.setSel(sel);
}
function onPick(id) {
  sound.click();
  if (G.phase === 'night') { const sl = mySlots().filter(s => s.c.some(p => p.id === id)); const s = sl.find(s => G.sel[s.k] == null) || sl[0]; if (s) { G.sel[s.k] = G.sel[s.k] === id ? null : id; refresh(); } }
  else if (G.phase === 'day') { G.dsel = id; document.querySelectorAll('#panel [data-a="dsel"]').forEach(b => b.classList.toggle('on', +b.dataset.id === id)); pickState(); }
  else { G.vsel = id; refresh(); }
}
function renderPanel() {
  const pn = $('#panel'), m = me(), R = ROLES[m.role];
  const keepInput = pn.querySelector('#sayi')?.value || '';
  let h = '';
  switch (G.phase) {
    case 'intro': {
      const mates = team(m) === 'mafia' ? alive().filter(p => p.id !== 0 && team(p) === 'mafia') : [];
      const pair = m.role === 'serjant' ? G.players.find(p => p.role === 'komissar') : m.role === 'komissar' ? G.players.find(p => p.role === 'serjant') : null;
      h = `<div class="rc">${badge(m.role)}<div><div class="team" style="color:${TEAMC[R.t]}">${TEAMN[R.t]}</div><h3>Siz — ${R.n}</h3></div></div><p class="hint">${R.d}</p>
        ${mates.length ? `<p><b>Sheriklaringiz:</b> ${mates.map(p => esc(p.name) + ' (' + ROLES[p.role].n + ')').join(', ')}</p>` : ''}
        ${pair ? `<p><b>${ROLES[pair.role].n}:</b> ${esc(pair.name)}</p>` : ''}
        ${m.role === 'egizak' ? `<p><b>Egizagingiz:</b> ${esc(G.players.find(p => p.role === 'egizak' && p.id !== 0)?.name || '—')}</p>` : ''}
        ${m.neighbor != null ? `<p><b>Halol qoʻshningiz:</b> ${esc(nm(m.neighbor))}</p>` : ''}
        ${m.exeTarget != null ? `<p><b>Nishoningiz:</b> ${esc(nm(m.exeTarget))} — uni kunduzi qatl ettiring!</p>` : ''}
        <button class="pri big" data-a="night">Tunni boshlash</button>`;
      break;
    }
    case 'night': {
      if (!m.alive) { h = `<h3>Tun</h3><p class="hint">Siz tomoshabinsiz. Shahar uxlamoqda…</p>`; break; }
      const sl = mySlots(); let extra = '';
      if (team(m) === 'mafia') { const mates = alive().filter(p => p.id !== 0 && team(p) === 'mafia'); extra = `<p class="hint">Sheriklar: ${mates.map(p => esc(p.name) + ' (' + ROLES[p.role].n + ')').join(', ') || 'yoʻq — siz yolgʻizsiz'}.${G.mPlan != null ? ` Jamoa taklifi: <b>${esc(nm(G.mPlan))}</b>.` : ''}</p>`; }
      if (!sl.length) { h = `<h3>Tun tushdi</h3><p class="hint">${m.role === 'serjant' ? 'Komissar tirik — natijalarini tongda bilasiz.' : m.role === 'snayper' ? 'Oʻqingiz allaqachon ishlatilgan.' : m.role === 'bori' ? 'Oy hali toʻlmagan… sabr qiling.' : m.role === 'sehrgar' ? (G.reviveUsed ? 'Sehringiz ishlatilgan.' : 'Hozircha tiriltiradigan odam yoʻq.') : 'Sizning tungi harakatingiz yoʻq. Koʻzingizni yuming…'}</p>${extra}<button class="pri big" data-a="endnight">Tongni kutish</button>`; break; }
      const ok = sl.every(s => s.opt || G.sel[s.k] != null) && (m.role !== 'jurnalist' || G.sel.target !== G.sel.target2);
      h = `<h3>Tun · ${R.n}</h3>${extra}<p class="hint">Stoldagi qahramonni bosib ham tanlashingiz mumkin.</p>${sl.map(s => `<div><p class="lbl">${esc(s.label)}</p>${chips(s.c, 'slot-' + s.k, G.sel[s.k])}</div>`).join('')}<button class="pri big" data-a="endnight" ${ok ? '' : 'disabled'}>Tasdiqlash</button>`;
      break;
    }
    case 'dawn': case 'morning': h = `<h3>Tong otmoqda…</h3><p class="hint">Shahar uygʻonmoqda. Kechasi nima boʻldi?</p><button data-a="skip">Tezlashtirish</button>`; break;
    case 'day': {
      if (!m.alive) { h = `<h3>Kunduzgi muhokama</h3><p class="hint">Siz halok boʻlgansiz — faqat tomosha qilasiz.</p><div class="btns"><button class="pri" data-a="vote">Ovoz berishga oʻtish</button><button data-a="auto">Oxirigacha avtomatik</button><button data-a="skip">Tezlashtirish</button></div>`; break; }
      if (G.silenced === 0) { h = `<h3>Siz afsunlangansiz!</h3><p class="hint">Jodugar sizni sehrladi: bugun gapira olmaysiz va ovoz bera olmaysiz.</p><div class="btns"><button class="pri" data-a="vote">Ovoz berishga oʻtish</button><button data-a="skip">Tezlashtirish</button></div>`; break; }
      const o = alive().filter(p => !p.human);
      h = `<h3>Kunduzgi muhokama</h3><p class="hint">Oʻyinchini tanlang (yoki stolda bosing) va fikringizni ayting.</p>${chips(o, 'dsel', G.dsel)}
        <div class="btns"><button data-a="acc">Ayblash</button><button data-a="def">Himoya qilish</button><button data-a="cm">«Komissarman: u mafia»</button><button data-a="ct">«Komissarman: u tinch»</button></div>
        <div class="btns">${R.t === 'town' && m.role !== 'mer' ? `<button data-a="truer">Haqiqiy rolimni aytish</button>` : ''}${m.role === 'mer' && !G.mayorRev ? `<button data-a="mayor">Mer ekanimni oshkor qilish</button>` : ''}<button data-a="skip">Tezlashtirish</button></div>
        <form class="say" id="sayf"><input id="sayi" maxlength="160" placeholder="Masalan: Jasur mafia, unga ovoz beraylik"><button>Aytish</button></form>
        <button class="pri big" data-a="vote">Ovoz berishga oʻtish</button>`;
      break;
    }
    case 'vote': h = `<h3>Kim sudga chiqsin?</h3><p class="hint">Eng koʻp ovoz olgan oʻyinchi sudga chiqadi va 7 soniya oʻzini oqlaydi.</p>${chips(alive().filter(p => !p.human), 'vsel', G.vsel)}<div class="btns"><button class="pri big" data-a="castvote" ${G.vsel == null ? 'disabled' : ''}>Ovoz berish</button><button class="big" data-a="abstain">Betaraf</button></div>`; break;
    case 'react': h = `<h3>Shahar fikrlamoqda…</h3><p class="hint">Kim ishonadi, kim ishonmaydi?</p>`; break;
    case 'voting': h = `<h3>Ovozlar sanalmoqda…</h3><button data-a="skip">Tezlashtirish</button>`; break;
    case 'defense': {
      const n = P(G.nominee);
      if (n.human) h = `<h3>Siz sudga chiqdingiz!</h3><p class="hint">7 soniyangiz bor. Shaharni ishontiring (${3 - G.pleas} ta imkon).</p><div class="btns"><button data-a="plea-plea">«Men begunohman!»</button><button data-a="plea-true">Haqiqiy rolimni aytish</button><button data-a="plea-kom">«Men Komissarman!»</button></div><p class="lbl">Yoki boshqasini ayblang:</p>${chips(alive().filter(p => !p.human), 'pacc', null)}`;
      else h = `<h3>${esc(n.name)} oʻzini oqlamoqda</h3><p class="hint">Diqqat bilan tinglang: rost gapiryaptimi yoki yolgʻon?</p>`;
      break;
    }
    case 'poll': h = `<h3>Yashirin ovoz</h3><p class="hint">Ekrandagi soʻrovnomada javob bering.</p>${m.role === 'sudya' && !G.judgeUsed && m.alive ? `<button data-a="veto" class="${G.judgeVeto ? 'pri' : ''}">${G.judgeVeto ? 'Hukm bekor qilinadi ✓' : 'Sudya: hukmni bekor qilish (bir martalik)'}</button>` : ''}`; break;
    case 'pollres': h = `<h3>Ovozlar sanalmoqda…</h3>`; break;
    case 'hunter': h = `<h3>Soʻnggi oʻq!</h3><p class="hint">Siz Ovchisiz. Oʻlimingiz oldidan bir kishini oʻzingiz bilan olib keta olasiz. 10 soniya.</p>${chips(alive(), 'vsel', G.vsel)}<div class="btns"><button class="pri big" data-a="hshoot" ${G.vsel == null ? 'disabled' : ''}>Otish</button><button class="big" data-a="hskip">Otmayman</button></div>`; break;
    case 'after': h = `<h3>Quyosh botmoqda</h3><p class="hint">Shahar yana uyquga ketadi. Tayyormisiz?</p><div class="btns"><button class="pri big" data-a="night">Tunga oʻtish</button>${!m.alive && !G.auto ? `<button data-a="auto">Oxirigacha avtomatik</button>` : ''}</div>`; break;
    case 'end': h = `<h3>Oʻyin tugadi</h3><p class="hint">Barcha rollar ochildi.</p><div class="btns"><button class="pri big" data-a="again">Yana oʻynash</button><button data-a="menu">Bosh menyu</button></div>`; break;
    default: h = '';
  }
  pn.innerHTML = h;
  const si = pn.querySelector('#sayi'); if (si && keepInput) si.value = keepInput;
}

/* ================= MODAL / START ================= */
function openModal(h) { $('#mbox').innerHTML = h; $('#modal').classList.remove('hide'); }
function rolesModal() {
  openModal(`<div class="hd"><h2>${ORDER.length - 1} rol + tinch aholi</h2><button data-a="close">Yopish</button></div><p class="hint">Shahar mafia va yolgʻiz qotillarni topishi kerak. Mafia shahardagilar soniga tenglashsa yutadi. Telba — qatl etilsa yutadi.</p>
  <div class="rgrid">${ORDER.map(r => `<div class="rcard">${badge(r)}<div><div class="team" style="color:${TEAMC[ROLES[r].t]}">${TEAMN[ROLES[r].t]}</div><h3>${ROLES[r].n}</h3><p>${ROLES[r].d}</p></div></div>`).join('')}</div>`);
}
function editorModal() {
  const base = currentRoles(); const c = {}; for (const r of base) c[r] = (c[r] || 0) + 1;
  window.__ed = c;
  const draw = () => {
    const tot = Object.values(c).reduce((a, b) => a + b, 0);
    const mt = ORDER.filter(r => ROLES[r].t === 'mafia').reduce((a, r) => a + (c[r] || 0), 0);
    const ok = tot >= 8 && tot <= 60 && mt >= 1;
    openModal(`<div class="hd"><h2>Rollarni sozlash</h2><button data-a="close">Yopish</button></div>
      <p class="hint big">Jami: <b>${tot}</b> oʻyinchi (8–60). Mafia jamoasi: ${mt}.${ok ? '' : ' <span style="color:#e0213f">8–60 oʻyinchi va kamida 1 mafia kerak.</span>'}</p>
      <div class="egrid">${ORDER.map(r => { const multi = r === 'mafia' || r === 'tinch'; const v = c[r] || 0;  return `<div class="erow ${v ? 'on' : ''}">${badge(r)}<span>${ROLES[r].n}</span>${multi ? `<button data-a="ed-" data-r="${r}">−</button><b>${v}</b><button data-a="ed+" data-r="${r}">+</button>` : `<button data-a="edt" data-r="${r}" class="${v ? 'pri' : ''}">${v ? 'Bor' : 'Yoʻq'}</button>`}</div>`; }).join('')}</div>
      <div class="btns"><button class="pri big" data-a="edsave" ${ok ? '' : 'disabled'}>Saqlash</button><button class="big" data-a="edreset">Avtomatik taqsimot</button></div>`);
  };
  window.__edDraw = draw; draw();
}
function updComp() {
  const roles = currentRoles(); const N = roles.length;
  $('#nOut').textContent = N; if (!custom) $('#n').value = N;
  const c = {}; for (const r of roles) c[r] = (c[r] || 0) + 1;
  $('#comp').innerHTML = ORDER.filter(r => c[r]).map(r => `<span class="chipR" style="border-color:${TEAMC[ROLES[r].t]}">${ROLES[r].n}${c[r] > 1 ? ' ×' + c[r] : ''}</span>`).join('');
  $('#customNote').textContent = custom ? 'Qoʻlda sozlangan tarkib' : 'Avtomatik taqsimot';
  const rs = $('#myrole'); $('#mnote').textContent = `${N} oʻyinchi · Rolingiz: ${rs.options[rs.selectedIndex]?.text || 'Tasodifiy'} · Nutq: ${{ all: 'hamma gapiradi', host: 'faqat Boshlovchi', off: 'oʻchiq' }[speech.mode]}`;
  if (!G) { scene.build(Array.from({ length: N }, (_, i) => ({ id: i, name: i ? (i % 2 ? MALE : FEMALE)[i % 15] : 'Siz', female: i % 2 === 0 && i > 0, col: COLORS[i % COLORS.length], human: i === 0 }))); scene.setPreview(true); scene.setNight(true); }
}
$('#myrole').innerHTML = `<option value="random">Tasodifiy</option>` + ORDER.map(r => `<option value="${r}">${ROLES[r].n}</option>`).join('');
$('#n').addEventListener('input', () => { custom = null; updComp(); });
$('#qual').addEventListener('change', e => { scene.setQuality(e.target.value); try { localStorage.setItem('mafia3d_q', e.target.value); } catch (x) { } });

/* ================= EVENTS ================= */
document.addEventListener('submit', e => { if (e.target.id === 'sayf') { e.preventDefault(); const v = $('#sayi').value.trim(); if (v && G && G.phase === 'day' && me().alive && G.silenced !== 0) { hText(v); $('#sayi').value = ''; } } });
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const a = b.dataset.a, id = b.dataset.id != null ? +b.dataset.id : null;
  sound.init(); if (a !== 'snd') sound.click();
  if (a === 'snd') { sound.init(); sound.setOn(!sound.on); document.querySelectorAll('[data-a=snd]').forEach(x => { x.textContent = sound.on ? 'Ovoz: yoqilgan' : 'Ovoz: oʻchirilgan'; }); return; }
  if (a === 'settings') { $('#setPanel').classList.remove('hide'); return; }
  if (a === 'setclose') { $('#setPanel').classList.add('hide'); updComp(); return; }
  if (a === 'gmenu') { $('#gm').classList.remove('hide'); return; }
  if (a === 'gmclose') { $('#gm').classList.add('hide'); return; }
  if (a === 'roster') { $('#roster').classList.toggle('hide'); renderRoster(); return; }
  if (a === 'cine') { G && (G.cine = !G.cine); window.__cine = !(window.__cine ?? true); scene.setCine(window.__cine); b.textContent = window.__cine ? 'Kino: yoqilgan' : 'Kino: oʻchiq'; return; }
  if (a === 'roles') { $('#gm').classList.add('hide'); return rolesModal(); }
  if (a === 'chat') { document.body.classList.toggle('chatOpen'); return; }
  if (a === 'close') return $('#modal').classList.add('hide');
  if (a === 'editor') return editorModal();
  if (a === 'ed+' || a === 'ed-' || a === 'edt') { const c = window.__ed, r = b.dataset.r; if (a === 'ed+') c[r] = Math.min(r === 'tinch' ? 12 : 6, (c[r] || 0) + 1); else if (a === 'ed-') c[r] = Math.max(0, (c[r] || 0) - 1); else c[r] = c[r] ? 0 : (r === 'egizak' ? 2 : 1); window.__edDraw(); return; }
  if (a === 'edsave') { const c = window.__ed; custom = []; for (const r of ORDER) for (let i = 0; i < (c[r] || 0); i++) custom.push(r); $('#modal').classList.add('hide'); updComp(); return; }
  if (a === 'edreset') { custom = null; $('#modal').classList.add('hide'); updComp(); return; }
  if (a === 'start') { sound.init(); sound.start(); $('#setPanel').classList.add('hide'); return newGame(); }
  if (a === 'again') { $('#events').innerHTML = ''; $('#roster').classList.add('hide'); $('#modal').classList.add('hide'); $('#poll').classList.add('hide'); $('#vb').classList.add('hide'); return newGame(); }
  if (a === 'menu') { $('#gm').classList.add('hide'); $('#roster').classList.add('hide'); $('#events').innerHTML = ''; trialCard(null); $('#sub').className = ''; $('#modal').classList.add('hide'); $('#poll').classList.add('hide'); $('#vb').classList.add('hide'); Q = []; clearTimeout(qT); qT = null; stopTimer(); G = null; sound.menu(); scene.setNight(true); scene.spotlight(null); $('#hud').classList.add('hide'); $('#startScr').classList.remove('hide'); updComp(); return; }
  if (!G) return;
  if (a.startsWith('slot-')) { const k = a.slice(5); G.sel[k] = G.sel[k] === id ? null : id; refresh(); return; }
  if (a === 'night') return startNight();
  if (a === 'endnight') return endNight();
  if (a === 'dsel') return onPick(id);
  if (a === 'vsel') { G.vsel = id; refresh(); return; }
  if (a === 'spd') { SPD = SPD === 'orta' ? 'sekin' : SPD === 'sekin' ? 'tez' : 'orta'; try { localStorage.setItem('mafia3d_spd', SPD); } catch (e) { } b.textContent = 'Tezlik: ' + SPEEDS[SPD][1]; $('#spdSel').value = SPD; return; }
  if (a === 'skip') { fast = true; speech.stop(); if (qT) { clearTimeout(qT); qT = setTimeout(pump, 30); } return; }
  if (a === 'auto') { G.auto = true; fast = true; if (G.phase === 'day') goVote(); else if (G.phase === 'after') startNight(); return; }
  if (a === 'vote') return goVote();
  if (a === 'castvote' && G.vsel != null) return runVote(G.vsel);
  if (a === 'abstain') return runVote(null);
  if (a === 'veto') { G.judgeVeto = !G.judgeVeto; refresh(); return; }
  if ((a === 'pyes' || a === 'pno') && G.phase === 'poll') { G.pollMine = a === 'pyes'; const el = $('#poll .pb'); if (el) el.innerHTML = `<p class="pt">Ovozingiz qabul qilindi</p>`; setTimeout(pollReveal, 500); return; }
  if (a === 'hshoot' && G.phase === 'hunter' && G.vsel != null) { stopTimer(); G.phase = 'x'; G.hunterCb(G.vsel); return; }
  if (a === 'hskip' && G.phase === 'hunter') { stopTimer(); G.phase = 'x'; G.hunterCb(null); return; }
  if (a.startsWith('plea-')) return hPlea(a.slice(5));
  if (a === 'pacc') return hPlea('acc', id);
  if (G.phase !== 'day' || !me().alive || G.silenced === 0) return;
  if (a === 'truer') return hTrueRole();
  if (a === 'mayor') { hSay('Men Merman! Mana guvohnomam.', 'happy'); mayorReveal(me()); refresh(); return; }
  if (['acc', 'def', 'cm', 'ct'].includes(a)) {
    if (G.dsel == null || !P(G.dsel).alive) { sys('Avval oʻyinchini tanlang.'); return; }
    if (a === 'acc') hAccuse(G.dsel); if (a === 'def') hDefend(G.dsel); if (a === 'cm') hClaim(G.dsel, true); if (a === 'ct') hClaim(G.dsel, false);
    tags();
  }
});
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') $('#modal').classList.add('hide'); });
$('#spdBtn') && ($('#spdBtn').textContent = 'Tezlik: ' + SPEEDS[SPD][1]); $('#spdSel').value = SPD;
$('#spdSel').addEventListener('change', e => { SPD = e.target.value; try { localStorage.setItem('mafia3d_spd', SPD); } catch (x) { } $('#spdBtn').textContent = 'Tezlik: ' + SPEEDS[SPD][1]; });
updComp();
if (!scene.ok) document.body.classList.add('no3d');
/* ================= PROFILE ================= */
function renderProfile() {
  const p = PROF, pr = progress(p.points), lv = pr.l;
  const ini = (p.name || 'S')[0].toUpperCase();
  $('#pchip').innerHTML = `<span class="av" style="${p.avatar ? `background-image:url(${p.avatar})` : ''}">${p.avatar ? '' : esc(ini)}</span><span><b>${esc(p.name || 'Profil yarating')}</b><small>${lv + 1}-daraja · ${LEVELS[lv]}</small></span>`;
  const av = $('#pav'); av.style.backgroundImage = p.avatar ? `url(${p.avatar})` : ''; av.querySelector('span').textContent = p.avatar ? '' : ini;
  $('#pidv').textContent = p.id; if (document.activeElement !== $('#pname')) $('#pname').value = p.name || '';
  $('#plev').innerHTML = `<h3>${lv + 1}-daraja: ${LEVELS[lv]} <span>${p.points.toFixed(1)} ball</span></h3><div class="bar"><i style="width:${pr.pct}%"></i></div>
    <p class="hint">${pr.next == null ? 'Eng yuqori daraja! Siz — Mafia Boss.' : `Keyingi daraja «${LEVELS[lv + 1]}» uchun yana ${(pr.next - p.points).toFixed(1)} ball kerak. Gʻalaba +1.0…+2.0, magʻlubiyat −0.1…−0.5.`}</p>
    <div class="pst"><div><b>${p.games}</b><span>oʻyin</span></div><div><b>${p.wins}</b><span>gʻalaba</span></div><div><b>${p.losses}</b><span>magʻlubiyat</span></div><div><b>${p.games ? Math.round(p.wins / p.games * 100) : 0}%</b><span>gʻalaba ulushi</span></div></div>`;
  $('#ladder').innerHTML = LEVELS.map((n, i) => `<div class="${i === lv ? 'cur' : i < lv ? 'ok' : ''}"><b>${i + 1}. ${n}</b>${THRESH[i]} ball</div>`).join('');
}
$('#pname').addEventListener('input', e => { PROF.name = e.target.value.slice(0, 14); saveProfile(PROF); renderProfile(); });
$('#pfile').addEventListener('change', e => { const f = e.target.files && e.target.files[0]; if (!f) return; resizeImage(f, url => { if (url) { PROF.avatar = url; saveProfile(PROF); renderProfile(); } }); e.target.value = ''; });
function voiceStatus() {
  const st = speech.status(), el = $('#vstat');
  if (st === 'uz') { el.className = 'vstat ok'; el.innerHTML = `<b>Oʻzbekcha ovoz tayyor${speech.engine() === 'gapiring' ? ' — ichki Gapiring modeli (internetsiz)' : ''}.</b><div class="btns"><button data-a="vtest">Boshlovchini eshitish</button><button data-a="vtest2">Ayol ovozi</button></div>`; }
  else if (st === 'init') { el.className = 'vstat'; el.innerHTML = 'Oʻzbekcha ovoz modeli tayyorlanmoqda… (birinchi ishga tushirishda biroz vaqt oladi)'; setTimeout(voiceStatus, 1500); }
  else { el.className = 'vstat no'; el.innerHTML = `<b>Telefonda oʻzbekcha ovoz topilmadi.</b><span>Bepul <b>RHVoice</b> ilovasini oʻrnating, uning ichidan <b>Oʻzbek</b> ovozini yuklab oling va telefon sozlamalarida RHVoice'ni asosiy nutq dvigateli qilib tanlang. Keyin «Qayta tekshirish»ni bosing.</span><div class="btns">${window.NativeTTS ? '<button data-a="vstore">RHVoice oʻrnatish</button><button data-a="vset">Nutq sozlamalari</button>' : ''}<button data-a="vretry">Qayta tekshirish</button></div>`; }
}
$('#voiceSel').value = speech.mode;
$('#voiceSel').addEventListener('change', e => { speech.mode = e.target.value; try { localStorage.setItem('mafia3d_voice', speech.mode); } catch (x) { } });
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
  if (a === 'profile') { renderProfile(); $('#profPanel').classList.remove('hide'); }
  if (a === 'profclose') { $('#profPanel').classList.add('hide'); renderProfile(); updComp(); }
  if (a === 'copyid') { try { navigator.clipboard.writeText(PROF.id); b.textContent = 'Nusxalandi'; } catch (x) { } }
  if (a === 'settings') voiceStatus();
  if (a === 'vtest') { speech.stop(); speech.say('Assalomu alaykum! Men Boshlovchiman. Tun tushdi. Shahar uxlaydi, mafia esa uygʻonadi…', voiceOf(null, null, 'host', true), null); }
  if (a === 'vtest2') { speech.stop(); speech.say('Nega aynan men?! Men tinch aholiman, qasamyod qilaman!', { pitch: 1.3, rate: 1, voice: 'f1', role: 'emotional', manner: 'worried' }, null); }
  if (a === 'vstore') speech.openStore();
  if (a === 'vset') speech.openSettings();
  if (a === 'vretry') { speech.retry(); setTimeout(voiceStatus, 300); }
});
renderProfile();

/* ================= SPLASH ================= */
{
  const sp = $('#splash');
  const done = () => { if (sp.classList.contains('out')) return; sp.classList.add('out'); setTimeout(() => sp.remove(), 700); };
  let played = false;
  const play = () => { if (played) return; sound.init(); if (sound.ctx && sound.ctx.state === 'running') { played = true; sound.intro(); } };
  setTimeout(play, 100);
  setTimeout(done, 4600);
  sp.addEventListener('click', () => { sound.init(); if (!played) { played = true; sound.menu(); } done(); });
  document.addEventListener('pointerdown', () => { if (!played) { sound.init(); played = true; sound.menu(); } }, { once: true });
}
document.addEventListener('click', e => { if (e.target.closest('[data-a="norot"]')) document.body.classList.add('norot'); });
