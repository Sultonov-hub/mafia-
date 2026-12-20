// Ekranlar: bosh sahifa, dars ekrani, sozlamalar
(function (root) {
'use strict';
var N = root.Native, C = root.Core, Co = root.Course, $ = function (i) { return document.getElementById(i); }, e = C.esc, tab = 'L', lv = 'A1', S, title = '', cur = null, wake = null, again = null;
var I = { gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  rep: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.6-5.9M4 4v4.5h4.5"/></svg>',
  slow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 12h3M9 8v8M13 5v14M17 9v6M21 12h0"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1.5"/><rect x="14" y="5" width="4" height="14" rx="1.5"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.9l10.4-6.5a1 1 0 0 0 0-1.8L9.500 4.600A1 1 0 0 0 8 5.500z"/></svg>',
  next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l7 6-7 6M18 6v12"/></svg>' };
function rosette() {
  var o = '', d = '', i = '', k; for (k = 0; k < 16; k++) { o += '<path transform="rotate(' + k * 22.5 + ' 100 100)" d="M100 52C88 38 90 16 100 4c10 12 12 34 0 48z" fill="' + (k % 2 ? '#d4304d' : '#f5f6fb') + '"/>'; d += '<circle transform="rotate(' + (k * 22.5 + 11.25) + ' 100 100)" cx="100" cy="43" r="4" fill="#f5b335"/>'; }
  for (k = 0; k < 8; k++) i += '<path transform="rotate(' + k * 45 + ' 100 100)" d="M100 74C88 68 87 56 100 47c13 9 12 21 0 27z" fill="' + (k % 2 ? '#f5b335' : '#e8657b') + '"/>';
  return '<svg class="ros" viewBox="0 0 200 200" aria-hidden="true"><g class="o">' + o + '</g>' + d + '<g class="i">' + i + '</g><circle class="c" cx="100" cy="100" r="29" fill="#d4304d"/><g class="m" fill="#fff"><rect x="94" y="84" width="12" height="20" rx="6"/><path d="M87.500 98a1.800 1.800 0 0 1 3.600 0 8.900 8.900 0 0 0 17.800 0 1.800 1.800 0 0 1 3.600 0 12.500 12.500 0 0 1-10.700 12.400V115h-3.600v-4.600A12.500 12.500 0 0 1 87.500 98z"/></g></svg>';
}
function nextLesson() { var ks = Object.keys(Co.LV), a = ks.indexOf(S.level); for (; a < ks.length; a++) for (var i = 0; i < Co.LV[ks[a]][1].length; i++) if (S.done[ks[a] + i] == null) return [ks[a], i]; return [S.level, 0]; }
function streak() { var n = 0, k = S.days[C.day()] ? 0 : -1; while (S.days[C.plus(k - n)]) n++; return n; }

function home() {
  var nx = nextLesson(), l = Co.LV[nx[0]][1][nx[1]], du = root.Flow.due().length, st = streak(), h = '';
  h += '<header class="top"><div class="bar"><b>Speaking Ustoz</b><div class="r">' + (st ? st + ' kun ketma-ket' : '') + '<button class="ic" data-a="set" aria-label="Sozlamalar">' + I.gear + '</button></div></div><button class="go" data-a="L" data-l="' + nx[0] + '" data-i="' + nx[1] + '">' + rosette() + '<div><small>' + nx[0] + ', ' + (nx[1] + 1) + '-dars</small><h1>' + e(l[0]) + '</h1><span class="btn">Boshlash</span></div></button></header><div class="body"><div class="tabs">';
  [['L', 'Darslar'], ['P', 'Talaffuz'], ['E', 'Imtihon'], ['T', 'Suhbat']].forEach(function (t) { h += '<button data-a="tab" data-i="' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }); h += '</div>';
  function row(a, i, n, t, sub, m, l) { h += '<button class="row" data-a="' + a + '" data-i="' + i + '" data-l="' + (l || '') + '"><div class="n">' + n + '</div><span>' + e(t) + (sub ? '<i>' + e(sub) + '</i>' : '') + '</span>' + (m ? '<em class="' + (parseInt(m) < 60 ? 'low' : '') + '">' + m + '</em>' : '') + '</button>'; }
  if (tab === 'L') {
    if (du) h += '<button class="due" data-a="R"><span>Takrorlash</span><b>' + du + ' ta gap</b></button>';
    h += '<div class="lv">'; for (var k in Co.LV) h += '<button data-a="lv" data-i="' + k + '" class="' + (k === lv ? 'on' : '') + '">' + k + '</button>'; h += '</div><p class="hint">' + e(Co.LV[lv][0]) + '</p>';
    Co.LV[lv][1].forEach(function (x, i) { var d = S.done[lv + i]; row('L', i, i + 1, x[0], x[2][0][0], d == null ? '' : d + '%', lv); });
  } else if (tab === 'P') { h += '<p class="hint">O\'zbekchada yo\'q yoki boshqacha aytiladigan tovushlar.</p>'; Co.PR.forEach(function (p, i) { row('P', i, i + 1, p[0].replace(/[{}]/g, ''), p[2].slice(0, 4).map(function (x) { return x[0]; }).join(', '), S.pr[i] == null ? '' : S.pr[i] + '%'); }); }
  else if (tab === 'E') { h += '<p class="hint">Multilevel speaking shaklida: 1.1, 1.2, 2 va 3-qismlar. Taxminan 12 daqiqa.</p>'; Co.EX.forEach(function (x, i) { var b = S.ex.filter(function (z) { return z.i === i; }).slice(-1)[0]; row('E', i, i + 1, x.t, x.p1[0], b ? Math.floor(b.sec / 60) + ':' + ('0' + b.sec % 60).slice(-2) : ''); }); }
  else { h += '<p class="hint">' + (S.key ? "Google Gemini bilan jonli suhbat. Internet kerak, ovozingiz Google'ga yuboriladi." : "Bu bo'lim internet va bepul Google Gemini kaliti bilan ishlaydi. Qolgan bo'limlarga hech narsa kerak emas.") + '</p>'; Co.TK.forEach(function (x, i) { row('T', i, i + 1, x[0], ['Kuningiz, qiziqishlaringiz', 'Siz mijoz, ustoz ofitsiant', 'Siz nomzod, ustoz rahbar', "Siz yo'lovchi, ustoz xodim", 'Ustoz sizga qarshi fikr aytadi', 'Siz bemor, ustoz registrator'][i]); }); }
  $('home').innerHTML = h + '</div>';
}
function act(b) {
  var a = b.dataset.a, i = b.dataset.i, f;
  if (a === 'tab') { tab = i; var y = scrollY; home(); scrollTo(0, y); } else if (a === 'lv') { lv = i; home(); } else if (a === 'set') settings();
  else if (a === 'L') f = function () { root.Flow.lesson(b.dataset.l, +i); }; else if (a === 'R') f = function () { root.Flow.review(); }; else if (a === 'P') f = function () { root.Flow.pron(+i); }; else if (a === 'E') f = function () { root.Flow.exam(+i); };
  else if (a === 'T') { if (!S.key) keySheet(); else f = function () { root.Flow.talk(+i); }; }
  if (f) { again = f; f(); }
}
document.addEventListener('click', function (ev) {
  var b = ev.target.closest('button'); if (!b) return; if (b.dataset.a) return act(b); var c = b.dataset.c; if (!c) return;
  if (c === 'x') { if (root.Flow.active()) ask(); else close(); } else if (c === 'orb') { if (root.Flow.active() && root.Flow.active().paused) UI.resume(); else if (cd) cd(); else root.Flow.tap(); }
  else if (c === 'pause') { if (cur === 'pause') UI.resume(); else { root.Flow.pause(true); UI.paused(); } } else if (c === 'close') close(); else if (c === 'again') again(); else if (c === 'next') { var n = nextLesson(); again = function () { root.Flow.lesson(n[0], n[1]); }; again(); } else if (c === 'perm') N && N.settings(); else if (c === 'tts') N && N.installTts(); else if (cd && c === 'nextc') cd(); else root.Flow.cmd(c === 'nextc' ? 'next' : c);
});

// ---------------------------------------------------------------- dars ekrani
var lab = { say: 'Ustoz gapiryapti', hear: 'Gapiring', think: 'Tekshiryapman', pause: "To'xtatildi" }, cd = null, left = 0, tm = null;
function set(k, t) { cur = k; var s = $('ses'); s.className = k; $('st').textContent = t || lab[k]; lvl(0); clearInterval(tm); tm = null; $('pz').innerHTML = (k === 'pause' ? I.play + 'Davom' : I.pause + 'Pauza'); }
function lvl(v) { var o = $('orb'); if (o) o.style.setProperty('--l', v); }
function cap(h) { if (S.cap !== 'never') $('cap').innerHTML = h; }
function close() { root.Flow.kill(); cd = null; clearInterval(tm); $('ses').hidden = true; $('sheet').hidden = true; if (N) N.awake(false); lv = nextLesson()[0]; home(); }
function ask() { UI.halt(); sheet('<h2>Darsdan chiqasizmi?</h2><p>Aytgan gaplaringiz takrorlash uchun saqlangan.</p><button class="btn w" data-s="go">Davom etish</button><button class="btn w ln" data-s="out">Chiqish</button>', { go: function () { hide(); UI.resume(); }, out: close }); }
function body(h) { $('ses').className = ''; cur = null; $('ses').querySelector('.mid').innerHTML = '<div class="res">' + h + '</div>'; $('ses').querySelector('.ctl').hidden = true; }
var UI = root.UI = {
  boot: function () { S = C.load(); lv = S.level; if (S.setup) home(); else first(); if (N && N.earState() === 'error') UI.onEar('error'); },
  open: function (t) { title = t; cd = null; var s = $('ses'); s.hidden = false; hide(); s.innerHTML = '<div class="h"><b>' + e(t) + '</b><button class="ic" data-c="x" aria-label="Chiqish">' + I.x + '</button></div><div class="pg"><i></i></div><div class="mid"><button id="orb" data-c="orb" aria-label="Markaziy tugma">' + rosette() + '</button><div id="st"></div><div id="cap"></div></div><div class="ctl"><button data-c="repeat">' + I.rep + 'Qaytar</button><button data-c="slow">' + I.slow + 'Sekin</button><button data-c="pause" id="pz"></button><button data-c="nextc">' + I.next + "O'tkaz</button></div>"; set('think', 'Tayyorlanmoqda'); if (N) N.awake(true); },
  progress: function (p) { var i = $('ses').querySelector('.pg i'); if (i) i.style.width = Math.round(p * 100) + '%'; },
  state: function (k, x) {
    if (!$('st')) return; if (k === 'say') { if (cur !== 'say') set('say'); if (S.cap === 'always') cap(x.en ? e(x.t) : '<p>' + e(x.t).replace(/\{(.+?)\}/g, '<b>$1</b>') + '</p>'); }
    else if (k === 'hear') { set('hear', root.Flow.active() && N && N.earState() === 'preparing' ? 'Quloq tayyorlanmoqda, bir oz kuting' : 'Gapiring'); if (x.free && x.max > 25) { left = x.max; UI.maxed = x.max; } else left = 0; }
    else set('think');
  },
  onOpen: function () { if (cur !== 'hear') return; $('st').textContent = 'Gapiring'; if (left) tm = setInterval(function () { left--; if (left >= 0 && cur === 'hear') $('st').textContent = 'Gapiring, ' + left + ' soniya'; }, 1000); },
  onLevel: function (v) { if (cur === 'hear') lvl(v); },
  onEar: function (s) { if (s === 'error') UI.earBad = true; },
  result: function (t, uz, r) { cap(r.words.map(function (w) { return w; }) && t.split(' ').map(function (w, i) { var x = r.words[i]; return x && !x.ok ? '<span class="no">' + e(w) + '</span>' : e(w); }).join(' ') + (uz ? '<p>' + e(uz) + '</p>' : '')); },
  free: function (t, q) { cap(e(t) + '<p>' + e(q) + '</p>'); }, model: function (t) { cap(e(t) + '<p>Namuna javob</p>'); }, clear: function () { if ($('cap')) $('cap').innerHTML = ''; }, note: function (t) { if ($('cap')) $('cap').innerHTML = '<p>' + e(t) + '</p>'; },
  talk: function (r) { cap((r.better && r.code !== 'none' ? '<p>' + e(r.uz || '') + '</p>' + e(r.better) : '') + '<p>Ustoz: ' + e(r.reply) + '</p>'); },
  noTts: function () { UI.note("Telefonda inglizcha ovoz yo'q. Sozlamalardan matnni ovozga aylantirish uchun ingliz tilini yuklang."); },
  countdown: function (sec, s) { return new Promise(function (ok) { if (!sec) return ok(); set('think', "O'ylang, " + sec + ' soniya'); var t = setInterval(function () { if (s.dead) return end(); if (s.paused) return; $('st').textContent = "O'ylang, " + (--sec) + ' soniya'; if (sec <= 0) end(); }, 1000); function end() { clearInterval(t); cd = null; ok(); } cd = end; }); },
  halt: function () { if (root.Flow.active() && !root.Flow.active().paused) { root.Flow.pause(true); UI.paused(); } }, paused: function () { if ($('st')) set('pause'); },
  resume: function () { if (N) N.awake(true); if ($('st')) set('think', 'Davom etamiz'); root.Flow.pause(false); },
  onPause: function () { UI.halt(); if (N) N.awake(false); },
  end: function (r, k) { UI.progress(1); var p = Math.round(r.p * 100); body('<h2>' + (k === 'talk' ? 'Suhbat tugadi' : k === 'review' ? 'Takrorlash tugadi' : k === 'pron' ? 'Mashq tugadi' : 'Dars tugadi') + '</h2>' + (k === 'talk' ? '' : '<p>Aniq aytilgan gaplar: ' + p + '%</p>') + (k === 'lesson' ? '<button class="btn w" data-c="next">Keyingi dars</button>' : '') + '<button class="btn w ln" data-c="again">Yana bir marta</button><button class="btn w ln" data-c="close">Bosh sahifa</button>'); },
  examEnd: function (s, adv, x) { UI.progress(1); body('<h2>Natija</h2><p>Bu rasmiy ball emas, nutqingiz o\'lchovi.</p><dl><dt>Gapirgan vaqtingiz</dt><dd>' + Math.floor(s.sec / 60) + ' daq ' + s.sec % 60 + ' son / 6 daq 45 son</dd><dt>Bir daqiqada so\'z</dt><dd>' + s.wpm + '</dd><dt>Takrorlanmagan so\'zlar</dt><dd>' + s.uniq + '%</dd><dt>Bog\'lovchilar</dt><dd>' + s.link.length + ' xil</dd></dl><ul>' + adv.map(function (a) { return '<li>' + e(a).replace(/\{(.+?)\}/g, '<b>$1</b>') + '</li>'; }).join('') + '</ul><button class="btn w ln" data-c="close">Bosh sahifa</button>'); },
  done: function () { if (N) N.awake(false); },
  fail: function (x) { var m = x === 'mic' ? ['Mikrofon ochilmadi', 'Speaking darsi uchun mikrofonga ruxsat kerak. Boshqa ilova yozib olayotgan bo\'lsa, uni yoping.', '<button class="btn w" data-c="perm">Ruxsatni ochish</button>'] : x === 'ear' ? ['Tinglash moduli ochilmadi', 'Telefonda kamida 200 MB bo\'sh joy qoldirib, ilovani qayta oching.', ''] : [x && x.kind ? 'Gemini javob bermadi' : 'Kutilmagan xato', x && x.msg || String(x && x.message || x), '']; body('<h2>' + m[0] + '</h2><p>' + e(m[1]) + '</p>' + m[2] + '<button class="btn w ln" data-c="again">Qayta urinish</button><button class="btn w ln" data-c="close">Bosh sahifa</button>'); if (N) N.awake(false); },
  back: function () { if (!$('sheet').hidden) { if (!$('ses').hidden) { hide(); UI.resume(); } else if (S.setup) hide(); return true; } if (!$('ses').hidden) { if (root.Flow.active()) ask(); else close(); return true; } return false; }
};
// ---------------------------------------------------------------- pastki oynalar
var sh = null; function sheet(h, f) { sh = f; $('sheet').innerHTML = '<div>' + h + '</div>'; $('sheet').hidden = false; } function hide() { $('sheet').hidden = true; sh = null; }
$('sheet').addEventListener('click', function (ev) { var b = ev.target.closest('[data-s]'); if (b && sh) { ev.stopPropagation(); var k = b.dataset.s.split(':'); sh[k[0]](k[1]); } else if (ev.target === this && $('ses').hidden && S.setup) { hide(); home(); } });
function seg(k, v, a) { return '<div class="seg">' + a.map(function (x) { return '<button data-s="' + k + ':' + x[0] + '" class="' + (String(v) === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>'; }
function settings() {
  sheet('<h2>Sozlamalar</h2><h3>Ekrandagi matn</h3>' + seg('cap', S.cap, [['after', 'Gapirganimdan keyin'], ['always', 'Doim'], ['never', 'Kerak emas']]) + '<h3>Sekin takror tezligi</h3>' + seg('slow', S.slow ? 1 : 0, [['0', 'Oddiy sekin'], ['1', 'Juda sekin']]) + '<h3>Darajam</h3>' + seg('level', S.level, Object.keys(Co.LV).map(function (k) { return [k, k]; })) +
    '<button class="btn w ln" data-s="key">Gemini kaliti: ' + (S.key ? 'kiritilgan' : 'kiritilmagan') + '</button><p>Darslar, talaffuz va imtihon internetsiz ishlaydi, ovozingiz telefondan chiqmaydi.</p><p>Ovozlar: Gapiring (gapi.uz, CC BY 4.0; Kyutai Pocket TTS asosida) va Kokoro. Tinglash: Vosk.</p><button class="btn w" data-s="ok">Tayyor</button>',
    { cap: function (v) { S.cap = v; C.save(); settings(); }, slow: function (v) { S.slow = v === '1'; C.save(); settings(); }, level: function (v) { S.level = lv = v; C.save(); settings(); }, key: keySheet, ok: function () { hide(); home(); } });
}
function keySheet() {
  sheet('<h2>Google Gemini\'ni ulash</h2><p>1. Pastdagi sahifani ochib, Google hisobingiz bilan kiring. 2. Create API key tugmasini bosing. 3. Kalitni nusxalab, shu yerga qo\'ying. Suhbat paytida ovozingiz Google xizmatiga yuboriladi.</p><input id="key" placeholder="Kalit" autocomplete="off" value="' + e(S.key) + '"><button class="btn w" data-s="ok" id="kb">Saqlash va tekshirish</button><p id="km" role="status"></p><button class="btn w ln" data-s="site">Kalit olish sahifasi</button>',
    { ok: async function () {
      var b = $('kb'), m = $('km'); if (b.dataset.done) { hide(); home(); return; } if (b.disabled) return;
      S.key = $('key').value.replace(/[^\x21-\x7e]|["']/g, ''); C.AI.reset(); C.save(); if (!S.key) { hide(); home(); return; }
      b.disabled = true; b.textContent = 'Tekshirilmoqda'; m.textContent = '';
      try { var n = await C.AI.test(); m.textContent = 'Gemini ulandi (' + n + '). Suhbatni boshlash mumkin.'; b.textContent = 'Tayyor'; b.dataset.done = 1; } catch (x) { m.textContent = x && x.msg || String(x); b.textContent = 'Qayta tekshirish'; } b.disabled = false; }, site: function () { if (N) N.web('https://aistudio.google.com/apikey'); } });
}
function first() {
  home(); sheet('<h2>Qaysi darajadan boshlaymiz?</h2>' + Object.keys(Co.LV).map(function (k) { return '<button class="row" data-s="go:' + k + '"><div class="n">' + k + '</div><span>' + e(Co.LV[k][0]) + '</span></button>'; }).join(''), { go: function (k) { S.level = lv = k; S.setup = true; C.save(); hide(); home(); again = function () { root.Flow.lesson(k, 0); }; again(); } });
  setTimeout(function () { if (!S.setup) root.Flow.one(root.Lines.P.hi[0]); }, 500);
}
})(window);
