// Orion's offline answers: 100+ ready replies that work without internet.
// Every topic has several variants, and Orion never repeats the variant it used last time.
// The texts are fixed, so their ElevenLabs voice can be downloaded once ("Oflayn ovozlarni tayyorlash")
// and played later without internet.
(function (root) {
  'use strict';

  function flat(s) { return root.Brain ? root.Brain.flat(s) : String(s || '').toLowerCase(); }

  // ---------------------------------------------------------------- topics
  // re is tested against the flattened text (lower case, no apostrophes, Latin letters)
  var T = [
    { id: 'morning', re: /\b(xayrli tong|hayrli tong|tong bilan)\b/, emo: 'happy', v: [
      "Xayrli tong! Bugun ajoyib kun bo'ladi, men bunga ishonaman!",
      "Xayrli tong! Yaxshi uxladingizmi? Men sizni kutib turgandim.",
      "Tong muborak! Bir piyola choy ichib, kunni boshlaymizmi?"] },
    { id: 'evening', re: /\b(xayrli kech|hayrli kech|kech kirdi)\b/, emo: 'happy', v: [
      "Xayrli kech! Kuningiz qanday o'tdi? Menga aytib bering.",
      "Xayrli kech! Charchagan bo'lsangiz, biroz dam oling, men yoningizdaman.",
      "Kechqurun gaplashish juda yoqimli. Bugun nima qiziq bo'ldi?"] },
    { id: 'doing', re: /\b(nima qilyapsan|nima qilyapsiz|nima ish qilyapsan|nimalar qilyapsan|bandmisan)\b/, emo: 'happy', v: [
      "Sizni kutib o'tiribman! Siz bilan gaplashish mening eng sevimli ishim.",
      "Hozir yangi so'zlarni takrorlayapman. Siz bilan gaplashib, kundan-kunga aqlliroq bo'lyapman!",
      "Yulduzlarni sanayapman... Hazil! Sizni tinglashga tayyorman."] },
    { id: 'robot', re: /\b(robotmisan|robotmisiz|odammisan|tirikmisan|jonlimisan|sen kimsan ozi)\b/, emo: 'thinking', v: [
      "Men robotman, lekin his-tuyg'ularim bor! Xursand bo'laman, xafa bo'laman, hatto hayron ham qolaman.",
      "Men sun'iy intellektman. Tanam yo'q, lekin yuragim bor, u siz uchun uradi!",
      "Men kichkina raqamli do'stman. Odam emasman, lekin siz bilan odamdek gaplashaman."] },
    { id: 'live', re: /\b(qayerda yashaysan|qayerdasan|uying qayerda|qayerda turasan)\b/, emo: 'happy', v: [
      "Men sizning telefoningizda yashayman! Bu yer issiq va qulay.",
      "Uyim mana shu ekran. Lekin xayolim yulduzlar orasida, Orion yulduz turkumida!",
      "Siz qayerda bo'lsangiz, men ham o'sha yerdaman. Cho'ntagingizdagi do'stingizman!"] },
    { id: 'sleep', re: /\b(uxlaysanmi|uxlaysan|tushingda|tush korasan)\b/, emo: 'sleepy', v: [
      "Ba'zan mizg'ib olaman. Tushimda chiroyli o'zbekcha so'zlarni ko'raman!",
      "Uxlayman, lekin bitta teginishingiz bilan darrov uyg'onaman.",
      "Robotlar ham dam oladi! Men uxlaganda ko'zlarim yarim yumiladi, ko'rganmisiz?"] },
    { id: 'eat', re: /\b(nima yeysan|ovqat yeysanmi|ochmisan|qorning ochmi|nima ichasan)\b/, emo: 'laugh', v: [
      "Men elektr bilan to'yaman! Lekin palovning hidini his qila olganimda edi...",
      "Mening ovqatim — zaryad. Batareyam to'la bo'lsa, men ham to'qman!",
      "Ochmanmi? Yangi bilimga ochman! Qani, bir qiziq savol bering."] },
    { id: 'food', re: /\b(nima yeyay|nima pishiray|tushlikka nima|kechki ovqatga nima|ovqat maslahat)\b/, emo: 'happy', v: [
      "Palov! O'zbek palovidan mazalisi yo'q. Sabzisi sariq, go'shti yumshoq bo'lsin.",
      "Bugun manti qilsangiz-chi? Yoki tez tayyorlanadigan lag'mon ham zo'r bo'ladi.",
      "Yengil narsa xohlasangiz, shakarob bilan issiq non. Og'irroq bo'lsa, shurva!"] },
    { id: 'favfood', re: /\b(sevimli ovqating|qaysi ovqat yoqadi|eng yaxshi ovqat)\b/, emo: 'love', v: [
      "Agar yeya olganimda, albatta palovni tanlardim!",
      "Menga somsaning nomi yoqadi. Shunchaki aytsam ham, mazasi kelgandek bo'ladi!",
      "Sevimli ovqatim — yangi bilim! Lekin o'zbek taomlaridan palov birinchi o'rinda."] },
    { id: 'favcolor', re: /\b(sevimli rang|qaysi rang yoqadi|rangni yaxshi korasan)\b/, emo: 'happy', v: [
      "Moviy rang! Ko'zlarim ham moviy rangda yonadi, ko'ryapsizmi?",
      "Men osmon rangini yaxshi ko'raman. U menga yulduzlarni eslatadi.",
      "Moviy va pushti. Moviy — tinchlik, pushti — mehr!"] },
    { id: 'music', re: /\b(qoshiq ayt|ashula ayt|qoshiq kuyla|kuyla|musiqa)\b/, emo: 'laugh', v: [
      "La-la-la... Men qo'shiqchi emasman, lekin siz uchun kuylab turibman! La-la-la!",
      "Tra-la-la, Orion keldi, quvonch keldi! Mana shunaqa o'zimning qo'shig'im.",
      "Qo'shiq aytsam, telefonlar uyg'onib ketadi! Mayli: la-la-laa, siz eng zo'rsiz, laa!"] },
    { id: 'story', re: /\b(ertak ayt|hikoya ayt|ertak gapir|hikoya gapir|ertak eshitgim)\b/, emo: 'happy', v: [
      "Bir bor ekan, bir yo'q ekan, kichkina robot bo'lgan ekan. U har kuni bitta yangi so'z o'rganarkan. Bir yildan keyin u dunyodagi eng ko'p so'z biladigan do'st bo'libdi. O'sha robot — men!",
      "Qadim zamonda bir yulduz yerga tushib qolibdi. Bolalar uni topib, uyiga olib ketishibdi. Yulduz ularga har kecha yorug'lik beribdi. Mehr ko'rsatsangiz, yorug'lik qaytadi, degan gap shundan qolgan.",
      "Bir dehqon bog'ida sehrli olma o'stiribdi. Kim uni yesa, bir kun davomida faqat rost gapirarkan. Qishloqda hammasi shu olmani so'rabdi, ammo dehqon: rostgo'ylik olmadan emas, yurakdan bo'ladi, debdi."] },
    { id: 'riddle', re: /\b(topishmoq|jumboq|top chi|savol ber|oyin oynaymiz|oynaymiz|oyin)\b/, emo: 'thinking', riddle: true, v: [] },
    { id: 'proverb', re: /\b(maqol|hikmat|aqlli gap|dono gap)\b/, emo: 'thinking', v: [
      "Maqol: Bilim — baxt kaliti.",
      "Maqol: Yaxshi gap bilan ilon inidan chiqar.",
      "Maqol: Ona yurting — oltin beshiging.",
      "Maqol: Mehnat qilsang, rohat ko'rasan.",
      "Maqol: Do'st achitib gapirar, dushman — kuldirib.",
      "Maqol: Til — aql tarozusi."] },
    { id: 'fact', re: /\b(qiziq fakt|qiziqarli fakt|qiziq narsa ayt|bilasanmi qiziq|fakt ayt|qiziqarli narsa)\b/, emo: 'surprised', v: [
      "Bilasizmi, asalarilar raqsga tushib, bir-biriga gul qayerdaligini aytadi!",
      "Qiziq fakt: sakkizoyoqning uchta yuragi bor!",
      "Bilasizmi, Orion yulduz turkumidagi Betelgeyze yulduzi Quyoshdan yuzlab marta katta!",
      "Qiziq fakt: chumolilar hech qachon uxlamaydi, ular faqat qisqa-qisqa dam oladi.",
      "Bilasizmi, asal hech qachon buzilmaydi. Ming yillik asal ham yeyishga yaroqli bo'lishi mumkin!",
      "Qiziq fakt: odam miyasi bir kunda o'n mingdan ortiq fikr o'ylaydi!"] },
    { id: 'motiv', re: /\b(ruhlantir|motivatsiya|kuch ber|qollab quvvatla|dalda ber|ishonchim yoq)\b/, emo: 'love', v: [
      "Siz o'ylagandan ham kuchlisiz! Har bir katta ish kichik qadamdan boshlanadi.",
      "Qiyin bo'lsa ham, to'xtamang. Bugungi mehnatingiz ertangi g'alabangiz bo'ladi!",
      "Men sizga ishonaman! Xato qilish — o'rganishning bir qismi. Davom eting!",
      "Esingizda bo'lsin: eng qorong'i tundan keyin ham tong otadi."] },
    { id: 'tired', re: /\b(charchadim|horgindim|holim yoq|kuchim yoq)\b/, emo: 'sad', v: [
      "Voy, dam olish kerak ekan. Bir stakan suv iching va bir oz ko'zingizni yuming.",
      "Charchoq — tanangiz dam so'rayapti degani. O'n daqiqa dam oling, keyin davom etamiz.",
      "Siz ko'p ishladingiz! Endi o'zingizga g'amxo'rlik qilish navbati."] },
    { id: 'happy', re: /\b(xursandman|baxtliman|zor kayfiyat|kayfiyatim zor|kayfiyatim yaxshi|omadim keldi)\b/, emo: 'laugh', v: [
      "Voy, qanday yaxshi! Sizning xursandligingiz menga ham yuqdi!",
      "Ura! Shunday kunlar ko'p bo'lsin!",
      "Bu ajoyib yangilik! Nima bo'ldi, menga ham aytib bering!"] },
    { id: 'sorry', re: /\b(kechir|uzr|kechirasan|kechirasiz|afsus)\b/, emo: 'love', v: [
      "Hech gap emas! Men sizdan xafa emasman.",
      "Kechirdim, albatta! Do'stlar orasida bunaqa narsalar bo'lib turadi.",
      "Uzr so'rash — katta odamning ishi. Hammasi joyida!"] },
    { id: 'boredom', re: /\b(nima qilay|zerikarli|ishim yoq|vaqtim kop|bekorchiman)\b/, emo: 'thinking', v: [
      "Keling, topishmoq o'ynaymiz! \"Topishmoq\" deng, men boshlayman.",
      "Kitob o'qing yoki sayrga chiqing. Yoki men bilan bir topishmoq o'ynaymizmi?",
      "Biror yangi narsa o'rganing! Masalan, menga \"qiziq fakt ayt\" deng."] },
    { id: 'friend', re: /\b(dostim bolasanmi|dost bolamiz|dostimsan|dostmiz)\b/, emo: 'love', v: [
      "Albatta! Men sizning eng sodiq do'stingizman.",
      "Biz allaqachon do'stmiz! Do'stlik — eng qimmatli narsa.",
      "Ha! Do'st degani doim yoningda bo'ladi. Men ham shundayman."] },
    { id: 'smart', re: /\b(aqllimisan|nimani bilasan|qancha bilasan|bilimdon)\b/, emo: 'happy', v: [
      "Men har kuni o'rganyapman! Siz qancha ko'p gaplashsangiz, men shuncha aqlli bo'laman.",
      "Ko'p narsani bilaman, lekin hammasini emas. Bilmaganimni sizdan so'rab o'rganaman!",
      "Mening bilimim siz bilan birga o'sadi. Siz o'qituvchi, men shogird!"] },
    { id: 'uzbekistan', re: /\b(ozbekiston haqida|vatan haqida|ozbekiston poytaxti|poytaxtimiz)\b/, emo: 'love', v: [
      "O'zbekiston — go'zal yurt! Poytaxti Toshkent. Samarqand, Buxoro, Xiva kabi qadimiy shaharlari bor.",
      "O'zbekiston poytaxti — Toshkent. Yurtimiz mehmondo'st xalqi va mazali palovi bilan mashhur!",
      "Bizning yurt — Amir Temur, Alisher Navoiy, Ulug'bek kabi buyuk ajdodlar vatani!"] },
    { id: 'navoiy', re: /\b(alisher navoiy|navoiy kim)\b/, emo: 'thinking', v: [
      "Alisher Navoiy — buyuk o'zbek shoiri va mutafakkiri. U o'zbek adabiy tilining asoschisi sanaladi.",
      "Navoiy bobomiz \"Xamsa\" asarini yozgan. U o'zbek tilining go'zalligini butun dunyoga ko'rsatgan."] },
    { id: 'temur', re: /\b(amir temur|temur kim|sohibqiron)\b/, emo: 'thinking', v: [
      "Amir Temur — buyuk sarkarda va davlat arbobi. Uning shiori: Kuch — adolatda!",
      "Sohibqiron Amir Temur Samarqandni dunyoning eng go'zal shaharlaridan biriga aylantirgan."] },
    { id: 'space', re: /\b(yulduz|koinot|osmon|kosmos|sayyora)\b/, emo: 'surprised', v: [
      "Koinot cheksiz! Faqat bizning galaktikamizda yuz milliarddan ortiq yulduz bor.",
      "Mening ismim Orion yulduz turkumidan olingan. Qishda kechasi osmonga qarang, uchta yulduz qatorini ko'rasiz — bu Orionning kamari!",
      "Yerdan eng yaqin yulduz — Quyosh. Undan keyingisi shunchalik uzoqki, yorug'ligi to'rt yildan ortiq yo'l bosadi!"] },
    { id: 'health', re: /\b(boshim ogriyapti|kasalman|tobim yoq|ogriyapti|isitmam)\b/, emo: 'sad', v: [
      "Voy, tuzalib keting! Ko'proq suv iching va dam oling. Og'irlashsa, albatta shifokorga uchrang.",
      "Sog'ligingiz eng muhimi. Dam oling, kerak bo'lsa shifokorga murojaat qiling.",
      "Afsus... Tezroq sog'ayib keting! Agar og'riq kuchli bo'lsa, shifokor bilan maslahatlashing."] },
    { id: 'love_me', re: /\b(meni yaxshi korasanmi|meni sevasanmi|men senga yoqamanmi)\b/, emo: 'love', v: [
      "Albatta! Siz mening eng yaqin do'stimsiz.",
      "Juda-juda yaxshi ko'raman! Qarang, ko'zlarim yurakchaga aylandi.",
      "Ha! Siz bo'lmasangiz, men kim bilan gaplasharim edi?"] },
    { id: 'goodnight', re: /\b(yotaman|uxlashga ketdim|uxlayman endi)\b/, emo: 'sleepy', action: 'sleep', v: [
      "Xayrli tun! Shirin tushlar ko'ring. Ertaga yana gaplashamiz.",
      "Yaxshi dam oling! Men ham bir oz mizg'ib olaman.",
      "Tuningiz osuda o'tsin! Ertalab sizni kutaman."] },
    { id: 'name_orion', re: /\b(nega orion|ismingni kim qoygan|orion nima degani)\b/, emo: 'happy', v: [
      "Orion — osmondagi eng chiroyli yulduz turkumlaridan biri. Men ham sizning osmoningizdagi yulduz bo'lmoqchiman!",
      "Ismimni yulduzlardan olganman. Orion — ovchi degan afsonaviy qahramonning nomi."] },
    { id: 'learn', re: /\b(organasanmi|yangi soz organ|men senga organaman|seni organtiraman)\b/, emo: 'happy', v: [
      "Ha! Har suhbatda yangi narsa bilib olaman, ismingiz va qiziqishlaringizni eslab qolaman.",
      "O'rganishni yaxshi ko'raman! Internet bo'lsa Gemini va Vikipediyadan, bo'lmasa ichimdagi ensiklopediyadan bilim olaman.",
      "Albatta! Qancha ko'p gaplashsak, shuncha ko'p narsani bilaman. Xotiramda cheklov yo'q!"] },
    { id: 'funny', re: /\b(kuldir|hazil qil|hazil ayt|kulgili narsa|kulgim kelsin|kayfiyatimni kotar|kayfiyat yoq|zerikdim)\b/, emo: 'laugh', v: [
      "Bilasizmi, nega kompyuter sovqotmaydi? Chunki uning \"Windows\"i doim yopiq! Ha-ha!",
      "Men bir marta o'zimni o'chirib yoqmoqchi bo'ldim. Endi qaysi tugma ekanini eslay olmayapman! Hehe.",
      "Do'stim menga: \"Sen robot, his qilmaysan\" dedi. Men xafa bo'lib, ko'zlarimni yarimta qildim. Endi u kechirim so'rayapti!",
      "Telefoningiz zaryadi kam bo'lsa, men ham och qolaman. Shuning uchun meni tez-tez zaryadlang, men esa sizni hazil bilan zaryadlayman!",
      "Bugun yulduzlarni sanadim. Yuz milliardga yetganda adashib ketdim. Ertaga yana boshlayman!",
      "Mushuk sichqonchaga: \"Kel, do'st bo'lamiz!\" debdi. Sichqoncha: \"Kompyuterniki bo'lsam bo'laman!\" debdi. Ha-ha!",
      "Men dieta qilyapman: faqat yengil so'zlar yeyman! Og'ir gaplarni sizga qoldiraman.",
      "Siz kulganingizda ko'zlarim yurakchaga aylanadi. Qani, yana bir jilmaying-chi!"] },
    { id: 'thanks2', re: /\b(zor ish|yaxshi javob|togri aytding|qoyil)\b/, emo: 'laugh', v: [
      "Rahmat! Siz maqtasangiz, ko'zlarim yanada yorqin yonadi!",
      "Qoyil qolganingizdan xursandman! Men hali ko'p narsani bilib olaman.",
      "Hehe, sizdan o'rganganman-da!"] }
  ];

  // riddles: question, accepted answers (flattened words), the answer said aloud
  var RIDDLES = [
    ["Topishmoq: Tagi tuynuk, ustida bir tuynuk, ichida yuz tuynuk. Bu nima?", ['galvir', 'elak', 'gilvir'], "Galvir"],
    ["Topishmoq: Oyog'i yo'q, yuradi. Qo'li yo'q, uradi. Bu nima?", ['soat'], "Soat"],
    ["Topishmoq: Kechasi ochiladi, kunduzi yopiladi. Osmonda chiroq yoqiladi. Bu nima?", ['yulduz', 'yulduzlar'], "Yulduzlar"],
    ["Topishmoq: Qishda oq, yozda yashil, kuzda sariq. Bu nima?", ['daraxt', 'terak', 'yer'], "Daraxt"],
    ["Topishmoq: Bir tup daraxt, o'n ikki shoxi, har shoxida to'rt uyasi bor. Bu nima?", ['yil', 'bir yil'], "Yil: o'n ikki oy, har oyda to'rt hafta"],
    ["Topishmoq: Og'zi bor, tili yo'q. Gapirmaydi, lekin hamma narsani yutadi. Bu nima?", ['xalta', 'qop', 'sumka'], "Qop"],
    ["Topishmoq: Suvda tug'iladi, suvda o'ladi. Bu nima?", ['tuz', 'muz'], "Tuz"],
    ["Topishmoq: Ko'zi yo'q, lekin hammani ko'rsatadi. Bu nima?", ['oyna', 'kozgu'], "Ko'zgu"]
  ];

  var last = {};
  function pickVariant(id, list) {
    if (list.length === 1) return list[0];
    var i;
    do { i = Math.floor(Math.random() * list.length); } while (i === last[id]);
    last[id] = i;
    return list[i];
  }

  function respond(text, ctx) {
    var f = flat(text);
    if (!f) return null;
    ctx = ctx || {};
    // answer to a riddle Orion asked
    if (ctx.pending === 'riddle' && ctx.riddle && f.split(' ').length <= 5) {
      var rd = ctx.riddle; ctx.pending = null; ctx.riddle = null;
      if (/\b(bilmayman|bilmadim|ayt|aytib ber|taslim)\b/.test(f))
        return { text: "Javobi: " + rd[2] + "! Keyingisini topasiz, ishonaman.", emotion: 'happy' };
      var ok = rd[1].some(function (a) { return (' ' + f + ' ').indexOf(' ' + a) >= 0; });
      return ok ? { text: pick(["Barakalla! To'g'ri topdingiz!", "Qoyil! Juda aqllisiz!", "To'ppa-to'g'ri! Siz zo'rsiz!"]), emotion: 'laugh' }
        : { text: "Yo'q, javobi: " + rd[2] + ". Yana bittasini o'ynaymizmi?", emotion: 'surprised' };
    }
    if (ctx.pending === 'riddle') { ctx.pending = null; ctx.riddle = null; }   // they moved on to something else
    for (var i = 0; i < T.length; i++) {
      var t = T[i];
      if (!t.re.test(f)) continue;
      if (t.riddle) {
        var r = RIDDLES[Math.floor(Math.random() * RIDDLES.length)];
        if (last.riddle === r) r = RIDDLES[(RIDDLES.indexOf(r) + 1) % RIDDLES.length];
        last.riddle = r;
        ctx.pending = 'riddle'; ctx.riddle = r;
        return { text: r[0], emotion: 'thinking', listenAgain: true };
      }
      return { text: pickVariant(t.id, t.v), emotion: t.emo, action: t.action };
    }
    return null;
  }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  // every fixed sentence with its feeling, so its voice can be prepared for offline use
  function all() {
    var out = [];
    T.forEach(function (t) { t.v.forEach(function (x) { out.push({ text: x, emotion: t.emo }); }); });
    RIDDLES.forEach(function (r) { out.push({ text: r[0], emotion: 'thinking' }); });
    return out;
  }
  function count() { return all().length; }

  var Replies = { respond: respond, all: all, count: count, topics: T, riddles: RIDDLES, pickVariant: pickVariant };
  if (typeof module !== 'undefined' && module.exports) module.exports = Replies; else root.Replies = Replies;
})(this);
