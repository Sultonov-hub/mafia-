// What the people in the game say: two commentators (Azamat and Dilnoza), the strict teacher and the TV news anchor.
// Lines are assembled from many pieces and remembered, so the same sentence is not heard again.
const pick = a => a[Math.floor(Math.random() * a.length)];
const chance = p => Math.random() < p;

export const NAME = { 1: 'piyoda', 2: 'ot', 3: 'fil', 4: 'ruh', 5: 'farzin', 6: 'shoh' };
export const ACC = { 1: 'piyodani', 2: 'otni', 3: 'filni', 4: 'ruhni', 5: 'farzinni', 6: 'shohni' };
export const TITLE = { 1: 'qilichboz piyoda', 2: 'yolqin tulpor', 3: 'sehrgar fil', 4: 'minora-ruh', 5: 'malika-farzin', 6: 'shoh' };
const VALUE = { 1: 1, 2: 3, 3: 3, 4: 5, 5: 9, 6: 0 };
const SIDE = { w: 'oqlar', b: 'qoralar' };

let used = new Set();
try { used = new Set(JSON.parse(localStorage.getItem('shaxmat.used') || '[]')); } catch (e) { }
function remember(t) { used.add(t); if (used.size > 1500) used = new Set([...used].slice(-900)); try { localStorage.setItem('shaxmat.used', JSON.stringify([...used])); } catch (e) { } }
// build a fresh sentence: try several combinations until one was never said
function fresh(gen) { let t = ''; for (let i = 0; i < 14; i++) { t = gen().replace(/\s+/g, ' ').replace(/\s([,.!?])/g, '$1').trim(); if (!used.has(t)) break; } remember(t); return t; }
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => v[k] !== undefined ? v[k] : m);

/* ---------- shared vocabulary ---------- */
const PROVERBS = [
  "Shoshgan qiz erga yolchimas", "Sabr tagi — sariq oltin", "Ko'z qo'rqoq, qo'l botir", "Har kimning o'z yo'rig'i bor",
  "Tuya ko'rdingmi — yo'q", "O'ylab gapir, o'ynab gapirma", "Yiqilganni tepma", "Oxirini o'ylagan oqil", "Bir yurishda ming mulohaza",
  "Ehtiyotkorning boshi og'rimas", "Yetti o'lchab, bir kes", "Yaxshi ot yo'lda bilinar", "Mehnat — baxt kaliti", "Bo'rini yo'qlasang, qulog'i ko'rinar",
  "Bir kun tug'ilgan qo'zichoq bir kunda qo'y bo'lmas", "Qoziqqa qoqilmasang, tog'ga qoqilmaysan", "Do'st boshga, dushman oyoqqa qaraydi",
  "Ishonganing tog' bo'lsin", "Qo'rqqanga qo'sha ko'rinar", "Ot aylanib qozig'ini topar", "Ko'p gap — eshakka yuk", "Bilmaganni so'rab o'rgangan olim",
  "Suv ko'rmay etik yechma", "Oz bo'lsin, soz bo'lsin", "Uyat o'limdan qattiq", "Yolg'izning ishi yurishmas", "Birlashgan o'zar, birlashmagan to'zar"
];
const LAUGH = ["Ha-ha-ha!", "Xa-xa!", "Hi-hi-hi!", "Ho-ho-ho!", "Ha-ha, voy!", "Kulgim qistayapti, ha-ha!"];
const WOW = ["Voy-bo'!", "Ana xolos!", "Iye!", "Vo ajab!", "Ura!", "Ey, xudoyim-ey!", "Qarang-a!", "Mana bu boshqa gap!", "Tomoshabinlar, ko'ryapsizmi?!", "Hayratda qoldim!"];
const HMM = ["Hmm...", "Xo'sh...", "Qiziq...", "Shunaqami...", "Ehh...", "Mayli...", "Ko'ramiz...", "Shu desangiz..."];
const FACTS = [
  "Bilasizmi, Samarqanddagi Afrosiyob shahar xarobalaridan qadimiy fil suyagidan yasalgan shaxmat donalari topilgan. Ular dunyodagi eng qadimgi donalardan hisoblanadi.",
  "Shaxmat Hindistonda «chaturanga» nomli o'yindan kelib chiqqan, keyin Eron orqali butun dunyoga tarqalgan. «Shoh mot» degan so'z «shoh o'ldi» degan ma'noni beradi.",
  "Shaxmat taxtasida oltmish to'rtta katak bor, lekin bir partiyadagi mumkin bo'lgan holatlar soni koinotdagi atomlardan ham ko'p ekan.",
  "Eng birinchi rasmiy jahon chempionati 1886-yilda bo'lib o'tgan.",
  "Kompyuter jahon chempionini birinchi marta 1997-yilda yutgan. O'shandan beri odamlar mashinalardan ham o'rganadi.",
  "Farzin qadimda eng kuchsiz dona bo'lgan, faqat bir katak diagonal yurgan. Keyinchalik u eng kuchli donaga aylangan.",
  "Rokirovka — bitta yurishda ikkita dona qimirlaydigan yagona qoida.",
  "Piyoda oxirgi qatorga yetsa, istalgan donaga aylanadi. Shuning uchun kichik piyodani hech qachon mensimang.",
  "Grossmeysterlar bir partiyada o'zi sezmagan holda bir necha kilogramm vazn yo'qotishi mumkin ekan, chunki miya juda ko'p kuch sarflaydi.",
  "Mumkin bo'lgan eng qisqa mat ikki yurishda bo'ladi, uni «ahmoq mati» deyishadi."
];
const JOKES = [
  "Bir shaxmatchi doktorga boribdi: «Doktor, kechasi uxlay olmayapman, ko'zimni yumsam, ot g-harfi shaklida yuraveradi!»",
  "Mening ham shaxmat bo'yicha unvonim bor: «Uydagi chempion». Raqiblarim — mushugim va kichkina ukam.",
  "Shaxmatchi uylanayotganda ham rokirovka qilarmish: shohini xavfsiz burchakka olib qochib.",
  "Shaxmatchilar nega piknikka bormaydi? Chunki u yerda ham «taxta» bo'lsa, o'tirib o'ynab ketishadi!",
  "Farzinni yo'qotgan shaxmatchi uyiga borib, xotiniga gul olib boribdi. Hech bo'lmasa bitta farzini qolsin-da!",
  "Qaysidir kuni ot g-harfi bilan yurishdan charchab, to'g'ri yurmoqchi bo'libdi. Hakam darrov sariq kartochka ko'rsatibdi.",
  "Fil bir umr qiyshiq yurgani uchun psixologga boribdi. Psixolog: «Siz qiyshiq emassiz, siz diagonalsiz!» debdi."
];

