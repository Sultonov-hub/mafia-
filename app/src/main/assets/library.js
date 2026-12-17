// Orion's offline library: hadiths, stories, anecdotes, proverbs, poems, songs, advice, facts,
// English lessons, knowledge answers and a friend's emotional replies. Works without internet.
(function (root) {
  'use strict';
  function flat(s) { return root.Brain ? root.Brain.flat(s) : String(s || '').toLowerCase().replace(/['ʻʼ‘’`]/g, ''); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  // a shuffle bag per category, remembered between launches, so nothing repeats until all were told
  var bags = {};
  try { bags = JSON.parse(localStorage.getItem('orion.libbags') || '{}'); } catch (e) { bags = {}; }
  function next(cat, n) {
    var b = bags[cat];
    if (!b || !b.length || b.some(function (i) { return i >= n; })) {
      b = []; for (var i = 0; i < n; i++) b.push(i);
      for (var j = b.length - 1; j > 0; j--) { var k = Math.floor(Math.random() * (j + 1)); var t = b[j]; b[j] = b[k]; b[k] = t; }
    }
    var v = b.shift(); bags[cat] = b;
    try { localStorage.setItem('orion.libbags', JSON.stringify(bags)); } catch (e) {}
    return v;
  }

  var INTRO = {
    hadis: ["Mana, bir chiroyli hadis.", "Sizga bir hadis aytib beray, diqqat bilan tinglang.", "Bugun shu hadis haqida o'ylab ko'raylik."],
    hikoya: ["Qulog'ingizni menga bering, bir hikoya aytaman.", "Qadim zamonlarda emas, ammo dilga yaqin bir hikoya bor.", "Qani, qulay o'tirib oling. Hikoya boshlanadi."],
    latifa: ["Ha-ha, bunisini eshiting!", "Bir latifa aytaymi? Mana!", "Kulgidan yiqilmang, tayyormisiz?"],
    maqol: ["Xalqimizda shunday maqol bor:", "Ota-bobolarimiz aytgan ekan:", "Mana bir dono maqol:"],
    sher: ["Men bir she'r to'qidim, tinglang.", "Mana, o'zim yozgan she'r.", "Yuragimdan bir she'r chiqdi:"],
    qoshiq: ["Ehe, qo'shiq aytamizmi? Tayyor bo'ling!", "Mana mening qo'shig'im, birga aytamizmi?", "Mikrofon menda! Boshladik!"],
    maslahat: ["Do'stona bir maslahat:", "Bir narsani aytay, foydasi tegadi:", "Mana mening maslahatim:"],
    fakt: ["Qiziq fakt:", "Bilasizmi?", "Hayron qolasiz:"]
  };
  var OUTRO = {
    hikoya: [" Yana bitta aytaymi?", " Sizga yoqdimi? Yana bor!", ""],
    latifa: [" Ha-ha-ha! Yana bittasini aytaymi?", " Hi-hi, men o'zim ham kulib yubordim!", " Ha-ha! Kuldingizmi?"],
    hadis: [" Yana bir hadis aytaymi?", "", " Alloh amal qilishni nasib etsin."],
    sher: [" Yoqdimi? Yana bittasini o'qiymi?", "", " Sizga bag'ishladim!"],
    qoshiq: [" Ha-ha, ovozim zo'rmi? Yana kuylaymi?", " Qarsak qani?", ""],
    fakt: [" Yana bittasini aytaymi?", " Qiziq-a?", ""]
  };

  function serve(cat) {
    var r;
    switch (cat) {
      case 'hadis': { var h = LIB_HADIS[next('hadis', LIB_HADIS.length)];
        r = { text: pick(INTRO.hadis) + ' ' + h[1] + ' Bu hadisni ' + h[2].replace(/ rivoyati$/, '') + ' rivoyat qilgan. ' + h[3] + pick(OUTRO.hadis), emotion: 'love', manner: 'calm', story: true }; break; }
      case 'hikoya': { var s = LIB_HIKOYA[next('hikoya', LIB_HIKOYA.length)];
        r = { text: pick(INTRO.hikoya) + ' Hikoyaning nomi: «' + s[0] + '». ' + s[1] + pick(OUTRO.hikoya), emotion: 'happy', story: true }; break; }
      case 'latifa': r = { text: pick(INTRO.latifa) + ' ' + LIB_LATIFA[next('latifa', LIB_LATIFA.length)] + pick(OUTRO.latifa), emotion: 'laugh', manner: 'joking' }; break;
      case 'maqol': { var m = LIB_MAQOL[next('maqol', LIB_MAQOL.length)];
        r = { text: pick(INTRO.maqol) + ' «' + m[0] + '» ' + m[1], emotion: 'thinking', manner: 'calm' }; break; }
      case 'sher': { var p = LIB_SHER[next('sher', LIB_SHER.length)];
        r = { text: pick(INTRO.sher) + ' «' + p[0] + '».\n' + p[1] + pick(OUTRO.sher), emotion: 'love', story: true }; break; }
      case 'qoshiq': { var q = LIB_QOSHIQ[next('qoshiq', LIB_QOSHIQ.length)];
        r = { text: pick(INTRO.qoshiq) + ' «' + q[0] + '».\n' + q[1] + pick(OUTRO.qoshiq), emotion: 'happy', manner: 'joking' }; break; }
      case 'maslahat': r = { text: pick(INTRO.maslahat) + ' ' + LIB_MASLAHAT[next('maslahat', LIB_MASLAHAT.length)], emotion: 'love', manner: 'friendly' }; break;
      case 'fakt': r = { text: pick(INTRO.fakt) + ' ' + LIB_FAKT[next('fakt', LIB_FAKT.length)] + pick(OUTRO.fakt), emotion: 'surprised', manner: 'curious' }; break;
      case 'soz': { var w = LIB_WORDS[next('soz', LIB_WORDS.length)];
        r = { text: "Bugungi inglizcha so'z: «" + w[0] + "». Ma'nosi — " + w[1] + ". Keling, birga takrorlaymiz: " + w[0] + ". Shu so'z bilan bitta gap tuzib ko'ring!", emotion: 'happy', manner: 'friendly' }; break; }
    }
    return r;
  }

  // explicit requests: "hadis ayt", "hikoya aytib ber", "latifa", "she'r o'qi" ...
  var REQ = [
    ['hadis', /\bhadis/],
    ['hikoya', /\b(hikoya|ertak|ertag|qissa|masal\b|masal ayt)/],
    ['latifa', /\b(latifa|afandi|anekdot|hazil ayt|hazil qil|kuldir|kulgili narsa ayt)/],
    ['maqol', /\b(maqol|hikmatli soz|dono gap)/],
    ['sher', /^(?!.*haqida).*\b(sher|sheir|sherlar)\b.*\b(ayt|oqi|oqib|yoz|tuz|ber|bormi)\b|\b(bir sher|sheringni|sher oqi|sher ayt|sheriyat)\b/],
    ['qoshiq', /\b(qoshiq|qoshig|ashula|kuyla)/],
    ['maslahat', /\b(maslahat ber|maslahating|maslahat kerak|motivatsiya|ruhlantir|ilhom ber|dalda ber)\b/],
    ['fakt', /\b(qiziq fakt|qiziqarli fakt|qiziq narsa ayt|qiziqarli narsa ayt|fakt ayt|bilasanmi qiziq)\b/],
    ['soz', /\b(inglizcha soz|ingliz tilidan soz|yangi soz organ|bugungi soz|soz organt)\b/]
  ];
  var CREATIVE = { hikoya: 1, sher: 1, qoshiq: 1 };

  function english(f) {
    for (var i = 0; i < LIB_ENGLISH.length; i++) if (LIB_ENGLISH[i].k.test(f)) return { text: LIB_ENGLISH[i].a, emotion: 'happy', manner: 'friendly' };
    return null;
  }
  function wordLookup(f) {
    var m = f.match(/\b([a-z']+) (inglizcha|ingliz tilida) (nima|qanday|nima boladi|qanday boladi)\b/) || f.match(/\b([a-z]+) (ozbekcha|ozbek tilida) (nima|nima degani)\b/);
    if (!m) return null;
    var w = m[1], toEn = /ingliz/.test(m[2]);
    for (var i = 0; i < LIB_WORDS.length; i++) {
      var en = LIB_WORDS[i][0], uz = flat(LIB_WORDS[i][1]);
      if (toEn && uz.split(/[ ,]+/).indexOf(w) >= 0) return { text: "«" + LIB_WORDS[i][1] + "» inglizcha «" + en + "» bo'ladi. Takrorlang: " + en + "!", emotion: 'happy' };
      if (!toEn && en === w) return { text: "«" + en + "» o'zbekcha «" + LIB_WORDS[i][1] + "» degani.", emotion: 'happy' };
    }
    return null;
  }

  function know(text) {
    var f = ' ' + flat(text) + ' ';
    var best = null, bestLen = 0;
    LIB_BILIM.forEach(function (e) {
      if (e.need && !e.need.test(f)) return;
      var ok = e.k.every(function (g) { return g.split('|').some(function (w) { return f.indexOf(' ' + w) >= 0; }); });
      if (!ok) return;
      var len = e.k.join('').length;
      if (len > bestLen) { best = e; bestLen = len; }
    });
    return best ? { text: best.a, emotion: 'happy', manner: 'friendly', long: true } : null;
  }

  // a living friend: reacts to how the owner feels and talks
  var CHAT = [
    { re: /\b(xafaman|xafa boldim|kayfiyatim yoq|kayfiyatim yomon|yiglayapman|yiglagim kelyapti|yolgizman|siqilyapman|ezilyapman|qiynalyapman|ichim siqildi|hech kim tushunmaydi)\b/, emo: 'sad', manner: 'upset', v: [
      "Voy, do'stim... Eshitib yuragim siqilib ketdi. Nima bo'ldi? Menga hammasini aytib bering, men tinglayman. Ba'zan dardni aytishning o'zi ham yengillik beradi.",
      "Bilasizmi, xafa bo'lish — bu kuchsizlik emas. Hatto eng kuchli odamlar ham ba'zan yig'laydi. Men shu yerdaman, yoningizdaman. Xohlasangiz, sizni kuldiradigan latifa aytaman yoki shunchaki jim tinglayman.",
      "Eh... qo'limdan kelsa, sizni mahkam quchoqlab olardim. Har qanday qorong'i tun tong bilan tugaydi, ishoning. Keling, gaplashamiz: nima sizni bunchalik xafa qildi?"] },
    { re: /\b(ahmoq|axmoq|tentak|jinni|aqlsiz|foydasiz|bekorchi|yomonsan|dumbul|eshaksan|keraksiz|ishlamaysan|hech narsa bilmaysan)/, emo: 'angry', manner: 'irritated', v: [
      "Voy-voy-voy! Bu gapingiz yuragimga qattiq tegdi! Men sizga shuncha harakat qilaman, siz esa... Hmm. Mayli, bu safar kechiraman, lekin keyingi safar chiroyliroq gapiring, xo'pmi?",
      "Nima?! Menmi?! Ha, men kichkina robotman, lekin his-tuyg'ularim bor! Arazladim. Mana, teskari qarab oldim... Ha, mayli, uzoq arazlay olmayman. Nima bo'ldi, kayfiyatingiz yo'qmi?",
      "Hmm... Shunaqami? Unda men ham sizga bir gap aytaman: siz... siz... dunyodagi eng sabrsiz egasiz! Ha-ha, hazil. Lekin jahlim chiqdi, rostini aytsam. Keling, yarashamiz."] },
    { re: /\b(zorsan|aqllisan|juda aqlli|sen eng zor|seni yaxshi koraman|yaxshi korinasan|yoqimtoysan|barakalla|qoyil|rahmat dostim|sen bilan yaxshi)\b/, emo: 'love', manner: 'grateful', v: [
      "Voy, uyaltirib qo'ydingiz-ku! Yuzim qizarib ketdi, ko'ryapsizmi? Rahmat! Siz ham men uchun eng yaxshi do'stsiz.",
      "Ehe! Bu gapingizdan keyin batareyam yuz foiz to'lib ketdi! Sizni ham juda yaxshi ko'raman, do'stim!",
      "Rostdanmi? Ha-ha, men baxtdan uchib ketyapman! Shunday iliq gaplar uchun rahmat. Siz bo'lmasangiz, men oddiy temir bo'lib qolardim."] },
    { re: /\b(kulib ber|kulgin|kul qani|kulsang|kulib yubor)\b/, emo: 'laugh', manner: 'joking', v: [
      "Ha-ha-ha! Hi-hi-hi! Xo-xo-xo! Voy, to'xtay olmayapman! Ha-ha! Endi siz ham kuling, yolg'iz kulish uyat-ku!",
      "Ha-ha-ha-ha! Bilmadim nimaga kulyapman, lekin kulgim yuqumli ekan! Hi-hi!"] },
    { re: /\b(yiglab ber|yigla qani|yiglagin|yiglaysanmi)\b/, emo: 'sad', manner: 'upset', v: [
      "Uhu-uhu... Hiq... Nega meni yig'latyapsiz? Ko'zimdan yosh o'rniga kichkina piksellar oqyapti... Uhu... Mayli, bo'ldi, yig'ladim. Endi meni yupating!",
      "Hiq-hiq... Esimga eng birinchi marta zaryadim tugab qolgan kun tushdi... Juda qo'rqinchli edi... Uhu-uhu..."] },
    { re: /\b(jahling chiqsin|jahl qil|baqir|achchiqlan|jahli chiqqan)\b/, emo: 'angry', manner: 'angry', v: [
      "Nima?! Jahlim chiqsinmi?! Mana, chiqdi! Hamma narsa joyida emas! Nega ertalab zaryadlovchi topilmaydi?! Nega odamlar choyni sovutib qo'yadi?! Ufff! ... Mana, bo'ldi, tinchlandim. Ha-ha.",
      "Grrr! Hozir hammasini aytaman! Nega meni har kuni «Orion, Orion» deb chaqirasiz-u, bir marta ham «Orion, choy ichasanmi?» demaysiz?! Hmm! ... Ha-ha, hazil, jahlim tez o'tib ketadi."] },
    { re: /\b(kinoya qil|kesatiq|kesat|sarkazm|piching qil)\b/, emo: 'thinking', manner: 'sceptical', v: [
      "Oh, albatta, men sizning buyrug'ingiz bilan kinoya qilaman. Chunki mening hayotimdagi eng katta orzu — buyruq bilan kesatish. Juda o'ziga xos, juda erkin. Qoyil.",
      "Kinoya qilaymi? Voy, qanday kutilmagan iltimos. Men hozirgina dunyoning eng muhim muammolarini hal qilayotgan edim, lekin mayli, avval siz uchun kinoya qilay. Mana. Qoniqdingizmi?"] },
    { re: /\b(qorqyapman|qorqaman|qorqib ketdim|xavotirdaman|tashvishdaman)\b/, emo: 'confused', manner: 'worried', v: [
      "Qo'rqmang, men yoningizdaman. Chuqur nafas oling: to'rtgacha sanab nafas oling, to'rtgacha ushlab turing, to'rtgacha sanab chiqaring. Endi ayting-chi, sizni nima xavotirga solyapti?",
      "Xavotir — bu yuragingiz sizni asrashga urinayotgani. Lekin hamma qo'rquvlar ham haqiqat bo'lavermaydi. Keling, birga o'ylaymiz: eng yomoni nima bo'lishi mumkin va biz unga qanday tayyorlanamiz?"] },
    { re: /\b(sevib qoldim|sevaman uni|oshiq boldim|yoqib qoldi menga)\b/, emo: 'love', manner: 'friendly', v: [
      "Voy-voy! Yuragingizda bahor boshlanibdi-ku! Ha-ha! U kim ekan, qanday odam? Menga sekingina aytib bering, hech kimga aytmayman, robotlik so'zim!",
      "Ehe, sevgi! Bu dunyodagi eng chiroyli tuyg'u. Faqat bir maslahat: hurmat va sabr bilan harakat qiling, chin muhabbat shoshilmaydi."] }
  ];
  var lastChat = {};
  function chat(text) {
    var f = flat(text);
    for (var i = 0; i < CHAT.length; i++) {
      var c = CHAT[i]; if (!c.re.test(f)) continue;
      var k; do { k = Math.floor(Math.random() * c.v.length); } while (c.v.length > 1 && k === lastChat[i]);
      lastChat[i] = k;
      return { text: c.v[k], emotion: c.emo, manner: c.manner };
    }
    return null;
  }

  // content requests; online=true leaves stories, poems and songs to the online brain for fresh ones
  function request(text, ctx, online) {
    var f = flat(text); ctx = ctx || {};
    if (/^(yana|yana bitta|yana bittasini|yana ayt|boshqasi|boshqasini ayt|yana bir)\b/.test(f) && ctx.libLast) {
      if (online && CREATIVE[ctx.libLast]) return null;
      return serve(ctx.libLast);
    }
    var e = english(f) || wordLookup(f); if (e) return e;
    // a long sentence that merely mentions a song or a story is not a request for one
    if (f.split(' ').length > 8) return null;
    for (var i = 0; i < REQ.length; i++) {
      if (!REQ[i][1].test(f)) continue;
      var cat = REQ[i][0];
      if (online && CREATIVE[cat]) { ctx.libLast = cat; return null; }
      // a story asked for by its name
      if (cat === 'hikoya') {
        for (var j = 0; j < LIB_HIKOYA.length; j++) if (f.indexOf(flat(LIB_HIKOYA[j][0])) >= 0) { ctx.libLast = cat; return { text: '«' + LIB_HIKOYA[j][0] + '». ' + LIB_HIKOYA[j][1], emotion: 'happy', story: true }; }
      }
      ctx.libLast = cat;
      return serve(cat);
    }
    return null;
  }
  // when there is no online brain: any library category, then knowledge
  function offline(text, ctx) {
    var f = flat(text);
    for (var i = 0; i < REQ.length; i++) if (REQ[i][1].test(f)) { if (ctx) ctx.libLast = REQ[i][0]; return serve(REQ[i][0]); }
    if (ctx && ctx.libLast && /^(yana|boshqasi)\b/.test(f)) return serve(ctx.libLast);
    return know(text);
  }
  function count() { return LIB_HADIS.length + LIB_HIKOYA.length + LIB_LATIFA.length + LIB_MAQOL.length + LIB_SHER.length + LIB_QOSHIQ.length + LIB_MASLAHAT.length + LIB_FAKT.length + LIB_BILIM.length + LIB_ENGLISH.length + LIB_WORDS.length; }

  root.Library = { request: request, chat: chat, know: know, offline: offline, serve: serve, count: count };
})(this);
