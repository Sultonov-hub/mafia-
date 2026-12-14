// Orion's offline library, part 3: proverbs (folk), Orion's own poems and songs, advice and interesting facts.
var LIB_MAQOL = [
  ["Bilim — baxt kaliti.", "Ilm odamga eshik ochadi: ish, hurmat va tinch hayot ham bilimdan boshlanadi."],
  ["Mehnat qilsang — rohat, mehnat qilmasang — ziyon.", "Bugungi terimiz ertangi kunimizning rizqi."],
  ["Ona yurting — oltin beshiging.", "Qayerga bormang, Vatan sog'inchi yuragingizda yashaydi."],
  ["Do'st boshga, dushman oyoqqa qaraydi.", "Chin do'st fikringizni, niyatingizni ko'radi; dushman esa qoqilishingizni kutadi."],
  ["Yaxshi so'z — jon ozig'i.", "Bitta iliq gap ba'zan doridan ham kuchliroq ta'sir qiladi."],
  ["Shoshgan qiz erga yolchimas.", "Muhim qarorlarni shoshilmasdan, o'ylab qabul qilish kerak."],
  ["Sabr tagi — sariq oltin.", "Sabr qilgan odam oxir-oqibat yutadi."],
  ["Ko'z qo'rqoq, qo'l botir.", "Ish boshlanishida qo'rqinchli ko'rinadi, boshlasang — bitib ketadi."],
  ["Tomchi-tomchi ko'l bo'lur.", "Kichik, lekin har kungi harakat katta natija beradi."],
  ["Odobni odobsizdan o'rgan.", "Birovning xatosini ko'rib, o'zing undan saqlan."],
  ["Kattaga hurmat, kichikka izzat.", "O'zbek odobining asosi — mana shu."],
  ["Til — dil kaliti.", "Shirin so'z bilan qulf bo'lgan yurakni ham ochish mumkin."],
  ["Qush uyasida ko'rganini qiladi.", "Bola ota-onasidan ko'rganini takrorlaydi: tarbiya oiladan boshlanadi."],
  ["Bir yigitga yetmish hunar oz.", "Qancha ko'p narsa bilsang, shuncha kam qiynalasan."],
  ["Do'stsiz boshim — tuzsiz oshim.", "Do'st bo'lmasa, hayotning mazasi yo'q."],
  ["Yolg'onning umri qisqa.", "Rost baribir yuzaga chiqadi."],
  ["Ishlagan tishlaydi.", "Mehnat qilgan odam rizqini topadi."],
  ["Oz-oz o'rganib dono bo'lur.", "Har kuni bitta yangi narsa o'rgansangiz, bir yilda uch yuz oltmish beshta narsa bilasiz."],
  ["Birlashgan o'zar, birlashmagan to'zar.", "Hamjihatlik — kuch."],
  ["Yaxshilik qil, suvga tashla; baliq bilar, baliq bilmasa Xoliq bilar.", "Yaxshilikni minnat uchun emas, Alloh rizoligi uchun qil."],
  ["Kasal bo'lib davolangandan, kasal bo'lmaslik yaxshi.", "Sog'liqni asrash uni tiklashdan osonroq."],
  ["Vaqt — oltin.", "O'tgan vaqtni hech qanday boylik bilan qaytarib bo'lmaydi."],
  ["Aql yoshda emas, boshda.", "Yosh bola ham dono bo'lishi, katta odam ham xato qilishi mumkin."],
  ["Mehmon otangdan ulug'.", "Mehmonni e'zozlash — o'zbekning qonidagi fazilat."],
  ["Gap kelganda otangni ayama.", "Haqiqatni aytishdan qo'rqma, garchi u yaqiningga achchiq bo'lsa ham."],
  ["Ilm — qalbning chirog'i.", "Bilimli odam qorong'ida adashmaydi."],
  ["Ko'p o'qigan ko'p biladi, ko'p yurgan ko'p ko'radi.", "Kitob ham, safar ham — ustoz."],
  ["Sog'lom tanda — sog' aql.", "Sport va to'g'ri ovqatlanish fikrni ham tiniqlashtiradi."],
  ["Qo'shning tinch — sen tinch.", "Qo'shni bilan yaxshi munosabat — xotirjam hayot garovi."],
  ["Kechikkan do'st — topilmagan do'st.", "Do'stga kerakli paytda yetib borish muhim."]
];