/* ---------- the two commentators ---------- */
export class Commentary {
  constructor() { this.lastFiller = 0; }
  // returns [{who:'A'|'B', text, emo}]
  start(v) {
    const a = fresh(() => `${pick(["Assalomu alaykum, aziz tomoshabinlar!", "Xayrli kun, shaxmat ishqibozlari!", "Salom-salom, qadrli muxlislar!", "Efirda «Shaxmat jangi» ko'rsatuvi!"])} ${pick(["Studiyada men, Azamat,", "Mikrofon oldida Azamat,", "Sizlar bilan Azamat,"])} ${pick(["va mening hamkasbim Dilnoza.", "va o'tkir tilli hamkasbim Dilnoza.", "va hamisha haq bo'lishni yaxshi ko'radigan Dilnoza."])} ${pick(["Bugun taxtada", "Hozir sehrli taxtada", "Mana, zalda"])} ${v.white} ${pick(["oq qo'shinni,", "oq marmar qo'shinini,"])} ${v.black} esa ${pick(["qora qo'shinni boshqaradi!", "obsidian qora qo'shinga qo'mondonlik qiladi!"])}`);
    const b = fresh(() => `${pick(["Salom, Azamat!", "Assalomu alaykum!", "Salom, aziz tomoshabinlar!"])} ${pick([`Mening bashoratim: ${v.fav} g'alaba qozonadi.`, `Kim yutishini bilmayman, lekin bitta narsa aniq: kimdir yutqazadi.`, `Bugun taxtada qon emas, lekin juda ko'p sehr to'kiladi.`, `Azamat, sen yana bashorat qilib, yana adashasanmi?`, `Umid qilamanki, bugun hech kim farzinini bekorga bermaydi.`])} ${chance(0.5) ? pick(PROVERBS) + ', deganlaridek.' : ''}`);
    return [{ who: 'A', text: a, emo: 'excited' }, { who: 'B', text: b, emo: chance(0.5) ? 'joking' : 'sarcastic' }];
  }
  opening(name, v) {
    return [{ who: 'A', text: fresh(() => `${pick(["Qarang!", "Ana!", "Diqqat!"])} ${pick(["Bu", "Taxtada"])} ${name}! ${pick(["Klassika!", "Qadimiy va mashhur boshlanish!", "Nazariyani yaxshi bilar ekan!", "Kitobdagidek o'ynayapti!"])}`), emo: 'excited' },
      { who: 'B', text: fresh(() => `${name}... ${pick(["Men bu boshlanishni uxlab yotib ham o'ynayman.", "Muhimi — boshlanish emas, oxiri.", "Yaxshi tanlov, faqat davomini ham bilsa bo'ldi.", "Kitob yodlash bir narsa, uni tushunish boshqa narsa."])}`), emo: 'sarcastic' }];
  }
  move(e) {
    const out = [], who = e.moverName, opp = e.oppName, piece = TITLE[e.type], sq = e.to;
    const sw = e.swing;   // eval change for the mover in pawns (negative = worse)
    if (e.mate) {
      out.push({ who: 'A', text: fresh(() => `${pick(["MAT!", "MAAAT!", "Shoh mot!"])} ${pick(WOW)} ${who} ${pick(["g'alaba qozondi!", "partiyani yutdi!", "raqibining shohini taslim qildi!"])} ${pick(["Qanday tugatish!", "Bu partiya tarixga kiradi!", "Zal o'rnidan turib qarsak chalyapti!"])}`), emo: 'excited' });
      out.push({ who: 'B', text: fresh(() => `${pick(["Tan olaman,", "Gap yo'q,", "Ha, bu safar"])} ${pick(["chiroyli mat bo'ldi.", "toza ish.", "shohning boradigan joyi qolmadi."])} ${opp}ga esa ${pick(["maslahatim: kitob o'qisin.", "sabr tilayman.", "qayta urinishni maslahat beraman."])} ${pick(PROVERBS)}.`), emo: 'joking' });
      return out;
    }
    if (e.blunder) {
      out.push({ who: 'A', text: fresh(() => `${pick(["Yo'q-yo'q-yo'q!", "Voy, nima qildi?!", "Qo'pol xato!", "Ey, attang!"])} ${who} ${pick(["qo'pol xato qildi!", "o'z qo'li bilan o'ziga chuqur qazidi!", "hozir katta xatoga yo'l qo'ydi!"])} ${e.best ? pick([`To'g'ri yo'l — ${e.best}!`, `${e.best} yurish kerak edi-ku!`]) : ''}`), emo: 'angry' });
      out.push({ who: 'B', text: fresh(() => `${pick(LAUGH)} ${pick([`${who} bugun raqibiga sovg'a ulashyapti.`, `Mana shunaqa bo'ladi, shoshilsang.`, `Bu yurishni ko'rib mening ham yuragim og'rib ketdi.`, `${opp} hozir ichida raqs tushyapti.`])} ${pick(PROVERBS)}, deganlaridek.`), emo: 'sarcastic' });
      return out;
    }
    if (e.cap) {
      const how = { 1: ["qilichi bilan chopib tashladi", "qilichining bir zarbi bilan yo'q qildi"], 2: ["tuyog'i bilan bosib yanchib tashladi", "sakrab tushib, yer bilan yakson qildi"], 3: ["sehrli o'q bilan kulga aylantirdi", "hassasidan otilgan nur bilan yo'q qildi"], 4: ["olovli o'q bilan urib tushirdi", "minorasidan olov otib vayron qildi"], 5: ["chaqmoq urdirib parchaladi", "sehrli chaqmoq bilan tilka-pora qildi"], 6: ["shohona qilichi bilan ikkiga bo'ldi", "o'zi jangga kirib, qilich bilan urdi"] };
      const big = VALUE[e.cap] >= 5;
      out.push({ who: 'A', text: fresh(() => `${big ? pick(WOW) : pick(["Ana!", "Zarba!", "Qarang!"])} ${piece} ${ACC[e.cap]} ${pick(how[e.type])}! ${big ? pick([`Bu juda katta yo'qotish ${opp} uchun!`, "Taxtada kuchlar nisbati o'zgardi!"]) : pick(["", "Almashuv boshlandi.", `${who} hujumga o'tyapti!`])}`), emo: big ? 'excited' : 'joking' });
      if (chance(big ? 0.9 : 0.55)) out.push({ who: 'B', text: fresh(() => big ? `${pick(["Ana endi o'yin boshqacha bo'ladi.", `${opp} buni kechirmaydi.`, "Bu yo'qotishdan keyin tiklanish qiyin."])} ${chance(0.5) ? pick(PROVERBS) + '.' : ''}` : pick([`Oddiy almashuv, Azamat, buncha baqirma.`, `${pick(HMM)} ${opp} javob qaytarishi kerak.`, `Piyodalar ham inson-ku, ularga ham achinaman.`, `Hisob-kitob qilib olgan bo'lsa yaxshi.`, `${pick(LAUGH)} Azamat har bir olishda yoshlikdagi futbolini eslaydi.`])), emo: big ? 'thinking' : 'sarcastic' });
      return out;
    }
    if (e.castle) {
      out.push({ who: 'A', text: fresh(() => `${pick(["Rokirovka!", "Shoh qasrga yashirindi!"])} ${who} ${pick(["shohini xavfsiz joyga olib qochdi.", "shohini minora ortiga yashirdi.", "uyni tartibga keltiryapti."])}`), emo: 'friendly' });
      if (chance(0.5)) out.push({ who: 'B', text: fresh(() => pick(["Aqlli qaror. Shoh markazda yolg'iz qolsa, sovuq qotadi.", "Ehtiyotkorning boshi og'rimas, deganlaridek.", "Endi minora ham jangga qo'shiladi."])), emo: 'calm' });
      return out;
    }
    if (e.promo) {
      out.push({ who: 'A', text: fresh(() => `${pick(WOW)} ${pick(["Piyoda oxirgi qatorga yetdi!", "Kichkina piyoda katta orzusiga yetdi!"])} ${pick(["U endi malika-farzin!", "Yangi farzin tug'ildi!"])} ${pick(["Mana sizga Zolushka hikoyasi!", "Tarixiy lahza!"])}`), emo: 'excited' });
      out.push({ who: 'B', text: fresh(() => pick(["Bir kun tug'ilgan qo'zichoq bir kunda qo'y bo'lmas, deydi. Lekin bu piyoda bo'ldi!", "Hech kimni kichik deb kamsitmang, ana ko'rdingizmi?", `${opp} bu piyodani vaqtida to'xtatishi kerak edi.`])), emo: 'joking' });
      return out;
    }
    if (e.check) {
      out.push({ who: 'A', text: fresh(() => `${pick(["Shoh!", "Shohga hujum!", "Kisht!"])} ${piece} ${pick(["shohga tahdid qilyapti!", "shohning yoqasidan oldi!", "shohni qochishga majbur qilyapti!"])}`), emo: 'excited' });
      if (chance(0.5)) out.push({ who: 'B', text: fresh(() => pick(["Shoh berish — hali mat degani emas, Azamat.", `${opp} vahimaga tushmasa bo'ldi.`, "Qochadigan joy bor, xavotir olmang.", `${pick(HMM)} Bu hujum davom etadimi?`])), emo: 'thinking' });
      return out;
    }
    if (e.great) {
      out.push({ who: 'A', text: fresh(() => `${pick(["Ajoyib yurish!", "Zo'r!", "Bu ustalik!"])} ${piece} ${sq}ga! ${pick(["Mana bu — grossmeyster fikri!", "Eng kuchli davom!", "Kompyuter ham shu yurishni tanlardi!"])}`), emo: 'excited' });
      if (chance(0.5)) out.push({ who: 'B', text: fresh(() => pick([`Tan olaman, ${who} bugun yaxshi o'ylayapti.`, "Ha, bunisi yaxshi chiqdi. Hatto men ham qarshi gap topolmayapman.", "Yetti o'lchab bir kesdi, ko'rinib turibdi."])), emo: 'grateful' });
      return out;
    }
    if (e.mistake) {
      out.push({ who: 'A', text: fresh(() => `${pick(HMM)} ${piece} ${sq}ga... ${pick(["Menimcha, bu eng yaxshi yurish emas.", "Bu yerda yaxshiroq yo'l bor edi.", "Bu yurish raqibga imkon beradi."])}`), emo: 'thinking' });
      if (chance(0.6)) out.push({ who: 'B', text: fresh(() => pick([`Ha, ${who} biroz shoshildi.`, "Noaniqlik. Lekin hali hammasi yo'qolgani yo'q.", `${pick(PROVERBS)}, Azamat.`])), emo: 'sarcastic' });
      return out;
    }
    // a quiet move: only sometimes, and sometimes a little banter
    if (chance(0.3)) {
      const lines = [
        () => `${piece} ${sq}ga ${pick(["chiqdi.", "o'tdi.", "joylashdi.", "qadam tashladi."])} ${pick(["Tinch, lekin foydali yurish.", "Pozitsiyani mustahkamlayapti.", "Kuchlarni yig'yapti.", "Hozircha jim-jitlik."])}`,
        () => `${who} ${pick(["shoshilmayapti.", "o'ylab o'ynayapti.", "rejasini amalga oshiryapti."])} ${piece} ${sq}ga.`,
      ];
      out.push({ who: chance(0.6) ? 'A' : 'B', text: fresh(pick(lines)), emo: 'calm' });
    }
    return out;
  }
  // every few moves: who is better
  summary(v) {
    const adv = v.eval, a = Math.abs(adv), side = adv > 0 ? v.white : v.black, other = adv > 0 ? v.black : v.white;
    let t;
    if (a < 0.6) t = fresh(() => `${pick(["Hozircha kuchlar teng.", "Taxtada muvozanat.", "Hech kim ustunlikka erisholmayapti."])} ${pick(["Jang endi boshlanyapti.", "Kim birinchi xato qilsa, o'sha yutqazadi.", "Asablar sinovi!"])}`);
    else if (a < 2.5) t = fresh(() => `${pick(["Menimcha,", "Tahlilimga ko'ra,", "Kompyuter bahosi bo'yicha"])} ${side} ${pick(["biroz ustunroq.", "yaxshiroq o'ynayapti.", "tashabbusni qo'lga oldi."])} ${other} ${pick(["ehtiyot bo'lishi kerak.", "hali qaytishi mumkin."])}`);
    else t = fresh(() => `${side} ${pick(["katta ustunlikka erishdi!", "g'alabaga yaqin!", "raqibini bosib qo'ydi!"])} ${other} uchun ${pick(["mo'jiza kerak.", "endi faqat himoyalanish qoldi.", "vaziyat og'ir."])}`);
    const b = fresh(() => pick([`${pick(HMM)} Lekin shaxmatda bitta xato hammasini o'zgartiradi.`, `Men esa hali ham ${v.fav}ga ishonaman.`, `Ha, raqamlar shuni ko'rsatyapti. Lekin raqamlar shaxmat o'ynamaydi.`, `${pick(PROVERBS)}.`]));
    return [{ who: 'A', text: t, emo: 'thinking' }, { who: 'B', text: b, emo: 'sarcastic' }];
  }
  // while waiting: stories, jokes, banter
  filler(v) {
    const k = Math.random();
    if (k < 0.33) { const j = pick(JOKES); return [{ who: 'A', text: fresh(() => `${pick(["Dilnoza, bitta latifa aytaymi?", "Kutib turgunimizcha bir hazil:", "Bir latifa esimga tushdi:"])} ${j}`), emo: 'joking' }, { who: 'B', text: fresh(() => `${pick(LAUGH)} ${pick(["Azamat, bu latifani o'tgan haftada ham aytgansan.", "Mayli, kulib qo'ydim, xursand bo'l.", "Sen sharhlovchi emas, masxarabozsan-ku!"])}`), emo: 'joking' }]; }
    if (k < 0.66) return [{ who: 'B', text: fresh(() => `${pick(["Tomoshabinlar uchun qiziq fakt.", "Bilasizmi?", "Bir qiziq narsa aytay."])} ${pick(FACTS)}`), emo: 'curious' }, { who: 'A', text: fresh(() => pick(["Voy, buni bilmas ekanman!", "Dilnoza, sen qayerdan bunchalik ko'p narsa bilasan?", "Ana shuning uchun men seni yaxshi ko'raman, aqlli hamkasbim!"])), emo: 'surprised' }];
    return [{ who: 'A', text: fresh(() => `${v.thinker} ${pick(["chuqur o'yga botdi.", "o'ylanib qoldi.", "hisob-kitob qilyapti."])} ${pick(["Bu jimlik bejiz emas.", "Ichida bo'ron bo'lyapti.", "Nimadir tayyorlayapti."])}`), emo: 'thinking' }, { who: 'B', text: fresh(() => pick(["O'ylasin, o'ylash bepul.", `${pick(PROVERBS)}.`, "Azamat, sen ham bir oz o'ylab gapirsang yomon bo'lmasdi.", "Ha, o'ylash — shaxmatdagi eng kam uchraydigan hunar."])), emo: 'sarcastic' }];
  }
  end(v) {
    if (v.result === 'draw') return [{ who: 'A', text: fresh(() => `${pick(["Durang!", "Tinchlik!"])} ${pick({ pat: ["Pat! Shohning yuradigan joyi yo'q, lekin shoh ham berilmagan!"], takror: ["Bir xil holat uch marta takrorlandi."], '50': ["Ellik yurish davomida hech narsa olinmadi."], kuch: ["Mat qo'yish uchun kuch yetmaydi."], kelishuv: ["O'yinchilar qo'l berib ko'rishdi."] }[v.reason] || ["Ochko teng bo'lindi."])} ${pick(["Do'stlik g'alaba qozondi!", "Ikkala tomon ham munosib kurashdi."])}`), emo: 'friendly' }, { who: 'B', text: fresh(() => pick(["Durang ham natija. Ba'zan eng adolatli natija.", "Hech kim yutqazmadi — hech kim yutmadi. Falsafa!", `${pick(PROVERBS)}.`])), emo: 'calm' }];
    if (v.reason === 'taslim') return [{ who: 'A', text: fresh(() => `${v.loser} ${pick(["taslim bo'ldi!", "oq bayroq ko'tardi!"])} ${v.winner} ${pick(["g'alaba qozondi!", "partiyani yutdi!"])}`), emo: 'excited' }, { who: 'B', text: fresh(() => pick(["Taslim bo'lish ham jasorat.", "Yiqilganni tepma, deydilar. Men tepmayman.", "Keyingi safar omad kulib boqsin."])), emo: 'calm' }];
    if (v.reason === 'vaqt') return [{ who: 'A', text: fresh(() => `${v.loser}ning ${pick(["vaqti tugadi!", "soati to'xtadi!"])} ${v.winner} yutdi!`), emo: 'excited' }, { who: 'B', text: fresh(() => "Vaqt — oltin, deganlari shu-da."), emo: 'sarcastic' }];
    return [];
  }
}

/* ---------- the strict teacher ---------- */
export class Teacher {
  constructor(strict = true) { this.strict = strict; }
  hello(name) {
    return fresh(() => this.strict
      ? `${pick(["Xo'sh,", "Qani,", "Hmm,"])} ${name}! ${pick(["Men Ustoz Qahhorman.", "Men — Qahhor ustoz. Meni jahldor deyishadi, to'g'ri deyishadi."])} ${pick(["Mening darsimda xato qilish mumkin, lekin ikki marta bir xil xato qilish — mumkin emas!", "Har bir yurishingni ko'rib turaman. Bekorchi yurish qilsang — baqiraman!", "Shaxmat — bu intizom. Quloq sol, o'yla, keyin yur!"])} ${pick(["Uchta qoida: markazni egalla, donalarni chiqar, shohni rokirovka bilan yashir!", "Esingda bo'lsin: avval otlar va fillar, keyin farzin. Shoh esa tezroq rokirovka qilsin!"])}`
      : `Salom, ${name}! Men Ustoz Qahhorman. Birga o'rganamiz. Markazni egalla, donalaringni chiqar va shohni rokirovka bilan xavfsiz qil. Xato qilsang, tushuntirib beraman.`);
  }
  // r: { grade:'blunder'|'mistake'|'inaccuracy'|'good'|'best', best, threat, principle, losePiece, mateThreat }
  react(r) {
    const S = this.strict;
    if (r.grade === 'blunder') return { emo: 'angry', undo: true, text: fresh(() => `${S ? pick(["Nima qilding?!", "Bu nimasi?!", "Ey, tavba!", "Ko'zing qayerda?!", "Yo'q, yo'q, YO'Q!"]) : pick(["Voy, bu xato bo'ldi.", "To'xta, bu yaxshi emas."])} ${r.mateThreat ? `Bu yurishdan keyin senga mat bo'ladi! ${r.threat ? r.threat + ' — va tamom!' : ''}` : r.losePiece ? `${ACC[r.losePiece][0].toUpperCase() + ACC[r.losePiece].slice(1)} bekorga berding! ${r.threat ? 'Raqib ' + r.threat + ' yurib, uni olib ketadi.' : ''}` : 'Pozitsiyangni butunlay buzding!'} ${r.best ? pick([`To'g'ri yurish — ${r.best}!`, `Bu yerda ${r.best} yurish kerak edi!`]) : ''} ${S ? pick(["Qaytar! Qaytadan o'yla!", "Ortga qaytar va yana bir bor o'yla!", "Qaytar dedim! O'ylab yur!"]) : "Keling, ortga qaytaramiz va yana o'ylab ko'ramiz."}`) };
    if (r.grade === 'mistake') return { emo: 'annoyed', undo: S, text: fresh(() => `${S ? pick(["Hmm! Yaxshi emas.", "Yo'q, bu zaif yurish.", "Shoshilding!"]) : pick(["Bu unchalik yaxshi emas.", "Yaxshiroq yo'l bor edi."])} ${r.principle || ''} ${r.best ? pick([`${r.best} yurish ancha kuchliroq edi.`, `Men ${r.best} yurardim.`]) : ''} ${S ? pick(["Qaytar, yana o'yla.", "Ortga qaytar!"]) : ''}`) };
    if (r.grade === 'inaccuracy') return { emo: 'thinking', undo: false, text: fresh(() => `${pick(["Mayli, o'tadi.", "Chidasa bo'ladi.", "Unchalik emas, lekin o'tkazib yuboraman."])} ${r.principle || (r.best ? `Lekin ${r.best} yurish aniqroq edi.` : '')}`) };
    if (r.grade === 'best') return { emo: S ? 'grateful' : 'happy', undo: false, text: fresh(() => S ? `${pick(["Ana!", "Mana shunday!", "Hmm... yaxshi."])} ${pick(["Eng kuchli yurishni topding.", "To'g'ri yurish.", "Ko'rdingmi, o'ylasang bo'larkan-ku!"])} ${pick(["Lekin maqtanma!", "Shunday davom et.", "Burningni ko'tarma, o'yin hali tugamadi."])}` : `${pick(["Barakalla!", "Zo'r!", "Ajoyib!"])} Eng yaxshi yurishni topdingiz.`) };
    if (r.principle) return { emo: 'annoyed', undo: false, text: fresh(() => `${S ? pick(["Hoy!", "Eshit!", "Quloq sol!"]) : "Bir maslahat:"} ${r.principle}`) };
    return null;   // a decent move: the teacher keeps quiet
  }
  oppMove(e) {   // comment on the opponent's threat
    if (e.check) return fresh(() => `${pick(["Shoh berildi!", "Ehtiyot bo'l, shohingga hujum!"])} ${pick(["Shohni himoya qil!", "Qochishni yoki to'sishni o'yla!"])}`);
    if (e.cap && VALUE[e.cap] >= 3) return fresh(() => `${pick(["Ko'rdingmi?", "Mana oqibati!"])} ${ACC[e.cap]} yo'qotding. ${pick(["Keyingi safar donalaringni himoyasiz qoldirma!", "Har doim tekshir: qaysi donang himoyasiz?"])}`);
    return null;
  }
  hint(best) { return fresh(() => `${this.strict ? pick(["Mayli, bitta yordam beraman.", "Mana, oxirgi marta yordam."]) : "Yordam:"} ${pick([`${best} haqida o'ylab ko'r.`, `Men ${best} yurardim.`])} ${this.strict ? "Lekin keyingi safar o'zing top!" : ''}`); }
  end(won) {
    return fresh(() => won
      ? (this.strict ? `${pick(["Hmm... Yutding.", "Mana, yutding!"])} ${pick(["Yomon emas. Lekin hali o'rganadigan narsa ko'p.", "Men senga baqirib bekorga ovora bo'lmagan ekanman.", "Bugun men xursandman, lekin buni hech kimga aytma!"])}` : "Tabriklayman! Siz ajoyib o'ynadingiz!")
      : (this.strict ? `${pick(["Yutqazding.", "Ana ko'rdingmi?"])} ${pick(["Xafa bo'lma, xatolaringdan o'rgan!", "Har bir mag'lubiyat — dars. Ertaga yana kelasan!", "Yig'lama! Chempionlar ham yutqazgan."])}` : "Hechqisi yo'q, har bir mag'lubiyat — yangi dars. Yana o'ynaymiz!"));
  }
}

/* ---------- TV news ---------- */
export function newsReport(v) {
  if (v.champion) return {
    title: `${v.winner.toUpperCase()} — YANGI JAHON CHEMPIONI!`,
    ticker: [`${v.winner} xalqaro shaxmat tojini qo'lga kiritdi`, `Finalda ${v.loser} ${v.moves} yurishda mag'lub etildi`, `Butun mamlakat bayram qilmoqda`, `Muxlislar va ustozlar tabriklamoqda`, `Jahon matbuoti: «Sharqdan yangi yulduz chiqdi!»`],
    text: fresh(() => `${pick(["Shoshilinch xabar!", "Tarixiy voqea!", "Diqqat, shoshilinch xabar!"])} ${pick(["Bugun jahon shaxmatida tarixiy kun.", "Hozirgina jahon chempionati finali yakunlandi."])} ${v.winner} ${v.loser}ni ${v.moves} yurishda mag'lub etib, ${pick(["yangi jahon chempioni bo'ldi!", "xalqaro shaxmat tojini qo'lga kiritdi!"])} ${pick(["Muxlislar ko'chalarga chiqib bayram qilmoqda.", "Mamlakat bo'ylab tabriklar yog'ilmoqda.", "Zal bir necha daqiqa davomida qarsak chaldi."])} ${pick(["Biz yangi chempionni chin dildan tabriklaymiz!", "Bu g'alaba avlodlarga ilhom bo'ladi!"])}`)
  };
  return {
    title: `${v.winner.toUpperCase()} G'ALABA QOZONDI!`,
    ticker: [`${v.winner} ${v.loser}ni yengdi`, `Partiya ${v.moves} yurish davom etdi`, v.round ? `Jahon chempionati: ${v.round}-bosqich yakunlandi` : `Mutaxassislar: «Ajoyib o'yin!»`, `Sharhlovchilar hayratda`],
    text: fresh(() => `${pick(["Shoshilinch xabar!", "Sport yangiliklari!", "Diqqat, so'nggi xabar!"])} ${v.winner} ${pick(["bugungi shiddatli partiyada", "sehrli taxtadagi jangda"])} ${v.loser}ni ${v.moves} yurishda mag'lub etdi. ${v.round ? `Bu g'alaba bilan u jahon chempionatining keyingi bosqichiga yo'l oldi.` : pick(["Mutaxassislar bu o'yinni yilning eng yaxshi partiyalaridan biri deb atamoqda.", "Muxlislar g'olibni olqishlar bilan kutib oldi."])}`)
  };
}

/* ---------- opening names ---------- */
const OPENINGS = [
  ['e4 e5 Nf3 Nc6 Bb5', 'Ispan partiyasi'], ['e4 e5 Nf3 Nc6 Bc4', 'Italyan partiyasi'], ['e4 e5 Nf3 Nc6 d4', 'Shotland o\'yini'], ['e4 e5 f4', 'Shoh gambiti'],
  ['e4 e5 Nf3 Nf6', 'Rus himoyasi'], ['e4 c5', 'Sitsiliya himoyasi'], ['e4 e6', 'Fransuz himoyasi'], ['e4 c6', 'Karo-Kann himoyasi'], ['e4 d5', 'Skandinaviya himoyasi'],
  ['e4 d6', 'Pirs-Ufimsev himoyasi'], ['e4 Nf6', 'Alyoxin himoyasi'], ['d4 d5 c4', 'Farzin gambiti'], ['d4 Nf6 c4 g6', 'Shoh-hind himoyasi'], ['d4 Nf6 c4 e6 Nc3 Bb4', 'Nimso-hind himoyasi'],
  ['d4 f5', 'Golland himoyasi'], ['d4 d5 Bf4', 'London tizimi'], ['d4 Nf6 Bf4', 'London tizimi'], ['c4', 'Ingliz boshlanishi'], ['Nf3', 'Reti boshlanishi'], ['e4 e5', 'Ochiq o\'yin'], ['d4 d5', 'Yopiq o\'yin']
];
export function openingName(sans) {
  const line = sans.map(s => s.replace(/[+#]/g, '')).join(' ');
  let best = null;
  for (const [seq, name] of OPENINGS) if ((line + ' ').startsWith(seq + ' ') || line === seq) if (!best || seq.length > best[0].length) best = [seq, name];
  return best;
}
