// Orion voice studio: the owner reads CORPUS sentences one by one; each is saved as a WAV,
// and everything is exported as one ZIP (metadata.csv + wavs/) ready for training a Piper/VITS voice.
(function (root) {
  'use strict';
  var N = function () { return root.Android || {}; };
  var css = [
    '#studio{position:fixed;inset:0;z-index:20;background:#05090b;color:#e6f3f8;display:none;flex-direction:column;',
    ' font-family:-apple-system,Roboto,sans-serif;padding:16px 18px 20px;box-sizing:border-box;overflow-y:auto}',
    '#studio .hd{display:flex;align-items:center;gap:10px}',
    '#studio .hd b{font-size:19px;font-weight:600;flex:1}',
    '#studio .x{width:40px;height:40px;border-radius:20px;border:1px solid #1b2a31;background:#0b1316;color:#9fb4bd;font-size:18px}',
    '#studio .pr{margin-top:12px;font-size:13px;color:#7d939c;display:flex;justify-content:space-between}',
    '#studio .bar{height:6px;border-radius:3px;background:#13232a;margin-top:6px;overflow:hidden}',
    '#studio .bar i{display:block;height:100%;background:#35e6ff;width:0}',
    '#studio .grp{margin-top:18px;font-size:12px;letter-spacing:2px;color:#35e6ff;text-transform:uppercase}',
    '#studio .txt{margin-top:8px;font-size:27px;line-height:1.35;min-height:150px;padding:18px;border-radius:16px;background:#0b1316;border:1px solid #1b2a31}',
    '#studio .txt.done{border-color:#1f6b4a}',
    '#studio .st{margin-top:10px;font-size:14px;color:#9fb4bd;min-height:20px}',
    '#studio .st.bad{color:#ff8a96}#studio .st.ok{color:#6ee7a8}',
    '#studio .lv{height:10px;border-radius:5px;background:#13232a;margin-top:12px;overflow:hidden}',
    '#studio .lv i{display:block;height:100%;width:0;background:linear-gradient(90deg,#35e6ff 0%,#35e6ff 70%,#ffb14a 88%,#ff5a6a 100%);transition:width .07s}',
    '#studio .rec{display:block;margin:22px auto 0;width:96px;height:96px;border-radius:48px;border:4px solid #3a1a20;background:#e0344b;color:#fff;font-size:15px;font-weight:600}',
    '#studio .rec.on{background:#fff;color:#e0344b;border-color:#e0344b;animation:pulse 1s infinite}',
    '@keyframes pulse{50%{box-shadow:0 0 0 12px rgba(224,52,75,.25)}}',
    '#studio .row{display:flex;gap:10px;margin-top:20px}',
    '#studio .row button{flex:1;padding:13px 6px;border-radius:12px;border:1px solid #1b2a31;background:#0b1316;color:#cfe9f2;font-size:15px}',
    '#studio .row button:disabled{opacity:.35}',
    '#studio .exp{margin-top:18px;width:100%;padding:15px;border-radius:14px;border:0;background:#35e6ff;color:#001318;font-size:16px;font-weight:600}',
    '#studio .tips{margin-top:16px;font-size:13px;line-height:1.5;color:#7d939c}',
    '#studio .tips b{color:#cfe9f2;font-weight:600}',
    '#studio .auto{display:flex;align-items:center;gap:8px;margin-top:14px;font-size:14px;color:#9fb4bd}'
  ].join('\n');

  var el, S = { i: 0, done: {}, rec: false, auto: true, playing: false };

  function $(c) { return el.querySelector(c); }
  function save() { try { localStorage.setItem('orion.studio', JSON.stringify({ i: S.i, auto: S.auto })); } catch (e) {} }
  function load() { try { var j = JSON.parse(localStorage.getItem('orion.studio') || '{}'); S.i = j.i || 0; S.auto = j.auto !== false; } catch (e) {} }

  function build() {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    el = document.createElement('div'); el.id = 'studio';
    el.innerHTML =
      '<div class="hd"><b>🎙 Ovoz studiyasi</b><button class="x" data-a="close">✕</button></div>' +
      '<div class="pr"><span class="cnt"></span><span class="min"></span></div><div class="bar"><i></i></div>' +
      '<div class="grp"></div><div class="txt"></div><div class="st"></div><div class="lv"><i></i></div>' +
      '<button class="rec" data-a="rec">● Yozish</button>' +
      '<div class="row"><button data-a="prev">← Oldingi</button><button data-a="play">▶ Tinglash</button><button data-a="next">Keyingi →</button></div>' +
      '<label class="auto"><input type="checkbox" class="au"> Yaxshi yozilsa, keyingisiga o\'zi o\'tsin</label>' +
      '<button class="exp" data-a="export">ZIP qilib saqlash</button>' +
      '<div class="tips"><b>Qanday yozish kerak:</b> jim xonada, telefonni og\'izdan 20–30 sm uzoqlikda ushlang. ' +
      'Har bir gapni yozilganidek, bir xil ovoz va tezlikda, tabiiy o\'qing. Xato qilsangiz, qaytadan yozing. ' +
      'Har kuni 50–100 ta gapdan yozish kifoya, hammasi telefonda saqlanib boradi. Ovoz yaxshi chiqishi uchun hammasini bitta joyda yozing.</div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) {
      e.stopPropagation();
      var a = e.target.getAttribute && e.target.getAttribute('data-a');
      if (a) act(a);
    });
    ['pointerdown', 'pointerup'].forEach(function (t) { el.addEventListener(t, function (e) { e.stopPropagation(); }); });
    $('.au').addEventListener('change', function () { S.auto = this.checked; save(); });
  }

  function cur() { return CORPUS[Math.max(0, Math.min(S.i, CORPUS.length - 1))]; }
  function count() { return Object.keys(S.done).filter(function (k) { return CORPUS.some(function (c) { return c.id === k; }); }).length; }
  function minutes() { var s = 0; for (var k in S.done) s += S.done[k]; return s / 60; }

  function draw(msg, cls) {
    var c = cur(), n = count();
    $('.cnt').textContent = (S.i + 1) + ' / ' + CORPUS.length + '  ·  yozilgan: ' + n;
    $('.min').textContent = minutes().toFixed(1) + ' daqiqa';
    $('.bar i').style.width = (n / CORPUS.length * 100) + '%';
    $('.grp').textContent = c.group;
    $('.txt').textContent = c.text;
    $('.txt').className = 'txt' + (S.done[c.id] ? ' done' : '');
    $('.rec').textContent = S.rec ? '■ To\'xtatish' : (S.done[c.id] ? '↻ Qayta' : '● Yozish');
    $('.rec').className = 'rec' + (S.rec ? ' on' : '');
    $('[data-a=play]').disabled = !S.done[c.id] || S.rec;
    $('[data-a=prev]').disabled = S.i <= 0 || S.rec;
    $('[data-a=next]').disabled = S.i >= CORPUS.length - 1 || S.rec;
    $('.exp').disabled = !n || S.rec;
    $('.exp').textContent = n ? 'ZIP qilib saqlash (' + n + ' ta gap)' : 'ZIP qilib saqlash';
    $('.au').checked = S.auto;
    if (msg !== undefined) { $('.st').textContent = msg; $('.st').className = 'st' + (cls ? ' ' + cls : ''); }
  }

  function refresh() {
    try { S.done = JSON.parse(N().recList ? N().recList() : '{}'); } catch (e) { S.done = {}; }
  }

  function nextUndone(from) {
    for (var k = from; k < CORPUS.length; k++) if (!S.done[CORPUS[k].id]) return k;
    return Math.min(from, CORPUS.length - 1);
  }

  function act(a) {
    var n = N();
    if (a === 'close') return Studio.close();
    if (a === 'rec') {
      if (!n.recStart) return draw("Ovoz yozish faqat telefondagi Orion ilovasida ishlaydi.", 'bad');
      if (S.rec) { n.recStop(); S.rec = false; draw('Saqlanyapti...'); return; }
      try { n.stopSpeak(); } catch (e) {}
      S.rec = true; n.recStart(cur().id); draw("Yozilyapti... Gapni o'qing, keyin to'xtating.");
      return;
    }
    if (a === 'play') { if (n.recPlay) { S.playing = true; n.recPlay(cur().id); draw('Eshittiryapman...'); } return; }
    if (a === 'prev') { S.i = Math.max(0, S.i - 1); save(); return draw(''); }
    if (a === 'next') { S.i = Math.min(CORPUS.length - 1, S.i + 1); save(); return draw(''); }
    if (a === 'export') {
      var rows = CORPUS.filter(function (c) { return S.done[c.id]; }).map(function (c) { return c.id + '|' + c.text; });
      var d = new Date(), name = 'orion_ovoz_' + d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2) + '.zip';
      if (!n.recExport) return draw('Saqlash faqat telefonda ishlaydi.', 'bad');
      n.recExport(rows.join('\n') + '\n', name);
      draw('Qayerga saqlashni tanlang (masalan, Yuklanmalar yoki Google Drive)...');
    }
  }

  var Studio = {
    open: function () {
      if (!el) { build(); load(); }
      try { Orion.end(); } catch (e) {}
      refresh();
      if (S.done[cur().id]) S.i = nextUndone(S.i);
      el.style.display = 'flex';
      draw(count() ? 'Davom etamiz! Qolgan joydan boshlaymiz.' : "Birinchi gapdan boshlaymiz. Tayyor bo'lsangiz, \"Yozish\" tugmasini bosing.");
      Studio.isOpen = true;
    },
    close: function () {
      if (S.rec) { try { N().recStop(); } catch (e) {} S.rec = false; }
      el.style.display = 'none'; Studio.isOpen = false;
    },
    isOpen: false,
    onLevel: function (v) { if (el) $('.lv i').style.width = Math.min(100, v * 100) + '%'; },
    onRecorded: function (id, dur, peak, rate) {
      S.rec = false; S.done[id] = dur; $('.lv i').style.width = '0';
      var msg, cls = 'ok', good = true;
      if (dur < 0.6) { msg = "Juda qisqa chiqdi. Qaytadan yozing."; cls = 'bad'; good = false; }
      else if (peak >= 0.985) { msg = "Ovoz juda baland, xirillab qolgan. Telefonni biroz uzoqroq ushlab, qayta yozing."; cls = 'bad'; good = false; }
      else if (peak < 0.08) { msg = "Ovoz juda past. Telefonni yaqinroq ushlab, qayta yozing."; cls = 'bad'; good = false; }
      else msg = 'Saqlandi: ' + dur.toFixed(1) + ' soniya.';
      if (good && S.auto && S.i < CORPUS.length - 1) {
        S.i = nextUndone(S.i + 1); save();
        draw(msg + ' Keyingi gap.', cls);
      } else draw(msg, cls);
    },
    onRecError: function (why) {
      S.rec = false;
      draw(why === 'mic' ? "Mikrofonga ruxsat bering va qayta urinib ko'ring." : "Yozib bo'lmadi: " + why, 'bad');
    },
    onPlayEnd: function () { if (S.playing) { S.playing = false; draw(''); } },
    onExported: function (n) { draw(n + " ta gap ZIP faylga saqlandi. Shu faylni model o'rgatish uchun ishlatamiz.", 'ok'); },
    onExportError: function (why) { draw(why === 'cancel' ? 'Saqlash bekor qilindi.' : "Saqlab bo'lmadi: " + why, why === 'cancel' ? '' : 'bad'); }
  };
  root.Studio = Studio;
})(this);
