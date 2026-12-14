// What the two commentators (Azamat and Dilnoza) and the TV news say — an official, classic broadcast.
// Every pool is drawn like a shuffled deck that is remembered between games, so a line comes back
// only after all the others in its pool have been heard. Sentences are also assembled from parts.
import { CHAMPIONS, STORIES } from './champions.js';

export const NAME = { 1: 'piyoda', 2: 'ot', 3: 'fil', 4: 'ruh', 5: 'farzin', 6: 'shoh' };
export const ACC = { 1: 'piyodani', 2: 'otni', 3: 'filni', 4: 'ruhni', 5: 'farzinni', 6: 'shohni' };
const VALUE = { 1: 1, 2: 3, 3: 3, 4: 5, 5: 9, 6: 0 };
const cap1 = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const chance = p => Math.random() < p;

/* ---------- decks that remember what was said ---------- */
let D = {};
try { D = JSON.parse(localStorage.getItem('shaxmat.decks') || '{}'); } catch (e) { D = {}; }
let saveT = null;
const persist = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem('shaxmat.decks', JSON.stringify(D)); } catch (e) { } }, 400); };
function draw(key, arr) {
  let d = D[key];
  if (!d || d.n !== arr.length || !d.left || !d.left.length) {
    const idx = arr.map((_, i) => i);
    for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    if (d && d.last !== undefined && idx.length > 1 && idx[idx.length - 1] === d.last) idx.unshift(idx.pop());
    d = D[key] = { n: arr.length, left: idx };
  }
  const i = d.left.pop(); d.last = i; persist();
  return arr[i];
}
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => v[k] !== undefined ? v[k] : m);
const say = (key, arr, v = {}) => fill(draw(key, arr), v);
const tidy = t => t.replace(/\s+/g, ' ').replace(/\s([,.!?])/g, '$1').trim();
const L = (who, text, emo) => ({ who, text: tidy(text), emo });

/* ---------- proverbs, used with care ---------- */
const PROVERBS = [
  "Shoshgan qiz erga yolchimas", "Sabr tagi — sariq oltin", "Yetti o'lchab, bir kes", "Oxirini o'ylagan oqil", "Ehtiyotkorning boshi og'rimas",
  "Bilmaganni so'rab o'rgangan olim", "Qoziqqa qoqilmasang, tog'ga qoqilmaysan", "Ko'z qo'rqoq, qo'l botir", "Oz bo'lsin, soz bo'lsin", "Mehnat — baxt kaliti",
  "Birlashgan o'zar, birlashmagan to'zar", "Yaxshi ot yo'lda bilinar", "Ishonganing tog' bo'lsin", "O'ylab gapir, o'ynab gapirma", "Har kimning o'z yo'rig'i bor",
  "Suv ko'rmay etik yechma", "Daryodan o'tguncha otingni maqtama", "Bir kun tug'ilgan qo'zichoq bir kunda qo'y bo'lmas", "Qo'rqqanga qo'sha ko'rinar", "Tomchi-tomchi ko'l bo'lur",
  "Ilm — aql chirog'i", "Aql — yoshda emas, boshda", "Baliq boshidan sasiydi", "Ko'p yashagan emas, ko'p ko'rgan biladi", "Kuch — birlikda",
  "Vaqting ketdi — baxting ketdi", "Do'st achitib gapirar, dushman kuldirib", "Yiqilganni tepma", "Arzon go'shtning sho'rvasi tatimas", "Avval o'yla, keyin so'yla",
  "Erta turgan yigitning rizqi ortiq", "Gap bilguncha, ish bil", "Ot aylanib qozig'ini topar", "Sabr qilgan murodiga yetar", "Ustozni otangdek ulug'la"
];
const proverb = () => draw('proverb', PROVERBS);

