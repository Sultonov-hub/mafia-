// The 19 undisputed world chess champions (plus the FIDE champion Rustam Qosimjonov, 2004).
// Facts are kept to well-documented history; the commentators tell them as short dialogues.
export const CHAMPIONS = [
  { n: 1, name: 'Vilgelm Steynits', land: 'Avstriya / AQSh', years: '1886–1894', level: 2,
    talk: [['A', "Vilgelm Steynits — tarixdagi birinchi rasmiy jahon chempioni. U tojni 1886-yilda qo'lga kiritgan."], ['B', "U shaxmatga ilmiy yondashuvni olib kirgan: pozitsion o'yin, kuchsiz kataklar, piyodalar tuzilmasi. Bugun biz o'qiydigan ko'p qoidalar uning nomi bilan bog'liq."]] },
  { n: 2, name: 'Emanuel Lasker', land: 'Germaniya', years: '1894–1921', level: 2,
    talk: [['A', "Emanuel Lasker tojni yigirma yetti yil saqlagan. Bu — tarixdagi eng uzoq chempionlik."], ['B', "Lasker matematik va faylasuf ham bo'lgan. U raqibining xarakterini ham o'ynardi, ya'ni taxtadagi odamni ham o'qirdi."]] },
  { n: 3, name: 'Xose Raul Kapablanka', land: 'Kuba', years: '1921–1927', level: 2,
    talk: [['A', "Kubalik Xose Raul Kapablanka. Uni «shaxmat mashinasi» deb atashgan."], ['B', "Uning endshpil texnikasi hozir ham darslik hisoblanadi. Oddiy ko'ringan pozitsiyadan g'alaba siqib chiqarish — Kapablanka uslubi."]] },
  { n: 4, name: 'Aleksandr Alyoxin', land: 'Fransiya', years: '1927–1935, 1937–1946', level: 3,
    talk: [['A', "Aleksandr Alyoxin — hujum ustasi. U tojni Kapablankadan olgan, keyin Eyvega boy berib, ikki yildan so'ng qaytarib olgan."], ['B', "Alyoxin chempionlik unvoni bilan dunyodan o'tgan yagona chempion. Uning kombinatsiyalari hozir ham hayratlantiradi."]] },
  { n: 5, name: 'Maks Eyve', land: 'Niderlandiya', years: '1935–1937', level: 3,
    talk: [['A', "Gollandiyalik Maks Eyve matematika o'qituvchisi bo'lgan va havaskor sifatida jahon chempioni bo'lgan."], ['B', "Keyinchalik u FIDE prezidenti ham bo'lgan. Ustoz bo'lib chempion bo'lish — bizning o'qituvchilarimizga ham ilhom!"]] },
  { n: 6, name: 'Mixail Botvinnik', land: 'SSSR', years: '1948–1957, 1958–1960, 1961–1963', level: 3,
    talk: [['A', "Mixail Botvinnik tojni uch marta qo'lga kiritgan. U sovet shaxmat maktabining otasi hisoblanadi."], ['B', "Uning maktabidan Karpov, Kasparov, Kramnik kabi chempionlar yetishib chiqqan. Ya'ni Botvinnik — chempionlar ustozi."]] },
  { n: 7, name: 'Vasiliy Smislov', land: 'SSSR', years: '1957–1958', level: 3,
    talk: [['A', "Vasiliy Smislov endshpilning san'atkori edi. U opera xonandasi bo'lishni ham orzu qilgan."], ['B', "Uning o'yini xuddi musiqadek uyg'un bo'lgan. Ortiqcha shovqinsiz, har bir dona o'z joyida."]] },
  { n: 8, name: 'Mixail Tal', land: 'SSSR', years: '1960–1961', level: 4,
    talk: [['A', "Mixail Tal — «Rigalik sehrgar». Yigirma uch yoshida jahon chempioni bo'lgan."], ['B', "Tal qurbonliklarni yaxshi ko'rardi. Ba'zan qurbonlik to'g'ri yoki noto'g'riligini o'zi ham bilmasdi, lekin raqiblar taxtadagi o'rmonda adashib qolardi."]] },
  { n: 9, name: "Tigran Petrosyan", land: 'SSSR', years: '1963–1969', level: 4,
    talk: [['A', "Tigran Petrosyan — himoya ustasi. Uni «temir Tigran» deyishgan."], ['B', "U xavfni raqib o'ylab ulgurmasidan oldin ko'rardi. Profilaktika — ya'ni raqibning rejasini oldindan buzish — Petrosyanning qurolidir."]] },
  { n: 10, name: 'Boris Spasskiy', land: 'SSSR', years: '1969–1972', level: 4,
    talk: [['A', "Boris Spasskiy universal o'yinchi edi: hujumda ham, himoyada ham kuchli."], ['B', "1972-yilda Reykyavikda Bobbi Fisher bilan o'ynagan matchi «asr matchi» deb nom olgan."]] },
  { n: 11, name: 'Bobbi Fisher', land: 'AQSh', years: '1972–1975', level: 4,
    talk: [['A', "Bobbi Fisher sovet maktabining hukmronligini yolg'iz o'zi buzgan amerikalik daho."], ['B', "U ixtiro qilgan vaqt nazorati, ya'ni har yurishga qo'shiladigan soniyalar, hozir butun dunyoda ishlatiladi."]] },
  { n: 12, name: 'Anatoliy Karpov', land: 'SSSR / Rossiya', years: '1975–1985', level: 4,
    talk: [['A', "Anatoliy Karpov — pozitsion bo'g'ish ustasi. Raqibiga nafas olishga ham joy qoldirmasdi."], ['B', "U yuzlab turnirlarda g'olib bo'lgan. Karpov bilan o'ynash — sekin-asta qisilib borayotgan xonada o'tirishga o'xshaydi, deyishadi."]] },
  { n: 13, name: 'Garri Kasparov', land: 'SSSR / Rossiya', years: '1985–2000', level: 5,
    talk: [['A', "Garri Kasparov yigirma ikki yoshida chempion bo'lgan va o'n besh yil taxtda turgan."], ['B', "Uning chuqur tayyorgarligi va shiddatli hujumlari butun bir avlodni tarbiyaladi. Ko'pchilik uni eng kuchli o'yinchilardan biri deb hisoblaydi."]] },
  { n: 14, name: 'Vladimir Kramnik', land: 'Rossiya', years: '2000–2007', level: 5,
    talk: [['A', "Vladimir Kramnik 2000-yilda Londonda Kasparovni yengib, tojni oldi."], ['B', "O'shanda u Berlin himoyasini qo'llagan. Shundan keyin bu himoya «Berlin devori» deb mashhur bo'lib ketdi."]] },
  { n: 15, name: 'Vishvanatan Anand', land: 'Hindiston', years: '2007–2013', level: 5,
    talk: [['A', "Vishvanatan Anand — Hindistonning birinchi grossmeysteri va jahon chempioni."], ['B', "Bilasizmi, bizning Rustam Qosimjonov uzoq yillar Anandning jamoasida yordamchi bo'lib ishlagan. O'zbek maktabining xalqaro obro'si shunda ham ko'rinadi."]] },
  { n: 16, name: 'Magnus Karlsen', land: 'Norvegiya', years: '2013–2023', level: 5,
    talk: [['A', "Magnus Karlsen 2013-yilda Anandni yengib chempion bo'ldi va o'n yil tojni ushlab turdi."], ['B', "Uning quroli — tinimsiz bosim. Teng endshpilda ham soatlab o'ynab, raqibni xatoga majbur qiladi."]] },
  { n: 17, name: 'Ding Liren', land: 'Xitoy', years: '2023–2024', level: 5,
    talk: [['A', "Ding Liren — Xitoydan chiqqan birinchi jahon chempioni."], ['B', "U 2023-yilda Yan Nepomnyashiy bilan o'ynab, tie-breakda g'olib chiqqan."]] },
  { n: 18, name: 'Gukesh Dommaraju', land: 'Hindiston', years: '2024–2026', level: 5,
    talk: [['A', "Gukesh Dommaraju 2024-yilda Singapurda Ding Lirenni yengib, o'n sakkiz yoshida eng yosh jahon chempioni bo'ldi."], ['B', "Va aynan u bilan Javohir Sindarov 2026-yilda Jenevada toj uchun kurashdi. Gukesh oxirigacha mard kurashdi."]] },
  { n: 19, name: 'Javohir Sindarov', land: "O'zbekiston", years: '2026-yildan', level: 5, crown: true,
    talk: [['A', "Va mana, amaldagi jahon chempioni — bizning yurtdoshimiz Javohir Sindarov!"], ['B', "2026-yil 10-dekabrda Jenevada Gukeshni yetti yarimga besh yarim hisobida yengdi. U O'zbekistondan chiqqan birinchi so'zsiz jahon chempioni bo'ldi."]] }
];

