// Dars oqimi: ustoz gapiradi -> signal -> o'quvchi gapiradi -> baho. Hammasi ovozda, qo'l tegmasdan.
(function (root) {
'use strict';
var N = root.Native, C = root.Core, L = root.Lines, X = root.Score, Co = root.Course, last = {};
function hash(s) { var a = 0xdeadbeef, b = 0x41c6ce57; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); return (a >>> 0).toString(36); }
function pick(k) { var a = L.P[k], i = Math.floor(Math.random() * a.length); if (a.length > 1 && i === last[k]) i = (i + 1) % a.length; last[k] = i; return a[i]; }
function mix(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function en(t, r) { return { t: t, en: true, r: r || 1 }; }

// ---------------------------------------------------------------- bitta ovoz, bitta quloq
var tok = 0, wait = null, hearW = null;
function rawSay(it) {
  return new Promise(function (ok) {
    var t = ++tok, h = hash(it.t); wait = { t: t, ok: ok };
    if (!N) { setTimeout(function () { onSayEnd(t); }, root.FAST || 600); return; }
    if (root.Aud && root.Aud[h]) { var sl = it.r < 1 && root.Aud[h + 's']; N.play(t, sl ? h + 's' : h, it.r < 0.7 ? 0.9 : 1); } else if (it.en) N.sayEn(t, it.t, it.r || 1); else setTimeout(function () { onSayEnd(t); }, 30);
  });
}
function onSayEnd(t) { if (wait && wait.t === t) { var w = wait; wait = null; w.ok('end'); } }
function cutSay(why) { if (wait) { var w = wait; wait = null; tok++; if (N) N.stopSay(); w.ok(why); } }
function rawHear(o) { return new Promise(function (ok) { hearW = ok; if (N) N.listen(o.g ? JSON.stringify(o.g) : '', o.max, o.quiet, o.nothing, !!o.aac); else root.mockHear(o, onHeard); }); }
function onHeard(r) { if (hearW) { var f = hearW; hearW = null; f(r || { err: 'mic' }); } }
function cutHear(why) { if (hearW) { var f = hearW; hearW = null; if (N) N.listenCancel(); f({ cut: why }); } }

// ---------------------------------------------------------------- mashg'ulot
var ses = null;
function Ses(title, total) { this.title = title; this.total = total; this.at = 0; this.paused = false; this.dead = false; this.prompt = []; this.wake = null; this.good = 0; this.asked = 0; this.skipped = 0; }
Ses.prototype.gate = async function () { while (this.paused && !this.dead) { var me = this; await new Promise(function (f) { me.wake = f; }); } if (this.dead) throw 'dead'; };
Ses.prototype.say = async function () {
  var a = [].slice.call(arguments).reduce(function (x, y) { return x.concat(y); }, []);
  for (var i = 0; i < a.length; i++) {
    var it = typeof a[i] === 'string' ? { t: a[i] } : a[i];
    for (;;) { await this.gate(); root.UI.state('say', it); var r = await rawSay(it); if (this.dead) throw 'dead'; if (r === 'pause') continue; if (r === 'skipall') return; break; }
    await sleep(it.en ? 260 : 120); if (this.dead) throw 'dead';
  }
};
function sleep(ms) { return new Promise(function (f) { setTimeout(f, root.FAST ? 0 : ms); }); }
// target bo'lsa, faqat shu gap atrofidagi so'zlarni tinglaydi; bo'lmasa erkin
Ses.prototype.hear = async function (target, o) {
  o = o || {}; var q = { g: o.g || (target ? X.vocab(target) : null), max: o.max || 15, quiet: o.quiet || (target ? 1100 : 2200), nothing: o.nothing || 7000, aac: o.aac };
  for (;;) {
    await this.gate(); if (!o.silent && N) { N.beep(); await sleep(230); } await this.gate(); root.UI.state('hear', { t: target || '', free: !target, max: o.max });
    var r = await rawHear(q); if (this.dead) throw 'dead'; root.UI.state('think');
    if (r.cut === 'pause') continue;
    var c = r.cut || X.cmd(r.text || '', target);
    if (c === 'pause') { this.paused = true; root.UI.paused(); continue; }
    if (c === 'repeat') { await this.say(this.prompt); continue; }
    if (c === 'slow') { var e = this.prompt.filter(function (x) { return x.en; }).slice(-1)[0] || (target && o.known ? en(target) : null); await this.say(e ? [en(e.t, 0.72)] : this.prompt); continue; }
    if (c === 'next') { this.skipped++; return { skip: true, text: '' }; }
    if (r.err === 'mic') throw 'mic';
    if (r.err === 'ear') throw 'ear';
    return r;
  }
};
Ses.prototype.step = function () { this.at++; root.UI.progress(this.at / this.total); };

// ---------------------------------------------------------------- takrorlash jadvali
function srs(e, uz, good) { var S = root.S, r = S.srs[e] || { u: uz, b: 0 }; r.b = good ? Math.min(r.b + 1, 5) : 0; r.d = C.plus([0, 1, 3, 7, 14, 30][r.b]); S.srs[e] = r; C.save(); }
function due() { var S = root.S, t = C.day(); return Object.keys(S.srs).filter(function (k) { return S.srs[k].d <= t; }).sort(function (a, b) { return S.srs[a].b - S.srs[b].b; }); }

// ---------------------------------------------------------------- gapni tuzatish
function passed(r) { return r.p >= 0.9 || (r.p >= 0.8 && r.words.length > 6); }
async function drill(s, e, uz, hard) {        // takrorlash + tuzatish. qaytadi: 1 darhol, 0.5 tuzatib, 0 chiqmadi, -1 o'tkazildi
  var h = await s.hear(e, { known: true }), tries = 0;
  if (h.skip) return -1;
  if (!h.text) { await s.say(pick('none'), en(e)); h = await s.hear(e, { known: true }); if (h.skip) return -1; }
  for (;;) {
    var r = X.score(e, h.text || ''); root.UI.result(e, uz, r); s.asked++;
    if (passed(r)) { if (!tries) s.good++; else s.good += 0.6; await s.say(pick(tries ? 'fixed' : r.p > 0.97 ? 'good' : 'ok')); return tries ? 0.5 : 1; }
    if (tries++ >= (hard ? 2 : 1)) { await s.say(pick('later')); return 0; }
    s.asked--;
    if (!h.text) await s.say(pick('none'), en(e));
    else if (r.miss.length && r.p >= 0.45) { var w = r.miss[0]; await s.say(pick('word'), en(w, 0.8), L.TIP[L.tip(w)], en(w), pick('whole'), en(e)); }
    else await s.say(pick('many'), en(e, 0.72));
    h = await s.hear(e, { known: true }); if (h.skip) return -1;
  }
}
async function recall(s, e, uz) {
  s.prompt = [pick('say'), uz]; await s.say(s.prompt);
  var h = await s.hear(e, { nothing: 9000 }); if (h.skip) return -1;
  var r = X.score(e, h.text || ''); s.asked++; root.UI.result(e, uz, r);
  if (passed(r)) { s.good++; await s.say(pick('good')); return 1; }
  s.prompt = [en(e)]; await s.say(pick('right'), en(e), en(e, 0.8), pick('rep'));
  h = await s.hear(e, { known: true }); if (h.skip) return 0; r = X.score(e, h.text || ''); root.UI.result(e, uz, r); if (passed(r)) { s.good += 0.5; await s.say(pick('fixed')); } return 0;
}
async function question(s, q) {
  s.prompt = [en(q[0])]; await s.say(en(q[0])); var h = await s.hear('', { max: 30, nothing: 8000 });
  if (h.skip) return; if (!h.text) { s.prompt = [pick('qmean'), q[1], en(q[0])]; await s.say(s.prompt); h = await s.hear('', { max: 30, nothing: 9000 }); if (h.skip) return; }
  var n = X.raw(h.text).length; root.UI.free(h.text, q[0]); s.asked++; if (n >= 4) s.good++; else if (n) s.good += 0.4;
  await s.say(n >= 4 ? pick('fine') : n ? pick('short') : pick('none')); root.UI.model(q[2]); await s.say(pick('model'), en(q[2]));
}
function finish(s) { var p = s.asked ? s.good / s.asked : 0, fast = s.skipped > s.total / 3; mark(); return { p: p, k: fast ? 'endfast' : p >= 0.8 ? 'end3' : p >= 0.5 ? 'end2' : 'end1', fast: fast }; }
function mark() { root.S.days[C.day()] = (root.S.days[C.day()] || 0) + 1; C.save(); }

async function lesson(s, lv, i) {
  var l = Co.LV[lv][1][i], S = root.S, n = l[2].length, res = [];
  s.prompt = [l[1]]; await s.say(pick('hello')); if (!S.how) { await s.say(L.P.how); S.how = 1; C.save(); } await s.say(l[1]);
  for (var k = 0; k < n; k++) {
    var f = l[2][k]; s.prompt = [en(f[0])]; root.UI.clear();
    await s.say(pick(k === 0 ? 'first' : k === n - 1 ? 'last' : 'more'), f[1], f[2], en(f[0]), en(f[0], S.slow ? 0.65 : 0.75), pick('rep'));
    res[k] = await drill(s, f[0], f[1], true); srs(f[0], f[1], res[k] >= 0.5); s.step();
  }
  await s.say(pick('recall')); var o = mix(l[2]);
  for (k = 0; k < n; k++) { root.UI.clear(); var g = await recall(s, o[k][0], o[k][1]); if (g >= 0) srs(o[k][0], o[k][1], g === 1); s.step(); }
  await s.say(pick('talk')); for (k = 0; k < l[3].length; k++) { root.UI.clear(); await question(s, l[3][k]); s.step(); }
  var r = finish(s); if (!r.fast) { S.done[lv + i] = Math.max(S.done[lv + i] || 0, Math.round(r.p * 100)); C.save(); } root.UI.end(r, 'lesson'); await s.say(pick(r.k));
}
async function review(s, list) {
  await s.say(pick('review')); for (var k = 0; k < list.length; k++) { root.UI.clear(); var u = root.S.srs[list[k]].u, g = await recall(s, list[k], u); if (g >= 0) srs(list[k], u, g === 1); s.step(); }
  var r = finish(s); root.UI.end(r, 'review'); await s.say(pick('revend'));
}
async function pron(s, i) {
  var p = Co.PR[i]; s.prompt = [p[1]]; await s.say(pick('prstart'), p[1]);
  for (var k = 0; k < p[2].length; k++) {
    var w = p[2][k]; root.UI.clear(); s.prompt = [en(w[0])]; await s.say(en(w[0]), w[2], en(w[0], 0.75));
    if (w[1]) await s.say(en(w[1]), en(w[0]));      // farqini eshitsin
    await s.say(pick('rep')); var ok = false;
    for (var t = 0; t < 3 && !ok; t++) {
      var h = await s.hear(w[0], { known: true, g: X.pair(w[0], w[1]) }); if (h.skip) break; var a = X.raw(h.text), hit = a.indexOf(w[0]) >= 0, riv = w[1] && a.indexOf(w[1]) >= 0;
      ok = hit && !(riv && a.length > 1 && a[a.length - 1] === w[1]); root.UI.result(w[0], w[2], { words: [{ w: w[0], ok: ok }] });
      if (ok) await s.say(pick(t ? 'fixed' : 'good')); else if (t < 2) { if (riv) await s.say(pick('heardas'), en(w[1]), pick('need'), en(w[0], 0.75), pick('rep')); else if (!h.text) await s.say(pick('none'), en(w[0])); else await s.say(pick('need'), en(w[0], 0.75), en(w[0]), pick('rep')); } else await s.say(pick('later'));
    }
    s.asked++; if (ok) s.good += t > 1 ? 0.6 : 1; s.step();
  }
  await s.say(pick('sent')); for (k = 0; k < p[3].length; k++) { root.UI.clear(); s.prompt = [en(p[3][k])]; await s.say(en(p[3][k]), en(p[3][k], 0.75), pick('rep')); await drill(s, p[3][k], '', false); s.step(); }
  var r = finish(s); if (!r.fast) { root.S.pr[i] = Math.round(r.p * 100); C.save(); } root.UI.end(r, 'pron'); await s.say(pick('prend'));
}
async function exam(s, i) {
  var x = Co.EX[i], all = [], me = s;
  async function ans(sec) { var h = await me.hear('', { max: sec, quiet: 6000, nothing: 12000 }); if (!h.skip) all.push({ t: h.text || '', sec: h.speech || 0, of: sec }); me.step(); }
  async function prep() { await me.say(pick('prep')); await root.UI.countdown(root.FAST ? 0 : 60, me); await me.say(pick('go')); }
  async function q(t) { me.prompt = [en(t)]; root.UI.clear(); await me.say(en(t)); }
  await s.say(pick('ex'), pick('ex1')); for (var k = 0; k < 3; k++) { await q(x.p1[k]); await ans(30); }
  await s.say(pick('ex2')); await q(x.p2[0]); await ans(45); await q(x.p2[1]); await ans(30);
  await s.say(pick('ex3')); await q(x.p3); await prep(); await ans(120);
  await s.say(pick('ex4')); await q(x.p4); await prep(); await ans(120);
  var st = X.stats(all), adv = []; st.of = 405;
  if (st.sec < 200) adv.push('tshort'); if (st.words > 20 && st.wpm < 80) adv.push('tslow'); if (st.wpm > 175) adv.push('tfast'); if (st.link.length < 4) adv.push('tlink'); if (st.words > 60 && st.uniq < 45) adv.push('trep'); if (!adv.length) adv = ['tgood']; adv = adv.slice(0, 3);
  mark(); root.S.ex.push({ d: C.day(), i: i, sec: st.sec, wpm: st.wpm, uniq: st.uniq, link: st.link.length }); root.S.ex = root.S.ex.slice(-30); C.save();
  root.UI.examEnd(st, adv.map(function (a) { return L.P[a][0]; }), x); await s.say(pick('exend')); for (k = 0; k < adv.length; k++) await s.say(pick(adv[k]));
  await s.say(pick('exmodel')); for (k = 0; k < x.m.length; k++) await s.say(en(x.m[k]));
}
// ---------------------------------------------------------------- AI bilan erkin suhbat
async function talk(s, i) {
  var t = Co.TK[i], log = [], lv = root.S.level, fails = 0;
  var sys = 'You are a warm but demanding English speaking teacher for an Uzbek learner at CEFR level ' + lv + '. Scenario: ' + t[1] + '. Everything is spoken aloud, so write plain sentences with no symbols. Listen to the recording itself. Return ONLY JSON: {"heard": exact English (or Uzbek) words the student said, "reply": your next turn in English, 1-2 short sentences at level ' + lv + ', reacting to what was said and ending with one question, "code": the single most important mistake, one of ' + JSON.stringify(Object.keys(L.ERR)) + ' or "none", "better": the student\'s own sentence corrected ("" if code is "none"), "uz": one short sentence in natural Uzbek (Latin script) explaining that mistake, "" if none}. Use "uz" as code when the student spoke Uzbek. Do not invent mistakes.';
  await s.say(pick('tk')); var r = null;
  for (var k = 0; k < 14; k++) {
    var h = null;
    if (k) { h = await s.hear('', { max: 40, quiet: 2000, nothing: 12000, aac: true }); if (h.skip) break; if (!h.file || !(h.speech > 0.3)) { await s.say(pick('none')); if (++fails > 2) break; k--; continue; } root.UI.state('think'); }
    try {
      r = await C.AI.json({ sys: sys, max: 4096, limit: 60000, first: 30000, msgs: log.concat([{ role: 'user', text: k ? 'Here is my answer.' : 'Start the conversation: greet me and ask the first question. heard, better and uz are empty, code is "none".', files: h ? [{ name: h.file, mime: 'audio/aac' }] : [] }]) }, function (v) { return v && typeof v.reply === 'string' && v.reply ? null : '"reply" is missing'; });
    } catch (e) { if (s.dead) throw 'dead'; if (e && e.kind === 'key') throw e; root.UI.note(e && e.msg || ''); await s.say(pick(e && e.kind === 'net' ? 'tkerr' : 'tkbad')); if (++fails > 1) throw e; k--; continue; }
    if (s.dead) throw 'dead'; fails = 0; await s.gate();
    if (h) log.push({ role: 'user', text: String(r.heard || '') }); else log.push({ role: 'user', text: 'Start.' }); log.push({ role: 'ai', text: JSON.stringify({ reply: r.reply }) }); log = log.slice(-12);
    root.UI.talk(r); if (h && r.code !== 'none' && L.ERR[r.code] && r.better) await s.say(L.ERR[r.code], pick('tkbetter'), en(r.better, 0.9));
    s.prompt = [en(r.reply)]; await s.say(en(r.reply)); s.step();
  }
  mark(); root.UI.end({ p: 1 }, 'talk'); await s.say(pick('tkend'));
}

function run(title, total, f) {
  kill(); var s = ses = new Ses(title, total); root.UI.open(title);
  return f(s).then(function () { if (ses === s) { ses = null; root.UI.done(); } }, function (e) { if (e === 'dead') return; if (ses === s) ses = null; kill(); root.UI.fail(e); });
}
function kill() { if (ses) { ses.dead = true; var w = ses.wake; ses.wake = null; if (w) w(); ses = null; } cutSay('dead'); cutHear('dead'); if (N) N.stopSay(); }
var Flow = {
  lesson: function (lv, i) { var l = Co.LV[lv][1][i]; return run(l[0], l[2].length * 2 + l[3].length, function (s) { return lesson(s, lv, i); }); },
  review: function () { var d = due().slice(0, 12); return run('Takrorlash', d.length, function (s) { return review(s, d); }); },
  pron: function (i) { var p = Co.PR[i]; return run(p[0].replace(/[{}]/g, ''), p[2].length + p[3].length, function (s) { return pron(s, i); }); },
  exam: function (i) { return run(Co.EX[i].t, 7, function (s) { return exam(s, i); }); },
  talk: function (i) { return run(Co.TK[i][0], 14, function (s) { return talk(s, i); }); },
  one: function (t) { kill(); rawSay({ t: t }); },
  kill: kill, due: due, active: function () { return ses; },
  pause: function (b) { if (!ses || ses.paused === b) return; ses.paused = b; if (b) { cutSay('pause'); cutHear('pause'); } else { var w = ses.wake; ses.wake = null; if (w) w(); } },
  cmd: function (c) { if (!ses) return; if (ses.paused) { root.UI.resume(); } if (hearW) cutHear(c); else if (wait) { if (c === 'next') cutSay('skipall'); else if (c === 'repeat') { cutSay('pause'); } } },
  tap: function () { if (hearW) { if (N) N.listenStop(); } else if (wait) cutSay('end'); },
  onSayEnd: onSayEnd, onHeard: onHeard, hash: hash
};
root.Flow = Flow;
// render va tekshiruv uchun: ilovadagi barcha ovozli matnlar
Flow.all = function () {
  var uz = {}, e = {}, w = {}; function U(t) { uz[t] = 1; } function E(t) { e[t] = 1; }
  for (var k in L.P) L.P[k].forEach(U); for (k in L.TIP) U(L.TIP[k]); for (k in L.ERR) U(L.ERR[k]);
  for (k in Co.LV) Co.LV[k][1].forEach(function (l) { U(l[1]); l[2].forEach(function (f) { E(f[0]); U(f[1]); U(f[2]); X.raw(f[0]).forEach(function (x) { w[x] = 1; }); }); l[3].forEach(function (q) { E(q[0]); U(q[1]); E(q[2]); }); });
  Co.PR.forEach(function (p) { U(p[1]); p[2].forEach(function (x) { w[x[0]] = 1; if (x[1]) w[x[1]] = 1; U(x[2]); }); p[3].forEach(function (x) { E(x); X.raw(x).forEach(function (y) { w[y] = 1; }); }); });
  Co.EX.forEach(function (x) { x.p1.concat(x.p2, [x.p3, x.p4], x.m).forEach(E); });
  return { uz: Object.keys(uz), en: Object.keys(e), w: Object.keys(w) };
};
if (typeof module !== 'undefined') module.exports = Flow;
})(typeof window !== 'undefined' ? window : globalThis);
