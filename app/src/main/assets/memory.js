// Orion's memory: everything it learns from talking with its owner, kept on the phone.
//  - facts:   things about the owner ("ismim Akmal", "futbolni yaxshi ko'raman")
//  - fixes:   corrections of Orion's Uzbek ("X emas, Y"), applied to every answer and to the voice
//  - phrases: the owner's own sentences, so the online brain learns to talk the way they do
//  - history: the last turns of the conversation, so Orion remembers it after the app is closed
(function (root) {
  'use strict';

  var KEY = 'orion.memory';
  var LIM = { facts: 5000, fixes: 2000, phrases: 300, history: 40 };   // 2.0: practically no limit
  var M = load();

  function blank() { return { facts: [], fixes: [], phrases: [], history: [], turns: 0, name: '' }; }
  function load() {
    try {
      var j = JSON.parse(root.localStorage.getItem(KEY) || 'null');
      if (!j) return blank();
      var b = blank();
      for (var k in b) if (j.hasOwnProperty(k)) b[k] = j[k];
      return b;
    } catch (e) { return blank(); }
  }
  function save() { try { root.localStorage.setItem(KEY, JSON.stringify(M)); } catch (e) {} }

  // same letters regardless of apostrophe style, case or Cyrillic
  function key(s) { return root.Brain ? root.Brain.flat(s) : String(s || '').toLowerCase(); }
  function clean(s) {
    return String(s || '').replace(/[‘’ʻʼ`´]/g, "'").replace(/\s+/g, ' ').replace(/^[\s,.:;!?-]+|[\s,.:;!?-]+$/g, '').trim();
  }
  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }

  // ---------------------------------------------------------------- facts
  function addFact(t) {
    t = clean(t);
    if (t.length < 2 || t.length > 200) return false;
    var k = key(t);
    for (var i = 0; i < M.facts.length; i++) if (key(M.facts[i].t) === k) return false;
    M.facts.push({ t: cap(t), at: Date.now() });
    if (M.facts.length > LIM.facts) M.facts = M.facts.slice(-LIM.facts);
    save();
    return true;
  }
  function setName(n) {
    n = clean(n).split(' ').slice(0, 2).map(cap).join(' ');
    if (!n || n.length > 30) return false;
    M.name = n;
    M.facts = M.facts.filter(function (f) { return !/^(ismim|mening ismim|egamning ismi)\b/i.test(key(f.t)); });
    M.facts.push({ t: 'Egamning ismi ' + n, at: Date.now() });
    save();
    return true;
  }

  // ---------------------------------------------------------------- fixes (language and pronunciation)
  function addFix(from, to) {
    from = clean(from); to = clean(to);
    if (!from || !to || key(from) === key(to) || from.length > 60 || to.length > 60) return false;
    var k = key(from);
    M.fixes = M.fixes.filter(function (f) { return key(f.from) !== k; });
    M.fixes.push({ from: from, to: to, at: Date.now() });
    if (M.fixes.length > LIM.fixes) M.fixes = M.fixes.slice(-LIM.fixes);
    save();
    return true;
  }
  function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  // letters that may be written several ways: o' / oʻ / o‘ ...
  function looseRe(s) {
    return escRe(s).replace(/'/g, "[‘’ʻʼ`´']?");
  }
  function applyFixes(text) {
    var s = String(text || '');
    if (!M.fixes.length) return s;
    // longest first, so "o'zbekiston respublikasi" wins over "o'zbekiston"
    var list = M.fixes.slice().sort(function (a, b) { return b.from.length - a.from.length; });
    for (var i = 0; i < list.length; i++) {
      var f = list[i];
      var re = new RegExp('(^|[^A-Za-zА-Яа-яЁёЎўҚқҒғҲҳ\'‘’ʻʼ])(' + looseRe(f.from) + ')(?=$|[^A-Za-zА-Яа-яЁёЎўҚқҒғҲҳ])', 'gi');
      s = s.replace(re, function (m, pre, word) {
        var to = f.to;
        if (word.charAt(0) === word.charAt(0).toUpperCase() && word.charAt(0) !== word.charAt(0).toLowerCase()) to = cap(to);
        return pre + to;
      });
    }
    return s;
  }

  // ---------------------------------------------------------------- the owner's way of speaking
  function notePhrase(t) {
    t = clean(t);
    var words = t.split(' ').length;
    if (words < 3 || words > 30) return;
    var k = key(t);
    M.phrases = M.phrases.filter(function (p) { return key(p) !== k; });
    M.phrases.push(t);
    if (M.phrases.length > LIM.phrases) M.phrases = M.phrases.slice(-LIM.phrases);
    M.turns++;
    save();
  }

  // ---------------------------------------------------------------- conversation history
  function setHistory(h) { M.history = (h || []).slice(-LIM.history); save(); }
  function getHistory() { return M.history.slice(); }

  // ---------------------------------------------------------------- forgetting
  function forget(what) {
    var k = key(what), n = 0;
    if (!k) return 0;
    var before = M.facts.length + M.fixes.length;
    M.facts = M.facts.filter(function (f) { return key(f.t).indexOf(k) < 0; });
    M.fixes = M.fixes.filter(function (f) { return key(f.from).indexOf(k) < 0 && key(f.to).indexOf(k) < 0; });
    if (M.name && key(M.name).indexOf(k) >= 0) M.name = '';
    n = before - M.facts.length - M.fixes.length;
    save();
    return n;
  }
  function wipe() { M = blank(); save(); }
  function removeAt(kind, i) { if (M[kind] && M[kind][i]) { M[kind].splice(i, 1); save(); } }

  // ---------------------------------------------------------------- what the online brain is told
  function prompt() {
    var p = '';
    if (M.name) p += "\nEgangning ismi: " + M.name + ". Unga ba'zan ismi bilan murojaat qil.";
    if (M.facts.length) {
      p += "\nEgang haqida ESLAB QOLGANLARING (bular haqiqat; kerak bo'lsa tabiiy foydalan, egang so'rasa aniq ayt, har javobda takrorlama):\n- " +
        M.facts.slice(-150).map(function (f) { return f.t; }).join('\n- ');
    }
    if (M.fixes.length) {
      p += "\nEgang o'rgatgan til qoidalari (DOIM amal qil, chap tomondagini hech qachon ishlatma):\n- " +
        M.fixes.slice(-60).map(function (f) { return f.from + ' → ' + f.to; }).join('\n- ');
    }
    if (M.phrases.length >= 3) {
      p += "\nEgang shunday gapiradi. So'z tanlashing va uslubingni unikiga moslashtir (gaplarni takrorlama):\n- " +
        M.phrases.slice(-12).join('\n- ');
    }
    p += "\n\nXOTIRA (muhim): egang o'zi haqida har qanday doimiy ma'lumot aytsa — ismi, yoshi, kasbi, oilasi va yaqinlari ismlari, shahri, maktabi yoki ishi, " +
      "qiziqishlari, yoqtirgan va yoqtirmagan narsalari, rejalari, muhim sanalari, sendan iltimoslari — uni albatta eslab qol: " +
      "javobing oxiriga har bir fakt uchun alohida {{eslab: qisqa fakt}} qo'sh (masalan {{eslab: egamning qizi Madina, 7 yoshda}}). Bir xil faktni qayta yozma. " +
      "Egang «eslab qol» desa, albatta yoz. Agar egang o'zbek tilingni, so'zingni yoki talaffuzingni tuzatsa, " +
      "{{tuzat: xato so'z => to'g'ri so'z}} qo'sh. Bu teglar o'qilmaydi, faqat xotiraga yoziladi. Boshqa paytda qo'shma.";
    return p;
  }

  // pull {{eslab: ...}} and {{tuzat: a => b}} out of an online answer and learn them
  function absorb(raw) {
    var learned = 0;
    var t = String(raw || '').replace(/\{\{\s*(eslab|tuzat)\s*:\s*([^}]*)\}\}/gi, function (m, kind, body) {
      if (/^eslab$/i.test(kind)) { if (addFact(body)) learned++; }
      else {
        var p = body.split(/=>|→|->/);
        if (p.length === 2 && addFix(p[0], p[1])) learned++;
      }
      return '';
    });
    return { text: t.replace(/\s+([.,!?])/g, '$1').replace(/\s{2,}/g, ' ').trim(), learned: learned };
  }

  // ---------------------------------------------------------------- spoken commands (work without internet)
  var NAME_STOP = /^(nima|kim|qanday|qanaqa)$/;

  function command(text, ctx) {
    var raw = clean(text), f = key(raw);
    if (!f) return null;
    var r = commandInner(raw, f, ctx);
    if (r) r.keepWords = true;   // Orion's own memory replies quote words exactly, so corrections must not touch them
    return r;
  }
  function commandInner(raw, f, ctx) {
    var m;

    if (ctx.pending === 'wipe') {
      ctx.pending = null;
      if (/\b(ha|xa|xop|mayli|tozala|albatta|ok)\b/.test(f)) { wipe(); return { text: "Xotiram tozalandi. Hammasini boshidan o'rganamiz.", emotion: 'sleepy' }; }
      return { text: "Yaxshi, hech narsani o'chirmadim.", emotion: 'happy' };
    }

    // "xotirani tozala", "hammasini unut"
    if (/\b(xotirangni|xotirani|xotiramni)\s+(tozala|ochir|tozalab)|hammasini unut\b/.test(f)) {
      ctx.pending = 'wipe';
      return { text: "Rostdan ham hamma eslab qolganlarimni o'chiraymi? Ha yoki yo'q deng.", emotion: 'surprised', listenAgain: true };
    }

    // "ismim Akmal", "mening ismim Akmal", "meni Akmal deb chaqir"
    var nrm = root.Brain ? root.Brain.norm(raw).replace(/[.,!?]/g, '') : f;
    if ((m = nrm.match(/^(?:mening )?ismim (?:bu )?([a-z'\-]+(?: [a-z'\-]+)?)$/)) ||
        (m = nrm.match(/^meni ([a-z'\-]+) deb chaqir\w*$/))) {
      if (!NAME_STOP.test(m[1]) && setName(m[1]))
        return { text: "Tanishganimdan xursandman, " + M.name + "! Ismingizni eslab qoldim.", emotion: 'love' };
    }
    // "ismim nima", "meni kimligimni bilasanmi"
    if (/\b(ismim nima|mening ismim nima|ismimni bilasanmi|men kimman)\b/.test(f)) {
      if (M.name) return { text: "Siz " + M.name + "siz! Unutmayman.", emotion: 'love' };
      return { text: "Hali ismingizni aytmagansiz. \"Ismim ...\" deb ayting, eslab qolaman.", emotion: 'thinking' };
    }

    // "eslab qol: ...", "esingda tut ..."
    if ((m = raw.match(/^(?:orion[, ]+)?(?:buni\s+)?(?:eslab qol(?:ing)?|esingda tut|esda tut|yodda tut|yodingda tut)[\s,:;-]+(.{2,})$/i)) ||
        (m = raw.match(/^(.{2,}?)[\s,]+(?:buni\s+)?(?:eslab qol(?:ing)?|esingda tut|yodingda tut)$/i))) {
      if (addFact(m[1])) return { text: "Eslab qoldim: " + clean(m[1]) + ".", emotion: 'happy' };
      return { text: "Buni allaqachon bilaman!", emotion: 'happy' };
    }

    // corrections: "tuzat: X emas Y", "X emas, Y deyiladi", "X ni Y deb ayt"
    if ((m = raw.match(/^(?:orion[, ]+)?(?:tuzat(?:ing)?|to['‘’ʻ]?g['‘’ʻ]?rila|to['‘’ʻ]?g['‘’ʻ]?risi)[\s,:;-]+(.+?)\s+emas[\s,]+(.+?)(?:\s+(?:de|deyiladi|deb ayt|deb o['‘’ʻ]?qi|bo['‘’ʻ]?ladi|bo['‘’ʻ]?lishi kerak))?[.!]?$/i)) ||
        (m = raw.match(/^(.+?)\s+emas[\s,]+(.+?)\s+(?:deyiladi|deb aytiladi|deb ayt|deb o['‘’ʻ]?qi|deb gapir)[.!]?$/i)) ||
        (m = raw.match(/^(?:orion[, ]+)?(.+?)(?:ni|ni ham)\s+(.+?)\s+deb\s+(?:ayt|o['‘’ʻ]?qi|gapir|talaffuz qil)\w*[.!]?$/i))) {
      if (addFix(m[1], m[2])) return { text: "Tushundim! Endi \"" + clean(m[1]) + "\" emas, \"" + clean(m[2]) + "\" deyman.", emotion: 'happy' };
      if (key(m[1]) === key(m[2]))
        return { text: "Ikkalasi menga bir xil eshitildi. Qanday o'qilishini harflab, boshqacha yozib ayting: masalan, \"Tuzat: Toshkent emas, Toshkand\".", emotion: 'confused' };
    }

    // "unut: ...", "... ni unut"
    if ((m = raw.match(/^(?:orion[, ]+)?unut[\s,:;-]+(.{2,})$/i)) || (m = raw.match(/^(.{2,}?)(?:ni|ni ham)\s+unut\w*$/i))) {
      var n = forget(m[1]);
      return n ? { text: "Unutdim.", emotion: 'neutral' } : { text: "Bunaqa narsani eslab qolmagan ekanman.", emotion: 'confused' };
    }

    // "nimalarni eslab qolding", "men haqimda nima bilasan"
    if (/\b(nimalarni eslab|nima eslab qolding|men haqimda nima|meni haqimda nima|xotirangda nima|nimalarni bilasan men|nimalarni organding|nima organding)\b/.test(f)) {
      if (!M.facts.length && !M.fixes.length)
        return { text: "Hali hech narsa eslab qolmadim. \"Eslab qol\" deb boshlab, menga biror narsa ayting.", emotion: 'thinking' };
      var some = M.facts.slice(-3).map(function (x) { return x.t; }).join('. ');
      return { text: "Siz haqingizda " + M.facts.length + " ta narsa bilaman, " + M.fixes.length +
        " ta so'zni to'g'ri aytishni o'rgandim." + (some ? ' Masalan: ' + some + '.' : ''), emotion: 'love' };
    }
    return null;
  }

  var Memory = { command: command, absorb: absorb, prompt: prompt, applyFixes: applyFixes, notePhrase: notePhrase,
    addFact: addFact, addFix: addFix, setName: setName, forget: forget, wipe: wipe, removeAt: removeAt,
    setHistory: setHistory, getHistory: getHistory, data: function () { return M; },
    _reload: function () { M = load(); } };
  if (typeof module !== 'undefined' && module.exports) module.exports = Memory; else root.Memory = Memory;
})(this);