// longer stories: told between moves, each as a dialogue. Facts from official reports.
export const STORIES = [
  // Javohir Sindarov
  [['A', "Dilnoza, Javohir Sindarov haqida gapirsak. U 2005-yil 8-dekabrda Toshkentda tug'ilgan."], ['B', "O'n ikki yoshida grossmeyster bo'lgan. Tasavvur qiling, tengdoshlari maktabda kasr o'rganayotganda, u grossmeysterlarni yengardi."]],
  [['B', "2025-yilda Goada bo'lgan Jahon kubogini eslaysizmi, Azamat?"], ['A', "Albatta! Javohir o'shanda o'n to'qqiz yoshida Jahon kubogini yutgan eng yosh shaxmatchi bo'ldi. Bu g'alaba unga Nomzodlar turniriga yo'l ochdi."]],
  [['A', "2026-yil aprelida Nomzodlar turniri bo'ldi. Javohir u yerda birorta ham partiyada yutqazmadi."], ['B', "Va g'oliblikni bir tur qolganida ta'minladi. So'nggi qadamni Anish Giri bilan durang qilib qo'ydi. Shundan keyin Gukesh bilan toj uchun o'yin aniq bo'ldi."]],
  [['A', "Jenevadagi matchni tahlil qilsak. Birinchi to'rt partiya durang bo'ldi. Hamma kutib turardi: kim birinchi zarba beradi?"], ['B', "Beshinchi partiyada Javohir oqlar bilan Shoh-hind hujumini o'ynadi. Gukesh vaqt tanqisligida o'ttiz birinchi yurishda farzinini almashtirishga bordi. Bu xato edi."], ['A', "Javohir esa endshpilni qirq yettinchi yurishda g'alaba bilan yakunladi. Hisob uch-ikki bo'ldi."]],
  [['B', "Oltinchi partiya esa haqiqiy durdona. Javohir qoralar bilan Sitsiliya himoyasining kam uchraydigan, Giper-tezlashtirilgan Ajdaho tizimini tanladi."], ['A', "O'n uchinchi yurishda ruxni otga berib yubordi! Almashuv qurboni. Maqsad — qora maydon fili uchun uzun diagonalni ochish edi."], ['B', "O'n to'qqizinchi yurishda u takrorlash bilan durangga rozi bo'lmadi, hujumni davom ettirdi. Gukesh yigirma uchinchi yurishda farzinini g4 ga olib borib xato qildi."], ['A', "Javohir otni a4 ga sakratdi va yigirma beshinchi yurishda Gukesh taslim bo'ldi. Hisob to'rt-ikki!"]],
  [['A', "Lekin matchning ikkinchi yarmi oson kechmadi. O'ninchi partiyada Gukesh almashuv qurbonini qildi va bir lahza g'alabaga juda yaqin edi."], ['B', "Ana shunda chempionning asabi ko'rindi. Javohir sovuqqonlik bilan himoyalanib, partiyani saqlab qoldi. Shaxmatda faqat hujum emas, himoya ham san'at."]],
  [['B', "O'n birinchi partiyada Gukesh birinchi marta yutdi. Oltmish sakkiz yurish davom etgan og'ir o'yin. Hisob olti-besh bo'ldi."], ['A', "Hamma hayajonda edi. Lekin o'n ikkinchi partiyada Javohir yana yutdi: pozitsiyadagi kuchsizliklardan foydalanib, endshpilni toza o'ynab berdi."]],
  [['A', "O'n uchinchi partiya, 10-dekabr. Gukesh oqlar bilan Sitsiliya himoyasining Alapin tizimini o'ynadi. Javohirga durang yetarli edi."], ['B', "Qirqinchi yurishgacha keskin kurash bo'ldi. Va nihoyat qo'l berib ko'rishishdi. Hisob yetti yarimga besh yarim. Javohir Sindarov — o'n to'qqizinchi jahon chempioni!"], ['A', "Gukesh ham uni chin dildan tabrikladi. Mana bu — haqiqiy sport ruhi."]],
  [['B', "Javohir yigirma bir yoshida chempion bo'ldi. Bu tarixdagi ikkinchi eng yosh ko'rsatkich, faqat Gukeshdan keyin."], ['A', "Va shuni unutmaylik: bu match tarixdagi eng yosh ishtirokchilar o'rtasidagi jahon chempionati o'yini bo'ldi."]],
  // Rustam Qosimjonov
  [['A', "O'zbekistonning birinchi jahon chempioni kim bo'lgan, bilasizmi, Dilnoza?"], ['B', "Albatta, Rustam Qosimjonov! 2004-yilda Liviyaning Tripoli shahrida FIDE jahon chempionatida g'olib bo'lgan."], ['A', "O'sha turnirda bir yuz yigirma sakkiz shaxmatchi nokaut tizimida o'ynagan. Rustam reytingda yigirma yettinchi o'rinda edi."]],
  [['B', "Qosimjonov yo'lida kimlarni yengdi? Ivanchuk, Grishuk, va yarim finalda Topalovni!"], ['A', "Ha, o'sha paytda Topalovni hech kim to'xtata olmaydi deyishardi. Rustam uni tezkor tie-breakda yengdi. Hamma hayron qoldi."]],
  [['A', "Finalda Rustam Qosimjonov angliyalik Maykl Adams bilan o'ynadi. Adamsning reytingi ancha yuqori edi."], ['B', "Olti partiyadan keyin hisob uch-uch. Final juda keskin bo'ldi: ketma-ket to'rtta natijali partiya!"], ['A', "Tie-breakda Rustam qoralar bilan Sitsiliya himoyasida yutdi, keyingisini esa durang qildi. Umumiy hisob to'rt yarimga uch yarim. U FIDE jahon chempioni bo'ldi!"]],
  [['B', "Rustam Qosimjonov keyin ham shaxmatga katta xizmat qildi. U uzoq yillar Vishvanatan Anandning jamoasida yordamchi bo'lib ishlagan."], ['A', "Ya'ni jahon chempionlarini tayyorlagan ustoz. Bugungi o'zbek maktabining muvaffaqiyatida ham shunday insonlarning mehnati bor."]],
  [['A', "O'zbek shaxmatining yana bir faxrli sahifasi: 2022-yilda Chennayda bo'lgan Shaxmat olimpiadasi."], ['B', "Ha, o'shanda O'zbekiston terma jamoasi oltin medalni qo'lga kiritgan. Javohir Sindarov ham o'sha jamoada edi."]]
];
