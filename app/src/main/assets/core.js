// ORION USTOZ yadrosi: xotira, internet so'rovi, AI miya, ovoz navbati
(function (root) {
'use strict';
var N = root.Native = root.Android || null;

// ================================================================ xotira
var DEF = { key: '', name: '', strict: 3, goal: 'C1', jay: true, wk: {}, bank: {}, seen: {}, v: 3, dn: {}, ci: 0, live: null, voice: 'm1', exam: '2027-01-15', times: ['19:00'], start: '', level: '', place: null,
  lessons: [], les: null, hw: [], words: {}, errs: [], sc: { L: [], R: [], W: [], S: [] }, streak: 0, lastDay: '', chat: [], setup: false, minutes: 0 };
var S = root.S = null;
function load() {
  var t = ''; try { t = (N && N.dataLoad ? N.dataLoad('ustoz.json') : '') || localStorage.getItem('ustoz') || ''; } catch (e) {}
  var o = {}; try { o = JSON.parse(t || '{}'); } catch (e) {}
  if (o.setup && !(o.v >= 3)) { o.v = 3; o.strict = 3; o.goal = o.goal || 'C1'; o.jay = true; o.level = ''; o.les = null; o.seen = {}; }
  S = root.S = Object.assign(JSON.parse(JSON.stringify(DEF)), o); return S;
}
var saveT = 0;
function saveNow() { clearTimeout(saveT); saveT = 0; var j = JSON.stringify(S);
  if (N && N.dataSave) N.dataSave('ustoz.json', j); else { try { localStorage.setItem('ustoz', j); } catch (e) {} } }
function save() { if (!saveT) saveT = setTimeout(saveNow, 400); }

function pad(n) { return (n < 10 ? '0' : '') + n; }
function day(d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function dayDiff(a, b) { var x = a.split('-'), y = b.split('-'); return Math.round((Date.UTC(y[0], y[1] - 1, y[2]) - Date.UTC(x[0], x[1] - 1, x[2])) / 864e5); }
function addDays(a, n) { var x = a.split('-'); return day(new Date(+x[0], x[1] - 1, +x[2] + n, 12)); }

// ================================================================ internet
var Net = { n: 0, w: {}, call: function (method, url, headers, body, ms) {
  var id = 'h' + (++this.n), me = this, b = typeof body === 'string' ? body : JSON.stringify(body);
  return new Promise(function (ok) {
    me.w[id] = ok;
    setTimeout(function () { if (me.w[id]) { delete me.w[id]; ok({ code: 0, text: 'timeout' }); } }, ms || 90000);
    if (N && N.http) N.http(id, method, url, JSON.stringify(headers || {}), b || '');
    else fetch(url, { method: method, headers: headers, body: b || undefined }).then(function (r) { return r.text().then(function (t) { me.done(id, r.status, t); }); }).catch(function (e) { me.done(id, 0, String(e)); });
  });
}, stream: function (url, headers, body, onData, first) {   // javob bo'laklab keladi: birinchi gap darhol ko'rinadi
  var id = 's' + (++this.n), me = this, b = JSON.stringify(body);
  return new Promise(function (ok) {
    var t = setTimeout(stop, first); function stop() { if (me.w[id]) { delete me.w[id]; delete me.sd[id]; if (N && N.httpStop) N.httpStop(id); ok({ code: 0, text: 'timeout' }); } }
    me.w[id] = function (r) { clearTimeout(t); delete me.sd[id]; ok(r); }; me.sd[id] = function (d) { clearTimeout(t); t = setTimeout(stop, 20000); onData(d); };
    if (N && N.httpStream) N.httpStream(id, url, JSON.stringify(headers), b);
    else fetch(url, { method: 'POST', headers: headers, body: b }).then(async function (r) { if (!r.ok) return me.done(id, r.status, await r.text()); var rd = r.body.getReader(), dc = new TextDecoder(), buf = ''; for (;;) { var x = await rd.read(); if (x.done) break; buf += dc.decode(x.value, { stream: true }); var k; while ((k = buf.indexOf('\n')) >= 0) { var l = buf.slice(0, k).trim(); buf = buf.slice(k + 1); if (l.indexOf('data:') === 0) me.data(id, l.slice(5)); } } me.done(id, 200, ''); }).catch(function (e) { me.done(id, 0, String(e)); });
  });
}, sd: {}, data: function (id, d) { var f = this.sd[id]; if (f) f(d); }, done: function (id, code, text) { var f = this.w[id]; if (f) { delete this.w[id]; f({ code: code, text: text }); } } };

// ================================================================ AI miya (o'quvchining bepul kaliti bilan)
var AI = {
  base: 'https://generativelanguage.googleapis.com/v1beta/', models: null, tl: 0, log: [],
  think: function (m, deep) { if (this.tl > 2) return null; return /gemini-([3-9]|\d\d)|latest/.test(m) ? { thinkingLevel: deep || this.tl ? 'low' : 'minimal' } : { thinkingBudget: 0 }; },
  reset: function () { this.models = null; this.tl = 0; S.models = null; S.bad = {}; },
  call: function (m, path, body) { return Net.call(m, this.base + path, { 'x-goog-api-key': S.key, 'content-type': 'application/json' }, body || '', 120000); },
  pick: async function () {
    if (this.models) return this.models;
    if (S.models && S.models.l && Date.now() - S.models.at < 5 * 864e5) return this.models = S.models.l;      // ro'yxat eslab qolinadi
    var r = await this.call('GET', 'models?pageSize=200&fields=models(name,supportedGenerationMethods)');
    if (r.code === 400 && !/API.?key/i.test(r.text)) r = await this.call('GET', 'models?pageSize=200');
    if (r.code !== 200) { if (r.code === 0 || /API_KEY|API key/i.test(r.text) || r.code === 401) throw fail(r); this.models = ['gemini-flash-latest', 'gemini-flash-lite-latest']; return this.models; }
    var l = []; try { l = JSON.parse(r.text).models || []; } catch (e) {}
    var names = l.filter(function (m) { return (m.supportedGenerationMethods || []).indexOf('generateContent') >= 0 && /gemini/.test(m.name) && /flash/.test(m.name) &&
      !/(image|tts|audio|live|embed|vision|exp|preview|thinking|robotics|computer|native|8b|omni|banana)/.test(m.name); }).map(function (m) { return m.name.replace(/^models\//, ''); });
    function sc(n) { var v = parseFloat((n.match(/gemini-(\d+(?:\.\d+)?)/) || [0, 0])[1]) || 0; return (/latest/.test(n) ? 35 : v * 10) - (/lite/.test(n) ? 25 : 0) - (/-\d{3}$/.test(n) ? 1 : 0); }
    names.sort(function (a, b) { return sc(b) - sc(a); });
    this.models = names.slice(0, 8); if (!this.models.length) this.models = ['gemini-flash-latest'];
    S.models = { at: Date.now(), l: this.models }; save(); return this.models;
  },
  // o: { sys, msgs:[{role, text, files:[{name, mime}]}], json, temp, deep }
  ask: async function (o) {
    if (!S.key) throw { kind: 'key', msg: "AI kalit kiritilmagan. Sozlamalarni oching." };
    var T0 = Date.now(), lim = o.limit || 75000, last = null, net = 0, me = this, all = (await this.pick()).slice(); S.bad = S.bad || {};
    if (o.lite) all.sort(function (a, b) { return /lite/.test(b) - /lite/.test(a); });
    function left() { return lim - (Date.now() - T0); }
    function rest(m, sec) { S.bad[m] = Date.now() + sec * 1000; save(); }        // band yoki chegarasi tugagan modelga qayta-qayta urilmaymiz
    var body = { systemInstruction: { parts: [{ text: o.sys }] },
      contents: o.msgs.map(function (m) { var p = (m.files || []).map(function (f) { return { inlineData: { mimeType: f.mime, data: '@@FILE:' + f.name + '@@' } }; }); if (m.text) p.push({ text: m.text }); return { role: m.role === 'ai' ? 'model' : 'user', parts: p }; }),
      generationConfig: { maxOutputTokens: o.max || 8192, temperature: o.temp == null ? 0.6 : o.temp },
      safetySettings: ['HARASSMENT', 'HATE_SPEECH', 'DANGEROUS_CONTENT'].map(function (c) { return { category: 'HARM_CATEGORY_' + c, threshold: 'BLOCK_ONLY_HIGH' }; }) };
    if (o.json) body.generationConfig.responseMimeType = 'application/json';
    var ms = all.filter(function (m) { return !(S.bad[m] > Date.now()); });
    if (!ms.length) { all.sort(function (a, b) { return S.bad[a] - S.bad[b]; }); var w = S.bad[all[0]] - Date.now(); if (w > 20000) throw { kind: 'limit', msg: "AI kalitning bepul chegarasi tugadi. Taxminan " + (w > 120000 ? Math.ceil(w / 60000) + ' daqiqadan' : Math.ceil(w / 1000) + ' soniyadan') + " keyin qayta urin. Ungacha ilova ichidagi mashqlarni ishla." }; await new Promise(function (f) { setTimeout(f, Math.max(0, w) + 500); }); ms = all.slice(0, 2); }
    for (var i = 0; i < ms.length && left() > 4000; i++) {
      var m = ms[i], th = this.think(m, o.deep), acc = '', t1 = Date.now(); if (th) body.generationConfig.thinkingConfig = th; else delete body.generationConfig.thinkingConfig;
      var r = await Net.stream(this.base + 'models/' + m + ':streamGenerateContent?alt=sse', { 'x-goog-api-key': S.key, 'content-type': 'application/json' }, body, function (d) { try { var c = (JSON.parse(d).candidates || [])[0] || {}, x = ((c.content || {}).parts || []).filter(function (p) { return !p.thought; }).map(function (p) { return p.text || ''; }).join(''); if (x) { acc += x; if (o.onText) o.onText(acc); } } catch (e) {} }, Math.min(left(), o.first || 30000));
      var msg = String(r.text || ''); this.log.push({ m: m, c: r.code, s: Math.round((Date.now() - t1) / 100) / 10, t: acc ? 'ok' : msg.replace(/\s+/g, ' ').slice(0, 160) }); this.log = this.log.slice(-12);
      if (acc && (r.code === 200 || (!o.json && acc.length > 60))) return acc.trim();
      last = r.code === 200 ? { code: 200, text: 'empty' } : r;
      if (r.code === 400 && /thinking/i.test(msg) && this.tl < 3) { this.tl = this.tl ? 3 : 1; i--; continue; }
      if (r.code === 401 || r.code === 403 || (r.code === 400 && /API.?key|location/i.test(msg))) break;
      if (r.code === 429) { var dl = msg.match(/retryDelay"?:\s*"?(\d+)/); rest(m, /PerDay/i.test(msg) ? 3600 : dl ? +dl[1] + 1 : 30); }
      else if (r.code === 404) rest(m, 86400); else if (r.code >= 500) rest(m, 45);
      else if (r.code === 0) { if (/timeout/i.test(msg)) rest(m, 90); else if (net++ < 2) { await new Promise(function (f) { setTimeout(f, 1200); }); i--; } else break; }
    }
    throw fail(last);
  },
  json: async function (o, check) {
    var why = '';
    var T1 = Date.now(); for (var k = 0; k < 2; k++) {
      var p = Object.assign({}, o, { json: true, limit: Math.max(15000, (o.limit || 75000) - (Date.now() - T1)) }); if (why) { p.msgs = o.msgs.slice(0, -1).concat([Object.assign({}, o.msgs[o.msgs.length - 1], { text: o.msgs[o.msgs.length - 1].text + '\n\nYour previous attempt was rejected: ' + why + '. Fix exactly this.' })]); }
      var t = await this.ask(p), v = null;
      try { v = JSON.parse(t.replace(/^```(?:json)?|```$/g, '').trim()); } catch (e) { why = 'it was not valid JSON'; continue; }
      if (Array.isArray(v) && v.length === 1) v = v[0];
      var bad = null; try { bad = check ? check(v) : null; } catch (e) { bad = 'the structure does not match the schema'; }
      if (!bad) return v; why = bad;
    }
    throw { kind: 'bad', msg: "Topshiriq sifatsiz chiqdi (" + why + "). Yana bir marta bosing." };
  }
};
function fail(r) {
  r = r || { code: 0, text: '' }; var t = String(r.text || '');
  if (r.code === 0) return { kind: 'net', msg: /UnknownHost|Unable to resolve|Failed to fetch/i.test(t) ? "Internet yo'q. Mobil internet yoki Wi-Fi yoqilganini tekshiring." : "Google AI serveri o'z vaqtida javob bermadi. Qayta bos. Takrorlansa, Sozlamalarda AI ni to'liq tekshir." };
  if (/location is not supported/i.test(t)) return { kind: 'key', msg: "Google AI bu tarmoqdan ishlamayapti. VPN yoqilgan bo'lsa, o'chiring." };
  if (r.code === 429) return { kind: 'limit', msg: "AI kalitning bepul chegarasi tugadi. Bir ozdan keyin yoki ertaga qayta urining." };
  if (r.code === 401 || r.code === 403 || /API.?key/i.test(t)) return { kind: 'key', msg: "AI kalit ishlamadi. Sozlamalarda kalitni tekshiring." };
  if (r.code >= 500) return { kind: 'srv', msg: "AI xizmati hozir band. Bir daqiqadan keyin qayta bosing." };
  return { kind: 'x', msg: "AI javob bermadi (kod " + r.code + "). Qayta bosing." };
}

// ================================================================ matn: [en]...[/en] inglizcha bo'laklar
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function rich(t) {
  return esc(t).replace(/\[en\]([\s\S]*?)\[\/en\]/gi, '<b class="en">$1</b>').replace(/\[\/?en\]/gi, '').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/^\s*[-*•]\s+/gm, '• ').replace(/^#+\s*/gm, '').replace(/\n{3,}/g, '\n\n').replace(/\n/g, '<br>');
}
function segments(t) {
  var out = [], re = /\[en\]([\s\S]*?)\[\/en\]/gi, i = 0, m;
  function add(l, x) { x = x.replace(/\[\/?en\]/gi, '').replace(/\/[^\s\/][^\/\n]{0,40}\//g, ' ').trim(); if (/[A-Za-z0-9]/.test(x)) out.push({ l: l, t: x }); }
  while ((m = re.exec(t))) { add('uz', t.slice(i, m.index)); add('en', m[1]); i = m.index + m[0].length; }
  add('uz', t.slice(i)); return out;
}
var MAN = { qattiq: ['emotional', 'irritated'], jahl: ['emotional', 'angry'], tushuntir: ['assistant', 'calm'], maqta: ['assistant', 'warm'], shubha: ['emotional', 'sceptical'], hazil: ['emotional', 'joking'] };
// oldindan yozilgan ovozlar: matn bo'yicha topiladi
function pron(t) {          // o'zbek ovozi inglizcha atamalarni qanday aytishi
  var D = { CEFR: 'si i ef ar', Reading: 'riding', Listening: 'lisning', Speaking: 'spiking', Writing: 'rayting', Multilevel: 'multilevel', Task: 'task', Part: 'part' }, L = { A: 'ey', B: 'bi', C: 'si' };
  return t.replace(/my\.gov\.uz/g, 'may gov uz').replace(/\b([ABC])([12])\b/g, function (_, a, b) { return L[a] + ' ' + (b === '1' ? 'bir' : 'ikki'); }).replace(/(\d)\.(\d)/g, '$1 nuqta $2').replace(/\b(CEFR|Reading|Listening|Speaking|Writing|Multilevel|Task|Part)\b/g, function (w) { return D[w]; }).replace(/_{2,}/g, ' ');
}
function hash(s) { var a = 0xdeadbeef, b = 0x41c6ce57; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); return (a >>> 0).toString(36); }
function rec(t) { var h = hash(t); return root.Aud && root.Aud[h] ? h : null; }

// ================================================================ ovoz navbati: o'zbekcha Gapiring, inglizcha telefon ovozi
var Voice = { q: [], tok: 0, on: false, cb: null, en: 1, mute: false,
  parts: function (a, mood, gap, cb) { this.stop(); var me = this, it = []; a.forEach(function (t) { var m = me.items(t, mood); if (gap && m.length) m[m.length - 1].gap = gap; it = it.concat(m); }); this.run(it, cb); },
  say: function (text, mood, cb) {
    this.stop(); this.run(this.items(text, mood), cb);
  },
  items: function (text, mood) { var items = [], one = text.match(/^\[en\]([^\[]*)\[\/en\]$/), h = rec(one ? one[1] : text); if (h) return [{ l: 'as', f: h }];
    segments(text).forEach(function (s) {
      if (s.l === 'en') items.push({ l: 'en', t: s.t.replace(/[*_]/g, '').replace(/_{2,}/g, ' blank ') });
      else root.Speech.chunks(root.Speech.prepare(pron(s.t), '')).forEach(function (c) { items.push({ l: 'uz', t: c, m: MAN[mood] || MAN.tushuntir }); });
    });
    return items;
  },
  en1: function (text, cb, rate) { this.stop(); var h = rec(text); this.run([h ? { l: 'as', f: h, r: rate } : { l: 'en', t: text, r: rate }], cb); },
  script: function (lines, cb, onLine) {      // listening: [{s:'A', t:'...'}]
    this.stop(); if (typeof lines === 'string') return this.run([{ l: 'as', f: lines }], cb); var who = {}, n = 0;
    this.run(lines.map(function (x) { if (!(x.s in who)) who[x.s] = n++; return { l: 'en', t: x.t, v: who[x.s], gap: x.gap == null ? 350 : x.gap }; }), cb, onLine);
  },
  run: function (items, cb, onLine) { this.q = items; this.cb = cb || null; this.onLine = onLine; this.on = items.length > 0 && !this.mute; if (!this.on) { this.q = []; this.end(); return; } this.state(true); this.next(); },
  // javob kelayotganda gapma-gap aytib boradi
  open: function () { this.stop(); this.live = true; this.at = 0; this.idle = true; this.cb = null; },
  feed: function (t, fin) {
    if (!this.live) return; var x = t; if (!fin) { x = x.replace(/\[[^\]]*$/, ''); var k = -1, re = /[.!?](?=[\s\[]|$)|\n/g, m; while ((m = re.exec(x))) k = m.index + 1; x = x.slice(0, Math.max(k, 0)); var o = x.lastIndexOf('[en]'), c = x.lastIndexOf('[/en]'); if (o > c) x = t.slice(o).indexOf('[/en]') > 0 ? t.slice(0, o + t.slice(o).indexOf('[/en]') + 5) : x.slice(0, o); }
    if (x.length > this.at) { var me = this, p = x.slice(this.at); this.at = x.length; if (!this.mood) this.mood = this.moodOf ? this.moodOf(t) : 'tushuntir'; this.items(p, this.mood).forEach(function (i) { me.q.push(i); }); if (this.idle && this.q.length && !this.mute) { this.idle = false; this.on = true; this.state(true); this.next(); } }
  },
  close: function (cb) { if (!this.live) return; this.live = false; this.mood = null; this.cb = cb || null; if (this.idle) this.end(); },
  next: function () {
    var me = this, t = ++this.tok, it = this.q.shift(); if (!it) { if (this.live) { this.idle = true; this.state(false); return; } this.end(); return; }
    if (this.onLine) this.onLine(it);
    if (it.l === 'as') { if (N && N.playAsset) N.playAsset(t, it.f, it.r || 1); else setTimeout(function () { me.done(t); }, 30); }
    else if (it.l === 'uz' && N && N.sayUz && N.uzState() !== 'ready') { if (S.live === false || (S.live == null && N.weak && N.weak()) || N.uzState() === 'error') setTimeout(function () { me.done(t); }, 10); else { N.prepUz(); var w = 0; (function again() { if (t !== me.tok || !me.on) return; if (N.uzState() === 'ready') N.sayUz(t, it.t, S.voice, it.m[0], it.m[1]); else if (++w > 60 || N.uzState() === 'error') me.done(t); else setTimeout(again, 300); })(); } }
    else if (it.l === 'uz') { if (N && N.sayUz && N.uzState() === 'ready') N.sayUz(t, it.t, S.voice, it.m[0], it.m[1]); else if (N && N.sayUz) setTimeout(function () { me.done(t); }, 10); else setTimeout(function () { me.done(t); }, 30); }
    else if (N && N.sayEn) N.sayEn(t, it.t, it.r || this.en, it.v == null ? 0 : it.v); else setTimeout(function () { me.done(t); }, 30);
    this.gap = it.gap || 0;
  },
  done: function (t) { if (t !== this.tok || !this.on) return; var me = this; if (this.gap) setTimeout(function () { if (t === me.tok && me.on) me.next(); }, this.gap); else this.next(); },
  end: function () { var f = this.cb; this.on = false; this.cb = null; this.onLine = null; this.state(false); if (f) f(); },
  stop: function () { this.tok++; this.live = false; this.mood = null; this.q = []; this.on = false; this.cb = null; this.onLine = null; if (N && N.stopSay) N.stopSay(); this.state(false); },
  state: function (b) { document.body.classList.toggle('talking', b); }
};

// ================================================================ mikrofon va kamera
var Rec = { cb: null, lvl: null,
  start: function (auto, max, cb, lvl) { Voice.stop(); this.cb = cb; this.lvl = lvl; if (N && N.recStart) N.recStart(!!auto, max); else root.Ustoz.onRecStart(); },
  stop: function () { if (N && N.recStop) N.recStop(); else root.Ustoz.onRec('rec_1.aac', 5, true); },
  cancel: function () { this.cb = null; if (N && N.recCancel) N.recCancel(); } };
var Cam = { cb: null, take: function (camera, cb) { this.cb = cb; if (N && N.photo) N.photo(!!camera); else { this.cb = null; cb('photo_test.jpg', 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=='); } } };

root.Core = { hash: hash, load: load, save: save, saveNow: saveNow, day: day, dayDiff: dayDiff, addDays: addDays, pad: pad, Net: Net, AI: AI, Voice: Voice, Rec: Rec, Cam: Cam, esc: esc, rich: rich, segments: segments };
})(window);