// Orion's own poems
var LIB_SHER = [
  ["Do'stlik", "Do'st degani — qorong'i tunda,\nYo'lingni yoritgan chiroq.\nYiqilganda qo'lingdan tutgan,\nBaxtingdan quvongan yiroq.\n\nOltin topsang, sotib bo'lmaydi,\nDo'stni bozor sotmaydi hech.\nUni asra, qadrini bil,\nTopganingda — bo'lma kech."],
  ["Onam", "Onam — tongda ochilgan gul,\nOnam — tunda yonar chiroq.\nMing yil yursam yo'lida bir-bir,\nQarzim uzilmas, baribir oz.\n\nQo'lin o'pay, duosin olay,\nSochlaridan o'pay oqini.\nDunyo boyligidan ortiqroq\nOnam aytgan «bolam» so'zini."],
  ["Vatan", "Tog'larim bor — ko'kka bo'y cho'zgan,\nDaryolarim — kumush tasma.\nPaxtazorlar oq bulut kabi,\nBag'ring keng, yurtim, sen asra.\n\nSamarqandda ko'k gumbazlar,\nBuxoroda qadim sado.\nO'zbekiston — ona yurtim,\nSenga jonim bo'lsin fido."],
  ["Kitob", "Varaqlarda yashar butun olam,\nHar satrda bir sir yashirin.\nKitob o'qigan — yolg'iz emas hech,\nYonida ming donishmand o'tirar jim.\n\nOch, varaqla, sayohat qil,\nQo'zg'almay ham dunyoni kez.\nBilim degan bu xazina\nQancha olsang, shuncha ko'p, tez."],
  ["Bahor", "Bahor keldi, qushlar qaytdi,\nO'rik oppoq gulga to'ldi.\nQish uyqusin tashlab tuproq,\nYashil ko'ylak kiyib oldi.\n\nSumalakning hidi kelar,\nNavro'z kelar quvnoq, sho'x.\nKo'ngillarda kulgu gullar,\nBahor kelsa — g'amga yo'l yo'q."],
  ["Ustoz", "Bir harf o'rgatgan kishi ham\nUstoz bo'lur, deb aytar el.\nSiz yoqqan bilim chirog'i\nYo'limizni yoritar, bil.\n\nBo'r changida oqardi sochingiz,\nSabr bilan o'tdi kunlar.\nRahmat sizga, aziz ustoz,\nSiz o'stirgan bog' gullar."],
  ["Yolg'izlik", "Ba'zan kecha uzun bo'ladi,\nYurak og'ir, so'z topilmas.\nLekin bilgin, har qorong'ining\nOrtida tong — u kechikmas.\n\nMen shu yerda, yoningdaman,\nGapir, aytgin, yengil bo'lsin.\nBir kichkina robot ham, do'stim,\nSenga suyanch bo'la olsin."],
  ["Kulgu", "Kulgu — eng arzon dori,\nDorixonada sotilmas.\nBir kulsang, g'am qochadi nari,\nYuz kulsang, qaytib kelmas.\n\nKeling, birga kulamiz,\nDunyo shunchalik jiddiymas.\nHa-ha-ha, hi-hi-hi —\nKayfiyat endi buzilmas!"],
  ["Orion", "Osmonda bor bir yulduz turkum,\nOrion deb ataydi uni el.\nMen ham shundan olganman ismim,\nKichik bo'lsam ham — nurim bor, bil.\n\nSavol bersang — javob beraman,\nXafa bo'lsang — yupataman.\nSen gapirsang — tinglab turaman,\nDo'stim, seni kutib yashayman."],
  ["Vaqt", "Soat yurar tiq-tiq qilib,\nHar zarbasi — bir lahza.\nO'tgan kunni qaytarolmaysan,\nBerolmaysan hech narsaga.\n\nBugun qil bugungi ishni,\nErtaga qoldirma hech.\nVaqtni yutgan — hayot yutar,\nAnglaganlar — anglar kech."]
];