/* ---------- the commentators ---------- */
export class Commentary {
  // [{who:'A'|'B', text, emo}]
  start(v) {
    const a = say('startA', [
      "Assalomu alaykum, hurmatli tomoshabinlar! «Shaxmat olami» studiyasidan jonli efir. Bugungi partiyada {w} oqlar bilan, {b} esa qoralar bilan o'ynaydi.",
      "Xayrli kun, aziz shaxmat ixlosmandlari! Efirda «Shaxmat olami». Taxtada {w} oq donalarni, {b} qora donalarni boshqaradi.",
      "Assalomu alaykum! Sizlar bilan sharhlovchi Azamat va hamkasbim Dilnoza. Bugun {w} va {b} o'rtasidagi partiyani birga kuzatamiz.",
      "Hurmatli tomoshabinlar, jonli efirdamiz! Oqlar — {w}, qoralar — {b}. Hakam soatni ishga tushirdi, partiya boshlandi.",
      "Xush kelibsiz! Bugungi uchrashuvda {w} oq donalar bilan birinchi yurish huquqiga ega. Raqibi — {b}.",
      "Assalomu alaykum, qadrli muxlislar! Zalda jimjitlik, hakam ishora berdi. {w} va {b}, omad yor bo'lsin!",
      "Studiyada Azamat va Dilnoza. Bugun bizni qiziqarli kurash kutmoqda: {w} oqlar bilan, {b} qoralar bilan."
    ], v);
    const b = say('startB', [
      "Salom, Azamat! Salom, tomoshabinlar! Yaqinda yurtdoshimiz Javohir Sindarov jahon tojini qo'lga kiritdi. Endi har bir partiyaga boshqacha ruh bilan qarayapmiz.",
      "Assalomu alaykum! Bugun men kuzatadigan narsa — kim birinchi bo'lib markazni egallaydi. Shaxmatda birinchi o'n yurish ko'p narsani hal qiladi.",
      "Salom! Azamat, sen bashorat qilishni yaxshi ko'rasan. Lekin men aytaman: bugun g'alabani bashorat emas, hisob-kitob hal qiladi.",
      "Assalomu alaykum! Ikkala o'yinchiga ham omad tilayman. Bugun chiroyli, toza shaxmat ko'ramiz degan umiddaman.",
      "Salom, aziz tomoshabinlar! Bir maslahat: partiya davomida biz bilan birga o'ylang. Qaysi yurish eng kuchli — siz ham toping.",
      "Assalomu alaykum! Jenevadagi jahon chempionatidan keyin shaxmatga qiziqish ikki baravar oshdi. Bugungi partiya ham shu ruhda bo'lsin.",
      "Salom! Men {fav} haqida yaxshi fikrdaman, lekin shaxmatda nom emas, yurish o'ynaydi."
    ], v);
    return [L('A', a, 'excited'), L('B', b + (chance(0.3) ? ` ${proverb()}, deganlaridek.` : ''), 'friendly')];
  }
  opening(name) {
    return [L('A', say('openA', [
      "Taxtada {n}. Bu boshlanish ko'p yillar davomida eng yuqori darajada sinalgan.",
      "{n}! Klassik tanlov. Nazariya bu yerda ancha chuqur.",
      "Diqqat, {n} o'ynalyapti. Jahon chempionatlarida ham ko'p uchragan boshlanish.",
      "Bu {n}. Ikkala tomon ham nazariyani yaxshi bilganga o'xshaydi.",
      "Mana, {n}. Endi qiziq: kim birinchi bo'lib kitobdagi yo'ldan chetga chiqadi?"
    ], { n: name }), 'excited'),
    L('B', say('openB', [
      "Boshlanishni yodlash oson, uning g'oyasini tushunish qiyin. Muhimi — rejani bilish.",
      "Bu boshlanishda markaz uchun kurash asosiy mavzu. Kim donalarini tezroq rivojlantirsa, o'sha yutadi.",
      "Men bu tizimni yaxshi ko'raman: o'yinchiga ham hujum, ham himoya imkonini beradi.",
      "Bu yerda eng ko'p uchraydigan xato — shohni markazda qoldirish. Ko'ramiz, ehtiyot bo'lisharmikin.",
      "Nazariya tugagan joyda haqiqiy shaxmat boshlanadi."
    ]), 'thinking')];
  }
  move(e) {
    const v = { w: e.moverName, o: e.oppName, p: NAME[e.type], P: cap1(NAME[e.type]), sq: e.to, best: e.best || 'boshqa yurish', Best: cap1(e.best || 'boshqa yurish'), cap: e.cap ? ACC[e.cap] : '' };
    if (e.mate) return [
      L('A', say('mateA', [
        "Mot! {w} g'alaba qozondi! Shohning qochadigan joyi qolmadi.",
        "Mana u — mot! Partiya tugadi, {w} g'olib!",
        "Mot! Zal qarsak chalyapti. {w} partiyani chiroyli yakunladi!",
        "Shohga mot! {w} — bugungi partiya g'olibi!",
        "Tamom, mot! {w} raqibining shohini qamal qildi va g'alabani qo'lga kiritdi!"
      ], v), 'excited'),
      L('B', say('mateB', [
        "Toza ish. {o} munosib kurashdi, lekin bugun omad {w} tomonida.",
        "Chiroyli yakun. {o}ga esa aytadiganim: bu partiyani albatta tahlil qilsin, xato qayerda ekanini topsin.",
        "Matni oldindan ko'rish — ustalik belgisi. {w} buni ko'rsatdi.",
        "Ana, shaxmat shunday: bitta noaniqlik va mot. {o}, tushkunlikka tushmang, keyingi partiya oldinda.",
        "Tabriklaymiz! {proverb}, deganlaridek."
      ], { ...v, proverb: proverb() }), 'grateful')];
    if (e.blunder) return [
      L('A', say('blunderA', [
        "Voy! Bu jiddiy xato! {w} {best} o'ynashi kerak edi.",
        "Ishonolmayapman! {w} qo'pol xato qildi. To'g'ri yo'l — {best}.",
        "Attang! Bu yurish pozitsiyani buzdi. {Best} ancha kuchli edi.",
        "Yo'q, yo'q! {w} hozir katta imkoniyatni qo'ldan berdi. Kompyuter {best} yurishini ko'rsatyapti.",
        "Mana bu xato partiyaning taqdirini hal qilishi mumkin. {Best} kerak edi!"
      ], v), 'angry'),
      L('B', say('blunderB', [
        "Hayajon, Azamat, hayajon. Katta partiyalarda ham bunday bo'ladi. Endi {o} buni ko'radimi?",
        "Rostini aytsam, ko'rib yuragim siqildi. {o} uchun esa bu — kutilmagan sovg'a.",
        "Shaxmatda bitta yurish butun mehnatni yo'qqa chiqaradi. {proverb}.",
        "Mana shuning uchun grossmeysterlar har bir yurishdan oldin tekshiradi: raqib nima qila oladi?",
        "Jenevada ham Gukesh vaqt tanqisligida shunday xato qilgan edi. Hamma inson, hamma xato qiladi.",
        "Endi {o} uchun eng muhimi — shoshmasdan, aniq o'ynash."
      ], { ...v, proverb: proverb() }), 'sarcastic')];
    if (e.cap) {
      const big = VALUE[e.cap] >= 5, mid = VALUE[e.cap] >= 3;
      const out = [L('A', say(big ? 'capBigA' : mid ? 'capMidA' : 'capA', big ? [
        "{P} raqibning {cap} oldi! Bu juda katta material.",
        "Voy-bo'! {cap} olindi! Kuchlar nisbati keskin o'zgardi.",
        "{w} raqibning {cap} olib qo'ydi! {o} uchun og'ir yo'qotish.",
        "Mana bu zarba! {P} {sq} katagida {cap} oldi."
      ] : mid ? [
        "{P} {sq} katagida {cap} oldi. Almashuv boshlandi.",
        "{w} {cap} oldi. Endi {o} javob qaytarishi kerak.",
        "{sq} katagida almashuv: {p} {cap} oldi.",
        "{P} {cap} urib oldi. Hisob-kitob qilingan qadam."
      ] : [
        "{P} {sq} katagida piyodani oldi.",
        "{w} bir piyodani yutdi.",
        "Piyoda olindi, {sq} katagida.",
        "{P} piyodani urib oldi. Kichik, lekin foydali material."
      ], v), big ? 'excited' : 'calm')];
      if (chance(big ? 0.9 : 0.4)) out.push(L('B', say(big ? 'capBigB' : 'capB', big ? [
        "Bunday material ustunligi bilan g'alaba qozonish texnika masalasi.",
        "{o} endi hujumga o'tib, murakkablashtirishi kerak. Oddiy o'yinda imkoniyat qolmadi.",
        "Katta material, lekin hali partiya tugamadi. Asosiysi — shohning xavfsizligi.",
        "Mana, raqibning eng kuchli donasi yo'qoldi. Endi {w} uchun soddalashtirish vaqti."
      ] : [
        "Oddiy almashuv. Endi kimning donasi faolroq qoladi — shuni kuzatamiz.",
        "Material teng, lekin pozitsiya o'zgardi. Ochiq chiziqlar paydo bo'lyapti.",
        "Almashuvdan keyin endshpilga yaqinlashyapmiz. Bu yerda texnika hal qiladi.",
        "Har bir piyoda muhim. Kapablanka aytganidek, endshpilda bitta piyoda — butun g'alaba.",
        "Aniq hisob. Hozircha ikkala tomon ham xavfsiz o'ynayapti."
      ], v), 'thinking'));
      return out;
    }
    if (e.castle) return [L('A', say('castleA', [
      "Rokirovka! {w} shohini xavfsiz joyga olib o'tdi.",
      "{w} rokirovka qildi. Shoh himoyada, ruh esa o'yinga kirdi.",
      "Mana, rokirovka. Klassik qoida bajarildi: avval xavfsizlik.",
      "Rokirovka! Endi {w}ning shohi piyodalar qalqoni ortida."
    ], v), 'friendly')].concat(chance(0.45) ? [L('B', say('castleB', [
      "To'g'ri qaror. Markazda qolgan shoh — hujum uchun nishon.",
      "Ehtiyotkorning boshi og'rimas, deganlaridek.",
      "Endi ruhlar bir-biri bilan bog'lanadi. Bu ham muhim.",
      "Rokirovkani kechiktirish ko'p partiyalarni boy berdirgan. Bu yerda vaqtida qilindi."
    ]), 'calm')] : []);
    if (e.promo) return [L('A', say('promoA', [
      "Piyoda oxirgi qatorga yetdi va farzinga aylandi!",
      "Yangi farzin! {w}ning piyodasi butun taxtani bosib o'tdi.",
      "Piyoda o'z yo'lini tugatdi. Endi u — farzin!"
    ], v), 'excited'), L('B', say('promoB', [
      "O'tib ketgan piyodani vaqtida to'xtatish kerak edi. {o} buni o'tkazib yubordi.",
      "Mana shuning uchun endshpilda piyodalar oltindan qimmat.",
      "Bir kun tug'ilgan qo'zichoq bir kunda qo'y bo'lmas, deyishadi. Lekin bu piyoda bo'ldi!"
    ], v), 'joking')];
    if (e.check) return [L('A', say('checkA', [
      "Shoh! {P} {sq} katagidan shohga hujum qildi.",
      "Shoh berildi! {o} endi himoyalanishi kerak.",
      "{w} shoh berdi. Qani, raqib qanday javob beradi?",
      "Shoh! Hujum davom etyapti.",
      "{P} bilan shoh. {o}ning shohi bezovta."
    ], v), 'excited')].concat(chance(0.4) ? [L('B', say('checkB', [
      "Shoh berish hali mot emas. Muhimi — shundan keyin nima bo'ladi.",
      "{o} vahimaga tushmasa bo'ldi. Javob topiladi.",
      "Bu shoh vaqt yutish uchun berildi, menimcha.",
      "Ba'zan eng yaxshi javob — shohni emas, donani to'sib qo'yish."
    ], v), 'thinking')] : []);
    if (e.great) return [L('A', say('greatA', [
      "Ajoyib yurish! {P} {sq} katagiga. Kompyuter ham aynan shu yurishni tanlaydi.",
      "Mana bu — ustalik! {w} eng kuchli davomni topdi.",
      "Zo'r! {P} {sq} ga. Grossmeyster darajasidagi qaror.",
      "Aniq va kuchli! {w} raqibiga bosimni oshiryapti."
    ], v), 'excited')].concat(chance(0.5) ? [L('B', say('greatB', [
      "Tan olaman, {w} bugun juda yaxshi o'ylayapti.",
      "Yetti o'lchab, bir kesdi. Ko'rinib turibdi.",
      "Shunday yurishlarni ko'rganda shaxmat san'at ekaniga yana bir bor ishonasan.",
      "Bu yurish menga Javohir Sindarovning Jenevadagi o'ynashini eslatdi: sokin, lekin zaharli."
    ], v), 'grateful')] : []);
    if (e.mistake) return [L('A', say('mistakeA', [
      "Hmm, {p} {sq} ga. Menimcha, bu eng yaxshi yurish emas. {Best} kuchliroq edi.",
      "Noaniqlik. {w} {best} yurishini o'tkazib yubordi.",
      "Bu yurish raqibga imkon beradi. {Best} aniqroq bo'lardi.",
      "Unchalik emas. Pozitsiyada {best} yaxshiroq ko'rinardi."
    ], v), 'thinking')].concat(chance(0.55) ? [L('B', say('mistakeB', [
      "Ha, {w} biroz shoshildi.",
      "Noaniqlik, lekin hali hammasi yo'qolgani yo'q.",
      "{proverb}, Azamat.",
      "Bunday yurishlar keyin endshpilda o'zini ko'rsatadi."
    ], { ...v, proverb: proverb() }), 'sarcastic')] : []);
    // a quiet move: sometimes a short remark
    if (chance(0.28)) return [L(chance(0.55) ? 'A' : 'B', say('quiet', [
      "{P} {sq} katagiga. Tinch, lekin foydali yurish.",
      "{w} {p}ni {sq} ga olib o'tdi. Pozitsiyani mustahkamlayapti.",
      "{P} {sq} ga chiqdi. Endi u markazga ta'sir qiladi.",
      "{w} shoshilmayapti. {P} {sq} ga.",
      "Rejali o'yin: {p} {sq} katagiga.",
      "{P} {sq} ga. Bu yurishning ma'nosi bir necha yurishdan keyin ochiladi.",
      "{w} kuchlarni yig'yapti. {P} {sq} da.",
      "Mana, {p} {sq} ga. Taxtada hali ham muvozanat."
    ], v), 'calm')];
    return [];
  }
  summary(v) {
    const adv = v.eval, a = Math.abs(adv), side = adv > 0 ? v.white : v.black, other = adv > 0 ? v.black : v.white;
    const vv = { s: side, o: other, fav: v.fav };
    const t = a < 0.6 ? say('sumEq', [
      "Hozircha kuchlar teng. Kim birinchi xato qilsa, o'sha qiyin ahvolga tushadi.",
      "Taxtada muvozanat. Ikkala tomon ham ehtiyotkor o'ynayapti.",
      "Baho teng. Bu yerda sabr va aniq hisob hal qiladi.",
      "Hech kim ustunlikka erisha olmayapti. Haqiqiy pozitsion kurash."
    ], vv) : a < 2.5 ? say('sumSmall', [
      "Tahlilimga ko'ra, {s} biroz ustunroq. Lekin {o} hali qaytishi mumkin.",
      "{s} tashabbusni qo'lga oldi. {o} ehtiyot bo'lishi kerak.",
      "Kompyuter bahosi {s} tomonida, lekin farq katta emas.",
      "{s}ning donalari faolroq. Bu kichik, lekin muhim ustunlik."
    ], vv) : say('sumBig', [
      "{s} katta ustunlikka erishdi. {o} uchun vaziyat og'ir.",
      "{s} g'alabaga yaqin. Endi faqat texnika qoldi.",
      "{o} qiyin ahvolda. Bu yerda faqat aniq himoya yordam beradi.",
      "Baho keskin: {s} hal qiluvchi ustunlikda."
    ], vv);
    const b = say('sumB', [
      "Lekin shaxmatda bitta xato hammasini o'zgartiradi.",
      "Raqamlar shuni ko'rsatyapti, lekin raqamlar shaxmat o'ynamaydi, odamlar o'ynaydi.",
      "Jenevada ham Gukesh bir partiyada g'alabaga yaqin edi, lekin Javohir saqlab qoldi. Hali erta.",
      "Hozir eng muhimi — vaqtni to'g'ri taqsimlash.",
      "Men hali ham {fav}ga ishonaman.",
      "{proverb}."
    ], { ...vv, proverb: proverb() });
    return [L('A', t, 'thinking'), L('B', b, 'calm')];
  }
  // while someone thinks: stories about the champions, tips, light talk
  filler(v) {
    const k = Math.random();
    if (k < 0.45) return draw('stories', STORIES).map(([w, t]) => L(w, t, w === 'A' ? 'excited' : 'friendly'));
    if (k < 0.7) { const c = draw('champs', CHAMPIONS); return c.talk.map(([w, t]) => L(w, t, 'friendly')); }
    if (k < 0.88) { const tp = draw('tips', TIPS); return [L('B', tp[0], 'curious'), L('A', tp[1], 'friendly')]; }
    return [L('A', say('think', [
      "{t} chuqur o'yga botdi. Pozitsiya murakkab.",
      "{t} vaqt sarflayapti. To'g'ri qiladi, bu yerda shoshilish xavfli.",
      "{t} hisob-kitob qilyapti. Variantlar ko'p.",
      "Zalda jimjitlik. {t} qaror qabul qilyapti."
    ], { t: v.thinker }), 'thinking'), L('B', say('thinkB', [
      "Grossmeysterlar bunday paytda o'n-o'n besh yurish oldinni ko'radi.",
      "O'ylash — shaxmatdagi eng qimmat narsa.",
      "Ba'zan bitta yaxshi o'ylangan yurish o'nta tez yurishdan foydali.",
      "{proverb}."
    ], { proverb: proverb() }), 'calm')];
  }
  // before a championship game: who is the opponent
  champIntro(c, me) {
    const first = L('A', `${c.n}-bosqich. Bugun ${me}ning raqibi — ${c.name}, ${c.land}. Jahon chempioni, ${c.years}.`, 'excited');
    return [first, ...c.talk.map(([w, t]) => L(w, t, 'friendly'))];
  }
  end(v) {
    if (v.result === 'draw') return [L('A', `Durang! ${({ pat: "Pat: shohning yuradigan joyi yo'q, lekin unga shoh berilmagan.", takror: "Bir xil pozitsiya uch marta takrorlandi.", '50': "Ellik yurish davomida hech narsa olinmadi.", kuch: "Mot qo'yish uchun kuch yetmaydi." })[v.reason] || "Ochko teng bo'lindi."} ${say('drawA', ["Ikkala tomon ham munosib kurashdi.", "Adolatli natija.", "Qattiq kurash, teng natija."])}`, 'friendly'),
      L('B', say('drawB', ["Durang ham natija. Ba'zan eng adolatli natija.", "Jahon chempionatlarida ham ko'p partiyalar durang bilan tugaydi. Jenevada birinchi to'rt partiya durang bo'lgan edi.", "Hech kim yutqazmadi. Ikkala o'yinchiga ham hurmat."]), 'calm')];
    if (v.reason === 'taslim') return [L('A', `${v.loser} taslim bo'ldi. ${v.winner} g'alaba qozondi!`, 'excited'),
      L('B', say('resignB', ["Taslim bo'lish ham jasorat. Vaqtida tan olish — sportchi odobi.", "Keyingi safar omad kulib boqsin.", "Mag'lubiyat ham dars. Asosiysi — xulosa chiqarish."]), 'calm')];
    return [];
  }
}

