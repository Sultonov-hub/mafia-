// SPEAKING USTOZ yadrosi: xotira, internet, AI (faqat suhbat bo'limi uchun)
(function (root) {
'use strict';
var N = root.Native = root.Android || null;
var DEF = { v: 1, setup: false, level: 'A1', done: {}, pr: {}, srs: {}, days: {}, cap: 'after', slow: false, key: '', bad: {}, ex: [] };
var S = null;
function load() { var t = ''; try { t = N ? N.dataLoad('speaking.json') : localStorage.getItem('speaking') || ''; } catch (e) {} var o = {}; try { o = JSON.parse(t || '{}'); } catch (e) {} S = root.S = Object.assign(JSON.parse(JSON.stringify(DEF)), o); if (S.v < 2) { S.v = 2; S.models = null; S.bad = {}; } return S; }
function save() { var j = JSON.stringify(S); if (N) N.dataSave('speaking.json', j); else try { localStorage.setItem('speaking', j); } catch (e) {} }
function pad(n) { return (n < 10 ? '0' : '') + n; }
function day(d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function plus(n) { var d = new Date(); d.setHours(12); d.setDate(d.getDate() + n); return day(d); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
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
  think: function (m, deep) { if (this.tl > 2) return null; return !/gemini-[12]\./.test(m) ? { thinkingLevel: 'low' } : { thinkingBudget: 0 }; },
  reset: function () { this.models = null; this.tl = 0; S.models = null; S.bad = {}; },
  call: function (m, path, body) { return Net.call(m, this.base + path, { 'x-goog-api-key': S.key, 'content-type': 'application/json' }, body || '', 120000); },
  pick: async function () {
    if (this.models) return this.models;
    if (S.models && S.models.l && Date.now() - S.models.at < 5 * 864e5) return this.models = S.models.l;      // ro'yxat eslab qolinadi
    var r = await this.call('GET', 'models?pageSize=200&fields=models(name,supportedGenerationMethods)');
    if (r.code === 400 && !/API.?key/i.test(r.text)) r = await this.call('GET', 'models?pageSize=200');
    if (r.code !== 200) { if (r.code === 0 || /API_KEY|API key/i.test(r.text) || r.code === 401) throw fail(r); this.models = ['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite', 'gemini-flash-latest']; return this.models; }
    var l = []; try { l = JSON.parse(r.text).models || []; } catch (e) {}
    var names = l.filter(function (m) { return (m.supportedGenerationMethods || []).indexOf('generateContent') >= 0 && /gemini/.test(m.name) && /flash|hydrogen/.test(m.name) &&
      !/(image|tts|audio|live|embed|vision|exp|preview|thinking|robotics|computer|native|8b|omni|banana|transcribe|translate)/.test(m.name); }).map(function (m) { return m.name.replace(/^models\//, ''); });
    function sc(n) { var v = parseFloat((n.match(/gemini-(\d+(?:\.\d+)?)/) || [0, 0])[1]) || 0; return (/latest/.test(n) ? 35 : /hydrogen/.test(n) ? 37 : v * 10) - (/lite/.test(n) ? 25 : 0) - (/-\d{3}$/.test(n) ? 1 : 0); }
    names.sort(function (a, b) { return sc(b) - sc(a); });
    this.models = names.slice(0, 8); if (!this.models.length) this.models = ['gemini-3.8-flash', 'gemini-3.5-flash-lite'];
    S.models = { at: Date.now(), l: this.models }; save(); return this.models;
  },
  // o: { sys, msgs:[{role, text, files:[{name, mime}]}], json, temp, deep }
  ask: async function (o) {
    if (!S.key) throw { kind: 'key', msg: "Gemini kaliti kiritilmagan." };
    var T0 = Date.now(), lim = o.limit || 75000, last = null, net = 0, me = this, all = (await this.pick()).slice(); S.bad = S.bad || {};
    if (o.lite) all.sort(function (a, b) { return /lite/.test(b) - /lite/.test(a); });
    function left() { return lim - (Date.now() - T0); }
    function rest(m, sec) { S.bad[m] = Date.now() + sec * 1000; save(); }        // band yoki chegarasi tugagan modelga qayta-qayta urilmaymiz
    var body = { systemInstruction: { parts: [{ text: o.sys }] },
      contents: o.msgs.map(function (m) { var p = (m.files || []).map(function (f) { return { inlineData: { mimeType: f.mime, data: '@@FILE:' + f.name + '@@' } }; }); if (m.text) p.push({ text: m.text }); return { role: m.role === 'ai' ? 'model' : 'user', parts: p }; }),
      generationConfig: { maxOutputTokens: o.max || 8192 },
      safetySettings: ['HARASSMENT', 'HATE_SPEECH', 'DANGEROUS_CONTENT'].map(function (c) { return { category: 'HARM_CATEGORY_' + c, threshold: 'BLOCK_ONLY_HIGH' }; }) };
    if (o.json) body.generationConfig.responseMimeType = 'application/json';
    var ms = all.filter(function (m) { return !(S.bad[m] > Date.now()); });
    if (!ms.length) { all.sort(function (a, b) { return S.bad[a] - S.bad[b]; }); var w = S.bad[all[0]] - Date.now(); if (w > 20000) throw { kind: 'limit', msg: "Gemini kalitining bepul chegarasi tugadi. Taxminan " + (w > 120000 ? Math.ceil(w / 60000) + ' daqiqadan' : Math.ceil(w / 1000) + ' soniyadan') + " keyin qayta urining. Ungacha darslar internetsiz ishlayveradi." }; await new Promise(function (f) { setTimeout(f, Math.max(0, w) + 500); }); ms = all.slice(0, 2); }
    for (var i = 0; i < ms.length && left() > 4000; i++) {
      var m = ms[i], th = this.think(m, o.deep), acc = '', t1 = Date.now(); if (th) body.generationConfig.thinkingConfig = th; else delete body.generationConfig.thinkingConfig;
      var r = await Net.stream(this.base + 'models/' + m + ':streamGenerateContent?alt=sse', { 'x-goog-api-key': S.key, 'content-type': 'application/json' }, body, function (d) { try { var c = (JSON.parse(d).candidates || [])[0] || {}, x = ((c.content || {}).parts || []).filter(function (p) { return !p.thought; }).map(function (p) { return p.text || ''; }).join(''); if (x) { acc += x; if (o.onText) o.onText(acc); } } catch (e) {} }, Math.min(left(), o.first || 30000));
      var msg = String(r.text || ''); this.log.push({ m: m, c: r.code, s: Math.round((Date.now() - t1) / 100) / 10, t: acc ? 'ok' : msg.replace(/\s+/g, ' ').slice(0, 160) }); this.log = this.log.slice(-12);
      if (acc && (r.code === 200 || (!o.json && acc.length > 60))) return acc.trim();
      last = r.code === 200 ? { code: 200, text: 'empty' } : r;
      if (r.code === 400 && /thinking/i.test(msg) && this.tl < 3) { this.tl = 3; i--; continue; }
      if (r.code === 401 || r.code === 403 || (r.code === 400 && /API.?key|location/i.test(msg))) break;
      if (r.code === 429) { var dl = msg.match(/retryDelay"?:\s*"?(\d+)/); rest(m, /PerDay/i.test(msg) ? 3600 : dl ? +dl[1] + 1 : 30); }
      else if (r.code === 404) rest(m, 86400); else if (r.code >= 500) rest(m, 45);
      else if (r.code === 0) { if (/timeout/i.test(msg)) rest(m, 90); else if (net++ < 2) { await new Promise(function (f) { setTimeout(f, 1200); }); i--; } else break; }
    }
    throw fail(last);
  },
  // kalit saqlanganda: haqiqiy so'rov yuborib ko'radi
  test: async function () { this.reset(); var v = await this.json({ sys: 'Return ONLY JSON.', max: 2048, limit: 45000, msgs: [{ role: 'user', text: 'Return {"reply":"ok"}' }] }, function (x) { return x && x.reply ? null : '"reply" is missing'; }); return v && this.log.length ? this.log[this.log.length - 1].m : ''; },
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
    throw { kind: 'bad', msg: "Gemini javobi buzilib keldi (" + why + "). Yana bir marta urinib ko'ring." };
  }
};
function why(t, c) { var m = ''; try { var j = JSON.parse(t); m = ((j[0] || j).error || {}).message || ''; } catch (e) { m = t; } return 'kod ' + c + (m ? ': ' + String(m).replace(/\s+/g, ' ').slice(0, 140) : ''); }
function fail(r) {
  r = r || { code: 0, text: '' }; var t = String(r.text || '');
  if (r.code === 0) return { kind: 'net', msg: /UnknownHost|Unable to resolve|Failed to fetch/i.test(t) ? "Internet yo'q. Mobil internet yoki Wi-Fi yoqilganini tekshiring." : "Gemini serveri o'z vaqtida javob bermadi. Yana bir marta urinib ko'ring." };
  if (/location is not supported/i.test(t)) return { kind: 'key', msg: "Gemini bu tarmoqdan ishlamayapti. VPN yoqilgan bo'lsa, o'chiring." };
  if (r.code === 429) return { kind: 'limit', msg: "Gemini kalitining bepul chegarasi tugadi. Bir ozdan keyin yoki ertaga qayta urining." };
  if (r.code === 401 || r.code === 403 || /API.?key/i.test(t)) return { kind: 'key', msg: "Gemini kalitni qabul qilmadi (" + why(t, r.code) + "). Google AI Studio'dan yangi kalit oling." };
  if (r.code >= 500) return { kind: 'srv', msg: "Gemini hozir band (kod " + r.code + "). Bir daqiqadan keyin qayta bosing." };
  return { kind: 'x', msg: "Gemini javob bermadi: " + why(t, r.code) };
}


root.Core = { load: load, save: save, day: day, plus: plus, esc: esc, Net: Net, AI: AI };
})(window);