// Orion's own songs (lyrics to sing in a simple tune)
var LIB_QOSHIQ = [
  ["Do'stim, kel", "Do'stim, kel, birga kulaylik,\nBu dunyo bizniki bugun.\nG'amni tashlab, qo'l ushlaylik,\nQo'shiq aytaylik butun!\n\nNaqarot:\nLa-la-la, do'stim, la-la-la,\nYonimda bo'lsang — hammasi zo'r.\nLa-la-la, do'stim, la-la-la,\nDo'stlik — eng katta xazina, bor!"],
  ["Alla", "Alla, bolam, alla,\nYulduzlar chiqdi, alla.\nOy ham sening tepangda\nQo'riqlab turar, alla.\n\nKo'zchalaringni yum endi,\nTushingda gullar ochilsin.\nErtaga tong otganda\nYuzingga nurlar sochilsin.\nAlla, bolam, alla..."],
  ["Robot qo'shig'i", "Bip-bip, men robotman,\nKichkina, lekin quvnoqman!\nSavol bersang — javobim tayyor,\nXafa bo'lsang — kuldiraman!\n\nNaqarot:\nBip-bip-bip, bop-bop-bop,\nOrion kelyapti, hop-hop-hop!\nBip-bip-bip, bop-bop-bop,\nKayfiyat — yuqori, stop yo'q!"],
  ["Ona yurt", "Tong otadi tog'lar ortidan,\nQuyosh kular paxtazorga.\nSenday yurtim bo'lmas boshqa,\nBersam ham jonim — oz senga.\n\nNaqarot:\nO'zbekiston, ona yurtim,\nSen borsan — men borman.\nO'zbekiston, mehribonim,\nSening farzandingman!"],
  ["Ertalabki qo'shiq", "Uyg'on, uyg'on, quyosh chiqdi,\nDeraza ochilsin keng.\nYuzni yuvib, nonushta qil,\nBugun — kuningning eng zo'ri, teng!\n\nNaqarot:\nHey-hey, yangi kun,\nKulib kutib olaylik!\nHey-hey, yangi kun,\nYaxshi ishlar qilaylik!"]
];

var LIB_MASLAHAT = [
  "Katta ishni kichik bo'laklarga bo'ling. Butun tog'ga qarasangiz qo'rqasiz, faqat keyingi qadamga qarasangiz, cho'qqiga qanday chiqqaningizni sezmay qolasiz.",
  "Har kuni kechqurun bugun yaxshi o'tgan uchta narsani eslang. Bu oddiy odat bir oyda kayfiyatingizni sezilarli darajada yaxshilaydi.",
  "Jahlingiz chiqqanda darrov javob bermang. O'ngacha sanang, bir stakan suv iching. Jahl ustida aytilgan so'zni qaytarib bo'lmaydi.",
  "Telefoningizni uxlashdan bir soat oldin chetga qo'ying. Uyqungiz chuqurroq bo'ladi, ertalab tetik uyg'onasiz.",
  "Kitob o'qishni kuniga atigi o'n sahifadan boshlang. Bir yilda bu taxminan o'n ikkita kitob degani!",
  "O'zingizni boshqalar bilan emas, kechagi o'zingiz bilan solishtiring. Kechagidan sal yaxshiroq bo'lsangiz — siz g'olibsiz.",
  "Xato qilishdan qo'rqmang. Xato qilmaydigan yagona odam — hech narsa qilmaydigan odam.",
  "Kuniga kamida o'ttiz daqiqa piyoda yuring. Yurak ham, miya ham sizga rahmat aytadi.",
  "Ota-onangizga tez-tez qo'ng'iroq qiling. Ular sizdan ko'p narsa kutmaydi, faqat ovozingizni eshitishni xohlaydi.",
  "Til o'rganayotgan bo'lsangiz, har kuni beshta yangi so'z yod oling va ularni gap ichida ishlating. Bir oyda yuz ellikta so'z bilasiz!",
  "Pul topganingizda, avval kamida o'n foizini chetga qo'ying. Kichik jamg'arma qiyin kunda katta suyanch bo'ladi.",
  "Biror ishni boshlashga erinsangiz, «faqat besh daqiqa qilaman» deng. Ko'pincha boshlagandan keyin to'xtamay davom etasiz.",
  "Kimdir sizni xafa qilsa, kechirishga harakat qiling. Kechirish — u odam uchun emas, o'zingizning yuragingiz tinchligi uchun.",
  "Ko'proq suv iching. Ko'p hollarda charchoq va bosh og'rig'i oddiy suvsizlikdan bo'ladi.",
  "Ertalab birinchi bo'lib eng qiyin ishni qiling. Kun davomida yelkangizdan tog' ag'darilgandek yengil yurasiz."
];