// short lessons the commentators share during the game
const TIPS = [
  ["Tomoshabinlar uchun bir maslahat: boshlanishda bitta donani ikki marta yurmang.", "To'g'ri, Dilnoza. Avval hamma donalarni chiqarish kerak, keyin hujum."],
  ["Bilasizmi, otni taxta chetiga qo'yish ko'pincha zaif hisoblanadi?", "Ha, chetdagi ot to'rtta katakni nazorat qiladi, markazdagisi esa sakkiztani."],
  ["Endshpilda shoh — kuchli dona. Uni o'yinga olib chiqish kerak.", "Kapablanka ham shuni ko'p takrorlagan: endshpilda shohni yashirmang, faol qiling."],
  ["Ruhlarni ochiq vertikallarga qo'yish kerak.", "Ha, yopiq chiziqdagi ruh — qafasdagi sher."],
  ["Har bir yurishdan oldin o'zingizga savol bering: raqib nima qilmoqchi?", "Petrosyan aynan shu savol bilan jahon chempioni bo'lgan. Profilaktika!"],
  ["Farzinni erta olib chiqmang. Raqib uni quvlab, donalarini tekin rivojlantiradi.", "Bu xatoni boshlovchilar juda ko'p qiladi. Sabr kerak."],
  ["Ikki fil — kuchli juftlik. Ochiq pozitsiyada ular ayniqsa xavfli.", "Ha, ikki fil xuddi ikki qaychi kabi taxtani kesib o'tadi."],
  ["O'tib ketgan piyoda — endshpildagi eng katta boylik.", "Nimtsovich aytgan: o'tib ketgan piyodani to'xtatib qo'yish kerak, uning oldiga dona qo'yib."],
  ["Vilka — bitta dona bilan ikki nishonga hujum. Ayniqsa ot vilkalari xavfli.", "Ha, ko'p partiyalar ot vilkasidan keyin tugaydi."],
  ["Bog'lash degani — dona qimirlay olmaydi, chunki ortida qimmatroq dona turibdi.", "Fil va ruhlar bilan bog'lash eng ko'p uchraydi. Juda kuchli usul."],
  ["Vaqtni to'g'ri taqsimlash ham mahorat. Ko'p chempionatlar soatda hal bo'lgan.", "Jenevadagi beshinchi partiyada ham vaqt tanqisligi katta rol o'ynagan."],
  ["Taslim bo'lishga shoshilmang. Ko'p partiyalar qiyin pozitsiyadan saqlab qolingan.", "To'g'ri. O'ninchi partiyada Javohir aynan shunday qilgan: himoyalanib, saqlab qolgan."]
];

