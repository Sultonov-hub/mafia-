// ORION USTOZ yadrosi: xotira, internet so'rovi, AI miya, ovoz navbati
(function (root) {
'use strict';
var N = root.Native = root.Android || null;

// ================================================================ xotira
var DEF = { v: 1, key: '', name: '', strict: 2, voice: 'm1', exam: '2027-01-15', times: ['19:00'], start: '', level: '', place: null,
  lessons: [], les: null, hw: [], words: {}, errs: [], sc: { L: [], R: [], W: [], S: [] }, streak: 0, lastDay: '', chat: [], setup: false, minutes: 0 };
var S = root.S = null;
function load() {
  var t = ''; try { t = (N && N.dataLoad ? N.dataLoad('ustoz.json') : '') || localStorage.getItem('ustoz') || ''; } catch (e) {}
  var o = {}; try { o = JSON.parse(t || '{}'); } catch (e) {}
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
}, done: function (id, code, text) { var f = this.w[id]; if (f) { delete this.w[id]; f({ code: code, text: text }); } } };

// ================================================================ AI miya (o'quvchining bepul kaliti bilan)
var AI = {
  base: 'https://generativelanguage.googleapis.com/v1beta/', models: null, noThink: false,
  reset: function () { this.models = null; this.noThink = false; },
  call: function (m, path, body) { return Net.call(m, this.base + path, { 'x-goog-api-key': S.key, 'content-type': 'application/json' }, body || '', 120000); },
  pick: async function () {
    if (this.models) return this.models;
    var r = await this.call('GET', 'models?pageSize=200');
    if (r.code !== 200) { if (r.code === 0 || /API_KEY|API key/i.test(r.text) || r.code === 401) throw fail(r); this.models = ['gemini-flash-latest', 'gemini-flash-lite-latest']; return this.models; }
    var l = []; try { l = JSON.parse(r.text).models || []; } catch (e) {}
    var names = l.filter(function (m) { return (m.supportedGenerationMethods || []).indexOf('generateContent') >= 0 && /gemini/.test(m.name) && /flash/.test(m.name) &&
      !/(image|tts|audio|live|embed|vision|exp|preview|thinking|robotics|computer|native|8b|omni|banana)/.test(m.name); }).map(function (m) { return m.name.replace(/^models\//, ''); });
    function sc(n) { var v = parseFloat((n.match(/gemini-(\d+(?:\.\d+)?)/) || [0, 0])[1]) || 0; return (/latest/.test(n) ? 35 : v * 10) - (/lite/.test(n) ? 25 : 0) - (/-\d{3}$/.test(n) ? 1 : 0); }
    names.sort(function (a, b) { return sc(b) - sc(a); });
    this.models = names.slice(0, 6); if (!this.models.length) this.models = ['gemini-flash-latest'];
    return this.models;
  },
  // o: { sys, msgs:[{role, text, files:[{name, mime}]}], json, temp, deep }
  ask: async function (o) {
    if (!S.key) throw { kind: 'key', msg: "AI kalit kiritilmagan. Sozlamalarni oching." };
    var ms = await this.pick(), last = null, waited = false;
    var body = { systemInstruction: { parts: [{ text: o.sys }] },
      contents: o.msgs.map(function (m) { var p = (m.files || []).map(function (f) { return { inlineData: { mimeType: f.mime, data: '@@FILE:' + f.name + '@@' } }; }); if (m.text) p.push({ text: m.text }); return { role: m.role === 'ai' ? 'model' : 'user', parts: p }; }),
      generationConfig: { maxOutputTokens: o.max || 8192, temperature: o.temp == null ? 0.6 : o.temp },
      safetySettings: ['HARASSMENT', 'HATE_SPEECH', 'DANGEROUS_CONTENT'].map(function (c) { return { category: 'HARM_CATEGORY_' + c, threshold: 'BLOCK_ONLY_HIGH' }; }) };
    if (o.json) body.generationConfig.responseMimeType = 'application/json';
    for (var i = 0; i < ms.length; i++) {
      if (this.noThink) delete body.generationConfig.thinkingConfig;
      else body.generationConfig.thinkingConfig = /gemini-([3-9]|\d\d)|latest/.test(ms[i]) ? { thinkingLevel: o.deep ? 'medium' : 'low' } : { thinkingBudget: o.deep ? 2048 : 0 };
      var r = await this.call('POST', 'models/' + ms[i] + ':generateContent', body), msg = String(r.text || '');
      if (r.code === 200) {
        try { var j = JSON.parse(msg), c = (j.candidates || [])[0] || {}; var t = ((c.content || {}).parts || []).filter(function (p) { return !p.thought; }).map(function (p) { return p.text || ''; }).join('').trim(); if (t) return t; last = { code: 200, text: 'empty ' + (c.finishReason || '') }; } catch (e) { last = { code: 200, text: 'parse' }; }
        continue;
      }
      last = r;
      if (r.code === 400 && /thinking/i.test(msg) && !this.noThink) { this.noThink = true; i--; continue; }
      if (r.code === 0 || r.code === 401 || r.code === 403 || (r.code === 400 && /API.?key/i.test(msg))) break;
      if (r.code === 429 && i === ms.length - 1 && !waited) {          // daqiqalik chegara: biroz kutib, yana bir urinish
        var d = msg.match(/retryDelay"?:\s*"?(\d+)/), sec = d ? +d[1] : 30;
        if (sec <= 60) { waited = true; await new Promise(function (f) { setTimeout(f, (sec + 1) * 1000); }); i = -1; continue; }
      }
    }
    throw fail(last);
  },
  json: async function (o, check) {
    var why = '';
    for (var k = 0; k < 3; k++) {
      var p = Object.assign({}, o, { json: true }); if (why) { p.msgs = o.msgs.slice(0, -1).concat([Object.assign({}, o.msgs[o.msgs.length - 1], { text: o.msgs[o.msgs.length - 1].text + '\n\nYour previous attempt was rejected: ' + why + '. Fix exactly this.' })]); }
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
  if (r.code === 0) return { kind: 'net', msg: "Internet yo'q yoki juda sekin. Ulanishni tekshirib, qayta bosing." };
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
var MAN = { qattiq: ['emotional', 'irritated'], jahl: ['emotional', 'angry'], tushuntir: ['assistant', 'calm'], maqta: ['assistant', 'warm'], shubha: ['emotional', 'sceptical'] };

// ================================================================ ovoz navbati: o'zbekcha Gapiring, inglizcha telefon ovozi
var Voice = { q: [], tok: 0, on: false, cb: null, en: 1, mute: false,
  say: function (text, mood, cb) {
    var me = this; this.stop(); var items = [];
    segments(text).forEach(function (s) {
      if (s.l === 'en') items.push({ l: 'en', t: s.t.replace(/[*_]/g, '').replace(/_{2,}/g, ' blank ') });
      else root.Speech.chunks(root.Speech.prepare(s.t.replace(/\bCEFR\b/g, 'si i ef ar').replace(/_{2,}/g, ' '), '')).forEach(function (c) { items.push({ l: 'uz', t: c, m: MAN[mood] || MAN.tushuntir }); });
    });
    this.run(items, cb);
  },
  en1: function (text, cb, rate) { this.stop(); this.run([{ l: 'en', t: text, r: rate }], cb); },
  script: function (lines, cb, onLine) {      // listening: [{s:'A', t:'...'}]
    this.stop(); var who = {}, n = 0;
    this.run(lines.map(function (x) { if (!(x.s in who)) who[x.s] = n++; return { l: 'en', t: x.t, v: who[x.s], gap: x.gap == null ? 350 : x.gap }; }), cb, onLine);
  },
  run: function (items, cb, onLine) { this.q = items; this.cb = cb || null; this.onLine = onLine; this.on = items.length > 0 && !this.mute; if (!this.on) { this.q = []; this.end(); return; } this.state(true); this.next(); },
  next: function () {
    var me = this, t = ++this.tok, it = this.q.shift(); if (!it) { this.end(); return; }
    if (this.onLine) this.onLine(it);
    if (it.l === 'uz') { if (N && N.sayUz && N.uzState() === 'ready') N.sayUz(t, it.t, S.voice, it.m[0], it.m[1]); else if (N && N.sayUz) setTimeout(function () { me.done(t); }, 10); else setTimeout(function () { me.done(t); }, 30); }
    else if (N && N.sayEn) N.sayEn(t, it.t, it.r || this.en, it.v == null ? 0 : it.v); else setTimeout(function () { me.done(t); }, 30);
    this.gap = it.gap || 0;
  },
  done: function (t) { if (t !== this.tok || !this.on) return; var me = this; if (this.gap) setTimeout(function () { if (t === me.tok && me.on) me.next(); }, this.gap); else this.next(); },
  end: function () { var f = this.cb; this.on = false; this.cb = null; this.onLine = null; this.state(false); if (f) f(); },
  stop: function () { this.tok++; this.q = []; this.on = false; this.cb = null; this.onLine = null; if (N && N.stopSay) N.stopSay(); this.state(false); },
  state: function (b) { document.body.classList.toggle('talking', b); }
};

// ================================================================ mikrofon va kamera
var Rec = { cb: null, lvl: null,
  start: function (auto, max, cb, lvl) { Voice.stop(); this.cb = cb; this.lvl = lvl; if (N && N.recStart) N.recStart(!!auto, max); else root.Ustoz.onRecStart(); },
  stop: function () { if (N && N.recStop) N.recStop(); else root.Ustoz.onRec('rec_test.wav', 5, true); },
  cancel: function () { this.cb = null; if (N && N.recCancel) N.recCancel(); } };
var Cam = { cb: null, take: function (camera, cb) { this.cb = cb; if (N && N.photo) N.photo(!!camera); else { this.cb = null; cb('photo_test.jpg', 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=='); } } };

root.Core = { load: load, save: save, saveNow: saveNow, day: day, dayDiff: dayDiff, addDays: addDays, pad: pad, Net: Net, AI: AI, Voice: Voice, Rec: Rec, Cam: Cam, esc: esc, rich: rich, segments: segments };
})(window);
