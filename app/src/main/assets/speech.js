// Orion's pronunciation engine: turns any answer into text the offline Uzbek voice (Gapiring) reads correctly.
// The phone build of Gapiring has no text normaliser, so everything is done here:
//   Cyrillic -> Latin, emoji/markdown/quotes removed, abbreviations and Roman numerals spelled out,
//   Arabic religious words and names in their standard Uzbek form, numbers as words,
//   laughter/sighs as the voice's own sound tags, and the owner's own pronunciation rules.
(function (root) {
  'use strict';

  // ---------------------------------------------------------------- Cyrillic -> Uzbek Latin (keeps capitals)
  var C2L = { 'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'ж': 'j', 'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l',
    'м': 'm', 'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u', 'ф': 'f', 'х': 'x', 'ц': 's', 'ч': 'ch',
    'ш': 'sh', 'щ': 'sh', 'ъ': "'", 'ы': 'i', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya', 'ё': 'yo', 'ў': "o'", 'қ': 'q',
    'ғ': "g'", 'ҳ': 'h', 'ҷ': 'j', 'ә': 'a', 'ө': "o'", 'ү': 'u', 'і': 'i', 'ї': 'yi', 'є': 'ye' };
  function cyrToLat(s) {
    if (!/[Ѐ-ӿ]/.test(s)) return s;
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var ch = s[i], lo = ch.toLowerCase(), up = ch !== lo, prev = i ? s[i - 1] : ' ';
      var t;
      if (lo === 'е') t = /[\s\-("«ʻ'ьъаеёиоуўэюяaeiou]/i.test(prev) || i === 0 ? 'ye' : 'e';
      else if (lo === 'ц') t = /[аеиоуaeiou]/i.test(prev) ? 'ts' : 's';
      else t = C2L.hasOwnProperty(lo) ? C2L[lo] : ch;
      if (up && t) {
        var nextUp = i + 1 < s.length && s[i + 1] !== s[i + 1].toLowerCase();
        t = nextUp ? t.toUpperCase() : t.charAt(0).toUpperCase() + t.slice(1);
      }
      out += t;
    }
    return out;
  }

  // ---------------------------------------------------------------- Arabic script that may slip into answers
  var ARABIC = [
    [/ﷺ|صلى الله عليه وسلم/g, ' sollallohu alayhi vasallam '],
    [/ﷻ|جل جلاله/g, ' jalla jalaluhu '],
    [/بِسْمِ\s*اللَّهِ\s*الرَّحْمَٰنِ\s*الرَّحِيمِ|بسم الله الرحمن الرحيم/g, ' Bismillahir rohmanir rohiym '],
    [/الحمد لله|الْحَمْدُ لِلَّهِ/g, ' Alhamdulillah '],
    [/سبحان الله|سُبْحَانَ اللَّهِ/g, ' Subhanalloh '],
    [/الله أكبر|اللَّهُ أَكْبَرُ/g, ' Allohu akbar '],
    [/لا إله إلا الله/g, ' La ilaha illalloh '],
    [/إن شاء الله/g, ' Inshaalloh '],
    [/ما شاء الله/g, ' Mashaalloh '],
    [/أستغفر الله/g, " Astag'firulloh "],
    [/السلام عليكم/g, ' Assalomu alaykum '],
    [/رضي الله عنهما/g, ' roziyallohu anhumo '],
    [/رضي الله عنها/g, ' roziyallohu anho '],
    [/رضي الله عنه/g, ' roziyallohu anhu '],
    [/عليه السلام/g, ' alayhissalom '],
    [/الله/g, ' Alloh ']
  ];

  // ---------------------------------------------------------------- religious words and names: one standard Uzbek form
  // [pattern (case-insensitive, whole word), replacement]
  var FAITH = [
    // honorifics, often abbreviated in writing but always said in full
    ['\\(?\\s*s\\.\\s*a\\.\\s*v\\.?\\s*\\)?', 'sollallohu alayhi vasallam'],
    ['\\(?\\s*s\\.\\s*a\\.\\s*w\\.?\\s*\\)?', 'sollallohu alayhi vasallam'],
    ['\\(?\\s*a\\.\\s*s\\.?\\s*\\)', 'alayhissalom'],
    ['\\(\\s*r\\.\\s*a\\.?\\s*\\)', 'roziyallohu anhu'],
    ['\\(\\s*r\\.\\s*h\\.?\\s*\\)', 'rohimahulloh'],
    ['\\(\\s*q\\.\\s*s\\.?\\s*\\)', 'quddisa sirruhu'],
    ['sall?all?ohu? alayhi (?:wa|va) ?sall?am', 'sollallohu alayhi vasallam'],
    ['sallallahu alaihi wasallam', 'sollallohu alayhi vasallam'],
    ['radiy?all?ahu? anhu', 'roziyallohu anhu'],
    ['radiy?all?ahu? anha', 'roziyallohu anho'],
    ['razi?yall?ohu? anhu', 'roziyallohu anhu'],
    ['alayhis[- ]?sal[ao]m', 'alayhissalom'],
    ['alaihis[- ]?sal[ao]m', 'alayhissalom'],
    // Allah and the phrases with His name
    ['allahu akbar', 'Allohu akbar'],
    ['bismillahir? rahmanir? rahim', 'Bismillahir rohmanir rohiym'],
    ['bismillohir? rohmanir? rohiym', 'Bismillahir rohmanir rohiym'],
    ['bismillah', 'Bismilloh'],
    ['alhamdulill[ao]h[iy]?', 'Alhamdulillah'],
    ['subhanall[ao]h', 'Subhanalloh'],
    ['ma ?sh?a ?a?ll?ah|mashaall?oh|mashalloh', 'Mashaalloh'],
    ['in ?sh?a ?a?ll?ah|inshaall?oh|inshalloh', 'Inshaalloh'],
    ["astag'?h?firull[ao]h|astagfirull[ao]h", "Astag'firulloh"],
    ['la ?ilaha ?ill?all?[ao]h', 'La ilaha illalloh'],
    ['allah', 'Alloh'], ['olloh', 'Alloh'], ['allohning', 'Allohning'],
    ['assalamu? alaikum|assalamu? alaykum|assalom alaykum|assalom aleykum', 'Assalomu alaykum'],
    ['wa ?alaikum ?assalam|va ?alaykum ?assalom', 'Va alaykum assalom'],
    // the Book and its suras
    ["qur'?an|koran|quran", "Qur'on"], ["qur'oni ?karim", "Qur'oni karim"], ["quroni karim", "Qur'oni karim"], ["quron", "Qur'on"],
    ['al-?fatiha|fatiha', 'Fotiha'], ['al-?ixlos|ikhlas', 'Ixlos'], ['yasin', 'Yosin'], ['ayat ?al-?kursi|oyatal ?kursi', 'Oyatul Kursiy'],
    ['surah', 'sura'], ['ayah', 'oyat'],
    // prophets and companions
    ['mohammed|muhammed|mohammad|mukhammad', 'Muhammad'],
    ['rasulull[ao]h', 'Rasululloh'], ['prophet', "Payg'ambar"],
    ['abubakr|abu bakr as-siddiq', 'Abu Bakr Siddiq'],
    ['umar ibn al-khattab|umar ibn xattob', 'Umar ibn Xattob'],
    ["uthman|usman ibn affan", "Usmon"], ['aisha|oisha', 'Oysha'], ['fatima', 'Fotima'], ['khadija|xadija', 'Xadicha'],
    ['ibrahim', 'Ibrohim'], ['musa', 'Muso'], ['isa alayhissalom', 'Iso alayhissalom'], ['ishaq|ishoq', "Is'hoq"],
    ['ismail', 'Ismoil'], ['sulayman|sulaiman', 'Sulaymon'], ['dawud|dovud', 'Dovud'], ['nuh', 'Nuh'], ['yaqub|yoqub', 'Yoqub'],
    ['ashob|as-hob', "as'hob"], ['ashoblar', "as'hoblar"], ['ashoblari', "as'hoblari"], ['mushaf', "Mus'haf"],
    ['abu hurairah|abu hurayrah|abu hurayra', 'Abu Hurayra'], ['ibn abbas', 'Ibn Abbos'], ['ibn umar', 'Ibn Umar'],
    ['anas ibn malik', 'Anas ibn Molik'],
    // scholars and collections
    ['bukhari|buxari|al-?buxoriy', 'Buxoriy'], ['imom buxoriy', 'Imom Buxoriy'], ['tirmidhi|tirmizi|termizi|at-?termiziy', 'Termiziy'],
    ['abu dawud|abu dovud', 'Abu Dovud'], ['nasai|nasa\'i', 'Nasoiy'], ['ibn majah|ibn moja', 'Ibn Moja'],
    ['imam', 'imom'], ['moturidi|maturidi', 'Moturidiy'], ['naqshband|naqshbandi', 'Naqshband'],
    // practice and places
    ['namaz', 'namoz'], ['ruza|roza', "ro'za"], ['zakat', 'zakot'], ['hajj', 'haj'], ['ramadan|ramazan', 'Ramazon'],
    ['eid al-fitr|iyd al-fitr', 'Ramazon hayiti'], ['eid al-adha|iyd al-adha', 'Qurbon hayiti'],
    ['hadith|hadis-?i sharif', 'hadis'], ['sunnah', 'sunnat'], ['tawhid|tavhid', 'tavhid'], ['taqwa', 'taqvo'], ['iman', 'iymon'],
    ['islam', 'Islom'], ['makkah|mecca|mekka', 'Makka'], ['madinah|medina', 'Madina'], ["kaaba|ka'bah|kaba", "Ka'ba"],
    ['jannah', 'jannat'], ['jahannam', 'jahannam'], ['dua', 'duo'], ['sadaqah|sadaqa', 'sadaqa'], ['wudu|tahorat', 'tahorat'],
    ['juma namozi|jumah', 'juma namozi'], ['masjid al-haram', 'Masjidul Harom'], ['masjid an-nabawi', 'Masjidun Nabaviy']
  ];

  // ---------------------------------------------------------------- abbreviations, units and acronyms
  var ABBR = [
    [/\bva h\.\s?k\./gi, 'va hokazo'], [/\bva b\./gi, 'va boshqalar'], [/\bva sh\.k\./gi, 'va shu kabilar'],
    [/\bmil\.\s?av\./gi, 'miloddan avvalgi'], [/\bm\.\s?a\./g, 'miloddan avvalgi'], [/\bmil\./gi, 'milodiy'],
    [/\b(\d+)\s?(?:y\.|yy\.)/g, '$1-yil'], [/\b(\d+)\s?(?:asr\.)/g, '$1-asr'],
    [/\bmasalan,?\s/gi, 'masalan, '], [/\bt\.\s?y\./g, "tug'ilgan yili"],
    [/\bsh\./g, 'shahri'], [/\bvil\./g, 'viloyati'], [/\bt\.\s?f\.\s?d\./gi, 'texnika fanlari doktori'],
    [/\bprof\./gi, 'professor'], [/\bdots\./gi, 'dotsent'], [/\bakad\./gi, 'akademik'],
    [/\bmln\.?/gi, 'million'], [/\bmlrd\.?/gi, 'milliard'], [/\btrln\.?/gi, 'trillion'], [/\bming\./gi, 'ming'],
    [/(\d)\s?km\/soat\b|(\d)\s?km\/h\b/gi, '$1$2 kilometr soatiga'], [/(\d)\s?m\/s\b/gi, '$1 metr sekundiga'],
    [/(\d)\s?km[²2]|(\d)\s?kv\.?\s?km\b/gi, '$1$2 kvadrat kilometr'], [/(\d)\s?m[²2]\b|(\d)\s?m²/g, '$1$2 kvadrat metr'], [/(\d)\s?m[³3]\b|(\d)\s?m³/g, '$1$2 kub metr'],
    [/(\d)\s?km\b/g, '$1 kilometr'], [/(\d)\s?sm\b/g, '$1 santimetr'], [/(\d)\s?mm\b/g, '$1 millimetr'], [/(\d)\s?m\b/g, '$1 metr'],
    [/(\d)\s?kg\b/g, '$1 kilogramm'], [/(\d)\s?mg\b/g, '$1 milligramm'], [/(\d)\s?g\b/g, '$1 gramm'], [/(\d)\s?t\b/g, '$1 tonna'],
    [/(\d)\s?ml\b/g, '$1 millilitr'], [/(\d)\s?l\b/g, '$1 litr'], [/(\d)\s?°\s?C\b/g, '$1 daraja Selsiy'], [/(\d)\s?°/g, '$1 daraja'],
    [/(\d)\s?kVt\b|(\d)\s?kW\b/g, '$1$2 kilovatt'], [/(\d)\s?Vt\b|(\d)\s?W\b/g, '$1$2 vatt'], [/(\d)\s?GB\b/g, '$1 gigabayt'],
    [/(\d)\s?MB\b/g, '$1 megabayt'], [/(\d)\s?soat\b/g, '$1 soat'], [/(\d)\s?daq\b\.?/g, '$1 daqiqa'], [/(\d)\s?sek\b\.?/g, '$1 soniya'],
    [/(\d)\s?so['ʻ‘’]m\b/gi, "$1 so'm"], [/(\d)\s?UZS\b/g, "$1 so'm"], [/(\d)\s?USD\b/g, '$1 dollar'], [/(\d)\s?RUB\b/g, '$1 rubl']
  ];
  var ACRO = {
    'AQSH': "Amerika Qo'shma Shtatlari", 'AQSh': "Amerika Qo'shma Shtatlari", 'BMT': 'Birlashgan Millatlar Tashkiloti',
    'MDH': "Mustaqil Davlatlar Hamdo'stligi", "O'zR": "O'zbekiston Respublikasi", 'YeI': 'Yevropa Ittifoqi', 'YEI': 'Yevropa Ittifoqi',
    'SSSR': 'Sovet Ittifoqi', 'SSR': 'Sovet Sotsialistik Respublikasi', 'UNESCO': 'YUNESKO', 'YUNESKO': 'Yunesko', 'NATO': 'Nato',
    'NASA': 'Nasa', 'FIFA': 'Fifa', 'UEFA': 'Uyefa', 'OAV': 'ommaviy axborot vositalari', 'OTM': "oliy ta'lim muassasasi",
    'AI': 'ey ay', 'IT': 'ay ti', 'TV': 'televizor', 'DNK': 'de en ka', 'PhD': 'pi eych di', 'IQ': 'ay kyu', 'SMS': 'es em es',
    'USB': 'yu es bi', 'GPS': 'ji pi es', 'PDF': 'pi di ef', 'WiFi': 'vay fay', 'Wi-Fi': 'vay fay', 'iPhone': 'ayfon',
    'YouTube': 'Yutub', 'Telegram': 'Telegram', 'Instagram': 'Instagram', 'Facebook': 'Feysbuk', 'WhatsApp': 'Vatsap',
    'ChatGPT': 'Chat ji pi ti', 'Gemini': 'Orion', 'Google': 'Orion', 'Android': 'Android', 'Orion AI': 'Orion ey ay', 'QMG': 'kyu em ji'
  };
  var LETTER = { A: 'a', B: 'be', C: 'si', D: 'de', E: 'e', F: 'ef', G: 'ge', H: 'ha', I: 'i', J: 'je', K: 'ka', L: 'el', M: 'em',
    N: 'en', O: 'o', P: 'pe', Q: 'qu', R: 'er', S: 'es', T: 'te', U: 'u', V: 've', W: 'dabl-yu', X: 'xa', Y: 'ye', Z: 'ze' };

  // ---------------------------------------------------------------- Roman numerals before centuries, chapters, classes
  function roman(r) {
    var v = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 }, n = 0;
    for (var i = 0; i < r.length; i++) { var a = v[r[i]], b = v[r[i + 1]] || 0; n += a < b ? -a : a; }
    return n;
  }
  var ROMAN_RE = /\b([IVXLC]{1,7})\s?(?:-\s?)?(asr\w*|ming yillik\w*|bob\w*|qism\w*|jild\w*|sinf\w*|daraja\w*|guruh\w*|chorak\w*|kurs\w*|bosqich\w*|olimpiada\w*)/g;

  // ---------------------------------------------------------------- the owner's own pronunciation rules
  var RULES_KEY = 'orion.talaffuz';
  var rules = [];
  try { rules = JSON.parse(localStorage.getItem(RULES_KEY) || '[]') || []; } catch (e) { rules = []; }
  try {
    if (!rules.length && root.Android && root.Android.dataLoad) { var j = root.Android.dataLoad('talaffuz.json'); if (j) rules = JSON.parse(j) || []; }
  } catch (e) {}
  function saveRules() {
    var s = JSON.stringify(rules);
    try { localStorage.setItem(RULES_KEY, s); } catch (e) {}
    try { if (root.Android && root.Android.dataSave) root.Android.dataSave('talaffuz.json', s); } catch (e) {}
  }
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function apos(s) { return String(s || '').replace(/[ʻʼ‘’`´]/g, "'"); }
  function looseWord(w) { return esc(apos(w).trim()).replace(/'/g, "['ʻʼ‘’`]?"); }
  function addRule(from, to) {
    from = apos(from).trim().replace(/^["«]|["»]$/g, ''); to = apos(to).trim().replace(/^["«]|["»]$/g, '');
    if (!from || !to || from.toLowerCase() === to.toLowerCase()) return false;
    rules = rules.filter(function (r) { return r.from.toLowerCase() !== from.toLowerCase(); });
    rules.push({ from: from, to: to }); saveRules(); return true;
  }
  function removeRule(i) { if (rules[i]) { rules.splice(i, 1); saveRules(); } }
  function listRules() { return rules.slice(); }

  // compiled once
  // a word may carry an Uzbek ending (Qur'onda, Alloh'ning): the ending stays, a stray apostrophe before it goes
  var END = "(?:'?(?:ning|ni|ga|ka|qa|da|dan|ta|tan|lar|lari|larning|dagi|gacha|cha|day|dek|niki|im|ing|imiz|ingiz|iga|ini|ida|idan|i|si|ga))?";
  var FAITH_RE = FAITH.map(function (p) {
    return [new RegExp("(^|[^a-zA-Z'])(" + p[0] + ")(" + END + ")(?=$|[^a-zA-Z'])", 'gi'), p[1]];
  });
  function keepCase(orig, rep) {
    // a word at the start of a sentence keeps its capital; names are already capitalised in the replacement
    if (/^[A-Z]/.test(orig) && /^[a-z]/.test(rep)) return rep.charAt(0).toUpperCase() + rep.slice(1);
    return rep;
  }

  // ---------------------------------------------------------------- the whole pipeline
  // TUTUQ BELGISI (ʼ). The voice has no glottal-stop sound of its own, so the word is respelled the way it is said:
  //   after a vowel the vowel is long:      maʼno -> maano, taʼlim -> taalim, sheʼr -> sheer, maʼlumot -> maalumot
  //   after a consonant the word is split:  sanʼat -> san-at, masʼul -> mas-ul, qatʼiy -> qat-iy, Qurʼon -> Qur-on
  // o' and g' are letters, not the tutuq belgisi, and stay as they are. Style 'asl' keeps the apostrophe (old behaviour).
  var tutuqStyle = 'yangi';
  try { tutuqStyle = localStorage.getItem('orion.tutuq') || 'yangi'; } catch (e) {}
  function setTutuq(st) { tutuqStyle = st; try { localStorage.setItem('orion.tutuq', st); } catch (e) {} }
  function tutuq(s) {
    if (tutuqStyle === 'asl') return s;
    return s.replace(/([A-Za-z])'([A-Za-z])/g, function (m, a, b, off, all) {
      if (/[OoGg]/.test(a)) {                       // o' / g' : a letter, unless it is plainly a tutuq after the vowel o (mo'jiza is oʻ anyway)
        return m;
      }
      if (/[aeiuAEIU]/.test(a)) return tutuqStyle === 'ajrat' ? a + '-' + b : a + a.toLowerCase() + b;
      return a + '-' + b;
    });
  }

  // a long answer is spoken sentence by sentence: the voice model ends early on long texts, so every piece is short
  function chunks(text) {
    var parts = String(text || '').match(/[^.!?]+(?:[.!?]+|$)/g) || [];
    var out = [], cur = '';
    parts.forEach(function (p) {
      p = p.trim(); if (!p) return;
      while (p.length > 200) {                     // a very long sentence: cut at a comma
        var cut = p.lastIndexOf(', ', 190); if (cut < 60) cut = p.lastIndexOf(' ', 190); if (cut < 40) cut = 190;
        if (cur) { out.push(cur); cur = ''; }
        out.push(p.slice(0, cut + 1).trim()); p = p.slice(cut + 1).trim();
      }
      if ((cur + ' ' + p).length <= 160) cur = (cur ? cur + ' ' : '') + p; else { if (cur) out.push(cur); cur = p; }
    });
    if (cur) out.push(cur);
    return out.filter(function (c) { return /[A-Za-z0-9]/.test(c); });
  }

  var TAG = { laugh: '⁣L⁣', sigh: '⁣S⁣', pause: '⁣P⁣', breath: '⁣B⁣' };
  function prepare(text, emotion) {
    var s = String(text || '');
    // sound tags the model itself may have written stay; feeling tags are removed
    s = s.replace(/\[(laugh|laughs|kulgi)\]/gi, ' ' + TAG.laugh + ' ').replace(/\[(sigh|sighs|xo'rsinish)\]/gi, ' ' + TAG.sigh + ' ')
      .replace(/\[(pause)\]/gi, ' ' + TAG.pause + ' ').replace(/\[(breath)\]/gi, ' ' + TAG.breath + ' ').replace(/\[[\w\s'-]{1,20}\]/g, ' ');
    s = s.replace(/\{\{[^}]*\}\}/g, ' ');
    // links and code
    s = s.replace(/https?:\/\/\S+/g, ' havola ').replace(/`{1,3}[^`]*`{1,3}/g, ' ');
    // Arabic script
    for (var a = 0; a < ARABIC.length; a++) s = s.replace(ARABIC[a][0], ARABIC[a][1]);
    s = s.replace(/[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]+/g, ' ');
    // Cyrillic
    s = cyrToLat(s);
    s = apos(s);
    // emoji and pictographs
    try { s = s.replace(/[\p{Extended_Pictographic}‍️]/gu, ' '); } catch (e) { s = s.replace(/[☀-➿]|[\uD83C-\uDBFF][\uDC00-\uDFFF]/g, ' '); }
    // markdown, bullets and decorative quotes
    s = s.replace(/^\s*#+\s*/gm, '').replace(/^\s*(?:[-•*]|\d+[.)])\s+/gm, '').replace(/[*_~|#>]+/g, ' ');
    s = s.replace(/[«»“”„"]/g, '').replace(/\s*\n+\s*/g, '. ').replace(/\.\s*\./g, '.');
    // laughter and crying written as words become the voice's own sounds
    s = s.replace(/\b(?:[hx]a-?){2,}[hx]a\b!*|\b(?:ha|xa)(?:[\s-]+(?:ha|xa)){1,}\b!*/gi, ' ' + TAG.laugh + ' ')
      .replace(/\b(?:hi-?){2,}hi\b!*|\b(?:xo-?){2,}xo\b!*|\b(?:ho-?){2,}ho\b!*/gi, ' ' + TAG.laugh + ' ')
      .replace(/\b(?:uhu[\s-]*)+\b|\bhiq(?:[\s-]+hiq)*\b|\buf+\b|\bufff+\b|\beh+\.{2,}/gi, ' ' + TAG.sigh + ' ');
    // religious words, names, abbreviations
    FAITH_RE.forEach(function (p) { s = s.replace(p[0], function (m, pre, w, end) { return pre + keepCase(w, p[1]) + String(end || '').replace(/^'/, ''); }); });
    ABBR.forEach(function (p) { s = s.replace(p[0], p[1]); });
    s = s.replace(/\b(kilometr|metr|santimetr|millimetr|kilogramm|milligramm|gramm|tonna|litr|millilitr|foiz|dollar|rubl|evro|daraja|vatt|kilovatt)\s(ni|ga|da|dan|ning|gacha|cha)\b/g, '$1$2');
    s = s.replace(ROMAN_RE, function (m, r, w) {
      var n = roman(r); if (!n || n > 3999) return m;
      return n + '-' + w;
    });
    s = s.replace(/\b(Orion AI|Wi-Fi|WiFi|iPhone|YouTube|Facebook|WhatsApp|ChatGPT|Gemini|PhD)\b/g, function (m) { return ACRO[m] || m; });
    s = s.replace(/\b([A-Z][A-Za-z']{1,6})\b/g, function (m) {
      if (ACRO.hasOwnProperty(m)) return ACRO[m];
      if (!/^[A-Z]{2,6}$/.test(m)) return m;                     // an ordinary capitalised word
      if (/[AEIOU]/.test(m)) return m.toLowerCase();   // a word (NATO -> Nato, BAS -> Bas): shouting is read, not spelled
      return m.split('').map(function (c) { return LETTER[c] || c; }).join(' ');               // spelled out (BMW -> be em ve)
    });
    // the owner's own rules (longest first)
    rules.slice().sort(function (x, y) { return y.from.length - x.from.length; }).forEach(function (r) {
      s = s.replace(new RegExp("(^|[^a-zA-Z'])(" + looseWord(r.from) + ")(" + END + ")(?=$|[^a-zA-Z'])", 'gi'), function (m, pre, w, end) { return pre + r.to + end; });
    });
    // numbers, dates, money (Brain does this and strips any leftover symbols)
    if (root.Brain && root.Brain.speakNumbers) s = root.Brain.speakNumbers(s);
    s = s.replace(/[()[\]{}]/g, ', ').replace(/\s*,\s*(,\s*)+/g, ', ').replace(/([.!?])\s*,/g, '$1').replace(/\s*\/\s*/g, ' yoki ');
    // a feeling heard in the voice
    if (emotion === 'laugh' && s.indexOf(TAG.laugh) < 0) s = TAG.laugh + ' ' + s;
    if ((emotion === 'sad' || emotion === 'cry') && s.indexOf(TAG.sigh) < 0) s = TAG.sigh + ' ' + s;
    // never two sounds in a row, and at most three of each per answer
    var count = { L: 0, S: 0 };
    s = s.replace(/⁣([LSPB])⁣(\s*⁣[LSPB]⁣)+/g, '⁣$1⁣');
    s = s.replace(/⁣([LSPB])⁣/g, function (m, k) {
      if (k === 'L' || k === 'S') { count[k]++; if (count[k] > 3) return ' '; }
      return { L: '[laugh]', S: '[sigh]', P: '[pause]', B: '[breath]' }[k];
    });
    s = s.replace(/(\[(?:laugh|sigh|pause|breath)\])\s*[.,!?;:…]+/g, '$1');
    // THE VOICE'S ALPHABET: the model knows only  ! ' , - . / 0-9 ? A-Z a-z  (and its [tags]).
    // Every other sign becomes an unknown token, and the voice stumbles or goes silent there — so each one is turned into a known one.
    s = s.replace(/[ʻʼ‘’`´′]/g, "'").replace(/\s*[—–―]\s*/g, ', ').replace(/[;:]/g, ',').replace(/…/g, '...')
      .replace(/[«»“”„"]/g, '').replace(/[()[\]{}]/g, function (c) { return c === '[' || c === ']' ? c : ', '; })
      .replace(/(^|[^a-z])'+|'+(?=[^a-z]|$)/gi, '$1')                      // an apostrophe not inside a word
      .replace(/[^!',\-./0-9?A-Za-z\s\[\]]/g, ' ')
      .replace(/(\[(?!laugh\]|sigh\]|pause\]|breath\])[^\]]*\])/g, ' ')
      .replace(/\s*,\s*(,\s*)+/g, ', ').replace(/([.!?])\s*,/g, '$1').replace(/,\s*([.!?])/g, '$1').replace(/^\s*[,.]\s*/, '');
    s = tutuq(s);
    return s.replace(/\s+([.,!?;:])/g, '$1').replace(/([.,!?;:])(?=[^\s.,!?;:\]])/g, '$1 ').replace(/\s{2,}/g, ' ').replace(/^[\s,.]+/, '').trim();
  }

  // "talaffuz: X emas, Y", "X so'zini Y deb talaffuz qil", "X ni Y deb o'qi"
  function command(text) {
    var raw = apos(String(text || '')).trim().replace(/[.!]+$/, ''), m;
    if ((m = raw.match(/^(?:orion[, ]+)?talaffuz(?:ni tuzat)?[\s,:;-]+(.+?)\s+emas[\s,]+(.+?)(?:\s+deb\s+\w+)?$/i)) ||
        (m = raw.match(/^(?:orion[, ]+)?talaffuz[\s,:;-]+(.+?)\s*(?:—|-|=|→|=>)\s*(.+)$/i)) ||
        (m = raw.match(/^(?:orion[, ]+)?(.+?)\s+so'zini\s+(.+?)\s+deb\s+(?:talaffuz qil|o'qi|ayt|gapir)\w*$/i)) ||
        (m = raw.match(/^(?:orion[, ]+)?(.+?)(?:ni|ni ham)\s+(.+?)\s+deb\s+talaffuz\s+qil\w*$/i))) {
      if (addRule(m[1], m[2])) return { text: "Tushundim! Endi «" + m[1].trim() + "» so'zini «" + m[2].trim() + "» deb talaffuz qilaman. Eshiting: " + m[2].trim() + ".", emotion: 'happy', keepWords: true };
      return { text: "Ikkalasi bir xil yozilgan ekan. Qanday aytilishini harflab yozing, masalan: «Talaffuz: Ishoq — Is'hoq».", emotion: 'confused', keepWords: true };
    }
    if (/^(?:orion[, ]+)?(?:talaffuz qoidalari|talaffuzlar|qanday talaffuzlarni organding|talaffuz royxati)\b/i.test(raw.replace(/'/g, ''))) {
      if (!rules.length) return { text: "Hali birorta talaffuz qoidasi o'rgatmagansiz. «Talaffuz: X emas, Y» deb ayting.", emotion: 'thinking', keepWords: true };
      return { text: rules.length + " ta talaffuz qoidasini bilaman. Masalan: " + rules.slice(-3).map(function (r) { return r.from + " — " + r.to; }).join(', ') + '.', emotion: 'happy', keepWords: true };
    }
    return null;
  }

  var Speech = { chunks: chunks, setTutuq: setTutuq, tutuqStyle: function () { return tutuqStyle; }, prepare: prepare, cyrToLat: cyrToLat, command: command, addRule: addRule, removeRule: removeRule, rules: listRules };
  if (typeof module !== 'undefined' && module.exports) module.exports = Speech; else root.Speech = Speech;
})(this);