/* ---------- TV news ---------- */
export function newsReport(v) {
  if (v.champion) return {
    title: `${v.winner.toUpperCase()} — YANGI JAHON CHEMPIONI!`,
    ticker: [`${v.winner} jahon shaxmat tojini qo'lga kiritdi`, `Hal qiluvchi partiyada ${v.loser} ${v.moves} yurishda mag'lub etildi`, `Muxlislar va ustozlar tabriklamoqda`, `Javohir Sindarovdan keyin yana bir o'zbek g'alabasi`],
    text: tidy(`${draw('newsOpen', ["Shoshilinch xabar!", "Diqqat, so'nggi xabar!", "Sport yangiliklari!"])} Hozirgina jahon chempionati hal qiluvchi partiyasi yakunlandi. ${v.winner} amaldagi chempion ${v.loser}ni ${v.moves} yurishda mag'lub etib, jahon shaxmat tojini qo'lga kiritdi. ${draw('newsChamp', ["Muxlislar g'olibni olqishlar bilan kutib olmoqda.", "Mamlakat bo'ylab tabriklar yog'ilmoqda.", "Mutaxassislar bu g'alabani tarixiy deb baholamoqda."])}`)
  };
  return {
    title: `${v.winner.toUpperCase()} G'ALABA QOZONDI!`,
    ticker: [`${v.winner} ${v.loser}ni yengdi`, `Partiya ${v.moves} yurish davom etdi`, v.round ? `Jahon chempionati: ${v.round}-bosqich yakunlandi` : `Mutaxassislar: «Yaxshi o'yin!»`],
    text: tidy(`${draw('newsOpen', ["Shoshilinch xabar!", "Diqqat, so'nggi xabar!", "Sport yangiliklari!"])} ${v.winner} bugungi partiyada ${v.loser}ni ${v.moves} yurishda mag'lub etdi. ${v.round ? `Bu g'alaba bilan u jahon chempionlari yo'lida ${v.round}-bosqichni zabt etdi.` : draw('newsTail', ["Mutaxassislar partiyani yuqori baholadi.", "Muxlislar g'olibni olqishlar bilan tabrikladi.", "Partiya oxirigacha keskin kurashda o'tdi."])}`)
  };
}

