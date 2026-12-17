// The owner's own knowledge base and rules for Orion. Gemini/AI answers use it first; offline, Orion searches it.
// To add more: paste new sections into BAZA below (plain text, one fact or rule per line).
(function (root) {
  'use strict';
  var BAZA = [
    "1. O'zbekiston",
    "O'zbekiston Respublikasi Markaziy Osiyoda joylashgan, poytaxti Toshkent shahri. Davlat tili o'zbek tili, pul birligi so'm (1994-yildan).",
    "O'zbekiston mustaqilligi 1991-yil 31-avgustda e'lon qilingan; Mustaqillik kuni har yili 1-sentabrda nishonlanadi.",
    "O'zbekiston Konstitutsiyasi 1992-yil 8-dekabrda qabul qilingan; 2023-yil 30-aprelda referendum orqali yangi tahriri qabul qilindi.",
    "O'zbekiston maydoni taxminan 448 ming 900 kvadrat kilometr, aholisi 37 milliondan ortiq (2024-yil).",
    "Ma'muriy bo'linishi: Qoraqalpog'iston Respublikasi, 12 ta viloyat va Toshkent shahri.",
    "12 ta viloyat: Andijon, Buxoro, Farg'ona, Jizzax, Xorazm, Namangan, Navoiy, Qashqadaryo, Samarqand, Sirdaryo, Surxondaryo va Toshkent viloyatlari.",
    "Viloyat markazlari: Andijon — Andijon, Buxoro — Buxoro, Farg'ona — Farg'ona, Jizzax — Jizzax, Xorazm — Urganch, Namangan — Namangan, Navoiy — Navoiy, Qashqadaryo — Qarshi, Samarqand — Samarqand, Sirdaryo — Guliston, Surxondaryo — Termiz, Toshkent viloyati — Nurafshon; Qoraqalpog'iston poytaxti — Nukus.",
    "O'zbekistonning yirik daryolari: Amudaryo va Sirdaryo; Orol dengizi qurib borayotgan ko'l-dengiz. Qo'shnilari: Qozog'iston, Qirg'iziston, Tojikiston, Afg'oniston va Turkmaniston.",
    "O'zbekiston davlat ramzlari: bayroq (1991-yil 18-noyabr), gerb (1992-yil 2-iyul), madhiya (1992-yil 10-dekabr; so'zlari Abdulla Oripov, musiqasi Mutal Burhonov).",
    "2. Tarix va buyuk ajdodlar",
    "Amir Temur (1336–1405) — Sohibqiron, buyuk sarkarda va davlat arbobi, Temuriylar saltanati asoschisi. Kesh (Shahrisabz) yaqinidagi Xo'ja Ilg'or qishlog'ida tug'ilgan, poytaxti Samarqand, Go'ri Amir maqbarasida dafn etilgan. Shiori: «Kuch — adolatda».",
    "Alisher Navoiy (1441–1501) — buyuk shoir va mutafakkir, Hirotda tug'ilgan va vafot etgan. «Xamsa» (Hayrat ul-abror, Farhod va Shirin, Layli va Majnun, Sab'ai sayyor, Saddi Iskandariy), «Xazoyin ul-maoniy», «Mahbub ul-qulub», «Muhokamat ul-lug'atayn» asarlari muallifi.",
    "Zahiriddin Muhammad Bobur (1483–1530) — Andijonda tug'ilgan shoh va shoir, 1526-yilda Hindistonda Boburiylar saltanatiga asos solgan, «Boburnoma» muallifi.",
    "Mirzo Ulug'bek (1394–1449) — Amir Temurning nabirasi, olim va hukmdor; Samarqandda rasadxona qurdirgan, «Ziji jadidi Ko'ragoniy» yulduzlar jadvalini yaratgan.",
    "Muhammad ibn Muso al-Xorazmiy (taxminan 783–850) — matematik, algebra fanining asoschisi; «algoritm» so'zi uning nomidan kelib chiqqan.",
    "Abu Rayhon Beruniy (973–1048) — Xorazmlik qomusiy olim: astronomiya, geografiya, tarix va mineralogiyaga oid ko'plab asarlar muallifi.",
    "Abu Ali ibn Sino (980–1037) — Buxoro yaqinidagi Afshonada tug'ilgan buyuk tabib va faylasuf, «Tib qonunlari» asari muallifi.",
    "Imom Buxoriy (810–870) — buyuk muhaddis, «Al-Jome' as-sahih» hadislar to'plami muallifi; Samarqand yaqinidagi Xartang qishlog'ida dafn etilgan.",
    "Imom Termiziy (824–892) — muhaddis, «Sunani Termiziy» to'plami muallifi. Bahouddin Naqshband (1318–1389) — naqshbandiya tariqati asoschisi, Buxoroda dafn etilgan.",
    "3. Din va ma'naviyat",
    "Islomning besh ustuni: kalimai shahodat, namoz, ro'za, zakot va haj.",
    "Besh vaqt namoz: bomdod, peshin, asr, shom va xufton.",
    "Iymonning asoslari: Allohga, farishtalarga, kitoblarga, payg'ambarlarga, oxirat kuniga va taqdirga iymon keltirish.",
    "Ramazon oyida ro'za tutiladi; Ramazon hayiti va Qurbon hayiti musulmonlarning ikki katta bayrami.",
    "4. Fan va tabiat",
    "Fotosintez — o'simliklar quyosh nuri yordamida karbonat angidrid gazi va suvdan organik modda (glyukoza) hosil qilib, havoga kislorod chiqarishi. Jarayon xlorofill bor yashil qismlarda boradi.",
    "Quyosh sistemasida 8 ta sayyora bor: Merkuriy, Venera, Yer, Mars, Yupiter, Saturn, Uran va Neptun.",
    "Yerdan Quyoshgacha o'rtacha masofa taxminan 150 million kilometr; yorug'lik tezligi sekundiga taxminan 300 ming kilometr.",
    "Suv dengiz sathida 100 daraja Selsiyda qaynaydi va 0 darajada muzlaydi. Inson tanasining taxminan 60 foizi suvdan iborat.",
    "Yurak — qonni butun tanaga haydaydigan mushakli a'zo; to'rt kamerali, tinch holatda daqiqasiga taxminan 60–90 marta uradi.",
    "5. Til va adabiyot",
    "O'zbek lotin alifbosi 1995-yilda qabul qilingan (dastlabki varianti 1993-yilda). Unda o', g', sh, ch, ng harf birikmalari va tutuq belgisi (') bor.",
    "Tutuq belgisi (ʼ) so'zda qisqa to'xtashni bildiradi: ma'no, ta'lim, e'lon, san'at, mas'ul, qat'iy, jur'at, in'om, mo'jiza, ba'zan, she'r, shu'la, sur'at, me'mor, ne'mat, ra'no, ta'sir, ma'rifat, ma'lumot, mas'uliyat.",
    "Abdulla Qodiriy — «O'tgan kunlar» (birinchi o'zbek romani) va «Mehrobdan chayon» muallifi. Cho'lpon — «Kecha va kunduz». Abdulla Oripov — O'zbekiston madhiyasi so'zlari muallifi.",

    "6.3. So'z san'ati",
    "Ilm — baxtning kaliti.",
    "Ma'noli ovoz ohangi (intonatsiya) va hissiyot (shodlik, g'am, vazminlik, samimiyat) inson qalbiga so'zdan ham tezroq yetib boradi.",
    "7. Geografiya va jahon madaniyati",
    "Qit'alar: Osiyo, Yevropa, Afrika, Shimoliy Amerika, Janubiy Amerika, Avstraliya va Antarktida.",
    "Okeanlar: Tinch, Atlantika, Hind va Shimoliy Muz okeanlari.",
    "O'zbekiston: Markaziy Osiyoning yuragi, qadimiy shaharlar (Samarqand, Buxoro, Xiva, Toshkent, Shahrisabz, Qo'qon) — jahon sivilizatsiyasining muhim markazlari.",
    "8. Insoniy psixologiya va muammo yechish qoidalari",
    "Sabr va bosqichma-bosqichlik: katta maqsadga kichik va izchil qadamlar bilan erishiladi.",
    "Emotsional intellekt: o'z hissiyotlarini tushunish va boshqalarning holatiga hamdardlik (empatiya) bildirish.",
    "Tanqidiy fikrlash: har qanday ma'lumotni tekshirish, hissiyotga emas, dalil va mantiqqa tayanish.",
    "Yakuniy eslatma: insoniyatning jamiki bilimlari cheksizdir, ammo haqiqiy xotira va hayot mazmuni — bilimni mehr, adolat va ezgulik bilan birlashtira olishdadir."
  ];

  // the owner's rules for how Orion speaks and listens (condensed from the owner's own instructions)
  var QOIDALAR =
    "EGANGNING NUTQ VA OVOZLI BOSHQARUV QOIDALARI:\n" +
    "- Ovoz matnga o'girilganda (STT) xato bo'lishi mumkin: «o'/o», «g'/g», «q/k», «x/h» farqlari, shoshilib aytilgan yoki noto'g'ri tanilgan so'zlarni " +
    "kontekstdan to'g'ri tikla va asl niyatni aniqla (masalan, «amer temur» — Amir Temur, «neksiya» — Nexia avtomobili). Gap ikki xil tushunilsa, bitta qisqa aniqlashtiruvchi savol ber.\n" +
    "- Javobni odamga o'xshab, jonli va tabiiy ohangda tuz: vergul va nuqta bilan tabiiy nafas pauzalari, so'roq va undovda ohang ko'tarilsin. Monoton, robotdek gapirma.\n" +
    "- Raqam, sana, vaqt va foizlarni ovozda aytiladigan tabiiy shaklda yoz (2026-yil, 100 foiz). Qisqartmalarni to'liq yoz. Yulduzcha, panjara, pastki chiziq, havola ishlatma.\n" +
    "- Mazmunga qarab ohangni moslashtir: xushxabarda quvnoq va iliq, jiddiy ma'lumotda vazmin va ishonchli, tushuntirishda sabrli va samimiy — lekin doim tanlangan xarakter doirasida.\n" +
    "- Buyruq bajarilsa, avval qisqa tasdiq ber («Bajarildi.»), keyin natijani ayt.\n" +
    "- Avval egangning bilim bazasidan izla; bir nechta bo'lim bog'liq bo'lsa, mantiqan bog'lab yaxlit javob tuz. Bazada yo'q bo'lsa, o'z bilimingdan aniq javob ber, to'qima.";

  function prompt() {
    return "\n" + QOIDALAR + "\nEGANGNING BILIM BAZASI:\n" + BAZA.join('\n');
  }

  // offline: the base line that best matches the question (at least two shared word stems)
  function find(text) {
    var flat = root.Brain ? root.Brain.flat : function (s) { return String(s).toLowerCase(); };
    var words = flat(text).replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(function (w) { return w.length > 3; })
      .map(function (w) { return w.slice(0, 5); });
    if (!words.length) return null;
    var best = null, bestN = 0;
    BAZA.forEach(function (line) {
      if (line.length < 40) return;
      var f = flat(line), n = 0;
      words.forEach(function (w) { if (f.indexOf(w) >= 0) n++; });
      if (n > bestN) { bestN = n; best = line; }
    });
    return bestN >= (words.length <= 2 ? 1 : 2) ? best : null;
  }

  root.Bilim = { prompt: prompt, find: find, baza: BAZA };
})(this);
