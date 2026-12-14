// Orion's growing knowledge: what it learns from talking, kept on the phone with no size limit.
//  - items: things Orion knows. Taught by the owner ("X — bu ...") or answered once by Gemini,
//           so the same question is answered again later, even without internet.
//  - vocab: every word Orion has heard, counted, saved automatically.
// When Orion does not know something it never says "bilmayman": it asks what it means,
// listens to the explanation, says it understood (differently every time) and remembers it.
(function (root) {
  'use strict';

  var KEY = 'orion.know';
  var K = load();

  function blank() { return { items: [], vocab: {}, words: 0, taught: 0, online: 0 }; }
  function parse(s) {
    try { var j = JSON.parse(s || 'null'); if (!j || !j.items) return null; var b = blank();
      for (var k in b) if (j.hasOwnProperty(k)) b[k] = j[k]; return b; } catch (e) { return null; }
  }
  function load() {
    var a = null, b = null;
    try { a = parse(root.localStorage.getItem(KEY)); } catch (e) {}
    try { if (root.Android && root.Android.dataLoad) b = parse(root.Android.dataLoad('know.json')); } catch (e) {}
    // the bigger copy wins (the phone file survives even if the web storage is cleared)
    if (a && b) return (b.items.length + b.words) > (a.items.length + a.words) ? b : a;
    return a || b || blank();
  }
  var saveTimer = null;
  function save() {
    var s = JSON.stringify(K);
    try { root.localStorage.setItem(KEY, s); } catch (e) {}
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try { if (root.Android && root.Android.dataSave) root.Android.dataSave('know.json', s); } catch (e) {}
    }, 300);
  }

  function norm(s) { return root.Brain ? root.Brain.norm(s) : String(s || '').toLowerCase(); }
  function flat(s) { return root.Brain ? root.Brain.flat(s) : String(s || '').toLowerCase(); }
  function clean(s) {
    return String(s || '').replace(/[‘’ʻʼ`´]/g, "'").replace(/\s+/g, ' ').replace(/^[\s,.:;!?-]+|[\s,.:;!?-]+$/g, '').trim();
  }
  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  var lastPick = {};
  function vary(id, a) {   // never the same phrase twice in a row
    if (a.length < 2) return a[0];
    var i; do { i = Math.floor(Math.random() * a.length); } while (i === lastPick[id]);
    lastPick[id] = i; return a[i];
  }

  // words that carry no meaning on their own
  var STOP = ('va bilan uchun lekin ammo yoki ham esa bu shu u ana mana men sen siz biz ular nima nimaga nega qanday qanaqa ' +
    'qachon qayerda qayer kim qaysi necha nechta qancha ha yoq xa mayli endi hozir yana juda eng bir ikki uch ' +
    'orion menga senga sizga bizga meni seni sizni ni ning da dan ga ka qa degani deganda nimani nimaligini ' +
    'ayt aytchi aytib ber bering gapir haqida bilasanmi bilasizmi ozi degan soz sozi narsa nimadir ekan edi ' +
    'emas bor kerak mumkin bolsa boladi qil qiling qilib qildi bormi').split(' ');
  var STOPSET = {}; STOP.forEach(function (w) { STOPSET[w] = 1; });

  function words(s) {
    return flat(s).replace(/[^a-z0-9 ]/g, ' ').split(' ').filter(function (w) { return w.length > 1; });
  }
  function content(s) { return words(s).filter(function (w) { return !STOPSET[w]; }); }

  // ---------------------------------------------------------------- vocabulary (saved automatically)
  function noteWords(text) {
    var fresh = [];
    words(text).forEach(function (w) {
      if (!K.vocab[w]) { K.vocab[w] = 0; K.words++; fresh.push(w); }
      K.vocab[w]++;
    });
    save();
    return fresh;
  }

  // ---------------------------------------------------------------- what is being asked about
  // "X nima?", "X degani nima", "X nimani anglatadi", "X kim", "X haqida gapir", "X ni bilasanmi"
  var Q = [
    /^(.+?)\s+(?:nima degani|nima degan soz|nima digani|degani nima|deganda nima tushuniladi|nimani anglatadi|nima ozi|nima)$/,
    /^(.+?)\s+(?:kim ozi|kim edi|kim)$/,
    /^(.+?)\s+(?:haqida|xaqida)\s+(?:gapir\w*|ayt\w*|malumot ber\w*|bilasanmi|bilasizmi|nima bilasan)$/,
    /^(.+?)(?:ni|ni ham)\s+(?:bilasanmi|bilasizmi|tanaysanmi|taniysanmi|eshitganmisan)$/,
    /^(.+?)\s+(?:qayerda|qayerda joylashgan|qayer)$/,
    /^(.+?)\s+(?:nimaligini|kimligini|nima ekanini)\s+(?:bilasanmi|ayt\w*|tushuntir\w*)$/,
    /^(?:menga\s+)?(.+?)\s+(?:haqida|xaqida)\s+(?:aytib ber|gapirib ber|tushuntir\w*)$/
  ];
  // questions about how / why / when something is: the subject is the first words before the question word
  var HOW = /^(.+?)\s+(?:qanday|qanaqa|qanaqasiga|nega|nimaga|qachon|qancha|nechta|necha|qayerdan|kimga)\b/;
  function topic(text) {
    var n = norm(text).replace(/[?!.,]+/g, ' ').replace(/\s+/g, ' ').trim()
      .replace(/^(orion|hey orion|ey orion|aytchi|ayting|menga ayt|menga aytchi|bilasanmi|xo'sh)[, ]+/, '').trim();
    var f = n.replace(/'/g, '');
    for (var i = 0; i < Q.length; i++) {
      var m = f.match(Q[i]);
      if (m) {
        var t = m[1].replace(/^(bu|shu|anavi|manavi|u)\s+/, '').trim();
        if (!t || t.split(' ').length > 5 || STOPSET[t]) continue;
        // give the words back their apostrophes (flat and normal text have the same words in the same order)
        var nw = n.split(' '), fw = f.split(' '), start = fw.indexOf(t.split(' ')[0]);
        if (start >= 0 && nw.length === fw.length) t = nw.slice(start, start + t.split(' ').length).join(' ');
        return t.replace(/(ni|ni ham)$/, '') || t;
      }
    }
    return '';
  }
  function subject(text) {   // the "X" of "X qanday ...", with its apostrophes
    var n = norm(text).replace(/[?!.,]+/g, ' ').replace(/\s+/g, ' ').trim()
      .replace(/^(orion|hey orion|ey orion|aytchi|ayting|menga ayt|menga aytchi)[, ]+/, '').trim();
    var m = n.replace(/'/g, '').match(HOW);
    if (!m) return '';
    var t = m[1].replace(/^(bu|shu|u)\s+/, '').trim(), k = t.split(' ').length;
    if (k > 3 || STOPSET[t]) return '';
    var nw = n.split(' ');
    if (/^(bu|shu|u)$/.test(nw[0])) nw = nw.slice(1);
    return nw.slice(0, k).join(' ');
  }

  // ---------------------------------------------------------------- finding what Orion already knows
  function sim(a, b) {
    if (!a.length || !b.length) return 0;
    var A = {}, n = 0; a.forEach(function (w) { A[w] = 1; });
    var seen = {};
    b.forEach(function (w) { if (A[w] && !seen[w]) { n++; seen[w] = 1; } });
    return n / Math.max(a.length, b.length);
  }
  function find(text) {
    var t = topic(text), tk = t ? flat(t) : '';
    if (tk) {
      for (var i = K.items.length - 1; i >= 0; i--) if (K.items[i].k === tk) return K.items[i];
    }
    var fk = flat(clean(text));
    for (var j = K.items.length - 1; j >= 0; j--) if (K.items[j].qk === fk) return K.items[j];
    // close enough: most of the meaningful words match
    var cw = content(text);
    if (cw.length < 1) return null;
    var best = null, bs = 0;
    K.items.forEach(function (it) {
      var s = sim(cw, content(it.q || it.term));
      if (it.k && cw.length <= 3 && cw.join(' ') === it.k) s = 1;
      if (s > bs) { bs = s; best = it; }
    });
    return bs >= 0.75 ? best : null;
  }

  // ---------------------------------------------------------------- remembering
  function upsert(o) {
    for (var i = 0; i < K.items.length; i++) {
      var it = K.items[i];
      if ((o.k && it.k === o.k) || (o.qk && it.qk === o.qk)) { K.items[i] = Object.assign(it, o, { at: Date.now() }); save(); return it; }
    }
    o.at = Date.now(); o.n = 0;
    K.items.push(o); save();
    return o;
  }
  // an answer the online brain gave: kept so it works offline next time
  function saveOnline(question, answer, emotion) {
    var t = topic(question);
    if (!answer || answer.length < 3) return;
    if (/tushuntirib ber|nima degani\?|bilmayman|tushunmadim/i.test(answer)) return;   // not an answer
    upsert({ k: t ? flat(t) : '', term: t, q: clean(question), qk: flat(clean(question)),
      a: clean(answer), emo: emotion || 'neutral', src: 'gemini' });
    K.online++; save();
  }

  // ---------------------------------------------------------------- asking and being taught
  var ASK = [
    "Hmm, \"{t}\" nima degani? Menga tushuntirib bering, eslab qolaman!",
    "\"{t}\"? Bu so'zni birinchi eshitishim. Nima ekanini aytib bera olasizmi?",
    "Qiziq! \"{t}\" haqida hali hech narsa bilmayman. O'rgatib qo'ysangiz-chi?",
    "Voy, \"{t}\"... Bu nima ekan? Siz tushuntiring, men yodlab olaman!",
    "\"{t}\" deganingiz nima? Aytib bering, keyin o'zim ham bilaman!"
  ];
  var ASK_HOW = [
    "Qiziq savol! {t} haqida menga o'zingiz aytib bering-chi, o'rganib olay.",
    "Voy, {t}... Buni hali o'rganmaganman. Siz qanday bilasiz? Aytib bering, eslab qolaman!",
    "{T} haqida bilishni juda xohlayman! Tushuntirib bera olasizmi?",
    "Hmm, {t} haqida hali hech kim aytmagan. Siz menga birinchi bo'lib o'rgatasizmi?"
  ];
  var ASK_GENERAL = [
    "Qiziq gap! Buni menga tushuntirib bera olasizmi? Men o'rganib olaman.",
    "Hmm, bu haqda hali o'ylamagan ekanman. Siz qanday fikrdasiz? Aytib bering, eslab qolaman.",
    "Bu men uchun yangi narsa! Batafsilroq aytib bering-chi, o'rganib olay.",
    "Voy, qiziq savol! Siz bunga qanday javob bergan bo'lardingiz? Men sizdan o'rganaman."
  ];
  var GOT = [
    "Xaaa, endi tushundim!",
    "Voy, ana endi tushunarli bo'ldi!",
    "Aha! Mana gap qayerda ekan!",
    "Ooo, zo'r! Endi bilaman!",
    "Xa-xa, tushundim, tushundim!",
    "Qiziq ekan! Endi bildim!",
    "Ana xolos! Buni bilmagan ekanman, rahmat!",
    "Ha-a, mana endi miyamda chiroq yondi!"
  ];
  var SAVED = [
    "Eslab qoldim!", "Xotiramga yozib qo'ydim!", "Endi hech qachon unutmayman!",
    "Buni saqlab qo'ydim, keyin so'rasangiz aytib beraman!", "Yodlab oldim!"
  ];
  var RECALL = [
    "Buni bilaman! ", "O'zingiz o'rgatgansiz-ku! ", "Esimda! ", "Aha, buni eslayman! ",
    "Bilaman, bilaman! ", "Xotiramda bor: ", "Siz menga aytgan edingiz: "
  ];
  var RECALL_ONLINE = ["", "Esimda, ", "Buni bilaman: ", "Avval o'rgangan edim: ", ""];
  var NO = /^(bilmayman|bilmadim|keyin|keyinroq|kerak emas|shart emas|yoq|qoy|tashla|boshqa narsa|mayli keyin)\b/;

  function teachAsk(text, ctx) {
    var t = topic(text), how = '';
    if (!t && (how = subject(text))) {
      ctx.pending = 'teach'; ctx.term = ''; ctx.q = clean(text);   // an answer to a question, not a definition of a word
      return { text: vary('askh', ASK_HOW).replace('{t}', how).replace('{T}', cap(how)), emotion: pick(['thinking', 'surprised']),
        listenAgain: true, keepWords: true };
    }
    if (!t) {
      // no clear "what is X" question: ask about the newest word Orion has never heard, if there is one
      var all = content(text), cw = all.filter(function (w) { return (K.vocab[w] || 0) <= 1 && w.length > 3; });
      if (cw.length && all.length === 1) {   // a short phrase with a word Orion has never heard: ask about that word
        var nw2 = norm(text).replace(/[?!.,]+/g, ' ').split(/\s+/);
        t = nw2.filter(function (w) { return flat(w) === cw[0]; })[0] || cw[0];
      }
    }
    ctx.pending = 'teach'; ctx.term = t; ctx.q = clean(text);
    var s = t ? vary('ask', ASK).replace('{t}', t) : vary('askg', ASK_GENERAL);
    return { text: s, emotion: pick(['thinking', 'surprised', 'confused']), listenAgain: true, keepWords: true };
  }

  function teachTake(text, ctx) {
    var term = ctx.term, q = ctx.q;
    ctx.pending = null; ctx.term = ''; ctx.q = '';
    var raw = clean(text), f = flat(raw);
    if (!f || NO.test(f)) return { text: pick(["Mayli, boshqa safar o'rganamiz!", "Hechqisi yo'q, keyinroq aytarsiz.", "Yaxshi, boshqa narsa haqida gaplashamiz."]), emotion: 'happy' };
    // "X — bu ...": take the explanation part
    var expl = raw.replace(/^(xo'p|xop|mayli|ha|xa|eshit|qara|tushuntiraman)[, ]+/i, '');
    if (term) {
      var re = new RegExp('^' + term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/'/g, "'?") + "\\s*(?:-|—|bu|degani|deganda|deganimiz|deyiladi)?\\s*", 'i');
      expl = expl.replace(re, '').replace(/^(bu|u)\s+/i, '');
    }
    expl = clean(expl);
    if (expl.length < 2) expl = raw;
    var item = upsert({ k: term ? flat(term) : '', term: term, q: q, qk: flat(q), a: expl, emo: 'happy', src: 'user' });
    K.taught++; save();
    var say = vary('got', GOT) + ' ' + (term ? cap(term) + ' — bu ' + expl.replace(/[.!]+$/, '') + '. '
      : (Math.random() < 0.5 ? cap(expl.replace(/[.!]+$/, '')) + '. ' : '')) + vary('saved', SAVED);
    return { text: say, emotion: pick(['surprised', 'happy', 'laugh']), keepWords: true, learned: item };
  }

  function recall(item) {
    item.n = (item.n || 0) + 1; save();
    var a = item.a.replace(/[.!]+$/, '');
    var body = item.term && item.src === 'user' ? cap(item.term) + ' — bu ' + a + '.' : cap(a) + '.';
    var intro = item.src === 'user' ? vary('recall', RECALL) : vary('recallo', RECALL_ONLINE);
    var tail = item.src === 'user' && Math.random() < 0.35 ? ' ' + pick(["Qiziq-a?", "To'g'ri eslabmanmi?", "Ko'rdingizmi, unutmabman!"]) : '';
    return { text: intro + body + tail, emotion: item.src === 'user' ? 'happy' : (item.emo || 'neutral'), keepWords: item.src === 'user' };
  }

  // ---------------------------------------------------------------- voice commands about knowledge
  function command(text, ctx) {
    var f = flat(text);
    if (/\b(nechta soz bilasan|qancha soz bilasan|nechta narsa organding|qancha organding|bilimlaring qancha)\b/.test(f))
      return { text: "Men " + K.words + " ta so'zni eshitib eslab qoldim, " + K.items.length + " ta narsani bilaman. Ulardan " +
        K.taught + " tasini sizning o'zingiz o'rgatgansiz!", emotion: 'love', keepWords: true };
    var m = norm(text).replace(/[?!.]+$/, '').match(/^(?:orion[, ]+)?(?:o'rgan|organ|o'rgat|eslab qol)[:, ]+(.+?)\s+(?:—|-|bu|degani)\s+(.{2,})$/i);
    if (m) {
      upsert({ k: flat(m[1]), term: clean(m[1]), q: clean(m[1]) + ' nima', qk: flat(clean(m[1]) + ' nima'), a: clean(m[2]), emo: 'happy', src: 'user' });
      K.taught++; save();
      return { text: vary('got', GOT) + ' ' + vary('saved', SAVED), emotion: 'happy', keepWords: true };
    }
    return null;
  }

  // what the online brain is told: the things the owner taught, so it agrees with them
  function prompt() {
    var u = K.items.filter(function (it) { return it.src === 'user'; }).slice(-40);
    if (!u.length) return '';
    return "\nEgang senga o'rgatgan bilimlar (shularga tayan, egang shunday tushuntirgan):\n- " +
      u.map(function (it) { return (it.term ? it.term + ' — ' : (it.q + ': ')) + it.a; }).join('\n- ');
  }

  function stats() { return { items: K.items.length, words: K.words, taught: K.taught, online: K.online }; }
  function list() { return K.items.slice(); }
  function removeAt(i) { if (K.items[i]) { K.items.splice(i, 1); save(); } }
  function wipe() { K = blank(); save(); }

  var Learn = { noteWords: noteWords, topic: topic, find: find, saveOnline: saveOnline, teachAsk: teachAsk,
    teachTake: teachTake, recall: recall, command: command, prompt: prompt, stats: stats, list: list, removeAt: removeAt, wipe: wipe,
    data: function () { return K; }, _reload: function () { K = load(); }, GOT: GOT, ASK: ASK };
  if (typeof module !== 'undefined' && module.exports) module.exports = Learn; else root.Learn = Learn;
})(this);