/* ---------- opening names ---------- */
const OPENINGS = [
  ['e4 e5 Nf3 Nc6 Bb5', 'Ispan partiyasi'], ['e4 e5 Nf3 Nc6 Bc4', 'Italyan partiyasi'], ['e4 e5 Nf3 Nc6 d4', "Shotland o'yini"], ['e4 e5 f4', 'Shoh gambiti'],
  ['e4 e5 Nf3 Nf6', 'Rus himoyasi'], ['e4 c5', 'Sitsiliya himoyasi'], ['e4 c5 Nf3 g6', 'Sitsiliya himoyasi, Tezlashtirilgan Ajdaho'], ['e4 e6', 'Fransuz himoyasi'], ['e4 c6', 'Karo-Kann himoyasi'], ['e4 d5', 'Skandinaviya himoyasi'],
  ['e4 d6', 'Pirs-Ufimsev himoyasi'], ['e4 Nf6', 'Alyoxin himoyasi'], ['e4 c5 c3', 'Sitsiliya himoyasi, Alapin tizimi'], ['d4 d5 c4', 'Farzin gambiti'], ['d4 Nf6 c4 g6', 'Shoh-hind himoyasi'], ['d4 Nf6 c4 e6 Nc3 Bb4', 'Nimso-hind himoyasi'],
  ['d4 f5', 'Golland himoyasi'], ['d4 d5 Bf4', 'London tizimi'], ['d4 Nf6 Bf4', 'London tizimi'], ['Nf3 d5 g3', 'Shoh-hind hujumi'], ['c4', 'Ingliz boshlanishi'], ['Nf3', 'Reti boshlanishi'], ['e4 e5', "Ochiq o'yin"], ['d4 d5', "Yopiq o'yin"]
];
export function openingName(sans) {
  const line = sans.map(s => s.replace(/[+#]/g, '')).join(' ');
  let best = null;
  for (const [seq, name] of OPENINGS) if ((line + ' ').startsWith(seq + ' ') || line === seq) if (!best || seq.length > best[0].length) best = [seq, name];
  return best;
}