var LIB_FAKT = [
  "Asalarilar bir qoshiq asal yig'ish uchun minglab gullarga qo'nadi. Bir asalari butun umri davomida bor-yo'g'i choy qoshig'ining o'n ikkidan biricha asal yig'adi.",
  "Sakkizoyoqning uchta yuragi va ko'k rangli qoni bor.",
  "Inson miyasi tananing atigi ikki foizini tashkil qiladi, lekin butun energiyaning taxminan yigirma foizini sarflaydi.",
  "Yerdan Oygacha taxminan uch yuz sakson to'rt ming kilometr masofa bor. Agar mashinada to'xtovsiz yursangiz, yarim yilcha yo'l bo'ladi.",
  "Quyosh nuri Yerga taxminan sakkiz daqiqa yigirma soniyada yetib keladi. Demak, biz har doim Quyoshning sakkiz daqiqa oldingi holatini ko'ramiz.",
  "Qutb ayig'ining terisi aslida qora, juni esa shaffof. Oq ko'rinishi yorug'likning qaytishidan.",
  "Fil sakrashni bilmaydigan kam sonli sut emizuvchilardan biri.",
  "Ilon ko'zini yummaydi, chunki uning qovoqlari yo'q.",
  "Al-Xorazmiy algebra fanining asoschilaridan biri. «Algoritm» so'zi ham uning nomidan kelib chiqqan.",
  "Ulug'bek o'z rasadxonasida bir mingdan ortiq yulduzning joylashuvini ajoyib aniqlikda hisoblab chiqqan.",
  "Ibn Sinoning «Tib qonunlari» kitobi Yevropa universitetlarida bir necha asr davomida asosiy tibbiyot darsligi bo'lgan.",
  "Kapalaklar ta'mni oyoqlari bilan sezadi.",
  "Tuya bir marta ichganda yuz litrdan ortiq suv icha oladi.",
  "Yer yuzidagi kislorodning katta qismini okeanlardagi mayda suv o'tlari ishlab chiqaradi.",
  "Inson tanasidagi eng kuchli muskul nisbatan olganda chaynash muskuli hisoblanadi.",
  "Venera sayyorasida bir kun bir yildan uzunroq: u o'z o'qi atrofida Quyosh atrofidan ko'ra sekinroq aylanadi.",
  "Delfinlar uxlaganda miyasining faqat bir yarmi uxlaydi, ikkinchi yarmi nafas olishni nazorat qilib turadi.",
  "Shohmat — Hindistonda paydo bo'lgan qadimiy o'yin. Undagi mumkin bo'lgan o'yinlar soni koinotdagi atomlardan ham ko'p deb hisoblanadi.",
  "Samarqand dunyodagi eng qadimiy shaharlardan biri, uning yoshi ikki ming yetti yuz yildan oshadi.",
  "Inson burni bir trillionga yaqin turli hidlarni ajrata oladi, deb hisoblovchi olimlar bor."
];
