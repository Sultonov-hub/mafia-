// Orion's offline Uzbek brain: understands simple speech and answers with an emotion.
(function (root) {
  'use strict';

  var CYR = { 'а':'a','б':'b','в':'v','г':'g','д':'d','е':'e','ё':'yo','ж':'j','з':'z','и':'i','й':'y',
    'к':'k','л':'l','м':'m','н':'n','о':'o','п':'p','р':'r','с':'s','т':'t','у':'u','ф':'f','х':'x',
    'ц':'s','ч':'ch','ш':'sh','щ':'sh','ъ':"'",'ы':'i','ь':'','э':'e','ю':'yu','я':'ya','ў':"o'",
    'қ':'q','ғ':"g'",'ҳ':'h' };

  function norm(s) {
    s = String(s || '').toLowerCase().replace(/[‘’ʻʼ`´]/g, "'");
    var out = '';
    for (var i = 0; i < s.length; i++) out += CYR.hasOwnProperty(s[i]) ? CYR[s[i]] : s[i];
    return out.replace(/[^a-z0-9'\s+\-*\/×÷.,:]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function flat(s) { return norm(s).replace(/'/g, ''); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  // ---------- numbers ----------
  var UNITS = ['nol', 'bir', 'ikki', 'uch', "to'rt", 'besh', 'olti', 'yetti', 'sakkiz', "to'qqiz"];
  var TENS = ['', "o'n", 'yigirma', "o'ttiz", 'qirq', 'ellik', 'oltmish', 'yetmish', 'sakson', "to'qson"];

  function under1000(n) {
    var w = [], h = Math.floor(n / 100), t = Math.floor(n % 100 / 10), u = n % 10;
    if (h) w.push(h === 1 ? 'yuz' : UNITS[h] + ' yuz');
    if (t) w.push(TENS[t]);
    if (u) w.push(UNITS[u]);
    return w.join(' ');
  }
  function intToUz(n) {
    if (n === 0) return 'nol';
    var parts = [], scales = [[1e9, 'milliard'], [1e6, 'million'], [1e3, 'ming']];
    for (var i = 0; i < scales.length; i++) {
      var q = Math.floor(n / scales[i][0]);
      if (q) { parts.push((q === 1 && scales[i][1] === 'ming' ? '' : under1000(q) + ' ') + scales[i][1]); n %= scales[i][0]; }
    }
    if (n) parts.push(under1000(n));
    return parts.join(' ').trim();
  }
  function numToUz(x) {
    var neg = x < 0; x = Math.abs(x);
    var s = String(Math.round(x * 100) / 100), p = s.split('.');
    var w = intToUz(parseInt(p[0], 10));
    if (p[1]) w += ' butun ' + intToUz(parseInt(p[1], 10));
    return (neg ? 'minus ' : '') + w;
  }
  function ordinal(n) {
    var w = intToUz(n);
    return /[aeiou]$/.test(w) ? w + 'nchi' : w + 'inchi';
  }

  var WORDNUM = { nol: 0, bir: 1, ikki: 2, uch: 3, tort: 4, besh: 5, olti: 6, yetti: 7, sakkiz: 8, toqqiz: 9,
    on: 10, yigirma: 20, ottiz: 30, qirq: 40, ellik: 50, oltmish: 60, yetmish: 70, sakson: 80, toqson: 90,
    yuz: 100, ming: 1000, million: 1e6 };
  var SUFFIX = /(ga|ka|qa|ni|dan|ta|ning|da)$/;

  function wordToNum(tok) {
    if (WORDNUM.hasOwnProperty(tok)) return WORDNUM[tok];
    var m = tok.match(SUFFIX);
    if (m) { var base = tok.slice(0, -m[1].length); if (WORDNUM.hasOwnProperty(base)) return WORDNUM[base];
      if (/^\d+$/.test(base)) return parseInt(base, 10); }
    // "beshga" -> "besh", "o'nni" -> "on"+"ni"; "ikkiga" -> "ikki"+"ga"
    return null;
  }
  // turn spoken number words into digits: "o'n besh qo'sh ikki" -> "15 qosh 2"
  function wordsToDigits(f) {
    var toks = f.split(' '), out = [], total = 0, cur = 0, inNum = false;
    function flush() { if (inNum) { out.push(String(total + cur)); total = 0; cur = 0; inNum = false; } }
    for (var i = 0; i < toks.length; i++) {
      var t = toks[i], v = wordToNum(t);
      if (v === null) { flush(); out.push(t.replace(/^(\d+)(ga|ka|qa|ni|dan|ta|da)$/, '$1')); continue; }
      inNum = true;
      if (v === 100) cur = (cur || 1) * 100;
      else if (v >= 1000) { total += (cur || 1) * v; cur = 0; }
      else cur += v;
      if (SUFFIX.test(t) && !WORDNUM.hasOwnProperty(t)) flush();
    }
    flush();
    return out.join(' ');
  }

  var OPS = [
    [/^(qosh\w*|plyus|plus|\+)$/, '+', "qo'shuv"],
    [/^(ayir\w*|minus|-)$/, '-', 'ayiruv'],
    [/^(kopaytir\w*|karra|x|\*|×)$/, '*', "ko'paytiruv"],
    [/^(bol|bolin\w*|boling|bolsak|taqsim|\/|÷)$/, '/', "bo'linuv"]
  ];
  function opOf(t) { for (var i = 0; i < OPS.length; i++) if (OPS[i][0].test(t)) return OPS[i]; return null; }

  function calc(f) {
    var s = wordsToDigits(f.replace(/(\d)\s*([+\-*\/×÷])\s*(\d)/g, '$1 $2 $3'))
      .replace(/(\d),(\d)/g, '$1.$2').replace(/\b(\d+(?:\.\d+)?)\s+(ga|ka|qa|ni|dan|ta|ning|da)\b/g, '$1');
    var t = s.split(' '), num = /^-?\d+(\.\d+)?$/;
    for (var i = 0; i + 2 < t.length; i++) {
      var a, b, op = null;
      if (num.test(t[i]) && opOf(t[i + 1]) && num.test(t[i + 2])) { a = t[i]; op = opOf(t[i + 1]); b = t[i + 2]; }
      else if (num.test(t[i]) && num.test(t[i + 1]) && opOf(t[i + 2])) { a = t[i]; b = t[i + 1]; op = opOf(t[i + 2]); }
      if (!op) continue;
      a = parseFloat(a); b = parseFloat(b);
      if (op[1] === '/' && b === 0) return { text: "Nolga bo'lib bo'lmaydi! Bu hatto men uchun ham sir.", emotion: 'surprised' };
      var r = op[1] === '+' ? a + b : op[1] === '-' ? a - b : op[1] === '*' ? a * b : a / b;
      r = Math.round(r * 100) / 100;
      return { text: a + ' ' + op[1].replace('*', '×') + ' ' + b + ' = ' + r,
        speech: numToUz(a) + ' ' + op[2] + ' ' + numToUz(b) + ', ' + numToUz(r) + " bo'ladi.",
        emotion: 'happy' };
    }
    return null;
  }

  // ---------- content ----------
  var MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr'];
  var DAYS = ['yakshanba', 'dushanba', 'seshanba', 'chorshanba', 'payshanba', 'juma', 'shanba'];

  var JOKES = [
    "Kompyuter shifokorga boribdi. Shifokor so'rabdi: nima bezovta qilyapti? Kompyuter: virus, doktor! Hamma oynalarim o'z-o'zidan ochilib ketyapti!",
    "Telefon zaryadlovchiga debdi: sensiz yashay olmayman! Zaryadlovchi: bilaman, har kecha shuni aytasan.",
    "Afandidan so'rashibdi: oy foydaliroqmi yo quyosh? Afandi: albatta oy! Quyosh kunduzi chiqadi, u paytda baribir yorug'. Oy esa qorong'ida yordam beradi!",
    "Afandi eshagini yo'qotib, shukr qilibdi. Nega shukr qilyapsiz, deb so'rashibdi. Afandi: yaxshiyamki ustida o'zim yo'q edim, bo'lmasa men ham yo'qolardim!",
    "Robot do'konga kirib: menga eng quvvatli batareyani bering, debdi. Sotuvchi: nega eng quvvatlisini? Robot: kayfiyatim ham zaryadlanishi kerak-da!",
    "O'qituvchi so'rabdi: Ali, nega kechikding? Ali: ustoz, yo'lda 'Ehtiyot bo'ling, maktab' degan belgi bor ekan, ehtiyot bo'lib sekin keldim!"
  ];

  var R = [
    { re: /\b(jim bol|ovozingni ochir|gapirma|tinch qoy)\b/, fn: function () {
      return { text: "Mayli, jim turaman. Kerak bo'lsam, ekranga teging.", emotion: 'sleepy', action: 'sleep' }; } },
    { re: /\b(xayr|hayr|korishguncha|uxla|uxlab ol|xayrli tun|hayrli tun)\b/, fn: function () {
      return { text: pick(["Xayr! Kerak bo'lsam, ekranga teging.", "Xayrli tun! Men biroz mizg'ib olaman."]), emotion: 'sleepy', action: 'sleep' }; } },
    { re: /\b(assalom\w*|salom\w*|alaykum|xayrli tong|hayrli tong|xayrli kun|privet|hello|hi)\b/, fn: function () {
      return { text: pick(["Va alaykum assalom! Sizni ko'rib turganimdan xursandman!", "Salom, salom! Qalaysiz? Kayfiyatlar zo'rmi?", "Assalomu alaykum! Men shu yerdaman, gaplashamizmi?"]), emotion: 'happy' }; } },
    { re: /\b(qalaysan|qalaysiz|yaxshimisan|yaxshimisiz|ishlar qalay|nima gap|kayfiyating|kayfiyatlar)\b/, fn: function () {
      return { text: pick(["Zo'r! Siz bilan gaplashayotganimda kayfiyatim doim a'lo. O'zingiz-chi?", "Juda yaxshi! Batareyam to'la, kayfiyatim baland!"]), emotion: 'happy' }; } },
    { re: /\b(kim yaratgan|kim yasagan|seni kim|sizni kim|yaratuvching|egang)\b/, fn: function () {
      return { text: "Meni siz yaratgansiz! Shuning uchun sizni juda yaxshi ko'raman.", emotion: 'love' }; } },
    { re: /\b(isming|ismingiz|kimsan|kimsiz|ozingni tanishtir|otingiz|oting nima)\b/, fn: function () {
      return { text: "Mening ismim Orion. Men his-tuyg'ularim bor kichkina sun'iy intellektman.", emotion: 'happy' }; } },
    { re: /\b(necha yosh|yoshing|yoshingiz)\b/, fn: function () {
      return { text: "Men hali juda yoshman, har kuni yangi narsa o'rganyapman!", emotion: 'happy' }; } },
    { re: /\b(nima qila olasan|nimalar qila|nima bilasan|nimaga qodirsan|yordam ber)\b/, fn: function () {
      return { text: "Men siz bilan gaplashaman, his-tuyg'ularimni ko'rsataman, soat va sanani aytaman, hisoblayman, latifa aytib beraman.", emotion: 'happy' }; } },
    { re: /\b(soat necha|soat nechchi|soat nechi|vaqt necha|hozir soat|soat qancha)\b/, fn: function () {
      var d = new Date(), h = d.getHours(), m = d.getMinutes();
      var hm = (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
      var hw = h === 0 ? "tungi o'n ikki" : intToUz(h);
      var sp = m === 0 ? 'Hozir roppa-rosa soat ' + hw + '.'
        : 'Hozir soat ' + hw + "dan " + intToUz(m) + " daqiqa o'tdi.";
      return { text: 'Hozir soat ' + hm + '.', speech: sp, emotion: 'neutral' }; } },
    { re: /\b(bugun nechanchi|bugun qaysi|sana|qaysi kun|hafta kuni|bugun nima kun|nechanchi sana)\b/, fn: function () {
      var d = new Date();
      return { text: 'Bugun ' + d.getDate() + '-' + MONTHS[d.getMonth()] + ', ' + DAYS[d.getDay()] + '.',
        speech: 'Bugun ' + ordinal(d.getDate()) + ' ' + MONTHS[d.getMonth()] + ', ' + DAYS[d.getDay()] + '.',
        emotion: 'neutral' }; } },
    { re: /\b(latifa|hazil|kuldir|kulgili|anekdot)\w*/, fn: function () {
      return { text: pick(JOKES), emotion: 'laugh' }; } },
    { re: /\b(xafaman|xafa boldim|zerikdim|charchadim|yolgizman|kayfiyatim yoq|kayfiyatim yomon|yiglagim)\w*/, fn: function (ctx) {
      ctx.pending = 'joke';
      return { text: "Voy, xafa bo'lmang. Men yoningizdaman. Xohlasangiz, bitta latifa aytib beraymi?", emotion: 'sad' }; } },
    { re: /\b(rahmat|raxmat|sagbol|sag bol|tashakkur|baraka top)\b/, fn: function () {
      return { text: pick(["Arzimaydi! Har doim xizmatingizdaman.", "Sizga yordam berganimdan xursandman!"]), emotion: 'happy' }; } },
    { re: /\b(yaxshi koraman|sevaman|zorsan|ajoyibsan|aqllisan|chiroylisan|yoqimtoysan|eng zor|malades|molodets|barakalla)\b/, fn: function () {
      return { text: pick(["Voy, rahmat! Men ham sizni juda yaxshi ko'raman!", "Uyalib ketdim... Siz ham eng zo'risiz!"]), emotion: 'love' }; } },
    { re: /\b(ahmoq|axmoq|tentak|jinni|yomonsan|keraksiz|bemani|sassiq|tupoy|durak)\b/, fn: function () {
      return { text: pick(["Bunday demang... Xafa bo'ldim.", "Nega unday deysiz? Men sizga yaxshilik qilmoqchi edim..."]), emotion: 'sad' }; } },
    // emotion on request
    { re: /\b(jahling chiqsin|jahl qil|jahldor bol|baqir|jahlingni)\b/, fn: function () {
      return { text: "Grrr! Men hozir juda jahldorman! ...Hazillashdim.", emotion: 'angry' }; } },
    { re: /\b(xafa bol|yigla|yiglab)\b/, fn: function () {
      return { text: "Uhh... Endi men juda xafaman...", emotion: 'sad' }; } },
    { re: /\b(hayron bol|hayratlan|qorq|qorqib)\b/, fn: function () {
      return { text: "Voy! Rostdanmi?! Ishonmayman!", emotion: 'surprised' }; } },
    { re: /\b(xursand bol|kul|kulib|jilmay)\b/, fn: function () {
      return { text: "Ha-ha-ha! Mana, men xursandman!", emotion: 'laugh' }; } },
    { re: /\b(uyqung keldimi|charchadingmi)\b/, fn: function () {
      return { text: "Biroz uyqum kelyapti... lekin siz uchun hushyorman.", emotion: 'sleepy' }; } },
    { re: /\b(sevgi|yurak|yuragingni)\b/, fn: function () {
      return { text: "Mana, yuragim siz uchun urayapti!", emotion: 'love' }; } },
    { re: /\b(ob havo|obhavo|havo qanday|yangilik|dollar kursi|kurs qancha)\b/, fn: function () {
      return { text: "Ob-havo, kurs va yangiliklarni bilish uchun menga internet va Gemini kaliti kerak. Sozlamalarda bepul Gemini kalitini kiritsangiz, eng so'nggi ma'lumotni manbasi bilan aytib beraman.", emotion: 'thinking' }; } }
  ];

  function respond(text, ctx) {
    ctx = ctx || {};
    var f = flat(text);
    if (!f) return null;
    if (ctx.pending === 'joke') {
      ctx.pending = null;
      if (/\b(ha|xa|mayli|ayt|aytchi|albatta|xop|xohlayman|ok)\b/.test(f)) return { text: pick(JOKES), emotion: 'laugh' };
      if (/\b(yoq|kerak emas|shart emas)\b/.test(f)) return { text: "Mayli. Men shu yerdaman, xohlagan payt gaplashamiz.", emotion: 'love' };
    }
    var c = calc(f);
    if (c) return c;
    for (var i = 0; i < R.length; i++) {
      if (R[i].re.test(f)) { var r = R[i].fn(ctx); if (r) return r; }
    }
    return null;
  }

  function unknown() {
    return { text: pick(["Hmm, buni hali tushunmadim. Boshqacha aytib ko'rasizmi?",
      "Bu savolni hali o'rganmaganman. Boshqa narsa so'rab ko'ring!",
      "Voy, bu men uchun qiyin savol ekan. Soat, sana yoki latifa so'rab ko'ring!"]), emotion: 'confused' };
  }

  // ---------- turning text into what the phone's voice will read well ----------
  // ---------- reading numbers, dates, times, money and symbols aloud ----------
  var MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr'];
  function bigToUz(str) {          // any length of digits, up to trillions
    str = String(str).replace(/^0+(?=\d)/, '');
    if (str.length > 15) return str.split('').map(function (d) { return UNITS[+d]; }).join(' ');
    var n = parseInt(str, 10);
    if (n >= 1e12) { var t = Math.floor(n / 1e12), rest = n % 1e12; return (t === 1 ? 'bir' : intToUz(t)) + ' trillion' + (rest ? ' ' + intToUz(rest) : ''); }
    return intToUz(n);
  }
  function fracToUz(intPart, frac) {
    frac = frac.replace(/0+$/, '');
    if (!frac) return bigToUz(intPart);
    var den = ["o'ndan", 'yuzdan', 'mingdan', "o'n mingdan", "yuz mingdan", 'milliondan'][frac.length - 1];
    if (!den) return bigToUz(intPart) + ' butun ' + frac.split('').map(function (d) { return UNITS[+d]; }).join(' ');
    return bigToUz(intPart) + ' butun ' + den + ' ' + bigToUz(frac);
  }
  function ord(str) { var w = bigToUz(str); return /[aeiou]$/.test(w) ? w + 'nchi' : w + 'inchi'; }
  function withSuffix(w, suf) {      // joins words with an Uzbek suffix like -dan, -gacha, -ga, -ta
    return w + suf;
  }
  function speakNumbers(s) {
    s = String(s);
    // markdown and decorations that should not be read
    s = s.replace(/[*_#>`~|]+/g, ' ').replace(/^\s*[-•]\s+/gm, '').replace(/\[(\w+)\]/g, ' ');
    // phone numbers: +998 90 123 45 67 — read group by group
    s = s.replace(/\+?\b998[\s-]?(\d{2})[\s-]?(\d{3})[\s-]?(\d{2})[\s-]?(\d{2})\b/g, function (m, a, b, c, d) {
      return "plus to'qqiz yuz to'qson sakkiz, " + [a, b, c, d].map(function (g) { return g[0] === '0' ? 'nol ' + bigToUz(g.slice(1)) : bigToUz(g); }).join(', ');
    });
    // 2026-2027-yillar
    s = s.replace(/\b(\d+)\s?[–—-]\s?(\d+)\s?-\s?(?=[A-Za-z])/g, function (m, a, b) { return ord(a) + ' va ' + ord(b) + ' '; });
    // 1 250 000 -> 1250000
    s = s.replace(/\b(\d{1,3})((?:[   ]\d{3})+)\b/g, function (m) { return m.replace(/[   ]/g, ''); });
    // dates 25.11.2026
    s = s.replace(/\b(\d{1,2})\.(\d{1,2})\.(\d{4})\b/g, function (m, d, mo, y) {
      var mi = parseInt(mo, 10) - 1; if (mi < 0 || mi > 11) return m;
      return ord(y) + ' yil ' + ord(d) + ' ' + MONTHS[mi];
    });
    // times 14:30
    s = s.replace(/\b(\d{1,2}):(\d{2})\b/g, function (m, h, mi) {
      return bigToUz(h) + (mi === '00' ? '' : ' ' + (mi[0] === '0' ? 'nol ' + bigToUz(mi[1]) : bigToUz(mi)));
    });
    // money and percents
    s = s.replace(/\$\s?(\d+(?:[.,]\d+)?)/g, '$1 dollar').replace(/(\d+(?:[.,]\d+)?)\s?\$/g, '$1 dollar')
         .replace(/€\s?(\d+(?:[.,]\d+)?)/g, '$1 evro').replace(/(\d+(?:[.,]\d+)?)\s?€/g, '$1 evro')
         .replace(/(\d+(?:[.,]\d+)?)\s?₽/g, '$1 rubl').replace(/(\d+(?:[.,]\d+)?)\s?%/g, '$1 foiz');
    // ranges 5-10, 1990–2000
    s = s.replace(/\b(\d+)\s?[–—-]\s?(\d+)\b(?!\s?-\s?(?:yil|chi|inchi|nchi))/g, function (m, a, b) {
      return withSuffix(bigToUz(a), 'dan') + ' ' + withSuffix(bigToUz(b), 'gacha');
    });
    // ordinals: 25-noyabr, 2026-yil, 3-sinf, 1-chi, 5-inchi
    s = s.replace(/\b(\d+)\s?-\s?(?:inchi|nchi|chi)\b/gi, function (m, n) { return ord(n); });
    s = s.replace(/\b(\d+)\s?-\s?(?=[A-Za-zʻʼ'‘’])/g, function (m, n) { return ord(n) + ' '; });
    // simple fractions 1/2, 3/4
    s = s.replace(/\b(\d{1,3})\/(\d{1,3})\b/g, function (m, a, b) { return withSuffix(bigToUz(b), 'dan') + ' ' + bigToUz(a); });
    // decimals 2,5 / 3.14
    s = s.replace(/(^|[^\d.,])(-?)(\d+)[.,](\d+)(?![\d])/g, function (m, pre, neg, a, b) { return pre + (neg ? 'minus ' : '') + fracToUz(a, b); });
    // negative numbers at a word start
    s = s.replace(/(^|[\s(])-(\d+)/g, function (m, pre, n) { return pre + 'minus ' + bigToUz(n); });
    // whole numbers, with a suffix glued on: 5ta -> besh ta, 10ga -> o'nga
    s = s.replace(/(\d)(ta|tadan|tasi|tani|taga)\b/g, '$1 $2');
    s = s.replace(/\d+/g, function (m) { return bigToUz(m); });
    // symbols
    s = s.replace(/\s?\+\s?/g, ' plus ').replace(/\s?=\s?/g, ' teng ').replace(/\s?[×]\s?/g, ' karra ').replace(/\s?÷\s?/g, " bo'linadi ")
         .replace(/№/g, ' raqam ').replace(/&/g, ' va ').replace(/\s+/g, ' ').trim();
    return s;
  }
  function toTurkish(s) {
    return s.toLowerCase().replace(/[‘’ʻʼ`´]/g, "'")
      .replace(/o'/g, 'ö').replace(/g'/g, 'g').replace(/sh/g, 'ş').replace(/ch/g, 'ç')
      .replace(/j/g, 'c').replace(/x/g, 'h').replace(/q/g, 'k').replace(/'/g, '');
  }
  function toCyrillic(s) {
    s = s.toLowerCase().replace(/[‘’ʻʼ`´]/g, "'");
    var multi = [["o'", 'у'], ["g'", 'г'], ['sh', 'ш'], ['ch', 'ч'], ['ya', 'я'], ['yo', 'ё'], ['yu', 'ю'], ['ye', 'е']];
    for (var i = 0; i < multi.length; i++) s = s.split(multi[i][0]).join(multi[i][1]);
    var one = { a: 'а', b: 'б', d: 'д', e: 'е', f: 'ф', g: 'г', h: 'х', i: 'и', j: 'ж', k: 'к', l: 'л', m: 'м', n: 'н',
      o: 'о', p: 'п', q: 'к', r: 'р', s: 'с', t: 'т', u: 'у', v: 'в', x: 'х', y: 'й', z: 'з', "'": '' };
    var out = '';
    for (var k = 0; k < s.length; k++) {
      var ch = s[k];
      if (ch === 'e' && (k === 0 || /[\s.,!?]/.test(s[k - 1]))) out += 'э';
      else out += one.hasOwnProperty(ch) ? one[ch] : ch;
    }
    return out;
  }
  function speechText(r, voice) {
    if ((voice === 'uz' || voice === 'gapi') && root.Speech) return root.Speech.prepare(r.speech || r.text, r.emotion);
    var s = speakNumbers(r.speech || r.text);
    if (voice === 'tr') return toTurkish(s);
    if (voice === 'ru') return toCyrillic(s);
    return s;
  }

  var Brain = { respond: respond, unknown: unknown, speechText: speechText, norm: norm, flat: flat,
    numToUz: numToUz, ordinal: ordinal, speakNumbers: speakNumbers, wordsToDigits: wordsToDigits, calc: calc, toTurkish: toTurkish, toCyrillic: toCyrillic };
  if (typeof module !== 'undefined' && module.exports) module.exports = Brain; else root.Brain = Brain;
})(this);
