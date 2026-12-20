// ORION USTOZ ilovasi: ekranlar, dars jarayoni, uy vazifasi, lug'at, imtihon
(function (root) {
'use strict';
var C = root.Core, P = root.Plan, T = root.Tests, AI = C.AI, V = C.Voice, N = root.Native, esc = C.esc, rich = C.rich;
var S = C.load(), $ = function (s, e) { return (e || document).querySelector(s); }, app = $('#app'), tabs = $('#tabs'), over = $('#over');
function el(h) { var d = document.createElement('div'); d.innerHTML = h; return d; }
function on(e, s, f) { [].forEach.call(e.querySelectorAll(s), function (b) { b.onclick = function () { touch(); f(b); }; }); }
var I = { mic: 'M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zM5 11a7 7 0 0 0 14 0M12 18v3', send: 'M4 12 20 4l-6 16-3-7z', stop: 'M7 7h10v10H7z', cam: 'M4 8h3l2-3h6l2 3h3v11H4zM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', wave: 'M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4', x: 'M6 6l12 12M18 6 6 18', book: 'M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM9 8h6M9 12h6', pen: 'M4 20l1-5L16 4l4 4L9 19z', abc: 'M3 18 8 6l5 12M5 14h6M15 10h5v8h-3a2 2 0 0 1 0-4h3', ex: 'M6 3h12v18H6zM9 8h6M9 12h6M9 16h3', chart: 'M5 20V11M12 20V4M19 20v-6', steps: 'M4 20h5v-5h5v-5h5V5', gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2 2M16.4 16.4l2 2M5.6 18.4l2-2M16.4 7.6l2-2' };
function ic(k) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + I[k] + '"/></svg>'; }
function face(angry) {       // ustozning yuzi: ko'zoynak, chimirilgan qosh, qizil ruchka
  var b = angry ? 9 : 4;
  return '<div class="face"><svg viewBox="0 0 120 130" aria-hidden="true"><path d="M14 130c2-24 18-34 46-34s44 10 46 34z" fill="#1a2a5e"/><path d="M47 94h26l-13 20z" fill="#fff"/><path d="M57 100h6l4 24-7 6-7-6z" fill="#c4122f"/><rect x="50" y="80" width="20" height="18" fill="#d99f74"/><path d="M28 48c0-24 14-34 32-34s32 10 32 34c0 26-14 42-32 42S28 74 28 48z" fill="#ecb98d"/><path d="M26 50C20 18 40 6 62 6s40 14 33 44l-5-12c-12 0-26-4-36-12-6 8-14 13-23 14z" fill="#2a2430"/>' +
    '<path d="M35 ' + (46 - b / 2) + ' L54 ' + (46 + b / 2) + '" stroke="#2a2430" stroke-width="5" stroke-linecap="round"/><path d="M85 ' + (46 - b / 2) + ' L66 ' + (46 + b / 2) + '" stroke="#2a2430" stroke-width="5" stroke-linecap="round"/>' +
    '<g fill="#fff" stroke="#1a2a5e" stroke-width="2.5"><rect x="33" y="51" width="23" height="16" rx="5"/><rect x="64" y="51" width="23" height="16" rx="5"/></g><path d="M56 57h8" stroke="#1a2a5e" stroke-width="2.5"/><circle cx="46" cy="59" r="3.6" fill="#1a2a5e"/><circle cx="74" cy="59" r="3.6" fill="#1a2a5e"/><path d="M60 62l-4 10h7" fill="none" stroke="#b97f52" stroke-width="2"/>' +
    '<path class="mouth1" d="M50 81q10 ' + (angry ? -6 : 0) + ' 20 0" fill="none" stroke="#7d2b2b" stroke-width="3.2" stroke-linecap="round"/><ellipse class="mouth2" cx="60" cy="81" rx="8" ry="4.6" fill="#7d2b2b" opacity="0"/></svg></div>';
}

// ================================================================ qattiq gaplar (internetsiz ham ishlaydi)
var pick = T.pick, LN = {
  idle: ["Hoy! Uxlab qoldingmi? Dars ketyapti!", "Nega jimsan, og'zingga tolqon solib olganmisan? Gapir!", "Vaqtni to'xtatdim. Bekor o'tirganing darsga kirmaydi!", "Choyxona emas bu! Ishla!"],
  away: ["Ha, qochoq! Echkiday devordan oshib ketibsan-da! Qaytdingmi, endi ishla!", "Telefonda nima qilib yurgan eding? Dars vaqti bu, to'y emas!"],
  ok: ["Mana bu boshqa gap!", "Ha, barakalla, kallang ishlarkan-ku!", "Nihoyat! Tovuq ham ba'zan don topadi.", "To'g'ri. Kerilma, oldinda tog' turibdi.", "Bo'ladi, polvon!"],
  no: ["Obbo! Qovunni tushirding-ku!", "Yo'q! Osmondagi oyni so'ramadim-ku, bitta so'z so'radim!", "Xato! Kallani ishlat, do'ppi kiyish uchun emas u!", "Uyat! Buni qo'shnining echkisi ham yodlab oldi!", "E, attang! Besh marta yoz, qo'ling eslab qolsin!", "Noto'g'ri! Dangasalik qildingmi, tan ol!"],
  skip: ["Bugun dars qilmading. Yalqovga har kuni bayrammi? Tur!", "C1 daraxtdan pishib tushmaydi! Darsga!", "Ekmagan o'rmaydi, o'qimagan o'tmaydi. Hoziroq boshla!", "Joyingdan tur! Ustoz kutib qoldi!"],
  fin: ["Bugungi dars tugadi. Vazifani qilmasang, ertaga yuzimga qarama!"]
};
function scold(k) { var t = pick(LN[k]); V.say(t, k === 'ok' ? 'tushuntir' : 'jahl'); return t; }

// ================================================================ umumiy holat
function cur() { return root.UI2 ? root.UI2.nextC() : 0; }
function board(t, l, angry, right) { return '<div class="board"><div class="bt"><h1>' + esc(t) + '</h1>' + (right || '') + '</div><div class="bl">' + face(angry !== false) + '<p>' + esc(l) + '</p></div></div>'; }
function dleft() { return C.dayDiff(C.day(), S.exam); }
function doneToday() { return S.lessons.some(function (l) { return l.date === C.day(); }); }
function openHw() { var n = 0; S.hw.forEach(function (h) { h.items.forEach(function (i) { if (i.st !== 'ok') n++; }); }); return n; }
function due() { var d = C.day(); return Object.keys(S.words).filter(function (i) { return S.words[i].due <= d; }).map(Number); }
function est(k) { var a = S.sc[k].slice(-4); return a.length ? Math.round(a.reduce(function (x, y) { return x + y.v; }, 0) / a.length) : null; }
function avg() { var v = ['L', 'R', 'W', 'S'].map(est); if (v.some(function (x) { return x == null; })) return null; return Math.round((v[0] + v[1] + v[2] + v[3]) / 4); }
function addScore(k, v) { S.sc[k].push({ d: C.day(), v: v }); S.sc[k] = S.sc[k].slice(-60); C.save(); }
function addErrs(a) { (a || []).forEach(function (e) { if (!e || !e.wrong || !e.right) return; S.errs.push({ wrong: String(e.wrong).slice(0, 160), right: String(e.right).slice(0, 160), why: String(e.why || '').slice(0, 220), d: C.day() }); }); S.errs = S.errs.slice(-120); C.save(); }
function missed() { if (!S.start) return 0; var n = 0, d = S.start, t = C.day(); while (d < t) { if (!S.lessons.some(function (l) { return l.date === d; })) n++; d = C.addDays(d, 1); } return n; }
function status() { if (N && N.status) N.status(C.day(), S.lessons.filter(function (l) { return l.date === C.day(); }).length, openHw()); }
function remind() {
  if (!N || !N.setReminders) return;
  var a = []; function add(t, off, title, texts, cond) { var p = t.split(':'), m = (+p[0] * 60 + +p[1] + off + 1440) % 1440; a.push({ h: Math.floor(m / 60), m: m % 60, title: title, texts: texts, cond: cond }); }
  S.times.forEach(function (t, i) { var c = 'lesson' + (i + 1);
    add(t, -10, "10 daqiqadan keyin dars", ["Daftar, ruchka, quloqchin. Tayyor bo'l!", "Stolga o'tir. Uy vazifasini ham ol, so'rayman."], c);
    add(t, 0, "DARS BOSHLANDI!", ["Ustoz kutyapti. Kechikkan odam imtihonda ham kechikadi!", "Telefonni o'yinga emas, darsga och. Hozir!", "Joyingga o'tir. Dars boshlandi!"], c);
    add(t, 15, "15 daqiqa kechikding!", LN.skip, c);
    add(t, 60, "Darsing hali ham qilinmagan!", LN.skip, c);
  });
  add(S.hwTime || '21:30', 0, "Uy vazifasi qani?", ["Qo'lda yoz, suratga ol, menga topshir. Ertaga so'rayman!", "Topshirilmagan vazifang bor. Uxlashga hali erta!"], 'hw');
  N.setReminders(JSON.stringify(a)); status();
}

// ================================================================ oynalar
function sheet(h, wire) { over.className = ''; over.innerHTML = '<div class="sheet">' + h + '</div>'; over.onclick = function (e) { if (e.target === over && !over.dataset.hard) close(); }; if (wire) wire($('.sheet', over)); }
function close() { over.innerHTML = ''; over.className = ''; delete over.dataset.hard; }
function ask(t, sub, yes, no, f) { sheet('<h1>' + t + '</h1><p>' + sub + '</p><button class="btn" data-n>' + no + '</button><button class="btn line" data-y>' + yes + '</button>', function (b) { on(b, '[data-n]', close); on(b, '[data-y]', function () { close(); f(); }); }); }
function oops(e) { var m = e && e.msg ? e.msg : "Kutilmagan xato: " + (e && e.message || e); if (!e || !e.msg) try { console.error(e); } catch (x) {} sheet('<h1>Ish chiqmadi</h1><p>' + esc(m) + '</p>' + (e && e.kind === 'key' ? '<button class="btn" data-s>Sozlamalarni ochish</button>' : '') + '<button class="btn line" data-c>Yopish</button>', function (b) { on(b, '[data-c]', close); on(b, '[data-s]', function () { close(); settings(); }); }); }
var GL = function () { return S.goal === 'B2' ? 51 : 65; };
function load(box, t) { var s0 = Date.now(), iv = setInterval(function () { var x = $('.el', box); if (!x || !x.isConnected) return clearInterval(iv); var s = Math.round((Date.now() - s0) / 1000); x.textContent = s + ' soniya' + (s > 25 ? ". Sekinroq, lekin kut: ko'pi bilan 75 soniya." : ''); }, 1000); box.innerHTML = '<div class="ctr" style="padding:60px 0">' + face(false).replace('class="face"', 'class="face" style="width:110px;margin:0 auto 18px"') + '<h1 class="dots">' + t + '</h1><p class="mut el">Odatda 10-30 soniya.</p></div>'; }
function top_(box) { (box || app).scrollTop = 0; app.scrollTop = 0; }

// ================================================================ pastki menyu
var tab = 'bugun';
var TABS = [['bugun', 'Bugun', 'book'], ['kurs', 'Kurs', 'steps'], ['skill', "Ko'nikma", 'abc'], ['imtihon', 'Imtihon', 'ex'], ['natija', 'Natija', 'chart']];
function go(t) { V.stop(); C.Rec.cancel(); stopClock(); clearTimeout(flow); tab = t; app.className = ''; tabs.style.display = ''; close();
  tabs.innerHTML = TABS.map(function (x) { var n = x[0] === 'bugun' ? openHw() : 0; return '<button class="' + (t === x[0] ? 'on' : '') + '" data-t="' + x[0] + '">' + ic(x[2]) + x[1] + (n ? '<span class="dot">' + n + '</span>' : '') + '</button>'; }).join('');
  on(tabs, 'button', function (b) { go(b.dataset.t); });
  var U = root.UI2; ({ bugun: home, kurs: function () { U.courseHome(app); }, skill: function () { U.skillHome(app); }, vazifa: hwList, lugat: vocHome, imtihon: exHome, natija: results })[t](); if (t === 'vazifa' || t === 'lugat') backF = function () { go('bugun'); }; top_(); }
function solo() { tabs.style.display = 'none'; app.className = ''; top_(); }
var backF = null, flow = 0;
function backBtn(t, f) { backF = f; return '<button class="mut" data-back style="min-height:40px;font-weight:600">← ' + t + '</button>'; }

// ================================================================ BOSH EKRAN
var BL = [{ k: 'hw', m: 5, t: 'Uy vazifasi' }, { k: 'voc', m: 10, t: "So'z so'rog'i" }, { k: 'c', m: 22, t: 'Kurs darsi' }, { k: 'sk', m: 18, t: "Ko'nikma darsi" }, { k: 'p', m: 15, t: 'Imtihon amaliyoti' }, { k: 'end', m: 5, t: 'Uyga vazifa' }], LEN = 75, MIN = 60;
function plan(L) { var U = root.UI2, e = L && L.s; if (!e) { var n = U.nextS(); e = { k: n.k, id: n.x.id }; } var x = root.Course[L ? L.c : U.nextC()], sx = root.School[e.k].filter(function (z) { return z.id === e.id; })[0]; return { x: x, n: x.i + 1, g: x.g, gp: '', t: x.t, words: x.words, lv: x.lv, sk: { k: e.k, x: sx }, pr: sx.p || { R: 'R1', L: 'L1', W: 'W11', S: 'S11' }[e.k] }; }
function pname(id) { return (T.PARTS[id] || T.WR[id] || T.SP[id]).name; }
function bname(b, d) { return b.k === 'c' ? d.g : b.k === 'sk' ? { R: 'Reading', L: 'Listening', W: 'Writing', S: 'Speaking' }[d.sk.k] + ' darsi' : b.k === 'p' ? pname(d.pr) : b.t; }
function ruler(min) { var x = 0; return '<div class="prog" aria-hidden="true">' + BL.map(function (b) { var a = x; x += b.m; var w = Math.max(0, Math.min(1, (min - a) / b.m)); return '<span style="flex:' + b.m + '"><i style="width:' + w * 100 + '%"></i></span>'; }).join('') + '</div>'; }
function homeLine() {
  var L = S.les && S.les.date === C.day(), h = openHw(), now = new Date(), hm = C.pad(now.getHours()) + ':' + C.pad(now.getMinutes());
  if (L) return "Darsni yarmida tashlab qo'yding! Qayt va tugat.";
  if (doneToday()) return h ? "Dars bo'ldi. Endi " + h + " ta vazifani topshir. Kutyapman!" : "Bugun hammasini bajarding. Ertaga bundan ham ko'p so'rayman.";
  if (!S.lessons.length) return "Salom, " + (S.name || "o'quvchi") + ". Menda bahona o'tmaydi. Daftar va ruchkani ol!";
  if (missed() > 1) return missed() + " kun dars qoldirding! " + S.goal + " senga osmondan tushadimi?";
  if (h) return "Kechagi vazifadan " + h + " tasi topshirilmagan! Darsga shu bilan kelyapsanmi?";
  return hm > S.times[0] ? "Dars " + S.times[0] + " da edi! Qayerda yuribsan?" : "Bugungi dars " + S.times[0] + " da. Kechikma!";
}
function home() {
  var L = S.les && S.les.date === C.day() ? S.les : null, d = plan(L), dl = dleft(), x = 0, h = openHw(), u = due().length, w = weak().length, t = C.day();
  app.innerHTML = board(S.name ? 'Salom, ' + S.name : 'Orion Ustoz', homeLine(), missed() > 0 || h > 0, '<button class="ic gb" data-set aria-label="Sozlamalar">' + ic('gear') + '</button>') +
    (!S.reg && t <= '2026-12-29' && S.exam < '2027-02-01' ? '<div class="card al"><b>Imtihonga yozildingmi?</b><p>Yanvar sessiyasiga ariza 28-dekabrgacha, to\'lov 29-dekabrgacha deb e\'lon qilingan. my.gov.uz saytidan tekshir!</p><div class="row"><button class="btn line" data-gov>my.gov.uz</button><button class="btn line" data-reg>Ha, yozildim</button></div></div>' : '') +
    '<div class="cnt"><div><b>' + Math.max(0, dl) + '</b><span>kun qoldi</span></div><div><b>' + root.Course.filter(function (z) { return S.dn[z.id] != null; }).length + '</b><span>/ 46 kurs darsi</span></div><div><b>' + Object.keys(S.words).length + '</b><span>so\'z</span></div></div>' +
    '<h2>' + (L ? 'Boshlangan dars' : doneToday() ? 'Yana bir dars' : 'Bugungi dars') + '</h2>' + ruler(L ? L.sec / 60 : 0) + '<ul class="steps">' + BL.map(function (b, i) { var a = x; x += b.m; return '<li class="' + (L && L.blk > i ? 'ok' : '') + '"><b>' + a + '-' + x + '</b><span>' + esc(bname(b, d)) + '</span></li>'; }).join('') + '</ul><button class="btn red" data-go>' + (L ? 'Darsga qaytish' : 'Darsni boshlash') + '</button><p class="mut" style="margin-top:8px">Kamida ' + MIN + ' daqiqa ishlaysan, undan oldin dars yopilmaydi.</p>' +
    '<h2>Ustoz bilan</h2><div class="card"><button class="li" data-t="vazifa"><div><b>Uy vazifasi</b></div><span class="tag ' + (h ? 'r' : 'g') + '">' + (h ? h + ' ta qarz' : 'toza') + '</span></button><button class="li" data-t="lugat"><div><b>Lug\'at</b></div><span class="tag ' + (u ? 'r' : '') + '">' + (u ? u + ' ta so\'raladi' : 'hammasi') + '</span></button><button class="li" data-bk><div><b>Kitoblarim</b><span class="mut">O\'z PDF kitobing bo\'yicha dars</span></div></button><button class="li" data-ak><div><b>Bilmaganimni so\'rayman</b></div></button>' + (w ? '<button class="li" data-wk><div><b>Xatolarimdan so\'roq qil</b></div><span class="tag r">' + w + '</span></button>' : '') + '<button class="li" data-v><div><b>Ovozli suhbat</b></div></button></div>';
  on(app, '[data-set]', settings); on(app, '[data-go]', function () { lesson(); }); on(app, '[data-v]', function () { if (!S.key) return oops({ kind: 'key', msg: 'Ovozli suhbat uchun AI kalit kerak.' }); voiceMode(freeCtx()); }); on(app, '[data-t]', function (b) { go(b.dataset.t); }); on(app, '[data-bk]', function () { root.Books.home(); }); on(app, '[data-ak]', function () { askPage(false); }); on(app, '[data-wk]', function () { askPage(true); }); on(app, '[data-reg]', function () { S.reg = 1; C.save(); home(); }); on(app, '[data-gov]', function () { if (N && N.openUrl) N.openUrl('https://my.gov.uz'); }); backF = null;
}

function weak() { return Object.keys(S.wk).map(function (k) { var p = k.split('-'); return root.Gram[p[0]] && root.Gram[p[0]].ex[p[1]]; }).filter(Boolean); }
function askPage(w) {          // savol berish oynasi yoki bilmagan joylaridan so'roq
  tabs.style.display = 'none'; app.className = 'chat'; V.stop(); backF = function () { go('bugun'); };
  app.innerHTML = '<div class="top"><div class="row"><button data-q class="ic gh" style="width:40px;height:40px" aria-label="Chiqish">' + ic('x') + '</button><div>' + (w ? "Bilmaganlaringdan so'roq" : "Ustozdan so'ra") + '</div></div></div><div class="body" style="flex:1;min-height:0;display:flex;flex-direction:column"><div></div></div>';
  on(app, '[data-q]', backF); var c = freeCtx(); if (w) c.hist = []; c.weak = w; c.first = null; chatView($('.body', app).firstChild, c);
  if (w) drill(c, T.shuffle(weak()).slice(0, 12), "Qani, oldin qoqilgan joylaringdan boshlaymiz. Qochib qutulmaysan! ");
  else if (!c.hist.length) teach(c, "Qani, nimani tushunmayapsan? Uyalma, so'ramagan adashadi. Istalgan qoida, so'z yoki gapni yoz yoki mikrofonni bosib ayt, jaydarisiga tushuntirib beraman!");
}

// ================================================================ USTOZNING MIYASI
var STRICT = ["", "Qattiqqo'l: talabchansan, kam maqtaysan.", "Juda qattiqqo'l: bahonani kesasan, dangasalikni yuziga aytasan, kesatiq qilasan, koyiysan.", "Shafqatsiz: har xatoda koyiysan, baqirasan ('Ey dangasa!', 'Uyat!', 'Bosh ishlasin!'), kechirim yo'q, lekin har safar to'g'ri yo'lni ko'rsatasan."];
function sysP(extra) {
  var ls = ['L', 'R', 'W', 'S'].map(function (k) { return k + ':' + (est(k) == null ? '-' : est(k)); }).join(' ');
  return "Sen ORION USTOZsan: 25 yillik tajribali, O'zbekistondagi eng qattiqqo'l ingliz tili ustozi. O'quvchini Multilevel (CEFR) imtihoniga tayyorlaysan, maqsad " + (S.goal === 'C1' ? 'C1 (65/75), eng kamida B2' : 'B2 (51/75)') + ".\n" +
    "O'QUVCHI: ismi " + (S.name || "noma'lum") + ", darajasi " + (S.level || 'aniqlanmagan') + ", imtihongacha " + dleft() + " kun, o'tilgan darslar " + S.lessons.length + ", qoldirilgan kunlar " + missed() + ", topshirilmagan vazifalar " + openHw() + ", ballar (75 dan) " + ls + ".\n" +
    "OXIRGI XATOLARI: " + (S.errs.slice(-10).map(function (e) { return e.wrong + ' → ' + e.right; }).join('; ') || "yo'q") + ".\n" +
    "FE'L-ATVOR: " + STRICT[S.strict] + " Ishini, dangasaligini va bahonasini koyi. So'kinish so'zlari, oilasi, tashqi ko'rinishi, millati yoki dini haqida gap yo'q. Javob to'g'ri bo'lsa, albatta to'g'ri de, yo'q xatoni o'ylab topma. O'quvchi kasal, qayg'uli yoki og'ir ahvolda bo'lsa, qattiqqo'llikni darhol to'xtatib, insoniy gapir.\n" +
    (S.jay ? "USLUB: sen qishloqning jaydari, gapga chechan, shafqatsiz, lekin ichidan mehribon ustozisan. Oddiy xalq tilida, hazil aralash gapir: 'hoy', 'obbo', 'qovun tushirding', 'kallani ishlat', 'barakalla, polvon' kabi. Har tushuntirishda qishloq hayotidan bitta kulgili o'xshatish qil (sigir, eshak, tandir, ketmon, bozor, to'y, choyxona), har safar yangisini. O'rni kelsa maqol ayt. O'xshatish qoidaga aniq mos bo'lsin, qoida buzilmasin.\n" : '') +
    "BILMAGANINI TOP: o'quvchi nimani bilmasligini savol bilan topib, aynan o'shandan so'ra, bilmasa sodda qilib o'rgat, keyin yana o'sha joydan boshqa misol bilan so'ra, to'g'ri aytmaguncha qo'yma. 'Bilmayman' desa, koyi, lekin albatta o'rgat.\n" +
    "DARS USULI: ingliz tilini TOZA O'ZBEK TILIDA tushuntir (lotin yozuvi, ruscha so'zsiz, 'sen'lab). Qisqa qoida, formula, 2 ta misol, keyin darhol mashq. Bir xabarda BITTA savol yoki topshiriq ber, javobini kut, tekshir: xatoni ko'rsat, sababini ayt, qayta ayttir. Tushunmasa, boshqacha va soddaroq tushuntir. Har xabaring savol yoki buyruq bilan tugasin. Uzunligi 110 so'zgacha.\n" +
    "YOZUV QOIDASI (juda muhim, ovoz shunga qarab ishlaydi): har bir inglizcha so'z, gap va misolni [en]...[/en] ichiga ol, masalan: Nega [en]he go[/en] deding? To'g'risi: [en]He goes to school.[/en] O'zbekcha gapni hech qachon [en] ichiga olma, inglizcha so'zga o'zbekcha qo'shimcha ulama. Transkripsiya, jadval, emoji va markdown ishlatma.\n" +
    "O'quvchi inglizcha xato qilsa, xabar oxirida alohida qatorda yoz: [xato]noto'g'ri | to'g'ri | o'zbekcha qisqa sabab[/xato]. Bu qatorni o'quvchi ko'rmaydi.\n" +
    "Agar o'quvchi ovoz yuborsa, javobing boshida aynan eshitganingni yoz: [eshitdim]...[/eshitdim] (xatolari bilan, to'g'rilamay); inglizcha gapirgan bo'lsa, talaffuz xatosini ham ayt. Ovozda nutq bo'lmasa, [eshitdim][/eshitdim] yozib, balandroq gapirishni buyur.\n" + (extra || '');
}
function parse(t) {
  var o = { heard: null, errs: [] };
  t = t.replace(/\[eshitdim\]([\s\S]*?)\[\/eshitdim\]/i, function (_, x) { o.heard = x.trim(); return ''; })
    .replace(/\[xato\]([\s\S]*?)\[\/xato\]/gi, function (_, x) { var p = x.replace(/\[\/?en\]/g, '').split('|'); if (p.length > 1) o.errs.push({ wrong: p[0].trim(), right: p[1].trim(), why: (p[2] || '').trim() }); return ''; });
  o.text = t.replace(/\[\/?(?:xato|eshitdim)\]/gi, '').trim(); return o;
}
function mood(t) { return /(uyat|dangasa|bahona|noto'g'ri|ey[,!]|xato!|yo'q!)/i.test(t) ? 'qattiq' : 'tushuntir'; }
// ctx: { hist, sys, draw }
V.moodOf = function (t) { return mood(t); };
function clean(t) { if (/^\s*\[esh/i.test(t) && !/\[\/eshitdim\]/i.test(t)) return ''; return t.replace(/\[eshitdim\][\s\S]*?\[\/eshitdim\]/i, '').replace(/\[xato[\s\S]*$/i, '').replace(/^\s+/, ''); }
async function talk(ctx, m, onT) {          // m: {text} yoki {audio, sec} ; hidden: ko'rinmaydigan ko'rsatma
  if (ctx.busy) return null; ctx.busy = true; touch();
  var me = { role: 'me', text: m.text || '', hidden: !!m.hidden }; ctx.hist.push(me); if (ctx.draw) ctx.draw();
  try {
    var h = ctx.hist.filter(function (x) { return x.role !== 'sys'; }).slice(-16), ms = h.map(function (x) { return { role: x.role, text: x.text || (x.role === 'me' ? '(ovozli xabar)' : '...') }; });
    ms = ms.reduce(function (a, x) { var l = a[a.length - 1]; if (l && l.role === x.role) l.text += '\n' + x.text; else a.push(x); return a; }, []); if (ms[0].role !== 'me') ms.unshift({ role: 'me', text: '(Davom etamiz.)' });
    if (m.audio) ms[ms.length - 1] = { role: 'me', files: [{ name: m.audio, mime: 'audio/aac' }], text: "(O'quvchining ovozli javobi. Avval [eshitdim] yoz.)" };
    ctx.live = ''; var raw = await AI.ask({ sys: ctx.sys(), msgs: ms, temp: 0.75, max: 2048, onText: function (t) { var c = clean(t), h = t.match(/\[eshitdim\]([\s\S]*?)\[\/eshitdim\]/i); if (h && m.audio && !me.text) me.text = h[1].trim(); ctx.live = c; touch(); if (onT) onT(c); if (ctx.drawLive) ctx.drawLive(); } }), o = parse(raw); ctx.live = '';
    if (m.audio) me.text = o.heard || '(ovoz eshitilmadi)';
    ctx.hist.push({ role: 'ai', text: o.text }); addErrs(o.errs); ctx.busy = false; C.save(); touch(); if (ctx.draw) ctx.draw(); return o.text;
  } catch (e) { ctx.busy = false; ctx.live = ''; ctx.hist.splice(ctx.hist.indexOf(me), 1); if (ctx.draw) ctx.draw(); if (m.text && !m.hidden && ctx.restore) ctx.restore(m.text); throw e; }
}
function chatView(box, ctx) {          // yozma suhbat oynasi, mikrofon bilan
  box.className = 'cv'; box.style.cssText = 'flex:1;display:flex;flex-direction:column;min-height:0';
  box.innerHTML = '<div class="box"></div><div class="in"><button class="ic gh" data-vm aria-label="Ovozli rejim">' + ic('wave') + '</button><textarea rows="1" placeholder="Javobingni yoz"></textarea><button class="ic" data-send aria-label="Yuborish">' + ic('send') + '</button><button class="ic red" data-mic aria-label="Gapirish">' + ic('mic') + '</button></div>';
  var b = $('.box', box), ta = $('textarea', box), mic = $('[data-mic]', box), rec = false;
  ctx.restore = function (t) { ta.value = t; };
  ctx.draw = function () {
    if (!b.isConnected) return;
    b.innerHTML = ctx.hist.map(function (x, i) { return x.hidden ? '' : '<div class="m ' + x.role + '">' + rich(x.text || '...') + (x.role === 'ai' ? '<button class="re" data-i="' + i + '">Qayta eshitish</button>' : '') + '</div>'; }).join('') + (ctx.busy ? '<div class="m ai lv2 dots">Ustoz tekshiryapti</div>' : '') + (ctx.fail && !ctx.busy ? '<div class="card"><b>Ustozdan javob kelmadi</b><p class="mut" style="margin:4px 0 0">' + esc(ctx.fail.msg) + '</p><button class="btn" data-re>Qayta yuborish</button><button class="btn line" data-off>Internetsiz mashq qilish</button></div>' : '') + (!ctx.busy && !ctx.fail && !ctx.hist.some(function (x) { return x.role === 'ai'; }) ? '<button class="btn line" data-retry>Ustozni chaqirish</button>' : '');
    on(b, '[data-re]', function () { var m = ctx.fail.m; ctx.fail = null; ta.value = ''; send(m); }); on(b, '[data-off]', function () { ctx.fail = null; drill(ctx, offEx()); });
    on(b, '[data-i]', function (x) { var t = ctx.hist[+x.dataset.i].text; V.say(t, mood(t)); }); on(b, '[data-retry]', function () { if (ctx.open) ctx.open(); }); b.scrollTop = b.scrollHeight;
  };
  ctx.drawLive = function () { var d = $('.lv2', b); if (!d || !ctx.live) return; d.classList.remove('dots'); d.innerHTML = rich(ctx.live.replace(/\[[^\]]*$/, '')); b.scrollTop = b.scrollHeight; };
  async function send(m) { ctx.fail = null; var sp = !$('.vm'); if (sp) V.open(); try { var t = await talk(ctx, m, function (c) { if (sp) V.feed(c); }); if (t == null) { if (sp) V.stop(); return; } if (sp && b.isConnected) { V.feed(t, true); V.close(); } else V.stop();
      if (ctx.dr && m.audio) { var h = ctx.hist.filter(function (x) { return x.role === 'me'; }).pop(), x = ctx.dr.ex[ctx.dr.i]; if (x && x.a.some(function (a) { return (' ' + T.norm(h.text) + ' ').indexOf(' ' + T.norm(a) + ' ') >= 0; })) { ctx.dr.ok++; ctx.dr.i++; askEx(ctx, "To'g'ri. "); } }
    } catch (e) { V.stop(); if (e && (e.kind === 'key' || !e.msg)) return oops(e); e.m = m; ctx.fail = e; if (b.isConnected) ctx.draw(); } }
  ctx.send = send;
  ta.oninput = function () { touch(); ta.style.height = 'auto'; ta.style.height = Math.min(120, ta.scrollHeight + 3) + 'px'; };
  on(box, '[data-send]', function () { var t = ta.value.trim(); if (!t || ctx.busy) return; ta.value = ''; ta.style.height = ''; V.stop(); if (ctx.dr && ctx.dr.ex[ctx.dr.i] && !/\?\s*$|^(nega|nima|tushun|qanday|bilma)/i.test(t)) answerEx(ctx, t); else send({ text: t }); });
  on(box, '[data-mic]', function () { if (ctx.busy) return; if (rec) { C.Rec.stop(); return; } rec = true; mic.classList.add('rec'); mic.innerHTML = ic('stop');
    C.Rec.start(false, 120, function (name, sec, ok) { rec = false; mic.classList.remove('rec'); mic.innerHTML = ic('mic'); if (!name) return; if (!ok || sec < 0.6) { ctx.hist.push({ role: 'sys', text: 'Ovozing eshitilmadi. Balandroq gapir!' }); ctx.draw(); return; } send({ audio: name }); }); });
  on(box, '[data-vm]', function () { voiceMode(ctx); }); ctx.draw();
}

// ================================================================ OVOZLI REJIM: ustoz gapiradi, keyin o'zi tinglaydi
function freeCtx() { return { hist: S.chat = S.chat.slice(-40), weak: false, sys: function () { return sysP("HOZIR: darsdan tashqari erkin suhbat. O'quvchi nimani so'rasa, o'zbek tilida tushuntir, keyin shu mavzuda inglizcha gapirtir."); }, open: null, first: "(O'quvchi ovozli suhbatni ochdi. Qisqa salom ber, bitta inglizcha savol ber.)" }; }
function voiceMode(ctx) {
  V.stop(); over.className = 'vm'; over.dataset.hard = 1; over.onclick = null; var live = true, held = false;
  over.innerHTML = '<div class="st"></div>' + face(true) + '<div class="cap"></div><div class="ctr"><div class="lv"><i></i></div><div class="row" style="justify-content:center;gap:26px"><button class="ic gh" data-x aria-label="Yopish">' + ic('x') + '</button><button class="ic red" data-m aria-label="Gapirish">' + ic('mic') + '</button></div></div>';
  var st = $('.st', over), cap = $('.cap', over), lv = $('.lv i', over), mb = $('[data-m]', over);
  function say(t) { if (!live) return; st.textContent = 'Ustoz gapiryapti'; cap.innerHTML = rich(t); cap.scrollTop = 0; V.say(t, mood(t), function () { if (live) listen(); }); }
  ctx.dr = null; ctx.fail = null;
  function listen() { if (!live) return; held = true; st.textContent = 'Gapir, eshityapman'; mb.classList.add('rec'); mb.innerHTML = ic('stop');
    C.Rec.start(true, 90, function (name, sec, ok) { held = false; mb.classList.remove('rec'); mb.innerHTML = ic('mic'); lv.style.width = 0; if (!live) return;
      if (!name) { st.textContent = 'Gapirish uchun mikrofonni bos'; return; } if (!ok) { var t = pick(["Nega jimsan? Gapir!", "Eshitmadim. Balandroq gapir!"]); silent++; if (silent > 2) { st.textContent = 'Gapirish uchun mikrofonni bos'; silent = 0; return; } say(t); return; }
      silent = 0; step({ audio: name }); }, function (l) { lv.style.width = Math.min(100, l * 100) + '%'; }); }
  var silent = 0;
  async function step(m) { st.textContent = 'Ustoz tekshiryapti'; V.open(); try { var t = await talk(ctx, m, function (c) { if (!live) return; st.textContent = 'Ustoz gapiryapti'; cap.innerHTML = rich(c.replace(/\[[^\]]*$/, '')); V.feed(c); }); if (t && live) { cap.innerHTML = rich(t); V.feed(t, true); V.close(function () { if (live) listen(); }); } else V.stop(); } catch (e) { V.stop(); if (live) { st.textContent = ''; cap.textContent = (e && e.msg) || 'Xato yuz berdi.'; } } }
  on(over, '[data-x]', function () { quit(); }); function quit() { live = false; V.stop(); C.Rec.cancel(); close(); if (ctx.draw) ctx.draw(); C.saveNow(); } over.quit = quit;
  on(over, '[data-m]', function () { if (held) { C.Rec.stop(); return; } if (ctx.busy) return; V.stop(); listen(); });
  var last = ctx.hist[ctx.hist.length - 1]; if (last && last.role === 'ai' && ctx.draw) say(last.text); else if (last && last.role === 'ai' && !ctx.first) say(last.text); else step({ text: ctx.first || "(O'quvchi ovozli rejimni ochdi. Davom et.)", hidden: true });
}

// ================================================================ DARS
var bg = false, pausedAt = 0, tk = 0, lastTouch = Date.now(), paused = false, LV = null;
function touch() { lastTouch = Date.now(); if (paused) { paused = false; var p = $('.pz'); if (p) p.textContent = ''; } }
document.addEventListener('touchstart', touch, true); document.addEventListener('input', touch, true);
function stopClock() { clearInterval(tk); tk = 0; LV = null; if (N && N.lessonOn) N.lessonOn(false); }
function lesson() {
  
  if (!S.les || S.les.date !== C.day()) { var nd = plan(null); S.les = { v: 3, date: C.day(), c: nd.x.i, s: { k: nd.sk.k, id: nd.sk.x.id }, blk: 0, bs: 0, sec: 0, hist: [], marks: {}, away: 0, idle: 0 }; if (!S.start) S.start = C.day(); C.saveNow(); }
  var L = S.les, d = plan(L); V.stop(); tabs.style.display = 'none'; app.className = 'chat'; touch();
  app.innerHTML = '<div class="top"><div class="row"><button data-q class="ic gh" style="width:40px;height:40px" aria-label="Chiqish">' + ic('x') + '</button><div style="flex:1;min-width:0"><div class="bn" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap"></div><small class="pz late"></small></div><span class="clock"></span></div><div class="rl"></div></div><div class="body" style="flex:1;min-height:0;display:flex;flex-direction:column"></div><div class="next"><button class="btn" data-n></button></div>';
  on(app, '[data-q]', leave); on(app, '.next [data-n]', nextB); backF = leave; LV = { L: L, d: d }; block();
  if (N && N.lessonOn) N.lessonOn(true);
  clearInterval(tk); tk = setInterval(tick, 1000); tick();
}
function leave() { ask('Darsdan qochyapsanmi?', S.les.sec >= MIN * 60 ? "Dars vaqti to'ldi, lekin yakunlanmadi." : "Hali " + Math.ceil(MIN - S.les.sec / 60) + " daqiqa ishlashing kerak. Chiqib ketsang, dars hisoblanmaydi.", 'Baribir chiqaman', 'Darsda qolaman', function () { C.saveNow(); go('bugun'); }); }
function tick() {
  if (!LV || bg || document.hidden) return; var L = LV.L, b = BL[L.blk];
  if (V.on || $('.ic.rec') || (S.les.busy) || $('.dots')) lastTouch = Date.now();
  if (!paused && Date.now() - lastTouch > 240000) { paused = true; L.idle++; $('.pz').textContent = "Vaqt to'xtadi. Ekranga teg va ishla!"; scold('idle'); lastTouch = Date.now() - 240001; }
  if (!paused) { L.sec++; L.bs++; S.minutes = (S.minutes || 0) + 1 / 60; if (L.sec % 15 === 0) C.save(); }
  var left = b.m * 60 - L.bs, c = $('.clock'); if (!c) return; c.textContent = (left < 0 ? '+' : '') + C.pad(Math.floor(Math.abs(left) / 60)) + ':' + C.pad(Math.abs(left) % 60); c.classList.toggle('late', left < 60);
  if (L.sec % 10 === 0 || !$('.rl').firstChild) $('.rl').innerHTML = ruler(L.sec / 60);
  var n = $('.next [data-n]'), lastB = L.blk === BL.length - 1, can = lastB ? L.sec >= MIN * 60 && L.hwSet : L.bs >= b.m * 60 * 0.6 || L.ok === L.blk;
  n.disabled = !can; n.textContent = lastB ? (can ? 'Darsni yakunlash' : !L.hwSet ? 'Avval uy vazifasini ol' : 'Yana ' + Math.ceil((MIN * 60 - L.sec) / 60) + ' daqiqa ishla') : can ? 'Keyingi bosqich: ' + bname(BL[L.blk + 1], LV.d) : 'Shu bosqichda ishla';
  n.style.cssText = 'overflow:hidden;white-space:nowrap;display:block;text-overflow:ellipsis';
  if (left === 0 && !lastB) { $('.pz').textContent = 'Bu bosqich vaqti tugadi'; }
}
function nextB() { var L = LV.L; if (L.blk === BL.length - 1) return finish(); V.stop(); C.Rec.cancel(); L.blk++; L.bs = 0; L.stage = 0; C.saveNow(); block(); tick(); }
function done(mark, k) { var L = S.les; if (!LV) return; if (mark != null) L.marks[k || BL[L.blk].k] = mark; L.ok = L.blk; C.save(); tick(); }
function lctx(extra, first) {
  var L = S.les; var c = { hist: L.hist, sys: function () { var b = BL[L.blk]; return sysP('HOZIR: ' + (L.c + 1) + '-dars, bosqich: ' + b.t + ', shu bosqichda ' + Math.max(0, Math.round(b.m - L.bs / 60)) + ' daqiqa qoldi.\n' + extra); }, first: first };
  c.open = function () { c.send({ text: first, hidden: true }); }; return c;
}
function block() {
  var L = LV.L, d = LV.d, b = BL[L.blk], bx = $('.body'), U = root.UI2; $('.bn').textContent = (L.blk + 1) + '/6 ' + bname(b, d); $('.pz').textContent = ''; paused = false; touch();
  bx.innerHTML = '<div class="box"></div>'; var box = bx.firstChild;
  function nextBtn(p, t) { done(p); U.result(box, p, t, '', 'Keyingi bosqich', nextB); }
  if (b.k === 'hw') hwAsk(box, d);
  else if (b.k === 'voc') {
    var pool = due(); if (!pool.length) pool = Object.keys(S.words).map(Number).slice(0, 12);
    if (!pool.length) { box.innerHTML = '<h1>Hali so\'raydigan so\'z yo\'q</h1><p>Birinchi so\'zlarni kurs darsida beraman, ertaga shu yerda so\'rayman.</p><button class="btn" data-n>Kurs darsiga</button>'; done(null); on(box, '[data-n]', nextB); } else quiz(box, pool, 20, function (p) { done(p); });
  } else if (b.k === 'c') U.course(box, d.x, function (p) { nextBtn(p, d.g); });
  else if (b.k === 'sk') U.school(box, d.sk, function (p) { nextBtn(p, d.sk.x.t); });
  else if (b.k === 'p') U.practice(box, d.pr, function (v, n) { done(n ? Math.round(v / n * 100) : Math.min(100, Math.round(v.score / 60 * 100))); }, {});
  else endBlock(box, L, d);
  warm(L, d);
}
function hwAsk(box, d) { var h = S.hw[0], bad = h ? h.items.filter(function (i) { return i.st !== 'ok'; }) : [], t = LH[!h ? 0 : bad.length ? 1 : 2];
  box.innerHTML = board(h ? 'Uy vazifasi' : 'Xush kelding', t, bad.length > 0 || !h) + (h ? '<div class="card">' + h.items.map(function (i) { return '<div class="li"><div><b>' + esc(i.t) + '</b></div>' + tagOf(i) + '</div>'; }).join('') + '</div>' : '') + (bad.length ? '<p>Qilib qo\'ygan bo\'lsang, hozir topshir: dars vaqti saqlanib turadi.</p><button class="btn line" data-h>Hozir topshiraman</button>' : '') + '<button class="btn" data-n>Davom etamiz</button>'; V.say(t, bad.length ? 'jahl' : 'qattiq'); done(h ? Math.round((h.items.length - bad.length) / h.items.length * 100) : null); on(box, '[data-h]', function () { C.saveNow(); go('vazifa'); }); on(box, '[data-n]', nextB); }
var LH = ["Joyingga o'tir! Men Orion ustozman. Tartib shunday: har kuni dars, uy vazifasi qo'lda yoziladi, suratga olib topshiriladi, bahona o'tmaydi. Daftar bilan ruchkani ol, boshladik!", "Uy vazifasi qani? Yana qilmabsan! Yalqovga har kuni bayram bo'laveradimi? Dars tugashi bilan o'tirib qilasan!", "Vazifani topshiribsan. Barakalla, polvon! Bugun koyimayman, lekin ko'p suyunma, yangisini beraman.", "Uyga vazifa: to'rtta topshiriq. Hammasini qo'lda yozasan, suratga olasan, menga topshirasan. Bahona o'tmaydi!"];
function teach(ctx, t, quiet) { ctx.hist.push({ role: 'ai', text: t }); C.save(); ctx.draw(); if (!quiet) V.say(t, mood(t)); }
// ---- ilova ichidagi mashqlar: javob shu zahoti tekshiriladi
function offEx() { var n = S.les && S.les.c != null ? S.les.c : cur(), a = []; for (var i = Math.max(0, n - 4); i <= n; i++) a = a.concat(root.Course[i].ex); var w = T.shuffle(weak()).slice(0, 5); return w.concat(T.shuffle(a).filter(function (x) { return w.indexOf(x) < 0; })).slice(0, 10); }
function drill(ctx, ex, first) { ctx.dr = { ex: ex, i: 0, ok: 0, told: {} }; askEx(ctx, first === true ? null : typeof first === 'string' ? first : "Internet bo'lmasa ham dars to'xtamaydi! "); }
function askEx(ctx, pre) { var r = ctx.dr, x = r.ex[r.i], rule = pre === null ? ctx.hist[ctx.hist.length - 1].text + ' ' : '', t;
  if (x) t = (pre || '') + (r.i + 1) + "-mashq. Bo'sh joyga mosini yoz: [en]" + x.q.replace(/ (Ikki|Uch) so'zni yoz\./, '[/en] $1 so\'zni yoz.[en]') + '[/en]';
  else { t = (pre || '') + 'Mashq tugadi: ' + r.ex.length + ' tadan ' + r.ok + " tasi to'g'ri. " + (r.ok / r.ex.length >= 0.8 ? 'Durust. ' : 'Uyat! Qoidani qayta o\'qi. ') + "Endi shu mavzuda o'zing uchta inglizcha gap yoz, tekshiraman!"; ctx.dr = null; }
  t = t.replace(/\[en\]\s*\[\/en\]/g, ''); ctx.hist.push({ role: 'ai', text: t }); C.save(); ctx.draw(); V.say(rule + t, mood(t)); }
function answerEx(ctx, t) { var r = ctx.dr, x = r.ex[r.i], n = T.norm(t), full = x.a.some(function (a) { return n === T.norm(a) || n === T.norm(x.q.replace(/\([^)]*\)| (Ikki|Uch) so'zni yoz\./g, '').replace('___', a)); });
  ctx.hist.push({ role: 'me', text: t }); r.i++; if (S.wk[x.id] && full) { if (--S.wk[x.id] <= 0) delete S.wk[x.id]; } else if (!full) { S.wk[x.id] = 2; if (ctx.weak && r.ex.filter(function (y) { return y === x; }).length < 3) r.ex.splice(Math.min(r.i + 1, r.ex.length), 0, x); } var dn = +x.id.split('-')[0];
  if (full) { r.ok++; askEx(ctx, pick(LN.ok) + ' '); } else { addErrs([{ wrong: t, right: x.a[0], why: x.q }]); var tip = !r.told[dn] && S.jay && (ctx.weak || !LV) ? root.Jay[dn] + '\n\n' : ''; r.told[dn] = 1; askEx(ctx, pick(LN.no) + " To'g'ri javob: [en]" + x.a[0] + ".[/en] " + tip); } }
// ---- keyingi bosqich topshiriqlari dars boshidayoq fonda tayyorlanadi
async function warm(L, d) { if (L.hwSet || (L.pre && L.pre.hw) || L.warm || !S.key) return; L.warm = 1; await new Promise(function (f) { setTimeout(f, 15000); }); if (S.les === L) try { L.pre = { hw: await T.makeHw(d) }; C.save(); } catch (e) { } }
async function endBlock(box, L, d) {
  if (!L.hwSet) { var h = L.pre && L.pre.hw; if (!h) { load(box, 'Uy vazifasi tayyorlanyapti'); h = await T.makeHw(d); } S.hw.unshift(h); S.hw = S.hw.slice(0, 40); L.hwSet = true; C.saveNow(); status(); if (!box.isConnected) return; }
  var h0 = S.hw[0], t = LH[3];
  box.innerHTML = board('Uyga vazifa', t) + '<div class="card">' + h0.items.map(function (i) { return '<div class="li"><div><b>' + esc(i.t) + '</b><span class="mut">' + esc(i.d) + '</span></div></div>'; }).join('') + '</div><button class="btn line" data-t>Vaqt tugaguncha xatolarim ustida ishlayman</button>'; V.say(t, 'qattiq'); top_(box); tick();
  on(box, '[data-t]', function () { V.stop(); root.UI2.exercises(box, offEx(), '', function (p) { root.UI2.result(box, p, 'Takror', '', 'Yana mashq', function () { endBlock(box, L, d); }); }); });
}
function finish() {
  var L = S.les, ks = Object.keys(L.marks), p = ks.length ? Math.round(ks.reduce(function (a, k) { return a + L.marks[k]; }, 0) / ks.length) : 0, g = p >= 85 ? 5 : p >= 68 ? 4 : p >= 45 ? 3 : 2; if (L.away > 3 && g > 2) g--;
  S.lessons.push({ date: L.date, c: L.c, min: Math.round(L.sec / 60), pct: p, g: g, away: L.away }); S.les = null; C.saveNow(); remind(); stopClock(); V.stop();
  app.className = ''; tabs.style.display = 'none'; backF = function () { go('bugun'); };
  var t = { 5: "Besh. Demak, xohlasang, qila olarkansan. Ertaga ham shunday bo'lsin!", 4: "To'rt. Yomon emas, lekin B2 uchun kam. Xatolaringni qayta ko'r!", 3: "Uch. Zo'rg'a! Shu bilan imtihonga borasanmi? Takrorla!", 2: "Ikki! Uyat! Bugungi mavzuni boshidan o'qib chiqasan!" }[g];
  app.innerHTML = '<h1>' + (L.c + 1) + '-dars tugadi</h1><div class="row" style="margin:20px 0"><div class="grade">' + g + '</div><p class="hand" style="margin:0">' + t + '</p></div><div class="card"><div class="li"><div>Ishlangan vaqt</div><b>' + Math.round(L.sec / 60) + ' daqiqa</b></div><div class="li"><div>O\'zlashtirish</div><b>' + p + '%</b></div><div class="li"><div>Darsdan chiqib ketish</div><b>' + L.away + ' marta</b></div></div><button class="btn red" data-h>Uy vazifasiga o\'tish</button><button class="btn line" data-o>Bosh ekran</button>';
  V.say(t, g > 3 ? 'tushuntir' : 'jahl'); on(app, '[data-h]', function () { go('vazifa'); }); on(app, '[data-o]', function () { go('bugun'); }); top_();
}

// ================================================================ LUG'AT
function wordCards(box, ids, title, cb, hd) {
  box.innerHTML = (hd || '') + '<h1>' + esc(title) + '</h1><p class="mut">So\'zni bos, talaffuzini eshit va ovoz chiqarib uch marta takrorla.</p><div class="card">' + ids.map(function (i) { var w = P.words[i]; return '<button class="li" data-w="' + i + '"><div><b class="en">' + esc(w.en) + '</b>' + esc(w.uz) + '<br><span class="mut">' + esc(w.ex) + '</span></div></button>'; }).join('') + '</div><button class="btn line" data-all>Hammasini eshitish</button><button class="btn" data-ok>' + (cb ? 'Yodladim, davom etamiz' : 'Yopish') + '</button>'; top_(box);
  on(box, '[data-w]', function (b) { var w = P.words[+b.dataset.w]; V.parts(['[en]' + w.en + '[/en]', '[en]' + w.ex + '[/en]'], 'tushuntir'); });
  on(box, '[data-all]', function () { V.parts(ids.map(function (i) { return '[en]' + P.words[i].en + '[/en]'; }), 'tushuntir', 1300); });
  on(box, '[data-ok]', function () { V.stop(); if (cb) cb(); else go('lugat'); });
}
function same(a, w) { var x = T.norm(a).replace(/^(to|a|an|the) /, ''), y = T.norm(w).replace(/^(to|a|an|the) /, ''); return x !== '' && (x === y || x === y.replace(/ (doing|sb|sth)$/, '')); }
function quiz(box, ids, n, cb) {
  var d = C.day(), list = T.shuffle(ids).sort(function (a, b) { return (S.words[a] || {}).b - (S.words[b] || {}).b; }).slice(0, n), tot = list.length, seen = 0, ok = 0, again = {}; list = T.shuffle(list);
  function one() {
    if (!list.length) { var p = Math.round(ok / tot * 100); box.innerHTML = '<div class="ctr" style="padding-top:30px"><div class="big">' + ok + '/' + tot + '</div><p class="hand" style="margin-top:14px">' + (p >= 85 ? "Yodlabsan. Shunday davom et!" : p >= 60 ? "Chala yodlagansan. Yana takrorla!" : "Bu nima ahvol? So'zsiz til bo'lmaydi!") + '</p></div><button class="btn line" data-r>Yana bir marta</button>' + (LV ? '' : '<button class="btn" data-b>Lug\'atga qaytish</button>'); on(box, '[data-r]', function () { quiz(box, ids, n, cb); }); on(box, '[data-b]', function () { go('lugat'); }); if (cb) cb(p); return; }
    var i = list.shift(), w = P.words[i], s = S.words[i] || (S.words[i] = { b: 0, due: d, ok: 0, bad: 0 }), first = !again[i], m = s.b < 1 ? pick(['choose', 'type']) : pick(['type', 'type', 'dict', 'choose']), t0 = false;
    if (first) seen++;
    var head = '<p class="mut">' + seen + ' / ' + tot + (first ? '' : ', qayta so\'ralyapti') + '</p>';
    function res(good, shown) { if (t0) return; t0 = true;
      if (first) { if (good) { ok++; s.ok++; s.b = Math.min(6, s.b + 1); s.due = C.addDays(d, [0, 1, 2, 4, 7, 12, 20][s.b]); } else { s.bad++; s.b = 0; s.due = C.addDays(d, 1); } C.save(); }
      if (!good) { again[i] = (again[i] || 0) + 1; if (again[i] < 3) list.splice(Math.min(3, list.length), 0, i); }
      var f = $('.fb', box), line = pick(good ? LN.ok : LN.no); f.innerHTML = '<div class="why ' + (good ? '' : 'no') + '"><span class="hand">' + line + '</span><br><b class="en">' + esc(w.en) + '</b>, ' + esc(w.uz) + '<br>' + esc(w.ex) + '</div><button class="btn" data-nx>Keyingisi</button>';
      V.parts([line, '[en]' + w.en + '[/en]'], good ? 'tushuntir' : 'jahl'); on(f, '[data-nx]', function () { V.stop(); one(); }); f.scrollIntoView({ block: 'end' }); }
    if (m === 'choose') {
      var o = T.shuffle([w].concat(T.shuffle(P.words.filter(function (x) { return x.id !== i && x.uz !== w.uz && x.lv === w.lv && (x.lv || Math.abs(x.day - w.day) < 4); })).slice(0, 3)));
      box.innerHTML = head + '<h1 class="en">' + esc(w.en) + '</h1><p>Tarjimasini tanla.</p>' + o.map(function (x) { return '<button class="opt" data-o="' + x.id + '">' + esc(x.uz) + '</button>'; }).join('') + '<div class="fb"></div>'; V.en1(w.en);
      on(box, '[data-o]', function (b) { if (t0) return; var g = +b.dataset.o === i; b.classList.add(g ? 'ok' : 'no'); if (!g) $('[data-o="' + i + '"]', box).classList.add('ok'); res(g); });
    } else {
      box.innerHTML = head + (m === 'dict' ? '<h1>Eshit va yoz</h1><button class="btn line" data-p>Yana eshitish</button>' : '<h1>' + esc(w.uz) + '</h1><p>Inglizchasini yoz. Boshlanishi: <b>' + esc(w.en[0]) + '</b>' + (w.en.indexOf(' ') > 0 ? ', ' + w.en.split(' ').length + " so'z" : '') + '</p>') + '<form style="margin-top:12px"><input type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Javob"><button class="btn">Tekshir</button></form><div class="fb"></div>';
      if (m === 'dict') V.en1(w.en); on(box, '[data-p]', function () { V.en1(w.en, null, 0.85); }); var f = $('form', box); f.onsubmit = function (e) { e.preventDefault(); if (t0) return; var v = $('input', f).value; if (!v.trim()) return; $('input', f).blur(); $('.btn', f).style.display = 'none'; res(same(v, w.en)); }; $('input', f).focus();
    }
  }
  one();
}
function vocHome() {
  var u = due(), all = Object.keys(S.words), st = all.filter(function (i) { return S.words[i].b >= 4; }).length; backF = null;
  app.innerHTML = backBtn('Bugun', function () { go('bugun'); }) + '<h1>Lug\'at</h1><p>O\'rganilayotgan so\'zlar: <b>' + all.length + '</b> ta, puxta yodlangani: <b>' + st + '</b> ta.</p>' + (u.length ? '<p class="hand">' + u.length + " ta so'z bugun so'ralishi kerak!</p>" : '<p class="mut">' + (all.length ? "Bugungi so'zlar so'ralgan." : "Birinchi darsdan keyin so'zlar shu yerda to'planadi.") + '</p>') +
    (all.length ? '<button class="btn red" data-q>' + (u.length ? "So'roqni boshlash" : 'Baribir takrorlash') + '</button>' : '') + '<h2>Mavzular bo\'yicha</h2><div class="card">' + root.Course.map(function (d) { var k = d.words.filter(function (i) { return S.words[i] && S.words[i].b >= 2; }).length; return '<button class="li" data-d="' + d.i + '"><div><b>' + (d.i + 1) + '. ' + esc(d.t) + '</b></div><span class="tag ' + (k === d.words.length ? 'g' : '') + '">' + k + '/' + d.words.length + '</span></button>'; }).join('') + '</div>';
  wireBack(); on(app, '[data-q]', function () { solo(); app.innerHTML = backBtn("Lug'at", function () { go('lugat'); }) + '<div></div>'; wireBack(); quiz(app.lastChild, u.length ? u : all.map(Number), 20); });
  on(app, '[data-d]', function (b) { solo(); app.innerHTML = backBtn("Lug'at", function () { go('lugat'); }) + '<div></div>'; wireBack(); var d = root.Course[+b.dataset.d]; wordCards(app.lastChild, d.words, d.t, null); });
}
function wireBack() { on(app, '[data-back]', function () { if (backF) backF(); }); }

// ================================================================ UY VAZIFASI
function tagOf(i) { return i.st === 'ok' ? '<span class="tag g">' + i.score + '%</span>' : i.st === 'bad' ? '<span class="tag r">Qayta, ' + i.score + '%</span>' : '<span class="tag r">Topshir</span>'; }
function hwList() {
  app.innerHTML = backBtn('Bugun', function () { go('bugun'); }) + '<h1>Uy vazifasi</h1>' + (S.hw.length ? '<p class="hand">' + (openHw() ? openHw() + ' ta qarzing bor!' : 'Qarzing yo\'q. Shunday bo\'lsin.') + '</p>' : '<p>Vazifa birinchi dars oxirida beriladi. Qo\'lda yozasan, kamera bilan suratga olasan, ustoz tekshiradi.</p>') +
    S.hw.slice(0, 12).map(function (h, a) { return '<h2>' + h.n + '-dars, ' + h.date.split('-').reverse().join('.') + '</h2><div class="card">' + h.items.map(function (i, b) { return '<button class="li" data-a="' + a + '" data-b="' + b + '"><div><b>' + esc(i.t) + '</b></div>' + tagOf(i) + '</button>'; }).join('') + '</div>'; }).join('');
  wireBack(); on(app, '[data-a]', function (b) { hwItem(S.hw[+b.dataset.a], S.hw[+b.dataset.a].items[+b.dataset.b]); });
}
function hwItem(h, it) {
  solo(); var files = [], th = [];
  function draw() {
    app.innerHTML = backBtn('Vazifalar', function () { go('vazifa'); }) + '<h1>' + esc(it.t) + '</h1><p>' + esc(it.d) + '</p>' + (it.list && it.list.length ? '<div class="card"><ol style="margin:0;padding-left:24px">' + it.list.map(function (x) { return '<li style="padding:4px 0">' + esc(x) + '</li>'; }).join('') + '</ol></div>' : '') + (it.p ? '<div class="card pass en" style="font-weight:400">' + esc(it.p) + '</div>' : '') +
      (it.k === 'sp' ? '<div class="rc"></div>' : '<div class="th">' + th.map(function (u) { return '<img src="' + u + '" alt="Topshirilgan varaq">'; }).join('') + '</div><button class="btn ' + (files.length ? 'line' : 'red') + '" data-cam>' + (files.length ? 'Yana bir varaq' : 'Kamera bilan suratga olish') + '</button><button class="btn line" data-gal>Galereyadan tanlash</button>' + (files.length ? '<button class="btn red" data-send>Ustozga topshirish (' + files.length + ' varaq)</button><button class="btn line" data-clr>Suratlarni o\'chirish</button>' : '<p class="mut" style="margin-top:10px">Varaqni yorug\' joyda, to\'g\'ri ustidan ol.</p>')) + (it.res ? '<h2>Oxirgi tekshiruv</h2>' + resHtml(it.res) : '');
    wireBack(); top_(); on(app, '[data-cam]', function () { C.Cam.take(true, add); }); on(app, '[data-gal]', function () { C.Cam.take(false, add); }); on(app, '[data-clr]', function () { files = []; th = []; draw(); }); on(app, '[data-send]', function () { send(files); });
    if (it.k === 'sp') recorder($('.rc', app), 120, function (n, sec) { var f = [n]; f.sec = sec; send(f); });
  }
  function add(n, u) { if (!n) return; if (files.length >= 5) return oops({ msg: "Bir vazifaga 5 varaqdan ko'p bo'lmaydi." }); files.push(n); th.push(u); draw(); }
  async function send(f) {
    load(app, 'Ustoz daftaringni tekshiryapti'); try { var r = await T.gradeHw(h, it, f); if (r.unread) { draw(); return oops({ msg: "Surat o'qilmadi yoki bu boshqa vazifa. Yorug' joyda, yaqinroqdan, aniq qilib qayta suratga ol." }); }
      it.tries++; it.score = r.pct; it.st = r.pct >= 60 ? 'ok' : 'bad'; it.res = { kind: r.kind, score: r.score, pct: r.pct, done: r.done, total: r.total, correct: r.correct, errors: r.errors, missing: (r.missing || []).slice(0, 16), comment: r.comment, model: r.model, words: r.words, sounds: r.sounds, text: r.text }; addErrs(r.errors); if (r.kind === 'W' || r.kind === 'S') addScore(r.kind, r.score); C.saveNow(); status(); files = []; th = []; draw(); $('h2', app) && $('h2', app).scrollIntoView(); V.say(r.comment || '', r.pct >= 60 ? 'tushuntir' : 'qattiq');
    } catch (e) { draw(); oops(e); }
  }
  draw();
}
function resHtml(r) {
  var g = r.pct != null ? (r.pct >= 85 ? 5 : r.pct >= 68 ? 4 : r.pct >= 60 ? 3 : 2) : (r.score >= 60 ? 5 : r.score >= 51 ? 4 : r.score >= 38 ? 3 : 2);
  return '<div class="row" style="margin:0 0 14px;align-items:flex-start"><div class="grade">' + g + '</div><p class="hand" style="margin:4px 0 0;font-size:23px">' + rich(r.comment || '') + '</p></div>' +
    (r.kind === 'H' ? '<p>Bajarilgan: <b>' + r.done + '/' + r.total + '</b>, to\'g\'ri: <b>' + r.correct + '</b></p>' : '<p>Taxminiy ball: <b>' + r.score + '/75 (' + T.lev(r.score) + ')</b>' + (r.words ? ", so'zlar: " + r.words : '') + '</p>') +
    (r.crit ? '<p class="mut">' + r.crit + '</p>' : '') + (r.missing && r.missing.length ? '<p>Qilinmagan: <b>' + r.missing.map(esc).join(', ') + '</b></p>' : '') +
    (r.errors && r.errors.length ? '<div class="card">' + r.errors.map(function (e) { return '<div class="err"><s>' + esc(e.wrong) + '</s> → <b>' + esc(e.right) + '</b><small>' + rich(e.why) + '</small></div>'; }).join('') + '</div>' : '') + (r.sounds ? '<p><b>Talaffuz:</b> ' + rich(r.sounds) + '</p>' : '') +
    (r.text ? '<details class="card"><summary><b>Sening javobing</b></summary><p class="pass">' + esc(r.text) + '</p></details>' : '') + (r.model ? '<details class="card"><summary><b>B2 namunasi</b></summary><p class="pass">' + esc(r.model) + '</p></details>' : '');
}
function recorder(box, max, cb) {
  var name = null, sec = 0, rec = false, t = 0, iv = 0;
  function draw() { box.innerHTML = '<div class="ctr"><div class="big">' + (rec ? C.pad(Math.floor(t / 60)) + ':' + C.pad(t % 60) : name ? Math.round(sec) + ' s' : '2:00') + '</div><div class="lv"><i></i></div></div><button class="btn ' + (name && !rec ? 'line' : 'red') + '" data-r>' + (rec ? "To'xtatish" : name ? 'Qayta yozish' : 'Gapirishni boshlash') + '</button>' + (name && !rec ? '<button class="btn line" data-p>Eshitib ko\'rish</button><button class="btn red" data-s>Ustozga topshirish</button>' : '');
    on(box, '[data-r]', function () { if (rec) { C.Rec.stop(); return; } rec = true; t = 0; draw(); iv = setInterval(function () { if (!box.isConnected) return clearInterval(iv); t++; touch(); $('.big', box).textContent = C.pad(Math.floor(t / 60)) + ':' + C.pad(t % 60); }, 1000);
      C.Rec.start(false, max, function (n, s, ok) { clearInterval(iv); rec = false; if (!box.isConnected) return; if (n && ok) { name = n; sec = s; } else if (n) oops({ msg: "Ovoz eshitilmadi. Telefonga yaqinroq, balandroq gapir." }); draw(); }, function (l) { var i = $('.lv i', box); if (i) i.style.width = Math.min(100, l * 100) + '%'; }); });
    on(box, '[data-p]', function () { if (N && N.playRec) N.playRec(name); }); on(box, '[data-s]', function () { cb(name, sec); }); }
  draw();
}

// ================================================================ IMTIHON: test
function optRows(q, i, ans, rev, o, let_) { return o.map(function (x, k) { var c = rev ? (k === q.a ? 'ok' : String(ans[i]) === String(k) ? 'no' : '') : String(ans[i]) === String(k) ? 'on' : ''; return '<button class="' + (let_ ? 'chip ' : 'opt ') + c + '" data-q="' + i + '" data-k="' + k + '">' + (let_ ? x : '<b>' + 'ABCDEFGHIJ'[k] + '</b><span>' + esc(x) + '</span>') + '</button>'; }).join(''); }
async function doTest(box, id, topic, cb, o) {
  o = o || {}; var t = o.t; if (!t) { load(box, T.PARTS[id].name + ' tuzilyapti'); try { t = await T.make(id, topic); } catch (e) { if (!box.isConnected) return; box.innerHTML = '<h1>' + T.PARTS[id].name + '</h1><p>' + esc((e && e.msg) || 'Xato') + '</p><button class="btn" data-r>Qayta urinish</button><button class="btn line" data-mp>Internetsiz: xarita bo\'yicha Listening</button>'; on(box, '[data-r]', function () { doTest(box, id, topic, cb, o); }); on(box, '[data-mp]', function () { doTest(box, 'L4', null, cb, o); }); return; } if (!box.isConnected) return; }
  var P0 = T.PARTS[id], ans = t.ans || [], rev = false, play = 0, letters = P0.type === 'match';
  function lines() { if (P0.split) { var a = []; t.q.forEach(function (q, i) { a.push({ s: 'N', t: 'Number ' + (i + 1) + '.', gap: 500 }, { s: i % 2 ? 'B' : 'A', t: q.say, gap: 900 }, { s: i % 2 ? 'B' : 'A', t: q.say, gap: 3500 }); }); return a; } return t.script; }
  function start() { var st = $('.pl', box); play = 1; st.textContent = P0.split ? 'Tinglang' : '1-marta tinglang'; $('[data-play]', box).disabled = true;
    V.script(t.aid || lines(), function () { if (!box.isConnected) return; if (P0.split) { st.textContent = 'Yozuv tugadi'; play = 3; return; } st.textContent = '2-marta boshlanadi'; flow = setTimeout(function () { if (!box.isConnected || rev) return; st.textContent = '2-marta tinglang'; V.script(t.aid || lines(), function () { if (st.isConnected) st.textContent = 'Yozuv tugadi'; play = 3; }); }, 4000); }); }
  function draw() {
    var h = '<h1>' + P0.name + '</h1><p>' + P0.uz + '</p>' + (o.left ? '<p class="clock tm"></p>' : '');
    if (rev) h += '<div class="card ctr"><div class="big">' + T.grade(t, ans) + '/' + P0.n + '</div><p class="hand" style="margin:8px 0 0">' + (T.grade(t, ans) / P0.n >= 0.75 ? "Durust. Xatolaringni baribir o'qib chiq." : T.grade(t, ans) / P0.n >= 0.5 ? "O'rtamiyona. Matnni shoshib o'qiyapsan!" : "Yomon! Savolni o'qimay javob belgilayapsan!") + '</p></div>';
    if (P0.k === 'L') h += '<div class="card"><button class="btn" data-play style="margin:0">' + (rev ? 'Yozuvni qayta eshitish' : 'Yozuvni boshlash') + '</button><p class="mut pl ctr" style="margin:8px 0 0">' + (rev ? '' : P0.split ? "Har bir gap ikki marta aytiladi" : "Yozuv ikki marta o'qiladi. Avval savollarni o'qib chiq.") + '</p></div>';
    if (t.map) h += T.mapSvg(t.map); if (t.title && !t.map) h += '<h2>' + esc(t.title) + '</h2>';
    if (t.passage) h += '<div class="card pass">' + esc(t.passage) + '</div>';
    if (rev && t.script) h += '<details class="card"><summary><b>Yozuv matni</b></summary><p class="pass">' + t.script.map(function (x) { return (t.script.some(function (y) { return y.s !== x.s; }) ? x.s + ': ' : '') + esc(x.t); }).join('\n\n') + '</p></details>';
    if (letters && !t.letters) h += '<div class="card">' + t.options.map(function (x, k) { return '<p><b>' + 'ABCDEFGHIJ'[k] + '</b>&nbsp; ' + esc(x) + '</p>'; }).join('') + '</div>';
    h += t.q.map(function (q, i) { var r = rev && T.right(q, ans[i]), b = '<div class="q"><p>' + (i + 1) + '. ' + esc(q.q || (P0.split ? (rev ? q.say : 'Mos javobni tanla') : "Bo'shliq (" + (i + 1) + ')')) + '</p>';
      if (q.gap != null) b += '<input type="text" data-g="' + i + '" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="' + (i + 1) + '-javob" value="' + esc(ans[i] || '') + '"' + (rev ? ' disabled' : '') + '>';
      else if (letters) b += '<div class="chips">' + optRows(q, i, ans, rev, 'ABCDEFGHIJ'.slice(0, t.options.length).split(''), 1) + '</div>'; else b += optRows(q, i, ans, rev, q.o);
      if (rev) b += '<div class="why ' + (r ? '' : 'no') + '" style="margin-top:8px">' + (r ? "To'g'ri. " : 'Javob: <b>' + esc(q.gap != null ? q.gap : letters ? 'ABCDEFGHIJ'[q.a] : q.o[q.a]) + '</b>. ') + esc(q.why || '') + '</div>'; return b + '</div>'; }).join('');
    h += rev ? (o.again ? '<button class="btn line" data-ag>Yangi variant</button>' : '') : '<button class="btn red" data-sub>' + (o.silent ? 'Keyingi qism' : 'Topshirish') + '</button>'; box.innerHTML = h;
    on(box, '[data-k]', function (b) { if (rev) return; ans[+b.dataset.q] = +b.dataset.k; [].forEach.call(box.querySelectorAll('[data-q="' + b.dataset.q + '"]'), function (x) { x.classList.toggle('on', x === b); }); });
    [].forEach.call(box.querySelectorAll('[data-g]'), function (x) { x.oninput = function () { ans[+x.dataset.g] = x.value; }; });
    on(box, '[data-play]', function () { if (rev) V.script(t.aid || lines()); else start(); }); on(box, '[data-sub]', function () { var e = t.q.filter(function (_, i) { return ans[i] == null || ans[i] === ''; }).length; if (e && !o.force) ask(e + " ta savol bo'sh", "Bo'sh qoldirish nol ball. Taxmin qilib bo'lsa ham belgila!", 'Shunday topshiraman', "To'ldiraman", submit); else submit(); }); on(box, '[data-ag]', function () { doTest(box, id, null, cb, { again: true }); });
  }
  function submit() { V.stop(); clearTimeout(flow); var ok = T.grade(t, ans); if (o.silent) { t.ans = ans; cb(ok, P0.n); return; } rev = true; addScore(P0.k, T.band(ok, P0.n)); draw(); top_(box); V.say(ok / P0.n >= 0.75 ? "Durust. Keyingisiga o't." : ok / P0.n >= 0.5 ? "O'rtamiyona. Xatolaringni o'qib chiq!" : "Yomon! Diqqat bilan o'qi, shoshma!", ok / P0.n >= 0.5 ? 'tushuntir' : 'jahl'); if (cb) cb(ok, P0.n); }
  o.submit = submit; draw(); top_(box);
}
// ---------------------------------------------------------------- writing
function selfCheck(box, id, o) {      // o: { txt, recs, why, cb, retry }
  var k = id[0], sc = root.School[k].filter(function (x) { return x.p === id; })[0], ch = {}, L = T.SELF[k];
  box.innerHTML = '<h1>O\'zingni o\'zing tekshir</h1><p class="mut">' + esc(o.why || '') + '</p>' + (o.txt ? '<div class="card pass">' + esc(o.txt) + '</div><p>So\'zlar: <b>' + T.words(o.txt) + '</b></p>' : '') + (o.recs ? o.recs.map(function (r, i) { return '<button class="btn line" data-pr="' + r.name + '">Javobingni eshitish ' + (i + 1) + '</button>'; }).join('') : '') +
    (sc && sc.m ? '<h2>Namuna</h2><div class="card pass">' + esc(sc.m[0]) + '</div><button class="btn line" data-mp>Namunani eshitish</button>' : '') + '<h2>Rostini belgila</h2>' + L.map(function (x, i) { return '<button class="opt" data-ch="' + i + '"><b>' + (i + 1) + '</b><span>' + esc(x) + '</span></button>'; }).join('') + '<button class="btn" data-dn>Tayyor</button><button class="btn line" data-rt>AI bilan qayta tekshirish</button>'; top_(box);
  on(box, '[data-ch]', function (b) { var i = b.dataset.ch; ch[i] = !ch[i]; b.classList.toggle('ok', ch[i]); }); on(box, '[data-pr]', function (b) { if (N && N.playRec) N.playRec(b.dataset.pr); }); on(box, '[data-mp]', function () { V.en1(sc.m[0]); }); on(box, '[data-rt]', o.retry);
  on(box, '[data-dn]', function () { V.stop(); var n = L.filter(function (_, i) { return ch[i]; }).length, p = Math.round(n / L.length * 100); root.UI2.result(box, p, 'O\'z bahong', '<p>' + (n < L.length ? 'Belgilanmaganlari ustida ishla: ' + L.filter(function (_, i) { return !ch[i]; }).map(esc).join('; ') + '.' : 'Hammasini bajaribsan. Ertaga ustoz ham tekshirsin!') + '</p>', 'Davom etish', function () { if (o.cb) { o.cb({ score: Math.round(p * 0.6), kind: k, errors: [], self: true }); box.innerHTML = '<h1>Bajarildi</h1><p>Pastdagi tugma bilan keyingi bosqichga o\'t.</p>'; } else go('imtihon'); }); });
}
function doWrite(box, id, pr, cb, o) {
  o = o || {}; pr = pr || T.wprompt(id); var W = T.WR[id], left = W.t * 60, ph = [], th = [], txt = '', iv;
  function draw() {
    box.innerHTML = '<h1>' + W.name + '</h1><p>' + W.d + '</p>' + (o.silent ? '' : '<p class="clock tm"></p>') + '<div class="card pass">' + esc(pr.text) + '</div>' + (ph.length ? '<div class="th">' + th.map(function (u) { return '<img src="' + u + '" alt="Yozma ish">'; }).join('') + '</div>' : '<textarea placeholder="Start writing here" autocorrect="off" spellcheck="false"></textarea><p class="mut wc">0 so\'z</p>') +
      '<button class="btn line" data-cam>' + (ph.length ? 'Yana bir varaq' : "Qo'lda yozdim, suratga olaman") + '</button><button class="btn red" data-s>' + (o.silent ? 'Keyingi topshiriq' : 'Ustozga topshirish') + '</button>';
    var ta = $('textarea', box); if (ta) { ta.value = txt; ta.oninput = function () { txt = ta.value; var n = T.words(txt), w = $('.wc', box); w.textContent = n + " so'z (kerak: " + W.min + '-' + W.max + ')'; w.classList.toggle('late', n > W.max * 1.15); }; ta.oninput(); ta.onpaste = function (e) { e.preventDefault(); oops({ msg: "Ko'chirib qo'yish yo'q! O'zing yoz." }); }; }
    on(box, '[data-cam]', function () { C.Cam.take(true, function (n, u) { if (n) { ph.push(n); th.push(u); draw(); } }); }); on(box, '[data-s]', send); }
  async function send() {
    if (!ph.length && T.words(txt) < 5) { if (o.silent) return cb({ score: 0, kind: 'W', errors: [], comment: 'Hech narsa yozilmagan.', words: 0 }); return oops({ msg: "Bo'sh varaq topshiryapsanmi? Avval yoz!" }); }
    var job = { id: id, p: pr.text, o: ph.length ? { photos: ph } : { text: txt } }; if (o.silent) return cb(job);
    if (!S.key && txt) { clearInterval(iv); return selfCheck(box, id, { txt: txt, cb: cb, why: "AI kalit kiritilmagan, shuning uchun namuna bilan solishtir.", retry: function () { draw(); send(); } }); }
    clearInterval(iv); load(box, 'Ustoz insho tekshiryapti'); try { var v = await T.gradeW(id, pr.text, job.o); if (!box.isConnected) return; if (v.unread) { ph = []; th = []; draw(); return oops({ msg: "Yozuv o'qilmadi. Yorug' joyda qayta suratga ol." }); } addErrs(v.errors); addScore('W', v.score); v.crit = 'Vazifa ' + v.task + ', bog\'lanish ' + v.cohesion + ', lug\'at ' + v.lexis + ', grammatika ' + v.grammar + ' (5 dan)'; box.innerHTML = '<h1>' + W.name + '</h1>' + resHtml(v) + (o.again ? '<button class="btn line" data-ag>Yangi topshiriq</button>' : ''); on(box, '[data-ag]', function () { doWrite(box, id, null, cb, o); }); top_(box); V.say(v.comment, 'qattiq'); if (cb) cb(v); } catch (e) { if (!box.isConnected) return; draw(); if (txt && e && e.kind) { selfCheck(box, id, { txt: txt, cb: cb, why: e.msg, retry: function () { draw(); send(); } }); } else oops(e); } }
  draw(); top_(box); o.submit = send;
  if (!o.silent) iv = setInterval(function () { var c = $('.tm', box); if (!box.isConnected || !c) return; left--; c.textContent = (left < 0 ? '+' : '') + C.pad(Math.floor(Math.abs(left) / 60)) + ':' + C.pad(Math.abs(left) % 60); c.classList.toggle('late', left < 120); if (!box.isConnected) clearInterval(iv); }, 1000);
}
// ---------------------------------------------------------------- speaking: savol, tayyorlanish, yozib olish
async function doSpeak(box, id, topic, cb, o) {
  o = o || {}; var t = o.t; if (!t) { load(box, T.SP[id].name + ' tuzilyapti'); try { t = await T.makeS(id, topic); } catch (e) { if (!box.isConnected) return; box.innerHTML = '<h1>' + T.SP[id].name + '</h1><p>' + esc((e && e.msg) || 'Xato') + '</p><button class="btn" data-r>Qayta urinish</button>'; on(box, '[data-r]', function () { doSpeak(box, id, topic, cb, o); }); return; } if (!box.isConnected) return; }
  var recs = [], i = -1, iv = 0;
  var show = (t.picA ? '<div class="card"><b>' + (t.picB ? 'A rasm' : 'Rasm') + '</b><p class="en" style="font-weight:400;margin:4px 0 0">' + esc(t.picA) + '</p></div>' : '') + (t.picB ? '<div class="card"><b>B rasm</b><p class="en" style="font-weight:400;margin:4px 0 0">' + esc(t.picB) + '</p></div>' : '') +
    (t.topic ? '<div class="card"><b class="en">' + esc(t.topic) + '</b><p style="margin:10px 0 0"><b>For</b><br>' + t.for.map(esc).join('<br>') + '</p><p style="margin:10px 0 0"><b>Against</b><br>' + t.against.map(esc).join('<br>') + '</p></div>' : '');
  box.innerHTML = '<h1>' + T.SP[id].name + '</h1><p>' + T.SP[id].d + '.' + (t.picA ? " Rasmlar so'z bilan tasvirlangan: ko'z oldingga keltir." : '') + '</p><button class="btn red" data-st>Tayyorman, boshla</button>'; top_(box); on(box, '[data-st]', next);
  function next() { i++; if (i >= t.turns.length) return grade(); var q = t.turns[i];
    box.innerHTML = '<p class="mut">' + (i + 1) + ' / ' + t.turns.length + '</p>' + show + '<h1 class="en" style="font-size:21px;line-height:1.35">' + esc(id === 'S2' ? '' : q.q) + '</h1>' + (id === 'S2' ? '<div class="card en">' + t.q.map(function (x) { return esc(x); }).join('<br><br>') + '</div>' : '') + '<div class="ctr"><p class="st" style="font-weight:600"></p><div class="big"></div><div class="lv"><i></i></div></div><button class="btn line" data-sk hidden></button>'; top_(box);
    var st = $('.st', box), bg = $('.big', box), sk = $('[data-sk]', box); st.textContent = 'Savolni tingla'; V.en1(q.q, function () { if (!box.isConnected) return; prep(); });
    function count(n, f) { var c = n; bg.textContent = c; clearInterval(iv); iv = setInterval(function () { if (!box.isConnected) return clearInterval(iv); touch(); c--; bg.textContent = Math.max(0, c); if (c <= 0) { clearInterval(iv); f(); } }, 1000); }
    function prep() { if (!q.prep) return rec(); st.textContent = 'Tayyorlan'; sk.hidden = false; sk.textContent = "Tayyorman, gapiraman"; sk.onclick = function () { clearInterval(iv); rec(); }; count(q.prep, rec); }
    function rec() { st.textContent = 'GAPIR!'; st.className = 'st late'; sk.hidden = false; sk.textContent = 'Tugatdim'; sk.onclick = function () { clearInterval(iv); C.Rec.stop(); };
      if (N && N.beep) N.beep(); C.Rec.start(false, q.sec, function (n, sec, ok) { clearInterval(iv); if (!box.isConnected) return; if (!n) { box.innerHTML = '<h1>Mikrofon ishlamadi</h1><p>Ruxsatni tekshir va qayta bos.</p><button class="btn" data-r>Qayta</button>'; i--; on(box, '[data-r]', next); return; } recs.push({ name: n, sec: ok ? sec : 0, max: q.sec, q: q.q }); next(); }, function (l) { var x = $('.lv i', box); if (x) x.style.width = Math.min(100, l * 100) + '%'; }); count(q.sec, function () { }); } }
  async function grade() {
    if (o.silent) return cb({ id: id, t: t, recs: recs }); load(box, 'Ustoz nutqingni tekshiryapti');
    try { var v = await T.gradeS(id, t, recs); if (!box.isConnected) return; addErrs(v.errors); addScore('S', v.score); v.crit = 'Ravonlik ' + v.fluency + ', lug\'at ' + v.lexis + ', grammatika ' + v.grammar + ', talaffuz ' + v.pronunciation + ' (5 dan)'; box.innerHTML = '<h1>' + T.SP[id].name + '</h1>' + resHtml(v) + (o.again ? '<button class="btn line" data-ag>Yangi topshiriq</button>' : ''); on(box, '[data-ag]', function () { doSpeak(box, id, null, cb, { again: true }); }); top_(box); V.say(v.comment, 'qattiq'); if (cb) cb(v); }
    catch (e) { if (!box.isConnected) return; box.innerHTML = '<h1>Tekshirib bo\'lmadi</h1><p>' + esc((e && e.msg) || 'Xato') + '</p><p>Yozuvlaring saqlangan.</p><button class="btn" data-r>Qayta tekshirish</button><button class="btn line" data-sf>Namuna bilan o\'zim tekshiraman</button>'; on(box, '[data-r]', grade); on(box, '[data-sf]', function () { selfCheck(box, id, { recs: recs, cb: cb, retry: grade }); }); } }
}
function exHome() {
  backF = null; function rows(o) { return '<div class="card">' + Object.keys(o).map(function (k) { return '<button class="li" data-p="' + k + '"><div><b>' + o[k].name + '</b><span class="mut">' + (o[k].uz || o[k].d) + '</span></div></button>'; }).join('') + '</div>'; }
  var R = {}, L = {}; Object.keys(T.PARTS).forEach(function (k) { (k[0] === 'R' ? R : L)[k] = T.PARTS[k]; });
  app.innerHTML = board('Imtihon mashqi', 'Haqiqiy formatda sinayman. Shoshma, lekin sudralma ham!') + '<p>Multilevel formati: har bo\'lim 75 ball. O\'rtacha 51 ball B2, 65 ball C1.</p><button class="btn red" data-m="LRWS">To\'liq mock imtihon (3 soatcha)</button>' +
    '<h2>Listening</h2><button class="btn line" data-m="L" style="margin:0 0 10px">To\'liq Listening, 35 savol</button>' + rows(L) + '<h2>Reading</h2><button class="btn line" data-m="R" style="margin:0 0 10px">To\'liq Reading, 60 daqiqa</button>' + rows(R) + '<h2>Writing</h2><button class="btn line" data-m="W" style="margin:0 0 10px">To\'liq Writing, 60 daqiqa</button>' + rows(T.WR) + '<h2>Speaking</h2><button class="btn line" data-m="S" style="margin:0 0 10px">To\'liq Speaking, 15 daqiqa</button>' + rows(T.SP);
  on(app, '[data-p]', function (b) { var k = b.dataset.p; solo(); app.innerHTML = backBtn('Imtihon', function () { go('imtihon'); }) + '<div></div>'; wireBack(); var x = app.lastChild; if (k[0] === 'W') doWrite(x, k, null, null, { again: true }); else if (k[0] === 'S') doSpeak(x, k, null, null, { again: true }); else doTest(x, k, null, null, { again: true }); });
  on(app, '[data-m]', function (b) { mock(b.dataset.m.split('')); });
}
// ---------------------------------------------------------------- mock
async function mock(secs) {
  solo(); var live = true, out = {}, iv = 0; function quit() { ask('Mockni tashlaysanmi?', "Tugallanmagan bo'lim natijasi yo'qoladi.", 'Ha, chiqaman', 'Davom etaman', function () { live = false; clearInterval(iv); go('imtihon'); }); }
  app.innerHTML = backBtn('Mockdan chiqish', quit) + '<p class="clock tm" style="position:sticky;top:-18px;background:#fff;padding:6px 10px;border:1px solid var(--line);border-radius:8px;z-index:2;width:max-content" hidden></p><div></div>'; wireBack(); var box = app.lastChild, tm = $('.tm', app);
  var NM = { L: 'Listening', R: 'Reading', W: 'Writing', S: 'Speaking' }, ID = { L: ['L1', 'L2', 'L3', 'L4', 'L5', 'L6'], R: ['R1', 'R2', 'R3', 'R4', 'R5'], W: ['W11', 'W12', 'W2'], S: ['S11', 'S12', 'S2', 'S3'] }, MN = { R: 60, W: 60 };
  function gate(h, b) { return new Promise(function (f) { if (!live) return; box.innerHTML = h + '<button class="btn red" data-g>' + b + '</button>'; top_(); on(box, '[data-g]', f); }); }
  async function retry(fn, t) { for (;;) { if (!live) throw 0; load(box, t); try { return await fn(); } catch (e) { if (!live) throw 0; await gate('<h1>To\'xtab qoldi</h1><p>' + esc((e && e.msg) || 'Xato') + '</p>', 'Qayta urinish'); } } }
  try {
    for (var s = 0; s < secs.length; s++) { var k = secs[s], ids = ID[k], items = [];
      for (var i = 0; i < ids.length; i++) { (function (id) { if (k === 'L' || k === 'R') items.push(function () { return T.make(id); }); else if (k === 'S') items.push(function () { return T.makeS(id); }); else items.push(function () { return T.wprompt(id); }); })(ids[i]); }
      for (i = 0; i < items.length; i++) items[i] = k === 'W' ? items[i]() : await retry(items[i], NM[k] + ' tayyorlanyapti, ' + (i + 1) + '/' + items.length);
      await gate('<h1>' + NM[k] + '</h1><p>' + { L: "6 qism, 35 savol. Quloqchin tak. Har yozuv ikki marta o'qiladi.", R: '5 qism, 35 savol, 60 daqiqa.', W: '3 ta yozma ish, 60 daqiqa.', S: "4 qism. Telefonni yaqin tut, tinch joyda o'tir." }[k] + '</p><p class="hand">Boshlangandan keyin to\'xtash yo\'q!</p>', 'Boshlash');
      var left = (MN[k] || 0) * 60, act = { submit: null }; clearInterval(iv); tm.hidden = !left; var over_ = false;
      if (left) iv = setInterval(function () { if (document.hidden || !live) return; left--; tm.textContent = C.pad(Math.floor(Math.max(0, left) / 60)) + ':' + C.pad(Math.max(0, left) % 60); tm.classList.toggle('late', left < 300); if (left <= 0) { clearInterval(iv); over_ = true; close(); if (act.submit) act.submit(); } }, 1000);
      var got = [];
      for (i = 0; i < items.length; i++) { if (!live) return; if (over_) { got.push(k === 'R' ? { ok: 0, t: items[i] } : { score: 0, errors: [], words: 0, comment: 'Vaqt yetmadi.' }); continue; }
        got.push(await new Promise(function (f) { var o = act = { silent: true, t: items[i] }; if (k === 'L' || k === 'R') doTest(box, ids[i], null, function (ok) { f({ ok: ok, t: items[i] }); }, o); else if (k === 'W') doWrite(box, ids[i], items[i], f, o); else doSpeak(box, ids[i], null, f, o); })); }
      clearInterval(iv); tm.hidden = true; var sc, det = '';
      if (k === 'L' || k === 'R') { var ok = got.reduce(function (a, g) { return a + g.ok; }, 0); sc = T.band(ok, 35); det = "To'g'ri javoblar: <b>" + ok + '/35</b><br>' + got.map(function (g, j) { return T.PARTS[ids[j]].name + ': ' + g.ok + '/' + T.PARTS[ids[j]].n; }).join('<br>'); }
      else { var rs = []; for (i = 0; i < got.length; i++) { var g = got[i]; if (g.p || g.recs) g = await (function (g, j) { return retry(function () { return g.recs ? T.gradeS(g.id, g.t, g.recs) : T.gradeW(g.id, g.p, g.o); }, NM[k] + ' tekshirilyapti, ' + (j + 1) + '/' + got.length); })(g, i); if (g.unread) g = { score: 0, errors: [], comment: "Yozuv o'qilmadi." }; addErrs(g.errors); rs.push(g); }
        var wt = k === 'W' ? [1, 2, 6] : [1, 1, 1.5, 1.5], sw = wt.reduce(function (a, b) { return a + b; }, 0); sc = Math.round(rs.reduce(function (a, r, j) { return a + r.score * wt[j]; }, 0) / sw); det = rs.map(function (r, j) { return '<details class="card"><summary><b>' + (T.WR[ids[j]] || T.SP[ids[j]]).name + ': ' + r.score + '/75</b></summary>' + resHtml(r) + '</details>'; }).join(''); }
      out[k] = sc; addScore(k, sc); C.saveNow();
      await gate('<h1>' + NM[k] + ' natijasi</h1><div class="big">' + sc + '<span style="font-size:24px">/75</span></div><p><b>' + T.lev(sc) + '</b> (taxminiy)</p><div>' + det + '</div>', s < secs.length - 1 ? "Keyingi bo'lim" : 'Yakunlash');
    }
    if (secs.length === 4) { var a = Math.round((out.L + out.R + out.W + out.S) / 4); S.mocks = (S.mocks || []).concat([{ d: C.day(), v: a, p: out }]); C.saveNow(); await gate('<h1>Mock yakuni</h1><div class="big">' + a + '<span style="font-size:24px">/75</span></div><p><b>' + T.lev(a) + '</b> (taxminiy)</p><p class="hand">' + (a >= 65 ? 'C1! Endi uni haqiqiy imtihonda ham ko\'rsat.' : a >= 51 ? 'B2 bor. Lekin chegarada turma, oldinga!' : 'B2 gacha ' + (51 - a) + ' ball yetmayapti. Ishla!') + '</p>', 'Tushundim'); }
    live = false; go('natija');
  } catch (e) { if (e !== 0) { live = false; clearInterval(iv); go('imtihon'); oops(e); } }
}

// ================================================================ NATIJA
function results() {
  backF = null; var a = avg(), N4 = { L: 'Listening', R: 'Reading', W: 'Writing', S: 'Speaking' };
  app.innerHTML = board('Natija', a == null ? 'Hali ko\'radigan narsa yo\'q. Ishla!' : a >= GL() ? 'Maqsadga yetding. Endi bo\'shashma!' : 'Maqsadgacha hali yo\'l bor. Yur!', a == null || a < GL()) + (a == null ? '<p>To\'rttala ko\'nikmadan kamida bittadan ish topshirsang, umumiy taxminiy ball chiqadi.</p>' : '<div class="count"><b>' + a + '</b><span>/ 75, taxminan ' + T.lev(a) + '<br>' + (a >= GL() ? S.goal + ' chegarasidan o\'tding' : S.goal + ' gacha ' + (GL() - a) + ' ball') + '</span></div>') +
    '<h2>Ko\'nikmalar</h2>' + Object.keys(N4).map(function (k) { var v = est(k); return '<div class="row" ><b>' + N4[k] + '</b><span class="sp"></span><span>' + (v == null ? 'ish yo\'q' : v + ' (' + T.lev(v) + ')') + '</span></div><div class="bar" style="--t:' + GL() / 75 * 100 + '%"><i style="width:' + (v || 0) / 75 * 100 + '%"></i></div>'; }).join('') + '<p class="mut">Qizil chiziq: maqsad, ' + S.goal + ', ' + GL() + ' ball. Ballar oxirgi 4 ish bo\'yicha taxminiy, rasmiy natija emas.</p>' +
    '<h2>Jurnal</h2>' + (S.lessons.length ? '<div class="card">' + S.lessons.slice().reverse().slice(0, 30).map(function (l) { return '<div class="li"><div><b>' + (l.c != null ? l.c + 1 : l.n + 1) + '-dars</b><span class="mut">' + l.date.split('-').reverse().join('.') + ', ' + l.min + ' daqiqa</span></div><span class="hand" style="font-size:34px">' + l.g + '</span></div>'; }).join('') + '</div>' : '<p>Hali dars o\'tilmagan.</p>') + (missed() ? '<p class="late"><b>Qoldirilgan kunlar: ' + missed() + '</b></p>' : '') +
    '<h2>Xatolar daftari</h2>' + (S.errs.length ? '<div class="card">' + S.errs.slice(-40).reverse().map(function (e) { return '<div class="err"><s>' + esc(e.wrong) + '</s> → <b>' + esc(e.right) + '</b><small>' + rich(e.why) + '</small></div>'; }).join('') + '</div>' : '<p>Ustoz topgan xatolar shu yerga yoziladi.</p>');
}

// ================================================================ SOZLAMALAR va BIRINCHI KIRISH
function form() {
  return '<label for="f-n">Isming</label><input type="text" id="f-n" value="' + esc(S.name) + '" maxlength="24"><label for="f-e">Imtihon sanasi</label><input type="date" id="f-e" value="' + S.exam + '"><label for="f-t">Kundalik dars vaqti</label><input type="time" id="f-t" value="' + S.times[0] + '"><label for="f-t2">Ikkinchi dars vaqti (ixtiyoriy)</label><input type="time" id="f-t2" value="' + (S.times[1] || '') + '"><label for="f-h">Uy vazifasi eslatmasi</label><input type="time" id="f-h" value="' + (S.hwTime || '21:30') + '"><label for="f-s">Qattiqqo\'llik</label><select id="f-s"><option value="1">Qattiqqo\'l</option><option value="2">Juda qattiqqo\'l</option><option value="3">Shafqatsiz</option></select><label for="f-j">Gapirish uslubi</label><select id="f-j"><option value="1">Jaydari qishloq ustozi</option><option value="0">Rasmiy ustoz</option></select><label for="f-g">Maqsad</label><select id="f-g"><option>C1</option><option>B2</option></select><label for="f-v">Ustoz ovozi</label><select id="f-v"><option value="m1">Erkak</option><option value="f1">Ayol</option></select>'; }
function readForm() { S.name = $('#f-n').value.trim(); S.exam = $('#f-e').value || S.exam; S.times = [$('#f-t').value || '19:00'].concat($('#f-t2').value ? [$('#f-t2').value] : []); S.hwTime = $('#f-h').value || '21:30'; S.strict = +$('#f-s').value; S.voice = $('#f-v').value; S.jay = $('#f-j').value === '1'; S.goal = $('#f-g').value; C.saveNow(); remind(); }
function keyPart() { return '<label for="f-k">AI kalit</label><input type="text" id="f-k" value="' + esc(S.key) + '" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Kalitni shu yerga qo\'y"><p class="mut" style="margin-top:8px">Darslar, testlar va ovoz kalitsiz ham ishlaydi. Kalit insho, nutq va daftarni tekshirish hamda suhbat uchun kerak, keyin ham qo\'ysa bo\'ladi.</p><button class="btn line" data-gk>Bepul kalit olish</button><p class="mut" style="margin-top:8px">Kalit faqat shu telefonda saqlanadi. Ovozing va suratlaring tekshirish uchun Google AI xizmatiga yuboriladi; bepul kalitda Google ularni xizmatini yaxshilashga ishlatishi mumkin.</p>'; }
function wireKey() { on(app, '[data-gk]', function () { if (N && N.openUrl) N.openUrl('https://aistudio.google.com/apikey'); else window.open('https://aistudio.google.com/apikey'); }); }
async function testKey(b) { var k = $('#f-k').value.trim(), t = b.textContent; if (!k) { oops({ msg: "Kalitni kirit. Bo'sh qoldirib bo'lmaydi." }); return false; } S.key = k; AI.reset(); b.disabled = true; b.textContent = 'Tekshirilyapti'; var t0 = Date.now(); try { await AI.ask({ sys: 'Reply with one word.', msgs: [{ role: 'user', text: 'Say OK' }], max: 1024 }); S.ping = Math.round((Date.now() - t0) / 100) / 10; C.saveNow(); b.disabled = false; b.textContent = t; return true; } catch (e) { b.disabled = false; b.textContent = t; if (e.kind === 'limit') { C.saveNow(); return true; } oops({ msg: e.msg }); return false; } }
function settings() {
  go('bugun'); solo(); app.innerHTML = backBtn('Orqaga', function () { go('bugun'); }) + '<h1>Sozlamalar</h1>' + form() + '<button class="btn" data-sv>Saqlash</button><h2>AI kalit</h2>' + keyPart() + '<button class="btn" data-ck>Kalitni tekshirib saqlash</button><button class="btn line" data-dg>AI ni to\'liq tekshirish</button><h2>Eslatma va ovoz</h2><p class="vs mut"></p><label for="f-l">Jonli o\'zbek ovozi (AI suhbatlari uchun)</label><select id="f-l"><option value="1">Yoqilgan</option><option value="0">O\'chirilgan (kuchsiz telefon uchun)</option></select><button class="btn line" data-tn>Eslatmani sinash</button><button class="btn line" data-tv>Ovozni sinash</button><button class="btn line" data-bt>Batareya cheklovini o\'chirish</button><p class="mut" style="margin-top:8px">Eslatma kechiksa, telefon uni batareya uchun ushlab qolgan. Shu cheklovni o\'chir.</p><button class="btn line" data-en>Inglizcha ovozni o\'rnatish</button><h2>Daraja</h2><p>Hozirgi daraja: <b>' + (S.level || 'aniqlanmagan') + '</b></p><button class="btn line" data-pl>Kirish testini qayta topshirish</button>';
  $('#f-s').value = S.strict; $('#f-v').value = S.voice; $('#f-j').value = S.jay ? '1' : '0'; $('#f-g').value = S.goal; wireBack(); wireKey(); vstate(); $('#f-l').value = (S.live == null ? !(N && N.weak && N.weak()) : S.live) ? '1' : '0'; $('#f-l').onchange = function () { S.live = this.value === '1'; C.saveNow(); vstate(); };
  on(app, '[data-sv]', function () { readForm(); go('bugun'); }); on(app, '[data-ck]', async function (b) { if (await testKey(b)) sheet('<h1>Kalit ishlayapti</h1><p>Javob ' + S.ping + ' soniyada keldi.</p><button class="btn" data-c>Yaxshi</button>', function (x) { on(x, '[data-c]', close); }); });
  on(app, '[data-dg]', diag); on(app, '[data-tn]', function () { if (N && N.testReminder) N.testReminder(); }); on(app, '[data-tv]', function () { V.say("Men Orion ustozman. Bugungi mavzu: [en]Present Perfect[/en] Takrorla: [en]I have finished my homework.[/en] Tushundingmi?", 'qattiq'); }); on(app, '[data-bt]', function () { if (N && N.battery) N.battery(); }); on(app, '[data-en]', function () { if (N && N.installEn) N.installEn(); }); on(app, '[data-pl]', placement);
}
async function diag() {          // har bir AI modelni alohida sinaydi, natijani suratga olib yuborish mumkin
  var out = [], t0 = Date.now(), keep = S.bad, ms; sheet('<h1>AI tekshiruvi</h1><div class="dg"><p class="dots">Tekshirilyapti</p></div><button class="btn" data-c>Yopish</button>', function (b) { on(b, '[data-c]', close); }); var d = $('.dg');
  function draw(end) { d.innerHTML = out.map(function (x) { return '<div class="li"><div><b>' + esc(x[0]) + '</b><span class="mut">' + esc(x[2]) + '</span></div><span class="tag ' + (x[1] ? 'g' : 'r') + '">' + (x[1] ? 'ishlayapti' : 'ishlamadi') + '</span></div>'; }).join('') + (end ? '<p class="mut" style="margin-top:10px">Ishlamagani ko\'p bo\'lsa, shu oynani suratga olib yubor.</p>' : '<p class="dots">Tekshirilyapti</p>'); }
  try { AI.models = null; S.models = null; ms = await AI.pick(); out.push(['Google bilan aloqa', true, (Date.now() - t0) / 1000 + ' soniya']); } catch (e) { out.push(['Google bilan aloqa', false, e.msg || String(e)]); draw(1); return; }
  for (var i = 0; i < Math.min(5, ms.length); i++) { if (!d.isConnected) break; draw(); S.bad = {}; AI.models = [ms[i]]; var n = AI.log.length; try { await AI.ask({ sys: 'Reply with one word.', msgs: [{ role: 'user', text: 'Say OK' }], max: 1024, limit: 15000 }); out.push([ms[i], true, AI.log[AI.log.length - 1].s + ' soniya']); delete keep[ms[i]]; } catch (e) { var l = AI.log[AI.log.length - 1] || {}; out.push([ms[i], false, 'kod ' + l.c + ', ' + l.s + ' s. ' + (l.c === 429 ? 'Bepul chegara tugagan. ' : '') + String(l.t || '').slice(0, 110)]); if (S.bad[ms[i]]) keep[ms[i]] = S.bad[ms[i]]; } }
  S.bad = keep; AI.models = ms; C.save(); if (d.isConnected) draw(1);
}
function vstate() { var p = $('.vs'); if (!p || !N || !N.uzState) return; var u = N.uzState(), e = N.enState(); p.textContent = "Darslar ovozi ilova ichida, doim tayyor. Jonli o'zbek ovozi: " + (u === 'ready' ? 'tayyor' : u === 'preparing' ? 'tayyorlanyapti' : u === 'idle' ? 'birinchi suhbatda yuklanadi' : 'ishlamadi') + '. Telefonning ingliz ovozi: ' + (e === 'ready' ? 'tayyor' : e === 'preparing' ? 'tayyorlanyapti' : "telefonda yo'q, pastdagi tugma bilan o'rnat") + '.'; }
function setup() {
  solo(); app.innerHTML = board('Orion Ustoz', 'Hoy, kelding-a nihoyat! Men Orion ustozman, menda dangasalik o\'tmaydi!') + '<p>Har kuni kamida 1 soat dars, uy vazifasi va so\'roq bo\'ladi. Maqsadni pastda tanla: C1 yoki B2.</p>' + form() + keyPart() + '<button class="btn red" data-ok>Davom etish</button>'; $('#f-s').value = S.strict; $('#f-v').value = S.voice; $('#f-j').value = S.jay ? '1' : '0'; $('#f-g').value = S.goal; wireKey(); backF = null;
  on(app, '[data-ok]', async function (b) { readForm(); if ($('#f-k').value.trim() && !(await testKey(b))) return; if (N && N.askNotify) N.askNotify(); S.setup = true; C.saveNow(); placement(); }); }
function placement() {
  solo(); var i = 0, ok = { A1: 0, A2: 0, B1: 0, B2: 0, C1: 0 }, n = { A1: 0, A2: 0, B1: 0, B2: 0, C1: 0 }; backF = S.level ? function () { go('bugun'); } : null;
  app.innerHTML = board('Qayerdan boshlaymiz?', "Rostini ayt, uyalma. Bilmaslik ayb emas, yashirish ayb!") + '<button class="btn red" data-z>Noldan: A1 dan boshlayman</button><button class="btn line" data-s>Darajamni test bilan aniqla</button><p class="mut" style="margin-top:10px">Test 34 ta savol. Bilmasang, "Bilmayman" ni bos. Istalgan darsni keyin ham ocha olasan.</p>'; on(app, '[data-s]', one); on(app, '[data-z]', function () { S.level = 'A1'; S.ci = 0; C.saveNow(); remind(); go('bugun'); });
  function one() { if (i >= P.place.length) return end(); var q = P.place[i], o = T.shuffle(q.o); app.innerHTML = '<p class="mut">' + (i + 1) + ' / ' + P.place.length + '</p><h1 class="en" style="line-height:1.4;margin-bottom:18px">' + esc(q.q.replace('___', '_____')) + '</h1>' + o.map(function (x) { return '<button class="opt" data-o>' + esc(x) + '</button>'; }).join('') + '<button class="btn line" data-no>Bilmayman</button>'; top_(); function a(v) { n[q.lv]++; if (v === q.a) ok[q.lv]++; i++; one(); } on(app, '[data-o]', function (b) { a(b.textContent); }); on(app, '[data-no]', function () { a(null); }); }
  function end() { var r = function (k) { return ok[k] / n[k]; }, lv = r('A1') < 0.7 ? 'A1' : r('A2') < 0.7 ? 'A2' : r('B1') < 0.7 ? 'A2+' : r('B2') < 0.7 ? 'B1' : r('C1') < 0.7 ? 'B2' : 'C1'; var t = { A1: "Noldan boshlaymiz. Uyalma, hamma shu yerdan boshlagan!", A2: "Poydevor zaif. Kuniga ikki dars qilmasang, yetishmaysan!", 'A2+': "B1 ga ham yetmagansan. Dam olish kunlarini unut!", B1: "B1 bor. B2 uchun har kuni ter to'kasan!", B2: "Grammatikang B2 atrofida. Endi gapirish va yozishda isbotla!", C1: "Grammatikang kuchli. Maqsad C1, bo'shashma!" }[lv];
    S.level = lv === 'A2+' ? 'A2' : lv; S.ci = { A1: 0, A2: 16, B1: 22, B2: 30, C1: 38 }[S.level]; S.place = { d: C.day(), lv: lv, ok: ok }; C.saveNow(); app.innerHTML = '<h1>Darajang: ' + lv + '</h1><p>Bu faqat grammatika va lug\'at bo\'yicha taxmin. Gapirish va yozishni darslarda tekshiraman.</p><div class="card">' + ['A1', 'A2', 'B1', 'B2', 'C1'].map(function (k) { return '<div class="li"><div><b>' + k + '</b></div><span>' + ok[k] + '/' + n[k] + '</span></div>'; }).join('') + '</div><p class="hand">' + t + '</p><button class="btn red" data-g>Birinchi darsga</button>'; on(app, '[data-g]', function () { go('bugun'); }); V.say(t, 'qattiq'); top_(); }
}

// ================================================================ telefondan keladigan signallar

root.Ustoz = { onSayEnd: function (t) { V.done(t); }, onData: function (i, d) { C.Net.data(i, d); }, onHttp: function (i, c, t) { C.Net.done(i, c, t); }, onRecStart: function () { }, onLevel: function (l) { if (C.Rec.lvl) C.Rec.lvl(l); },
  onRec: function (n, s, ok) { var f = C.Rec.cb; C.Rec.cb = null; C.Rec.lvl = null; if (f) f(n, s, ok); }, onPhoto: function (n, u) { var f = C.Cam.cb; C.Cam.cb = null; if (f) f(n, u); }, onVoice: vstate, onBook: function (a, b, c, d) { root.Books.onBook(a, b, c, d); }, onPage: function (a, b) { root.Books.onPage(a, b); },
  onPause: function () { bg = true; V.stop(); C.saveNow(); pausedAt = C.Cam.cb ? 0 : Date.now(); }, onResume: function () { bg = false; if (LV && pausedAt && Date.now() - pausedAt > 8000) { S.les.away++; C.save(); $('.pz').textContent = pick(LN.away); setTimeout(function () { var p = $('.pz'); if (p && !paused) p.textContent = ''; }, 8000); setTimeout(function () { if (LV && !$('.vm')) scold('away'); }, 700); } pausedAt = 0; touch(); if (S.setup && !LV && tab === 'bugun' && tabs.style.display === '' && $('.cnt')) home(); },
  onBack: function () { if (over.quit && $('.vm')) { over.quit(); return true; } if (over.innerHTML) { close(); return true; } if (backF) { backF(); return true; } if (S.setup && S.level && tab !== 'bugun') { go('bugun'); return true; } return false; } };
function page(t, tb, f) { solo(); tab = tb; app.innerHTML = backBtn(t, function () { V.stop(); go(tb); }) + '<div></div>'; wireBack(); f(app.lastChild); top_(); }
async function check(g, v) { if (!S.key) throw { kind: 'key', msg: "Gaplarni tekshirish uchun AI kalit kerak. Kalitsiz ham darsni yakunlasang bo'ladi." }; var o = parse(await AI.ask({ sys: sysP("HOZIR: o'quvchi shu mavzuda gap tuzdi: " + g + ". Har gapini tekshir, xatosini ayt, to'g'risini yoz, bitta maslahat ber. Savol berma."), msgs: [{ role: 'user', text: v }], max: 2048 })); addErrs(o.errs); return o.text; }
function explain(g, t) { if (!S.key) return oops({ kind: 'key', msg: "Boshqacha tushuntirish uchun AI kalit kerak." }); sheet('<h1>Boshqacha aytaman</h1><div class="xp dots">Ustoz o\'ylayapti</div><button class="btn line" data-c>Yopish</button>', function (b) { on(b, '[data-c]', function () { V.stop(); close(); }); }); var d = $('.xp'); V.open(); AI.ask({ sys: sysP("HOZIR: o'quvchi darsdagi izohni tushunmadi. Umuman boshqa, yanada sodda yo'l bilan, qishloq hayotidan misol bilan tushuntir. 120 so'zgacha. Savol berma."), msgs: [{ role: 'user', text: 'Mavzu: ' + g + '. Izoh: ' + t + "\nShuni tushunmadim." }], max: 2048, onText: function (x) { if (!d.isConnected) return; d.classList.remove('dots'); d.innerHTML = rich(clean(x).replace(/\[[^\]]*$/, '')); V.feed(clean(x)); } }).then(function (x) { if (!d.isConnected) return V.stop(); var t = parse(x).text; d.innerHTML = rich(t); V.feed(t, true); V.close(); }, function (e) { V.stop(); if (d.isConnected) { d.classList.remove('dots'); d.textContent = e.msg || 'Xato'; } }); }
root.K = { load: load, sysP: sysP, parse: parse, clean: clean, addErrs: addErrs, ask: ask, $: $, on: on, ic: ic, S: function () { return S; }, LN: LN, LH: LH, top: top_, oops: oops, go: go, board: board, page: page, wordCards: wordCards, doTest: doTest, doWrite: doWrite, doSpeak: doSpeak, check: check, explain: explain, mark: function (id, g) { if (g) { if (S.wk[id] && --S.wk[id] <= 0) delete S.wk[id]; } else S.wk[id] = 2; C.save(); }, learn: function (w) { w.forEach(function (i) { if (!S.words[i]) S.words[i] = { b: 0, due: C.addDays(C.day(), 1), ok: 0, bad: 0 }; }); C.save(); } };
root.App = { placement: placement, go: go, lesson: lesson, finish: finish, S: function () { return S; } };
root.App.boot = function () { if (!S.setup) setup(); else if (!S.level) placement(); else { go('bugun'); remind(); } };
})(window);
