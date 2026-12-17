// The owner's own knowledge base and rules for Orion. Gemini/AI answers use it first; offline, Orion searches it.
// To add more: paste new sections into BAZA below (plain text, one fact or rule per line).
(function (root) {
  'use strict';
  var BAZA = [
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
