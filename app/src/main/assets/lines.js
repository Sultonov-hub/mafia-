// Ustozning tayyor gaplari. Hammasi oldindan yozilgan ovozda.
(function (root) {
'use strict';
var P = {
hello: ["Assalomu alaykum! Boshladik.", "Keling, gapirishni boshlaymiz.", "Xush kelibsiz. Bugun ko'proq siz gapirasiz."],
how: ["Qoidamiz oddiy: men aytaman, siz signaldan keyin takrorlaysiz. Qaytarish kerak bo'lsa, {repeat} deng. Keyingisiga o'tish uchun {next} deng. Telefonga tegishingiz shart emas."],
first: ["Birinchi gap."], more: ["Keyingi gap.", "Davom etamiz.", "Yana bitta.", "Endi bunisi."], last: ["Oxirgi gap."],
rep: ["Takrorlang.", "Endi siz ayting.", "Navbat sizga.", "Qani, eshitaylik."],
good: ["Zo'r!", "Barakalla!", "Juda yaxshi.", "Mana bu boshqa gap!", "Aniq va tushunarli.", "Qoyil!"],
ok: ["Yaxshi, tushunarli.", "Bo'ldi, o'tdi. Yanada dadilroq ayting.", "Yomon emas."],
fixed: ["Mana, endi to'g'ri chiqdi!", "Ko'rdingizmi, bo'lar ekan-ku!", "Endi boshqa gap. Barakalla!"],
word: ["Deyarli. Mana bu so'zga e'tibor bering.", "Bitta so'z aniq chiqmadi. Eshiting.", "Shu so'zni tuzatamiz."],
whole: ["Endi butun gapni yana ayting.", "Butun gap bilan yana bir marta."],
many: ["Shoshildingiz. Sekin eshiting, keyin qaytaring.", "Gap hali to'liq chiqmadi. Yana bir marta sekin eshiting."],
none: ["Ovozingizni eshitmadim. Signaldan keyin balandroq ayting.", "Hech narsa eshitilmadi. Telefonni og'zingizga yaqinroq tuting."],
later: ["Mayli, bunisiga keyin qaytamiz. Takrorlashga yozib qo'ydim.", "Hozircha qoldiramiz. Takrorlashda yana chiqadi."],
skip: ["Mayli, o'tamiz."],
recall: ["Endi yordamsiz. Men o'zbekcha aytaman, siz inglizchasini aytasiz."],
say: ["Inglizcha ayting:", "Buni qanday deysiz?", "Inglizchasi?"],
right: ["To'g'risi mana bunday.", "Eshiting, mana bunday aytiladi."],
talk: ["Endi savol beraman. O'zingiz haqingizda, to'liq gap bilan javob bering."],
qmean: ["Savolning ma'nosi:"],
short: ["Juda qisqa bo'ldi. Bitta so'z emas, to'liq gap kerak.", "Qisqa. Yana bitta gap qo'shing, masalan, sababini ayting."],
fine: ["Yaxshi, gap tuza olyapsiz.", "Javobingiz to'liq chiqdi. Zo'r.", "Yaxshi javob."],
model: ["Yana shunday desa ham bo'ladi:", "Namuna eshiting:", "Men bunday degan bo'lardim:"],
end3: ["Dars tugadi. Bugun juda ravon gapirdingiz, shu tezlikda davom eting!"],
end2: ["Dars tugadi. Yaxshi ishladingiz. Qiynalgan gaplaringiz takrorlashda kutib turibdi."],
end1: ["Dars tugadi. Bugun qiyin bo'ldi, bu tabiiy. Ertaga shu darsni yana bir marta o'ting, farqini o'zingiz sezasiz."],
endfast: ["Dars tugadi. Ko'p gaplarni o'tkazib yubordingiz. Keyingi safar ovoz chiqarib ayting, til faqat gapirganda ochiladi."],
review: ["Takrorlash vaqti. Oldin o'rgangan gaplaringizni eslaymiz."],
revend: ["Takrorlash tugadi. Esda qolganlari endi kamroq so'raladi, unutilganlari tez orada qaytadi."],
prstart: ["Talaffuz mashqi. Avval tushuntirishni eshiting, keyin so'zlarni takrorlang."],
heardas: ["Menga bunday eshitildi:"], need: ["Kerakligi esa bunday:"],
sent: ["Endi shu tovushni gap ichida aytamiz."],
prend: ["Talaffuz mashqi tugadi. Bu tovushni kun davomida yana o'n marta ayting."],
ex: ["Imtihon mashqini boshlaymiz. Savollar inglizcha bo'ladi, men aralashmayman. Gapirib bo'lsangiz, ekranga bosing yoki jim turing."],
ex1: ["Birinchi qism. Uchta qisqa savol, har biriga o'ttiz soniya."],
ex2: ["Birinchi qismning davomi. Ikki vaziyatni tasavvur qilib solishtirasiz."],
ex3: ["Ikkinchi qism. Bir daqiqa o'ylaysiz, keyin ikki daqiqagacha gapirasiz."],
ex4: ["Uchinchi qism. Yoqlab va qarshi dalillar keltirasiz. Yana bir daqiqa o'ylash, ikki daqiqa gapirish."],
prep: ["O'ylash vaqti boshlandi."], go: ["Vaqt bo'ldi. Gapiring."],
exend: ["Imtihon mashqi tugadi. Endi natijani aytaman."],
tshort: ["Kam gapirdingiz. Har fikrga sabab va misol qo'shsangiz, vaqt to'ladi."],
tslow: ["Gaplar orasida uzoq to'xtaysiz. Jim qolish o'rniga {let me think for a moment} deng."],
tfast: ["Juda tez gapirdingiz. Biroz sekinlashsangiz, aniqroq eshitiladi."],
tlink: ["Bog'lovchilar kam. {however}, {for example}, {as a result} kabi so'zlarni qo'shing."],
trep: ["Bir xil so'zlarni ko'p takrorladingiz. Sinonim ishlatishga harakat qiling."],
tgood: ["Tezligingiz ham, hajmi ham joyida. Endi murakkabroq tuzilmalar qo'shing."],
exmodel: ["Namuna javoblardan parchalarni eshiting."],
tk: ["Erkin suhbat. Inglizcha gapiring, xato qilishdan qo'rqmang. Xatongizni o'zbekcha tushuntirib boraman."],
tkbetter: ["To'g'rirog'i bunday:"], tkwait: ["Bir soniya, o'ylab olay."],
tkerr: ["Internet bilan bog'lana olmadim. Birozdan keyin yana urinib ko'ramiz."],
tkbad: ["Gemini javob bermadi. Sababi ekranda yozilgan."],
tkend: ["Suhbat uchun rahmat. Ertaga yana gaplashamiz."]
};
P.hi = ["Assalomu alaykum! Men sizning gapirish bo'yicha ustozingizman. Bu yerda yozish ham, test ham yo'q, faqat gapiramiz. Darajangizni tanlang, birinchi darsni boshlaymiz."];
// so'zdagi qiyin tovush bo'yicha maslahat
var TIP = {
th: "Bu yerda til uchi tishlar orasida bo'lishi kerak.", w: "Boshida lablarni dumaloq qiling, tish tegmasin.", v: "Pastki labni yuqori tishga tekkizib ayting.",
ng: "Oxiridagi tovush burunda qoladi, g ni alohida aytmang.", ed: "Oxiridagi o'tgan zamon tovushini yutib yubormang.", s: "Oxiridagi s tovushini tashlab ketmang.",
r: "R tovushida til titramaydi, orqaga sal bukiladi.", end: "So'zning oxirigacha aniq ayting." };
function tip(w) { if (/th/.test(w)) return 'th'; if (/^wh?[aeiou]/.test(w) && !/^who/.test(w)) return 'w'; if (/v/.test(w)) return 'v'; if (/ing$/.test(w)) return 'ng'; if (/[^e]ed$/.test(w) && w.length > 4) return 'ed'; if (/[^s]s$/.test(w) && w.length > 3) return 's'; if (/^r|[bcdfgpt]r/.test(w)) return 'r'; return 'end'; }
// suhbatdagi xatolar uchun izohlar (AI faqat kodini qaytaradi)
var ERR = {
tense: "Zamon xato. Ish qachon bo'lganini o'ylang: kecha bo'lsa, fe'l o'tgan zamonda turadi.", third: "U haqida gapirganda fe'lga s qo'shiladi.", article: "Artikl xato. Birinchi marta aytilsa {a}, aniq narsa bo'lsa {the}.",
prep: "Predlog noto'g'ri. Uni o'zbekchadan tarjima qilmay, birikma holida yodlang.", order: "So'z tartibi buzildi. Inglizchada avval ega, keyin fe'l, keyin qolgani.", plural: "Birlik va ko'plik adashdi. Ikkitadan boshlab s qo'shiladi.",
verb: "Fe'l shakli xato. Yordamchi fe'ldan keyingi shaklga e'tibor bering.", be: "{am}, {is} yoki {are} tushib qoldi. Inglizcha gap fe'lsiz turmaydi.", word: "Bu yerda boshqa so'z tabiiyroq bo'ladi.", pron: "Gap to'g'ri, lekin talaffuz aniq emas. Namunani eshiting.",
question: "Savolda yordamchi fe'l oldinga chiqadi.", short: "Juda qisqa. Sabab yoki misol qo'shing.", uz: "O'zbekcha aytdingiz. Inglizchasi qanday bo'lishini eshiting." };
root.Lines = { P: P, TIP: TIP, tip: tip, ERR: ERR };
if (typeof module !== 'undefined') module.exports = root.Lines;
})(typeof window !== 'undefined' ? window : globalThis);
