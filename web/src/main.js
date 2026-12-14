// Shaxmat 3D — QMG Studio & Orion AI. Game flow: intro, menu, modes, analysis, commentary, teacher and TV news.
import { Chess, START, PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING, BLACK, F_CASTLE, F_EP, F_PROMO, sqName, typeOf, colorOf, material } from './engine.js';
import { think, LEVELS } from './ai.js';
import { Board3D } from './board3d.js';
import { Sfx } from './sfx.js';
import { Speech } from './speech.js';
import { Commentary, Teacher, newsReport, openingName, NAME, ACC } from './talk.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const pick = a => a[Math.floor(Math.random() * a.length)];

/* ================= settings and progress ================= */
const DEF = { name: 'Siz', name2: "Do'stingiz", level: 2, color: 'w', comm: 'on', strict: 1, speed: 1, rot: 1, music: 0.45, sfx: 0.8, muted: false, cine: 'cine', quality: 'mid', skill: 'nur' };
let S = Object.assign({}, DEF);
try { Object.assign(S, JSON.parse(localStorage.getItem('shaxmat.settings') || '{}')); } catch (e) { }
const save = () => { try { localStorage.setItem('shaxmat.settings', JSON.stringify(S)); } catch (e) { } };
let P = { round: 0, champion: false, wins: 0, losses: 0, draws: 0, coins: 150, owned: ['nur'], rating: 800, lastDaily: '', streak: 0 };
try { Object.assign(P, JSON.parse(localStorage.getItem('shaxmat.progress') || '{}')); } catch (e) { }
const saveP = () => { try { localStorage.setItem('shaxmat.progress', JSON.stringify(P)); } catch (e) { } };

const CHAMP = [
  { name: 'Sherzod Karimov', land: "O'zbekiston", level: 1 },
  { name: 'Ivan Belov', land: 'Rossiya', level: 2 },
  { name: 'Li Vey', land: 'Xitoy', level: 2 },
  { name: 'Arjun Mehta', land: 'Hindiston', level: 3 },
  { name: 'Hans Vogel', land: 'Germaniya', level: 3 },
  { name: 'Karlos Ruis', land: 'Ispaniya', level: 4 },
  { name: 'Erik Lund', land: 'Norvegiya', level: 5, champ: true }
];

/* ================= engines of the show ================= */
const sfx = new Sfx(); sfx.vol = S.sfx; sfx.musicVol = S.music;
const speech = new Speech();
const comm = new Commentary();
let teacher = new Teacher(!!S.strict);
const board = new Board3D($('#cv'), { onSquare: sq => onSquare(sq), sfx, quality: S.quality });
board.speed = S.speed; board.cineMode = S.cine;

/* ================= coins, rating, shop ================= */
export const SKILLS = [
  { id: 'nur', name: 'Sehrli nur', price: 0, color: '#86ecff', desc: "Asl zarba: dushman nurga aylanib parchalanadi." },
  { id: 'olov', name: 'Olov', price: 300, color: '#ff6a1a', desc: "Dushman alangalanib yonadi va kulga aylanadi." },
  { id: 'muz', name: 'Muz', price: 500, color: '#8fe8ff', desc: "Dushman muzlab qotadi, so'ng muz parchalariga sochiladi." },
  { id: 'chaqmoq', name: 'Chaqmoq', price: 700, color: '#c4b4ff', desc: "Osmondan chaqmoq tushadi, dushman uchqunlarga aylanadi." },
  { id: 'soya', name: 'Soya', price: 900, color: '#9a40ff', desc: "Dushmanni qora tuman yutib, yer ostiga tortadi." },
  { id: 'oltin', name: 'Oltin', price: 1500, color: '#ffd24a', desc: "Dushman oltinga aylanib, tangalar bo'lib sochiladi." }
];
function wallet() { $('#wCoins').textContent = '🪙 ' + P.coins; $('#wRate').textContent = '🏅 ' + Math.round(P.rating); $('#shopCoins').textContent = '🪙 ' + P.coins; }
function addCoins(n, why) { if (!n) return; P.coins += n; saveP(); wallet(); toast(`+${n} 🪙 ${why || ''}`); sfx.play('coins'); }
function openShop() {
  const l = $('#shopList'); l.innerHTML = '';
  for (const k of SKILLS) {
    const own = P.owned.includes(k.id), eq = S.skill === k.id;
    const d = document.createElement('div'); d.className = 'sk' + (eq ? ' eq' : '');
    d.innerHTML = `<div class="orb" style="background:radial-gradient(circle at 35% 35%,#fff,${k.color} 45%,#0000 72%);color:${k.color}"></div><div class="tx"><b>${k.name}</b><small>${k.desc}</small></div>` +
      (eq ? '<span class="gold">✓ Tanlangan</span>' : own ? `<button class="btn" data-eq="${k.id}">Tanlash</button>` : `<button class="btn main" data-buy="${k.id}">🪙 ${k.price}</button>`);
    l.appendChild(d);
  }
  wallet(); $('#shop').classList.remove('hide');
}
$('#shop').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; sfx.play('click');
  if (b.dataset.a === 'close') { $('#shop').classList.add('hide'); return; }
  if (b.dataset.eq) { S.skill = b.dataset.eq; save(); openShop(); return; }
  if (b.dataset.buy) {
    const k = SKILLS.find(x => x.id === b.dataset.buy);
    if (P.coins < k.price) { toast(`Tanga yetmaydi: yana ${k.price - P.coins} 🪙 kerak`); return; }
    P.coins -= k.price; P.owned.push(k.id); S.skill = k.id; save(); saveP(); sfx.play('buy'); toast(`${k.name} zarbasi sizniki!`); openShop();
  }
});
// daily reward: grows with the streak of days in a row
function daily() {
  const today = new Date().toDateString(); if (P.lastDaily === today) return;
  const yest = new Date(Date.now() - 864e5).toDateString();
  P.streak = P.lastDaily === yest ? P.streak + 1 : 1; P.lastDaily = today;
  const amt = 100 + 25 * Math.min(P.streak - 1, 6);
  P.coins += amt; saveP();
  $('#dailyAmt').textContent = '+' + amt + ' 🪙'; $('#dailyTxt').textContent = P.streak > 1 ? `Ketma-ket ${P.streak}-kun! Ertaga yana ko'proq.` : "Har kuni kirsangiz, sovg'a kattalashib boradi.";
  $('#daily').classList.remove('hide'); sfx.play('coins');
}
$('#daily').addEventListener('click', e => { if (e.target.closest('[data-a]')) { $('#daily').classList.add('hide'); wallet(); } });
function rate(score, oppElo) { const exp = 1 / (1 + Math.pow(10, (oppElo - P.rating) / 400)); const d = Math.round(24 * (score - exp)); P.rating = Math.max(100, P.rating + d); return d; }

/* ================= voice and subtitles ================= */
// who: A Azamat (man), B Dilnoza (woman), T teacher, N news anchor
const WHO = { A: { name: 'AZAMAT — sharhlovchi', voice: 'm1' }, B: { name: 'DILNOZA — sharhlovchi', voice: 'f1' }, T: { name: 'USTOZ QAHHOR', voice: 'm1' }, N: { name: 'QMG TV — DIKTOR', voice: 'f1' } };
const MANNER = { excited: 'hurried', joking: 'joking', sarcastic: 'sceptical', angry: 'angry', annoyed: 'irritated', thinking: 'curious', calm: 'calm', friendly: 'friendly', grateful: 'grateful', surprised: 'curious', happy: 'joking', curious: 'curious' };
const LETTER = { a: 'a', b: 'be', c: 'se', d: 'de', e: 'e', f: 'ef', g: 'je', h: 'ash' };
function sayable(t) { return String(t).replace(/\b([a-h])([1-8])\b/g, (m, l, n) => LETTER[l] + ' ' + n); }
let Q = [], talking = false, subTimer = null;
function voiceFor(l) {
  const w = WHO[l.who];
  if (l.who === 'N') return { voice: 'f1', role: 'narrator', manner: 'news', pitch: 1, rate: 1 };
  return { voice: w.voice, role: 'emotional', manner: MANNER[l.emo] || 'friendly', pitch: 1, rate: 1 };
}
function canTalk() { return !S.muted && speech.status() === 'uz'; }
function say(lines, prio = 1) {
  if (!lines || !lines.length) return;
  if (S.comm === 'off' && lines[0].who !== 'T' && lines[0].who !== 'N') return;
  if (S.comm === 'few' && prio < 2 && lines[0].who !== 'T') return;
  // keep the talk in step with the game: drop old small talk when something important comes
  if (prio >= 2) Q = Q.filter(x => x.prio >= 2);
  if (Q.length > 4) Q = Q.filter(x => x.prio >= 2);
  for (const l of lines) if (l && l.text) Q.push(Object.assign({ prio }, l));
  if (!talking) nextLine();
}
function nextLine() {
  const l = Q.shift();
  if (!l) { talking = false; sfx.duck(false); return; }
  talking = true; sfx.duck(true);
  showSub(l);
  // prepare the next line while this one is spoken
  if (Q[0] && canTalk()) speech.prefetch(sayable(Q[0].text), voiceFor(Q[0]));
  let finished = false;
  const done = () => { if (finished) return; finished = true; clearTimeout(guard); setTimeout(() => { hideSub(); nextLine(); }, 350); };
  const guard = setTimeout(done, Math.min(45000, l.text.length * 230 + 9000));
  if (canTalk()) speech.say(sayable(l.text), voiceFor(l), done);
  else { clearTimeout(guard); setTimeout(done, Math.max(2200, l.text.length * 60)); }
}
function showSub(l) {
  const s = $('#sub'); s.className = 'show ' + l.who;
  s.querySelector('.nm').textContent = WHO[l.who].name; s.querySelector('.txt').textContent = l.text;
  clearTimeout(subTimer);
}
function hideSub() { subTimer = setTimeout(() => $('#sub').classList.remove('show'), 200); }
function hush() { Q = []; speech.stop(); talking = false; $('#sub').classList.remove('show'); sfx.duck(false); }
const quiet = () => !talking && !Q.length;
async function waitTalk(max = 7000) { const t0 = Date.now(); while ((talking || Q.length > 1) && Date.now() - t0 < max) await sleep(200); }
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('show'); clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove('show'), 1800); }

/* ================= intro ================= */
let introDone = false;
$('#tap').addEventListener('click', async () => {
  sfx.init(); $('#tap').classList.add('hide'); $('#skip').classList.remove('hide');
  sfx.startMusic('intro');
  const s1 = $('#seq1'); s1.classList.remove('hide');
  $('.qmg').classList.add('go'); $('.studio').classList.add('go');
  sfx.play('check');
  await sleep(2300); if (introDone) return;
  $('#amp').animate([{ opacity: 0, transform: 'scale(2)' }, { opacity: 1, transform: 'none' }], { duration: 600, fill: 'forwards' });
  await sleep(500); if (introDone) return;
  $('#orionLogo').animate([{ opacity: 0, transform: 'scale(.6) rotate(-20deg)', filter: 'blur(12px)' }, { opacity: 1, transform: 'none', filter: 'none' }], { duration: 1100, easing: 'cubic-bezier(.2,1.3,.4,1)', fill: 'forwards' });
  sfx.play('charge');
  await sleep(1300); if (introDone) return;
  $('#present').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 800, fill: 'forwards' });
  await sleep(1700); if (introDone) return;
  s1.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, fill: 'forwards' });
  await sleep(500); if (introDone) return;
  sfx.play('mate');
  $('#bigtitle').animate([{ opacity: 0, transform: 'scale(1.3)' }, { opacity: 1, transform: 'none' }], { duration: 1400, easing: 'ease-out', fill: 'forwards' });
  await sleep(3400);
  finishIntro();
});
$('#skip').addEventListener('click', finishIntro);
function finishIntro() {
  if (introDone) return; introDone = true;
  $('#intro').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, fill: 'forwards' }).onfinish = () => $('#intro').classList.add('hide');
  showMenu();
}

/* ================= menu and sheets ================= */
function showMenu() {
  hush(); G = null; board.clearArrows(); board.highlight({});
  $('#hud').classList.add('hide'); $('#menu').classList.remove('hide');
  $('#crown').classList.toggle('hide', !P.champion);
  wallet(); sfx.startMusic('calm');
  setTimeout(daily, 900);
}
$('#menu').addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return; sfx.play('click');
  const a = b.dataset.a;
  if (a === 'bot') openSetup('bot');
  else if (a === 'teach') openSetup('teach');
  else if (a === 'pvp') newGame({ mode: 'pvp' });
  else if (a === 'champ') openChamp();
  else if (a === 'settings') openSettings();
  else if (a === 'shop') openShop();
});
let setupMode = 'bot';
function openSetup(mode) {
  setupMode = mode;
  $('#setupT').textContent = mode === 'teach' ? "Ustoz bilan o'rganish" : "Bot bilan o'yin";
  const lc = $('#lvlChips'); lc.innerHTML = '';
  LEVELS.forEach(L => { const c = document.createElement('button'); c.className = 'chip' + (L.id === S.level ? ' on' : ''); c.dataset.v = L.id; c.textContent = L.name; lc.appendChild(c); });
  $$('#colChips .chip').forEach(c => c.classList.toggle('on', c.dataset.v === S.color));
  $('#setup').classList.remove('hide');
}
$('#setup').addEventListener('click', e => {
  const c = e.target.closest('.chip');
  if (c && c.parentElement.id === 'lvlChips') { S.level = +c.dataset.v; $$('#lvlChips .chip').forEach(x => x.classList.toggle('on', x === c)); save(); return; }
  if (c && c.parentElement.id === 'colChips') { S.color = c.dataset.v; $$('#colChips .chip').forEach(x => x.classList.toggle('on', x === c)); save(); return; }
  const b = e.target.closest('[data-a]'); if (!b) return; sfx.play('click');
  if (b.dataset.a === 'close') $('#setup').classList.add('hide');
  if (b.dataset.a === 'start') { $('#setup').classList.add('hide'); newGame({ mode: setupMode, level: S.level, color: S.color }); }
});
function openChamp() {
  const l = $('#ladder'); l.innerHTML = '';
  CHAMP.forEach((o, i) => {
    const d = document.createElement('div'); d.className = 'rung' + (i < P.round ? ' done' : i === P.round ? ' cur' : '');
    d.innerHTML = `<b>${i < P.round ? '✓' : i + 1}</b><span>${o.name} <small style="color:#a99f8b">(${o.land})</small>${o.champ ? ' — 👑 amaldagi chempion' : ''}</span><span class="elo">${LEVELS[o.level].name}</span>`;
    l.appendChild(d);
  });
  if (P.champion) { const d = document.createElement('div'); d.className = 'rung cur'; d.innerHTML = `<b>👑</b><span>${S.name} — jahon chempioni! Tojni yana himoya qilish mumkin.</span>`; l.appendChild(d); }
  $('#champ').classList.remove('hide');
}
$('#champ').addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return; sfx.play('click');
  if (b.dataset.a === 'close') $('#champ').classList.add('hide');
  if (b.dataset.a === 'reset') { P.round = 0; saveP(); openChamp(); }
  if (b.dataset.a === 'start') { $('#champ').classList.add('hide'); const r = Math.min(P.round, CHAMP.length - 1); newGame({ mode: 'champ', round: r, level: CHAMP[r].level, color: r % 2 ? 'b' : 'w', opp: CHAMP[r] }); }
});
function openSettings() {
  $('#sName').value = S.name; $('#sName2').value = S.name2;
  const set = (id, v) => $$(`#${id} .chip`).forEach(c => c.classList.toggle('on', c.dataset.v === String(v)));
  set('sComm', S.comm); set('sStrict', S.strict); set('sSpeed', S.speed); set('sRot', S.rot); set('sCine', S.cine); set('sQual', S.quality);
  $('#sMusic').value = S.music; $('#sSfx').value = S.sfx;
  const st = speech.status();
  $('#sVoice').textContent = st === 'uz' ? "✓ O'zbekcha ovoz tayyor" : st === 'preparing' || st === 'init' ? 'Ovoz tayyorlanmoqda...' : "Ovoz yo'q — faqat yozuv";
  $('#settings').classList.remove('hide');
}
$('#settings').addEventListener('click', e => {
  const c = e.target.closest('.chip');
  if (c) {
    const id = c.parentElement.id, v = c.dataset.v;
    $$(`#${id} .chip`).forEach(x => x.classList.toggle('on', x === c));
    if (id === 'sComm') S.comm = v; if (id === 'sStrict') { S.strict = +v; teacher = new Teacher(!!S.strict); } if (id === 'sSpeed') { S.speed = +v; board.speed = S.speed; } if (id === 'sRot') S.rot = +v; if (id === 'sCine') { S.cine = v; board.cineMode = v; } if (id === 'sQual') { S.quality = v; board.setQuality(v); }
    save(); return;
  }
  const b = e.target.closest('[data-a]');
  if (b && b.dataset.a === 'close') { S.name = $('#sName').value.trim() || 'Siz'; S.name2 = $('#sName2').value.trim() || "Do'stingiz"; save(); $('#settings').classList.add('hide'); }
});
$('#sMusic').addEventListener('input', e => { S.music = +e.target.value; sfx.setMusic(S.music); save(); });
$('#sSfx').addEventListener('input', e => { S.sfx = +e.target.value; sfx.setVol(S.sfx); save(); });

/* ================= the game ================= */
let G = null;
function players(o) {
  if (o.mode === 'pvp') return { w: { name: S.name, human: true }, b: { name: S.name2, human: true } };
  const me = o.color === 'r' ? (Math.random() < 0.5 ? 'w' : 'b') : o.color;
  const L = LEVELS[o.level];
  const botName = o.opp ? o.opp.name : o.mode === 'teach' ? 'Shogird-bot' : `Bot (${L.name})`;
  const p = { w: null, b: null };
  p[me] = { name: S.name, human: true };
  p[me === 'w' ? 'b' : 'w'] = { name: botName, human: false, level: o.mode === 'teach' ? Math.min(o.level, 2) : o.level };
  return p;
}
function newGame(o) {
  $('#menu').classList.add('hide'); $('#over').classList.add('hide'); $('#hud').classList.remove('hide');
  hush(); board.clearArrows();
  const chess = new Chess(o.fen || START);
  G = { o, mode: o.mode, chess, pl: players(o), sel: null, busy: false, sans: [], evalW: 0.2, best: null, an: null, over: false, opening: null, plies: 0, gen: (G ? G.gen : 0) + 1 };
  board.setPosition(chess);
  // attack effects: yours from the shop; strong bots bring their own
  const botSkill = lv => lv >= 3 ? pick(['olov', 'muz', 'chaqmoq', 'soya']) : lv >= 1 ? pick(['nur', 'olov', 'muz']) : 'nur';
  for (const sd of ['w', 'b']) board.skill[sd] = G.pl[sd].human ? S.skill : botSkill(G.pl[sd].level || 0);
  if (G.mode === 'pvp') board.skill.b = S.skill === 'nur' ? 'soya' : S.skill;
  G.capCoins = 0;
  const human = G.mode === 'pvp' ? 'w' : (G.pl.w.human ? 'w' : 'b');
  board.setSide(human, true);
  $('#pW .nm').textContent = G.pl.w.name; $('#pB .nm').textContent = G.pl.b.name;
  $('#pW .av').textContent = G.pl.w.name[0].toUpperCase(); $('#pB .av').textContent = G.pl.b.name[0].toUpperCase();
  $('[data-a=hint]').classList.toggle('hide', G.mode !== 'teach');
  $('[data-a=undo]').classList.toggle('hide', G.mode === 'champ');
  updateHud(); sfx.startMusic('calm');
  if (G.mode === 'teach') say([{ who: 'T', text: teacher.hello(S.name), emo: S.strict ? 'annoyed' : 'friendly' }], 3);
  else {
    const fav = G.mode === 'pvp' ? pick([G.pl.w.name, G.pl.b.name]) : (G.pl.w.human ? G.pl.w.name : G.pl.b.name);
    say(comm.start({ white: G.pl.w.name, black: G.pl.b.name, fav }), 2);
    if (G.mode === 'champ') say([{ who: 'A', text: `${o.round + 1}-bosqich! ${o.opp.name}, ${o.opp.land}${o.opp.champ ? '. Bu — amaldagi jahon chempioni! Bugun toj taqdiri hal bo\'ladi!' : ' vakili. Kurash qizg\'in bo\'ladi!'}`, emo: 'excited' }], 2);
  }
  analyse();
  setTimeout(() => turn(), 600);
}
const sideOf = () => G.chess.turn ? 'b' : 'w';
const cur = () => G.pl[sideOf()];
function updateHud() {
  if (!G) return;
  $('#pW').classList.toggle('turn', sideOf() === 'w' && !G.over); $('#pB').classList.toggle('turn', sideOf() === 'b' && !G.over);
  const m = material(G.chess), d = m.w - m.b;
  $('#pW .cap').textContent = d > 0 ? '+' + d : ''; $('#pB .cap').textContent = d < 0 ? '+' + (-d) : '';
  $('#moves').textContent = G.sans.map((s, i) => (i % 2 ? '' : (i / 2 + 1) + '. ') + s).slice(-8).join(' ');
  const ev = Math.max(-8, Math.min(8, G.evalW)); $('#evalW').style.height = (50 + ev / 8 * 50) + '%';
  $('#evaltxt').textContent = Math.abs(G.evalW) > 50 ? (G.evalW > 0 ? 'Oq: mat' : 'Qora: mat') : (G.evalW > 0 ? '+' : '') + G.evalW.toFixed(1);
  const ck = G.chess.inCheck() ? G.chess.kings[G.chess.turn ? 1 : 0] : null;
  board.highlight({ sel: G.sel, moves: G.sel !== null ? G.chess.moves().filter(m => m.from === G.sel) : [], last: G.last || null, check: ck });
}
// background analysis of the current position (score from white's side, in pawns)
async function analyse() {
  const gen = G.gen, ply = G.plies;
  const r = await think(G.chess, { depth: 12, time: 700 });
  if (!G || G.gen !== gen || G.plies !== ply) return null;
  G.an = { ply, score: r.score / 100, best: r.move, san: r.san };
  G.evalW = r.score / 100; updateHud();
  return G.an;
}
async function analysisNow() { if (G.an && G.an.ply === G.plies) return G.an; return await analyse(); }

async function turn() {
  if (!G || G.over) return;
  updateHud();
  const p = cur();
  if (G.mode === 'pvp' && S.rot) board.setSide(sideOf());
  if (p.human) return;          // wait for taps
  // the bot plays: keep the talk in step first
  G.busy = true; const gen = G.gen;
  $(sideOf() === 'w' ? '#pW .cap' : '#pB .cap').insertAdjacentHTML('beforeend', '<span class="think"> o\'ylayapti…</span>');
  await waitTalk(6000);
  const L = LEVELS[p.level];
  const t0 = Date.now();
  const filler = setTimeout(() => { if (G && G.gen === gen && quiet() && Math.random() < 0.5) say(comm.filler({ thinker: p.name }), 1); }, 2600);
  const r = await think(G.chess, L.opt);
  clearTimeout(filler);
  const wait = 700 - (Date.now() - t0); if (wait > 0) await sleep(wait);
  $$('.think').forEach(e => e.remove());
  if (!G || G.gen !== gen || !r.move) return;
  const m = G.chess.find(r.move.from, r.move.to, r.move.promo);
  if (m) await play(m);
}
function onSquare(sq) {
  if (!G || G.over || G.busy || !cur().human) return;
  const c = G.chess, p = c.b[sq], mine = p && (colorOf(p) === c.turn);
  if (G.sel !== null) {
    const ms = c.moves().filter(m => m.from === G.sel && m.to === sq);
    if (ms.length) {
      G.sel = null;
      if (ms[0].flags & F_PROMO) { askPromo().then(pr => play(ms.find(m => m.promo === pr) || ms[0])); return; }
      play(ms[0]); return;
    }
  }
  if (mine && c.moves().some(m => m.from === sq)) { G.sel = sq; sfx.play('select'); updateHud(); return; }
  if (G.sel !== null) { G.sel = null; updateHud(); }
}
function askPromo() {
  return new Promise(res => {
    const el = $('#promo'); el.classList.remove('hide');
    el.onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; el.classList.add('hide'); el.onclick = null; res(+b.dataset.p); };
  });
}
// readable move for speech: "ot f3 katagiga"
function moveText(c, m) {
  if (m.flags & F_CASTLE) return 'rokirovka';
  return `${NAME[typeOf(m.piece)]} ${sqName(m.to)} katagiga`;
}
async function play(m) {
  const c = G.chess, gen = G.gen, side = sideOf(), mover = G.pl[side], opp = G.pl[side === 'w' ? 'b' : 'w'];
  G.busy = true; G.sel = null; board.clearArrows(); updateHud();
  const before = await analysisNow();
  if (!G || G.gen !== gen) return;
  const san = c.san(m), type = typeOf(m.piece);
  const info = { from: m.from, to: m.to, type, side, capSq: m.flags & F_EP ? m.to + (c.turn ? 16 : -16) : (m.cap ? m.to : null), promo: m.flags & F_PROMO ? m.promo : 0 };
  if (m.flags & F_CASTLE) { const r0 = c.turn ? 112 : 0, k = (m.to & 7) === 6; info.castle = { from: k ? r0 + 7 : r0, to: k ? r0 + 5 : r0 + 3 }; sfx.play('castle'); }
  const wasBest = before && before.best && before.best.from === m.from && before.best.to === m.to;
  const bestText = before && before.best && !wasBest ? moveText(c, c.find(before.best.from, before.best.to, before.best.promo) || m) : null;
  // the battle on the board
  await board.move(info);
  if (!G || G.gen !== gen) return;
  c.make(m); G.sans.push(san); G.plies++; G.last = { from: m.from, to: m.to };
  if (m.cap && mover.human && G.mode !== 'pvp') G.capCoins += { 1: 2, 2: 6, 3: 6, 4: 10, 5: 18 }[typeOf(m.cap)] || 0;
  const status = c.status(), check = c.inCheck();
  if (check && !status) sfx.play('check');
  updateHud();
  // what the engine thinks now
  const after = status ? { score: status.result === '1-0' ? 300 : status.result === '0-1' ? -300 : 0, best: null } : await analyse();
  if (!G || G.gen !== gen) return;
  const sgn = side === 'w' ? 1 : -1;
  const swing = before && after ? (after.score - before.score) * sgn : 0;
  const ev = { moverName: mover.name, oppName: opp.name, type, to: sqName(m.to), cap: m.cap ? typeOf(m.cap) : 0, check, mate: status && status.reason === 'mat', castle: !!(m.flags & F_CASTLE), promo: info.promo, swing, best: bestText };
  ev.blunder = !!before && swing <= -2.2 && Math.abs(before.score) < 15; ev.mistake = !ev.blunder && swing <= -0.9; ev.great = wasBest && !ev.cap && Math.random() < 0.25 && G.plies > 8;
  // opening name
  if (G.plies <= 10) { const on = openingName(G.sans); if (on && on[1] !== G.opening && on[0].split(' ').length === G.sans.length) { G.opening = on[1]; if (G.mode !== 'teach') say(comm.opening(on[1], {}), 1); } }
  // talk
  if (G.mode === 'teach') await teacherReact(m, side, before, after, swing, wasBest, bestText, ev);
  else {
    const prio = ev.mate || ev.blunder || (ev.cap && ev.cap >= 4) || ev.promo ? 2 : 1;
    say(comm.move(ev), prio);
    if (!status && G.plies % 12 === 0) say(comm.summary({ eval: G.evalW, white: G.pl.w.name, black: G.pl.b.name, fav: G.pl.w.human ? G.pl.w.name : G.pl.b.name }), 1);
  }
  if (!G || G.gen !== gen) return;
  if (status) { await endGame(status); return; }
  G.busy = false;
  turn();
}
async function teacherReact(m, side, before, after, swing, wasBest, bestText, ev) {
  const human = G.pl[side].human;
  if (!human) { const t = teacher.oppMove(ev); if (t) say([{ who: 'T', text: t, emo: 'annoyed' }], 2); return; }
  const r = { best: bestText };
  if (swing <= -2.2) r.grade = 'blunder'; else if (swing <= -0.9) r.grade = 'mistake'; else if (swing <= -0.45) r.grade = 'inaccuracy'; else if (wasBest && G.plies > 2) r.grade = 'best'; else r.grade = 'ok';
  // what the opponent threatens now
  if (after && after.best) {
    const tm = G.chess.find(after.best.from, after.best.to, after.best.promo);
    if (tm) { r.threat = moveText(G.chess, tm); if (tm.cap) r.losePiece = typeOf(tm.cap); }
    if (Math.abs(after.score) > 50 && (after.score > 0) !== (side === 'w')) r.mateThreat = true;
  }
  r.principle = principle(m, side);
  if (r.grade === 'ok' && !r.principle) return;
  const res = teacher.react(r); if (!res) return;
  if (res.emo === 'angry') sfx.play('angry'); else if (r.grade === 'best') sfx.play('good');
  say([{ who: 'T', text: res.text, emo: res.emo }], 3);
  if (res.undo) {
    G.busy = true;
    await waitTalk(14000);
    if (!G) return;
    G.chess.unmake(); G.sans.pop(); G.plies--; G.last = null; board.setPosition(G.chess); if (before) { G.an = before; G.evalW = before.score; }
    if (before && before.best) board.arrow(before.best.from, before.best.to, 0x40ff90);
    toast('Ustoz yurishni qaytardi — qaytadan o\'ylang!');
    updateHud(); G.busy = false;
    throw 'undone';   // stops the rest of play()
  }
}
// opening principles the teacher checks
function principle(m, side) {
  const c = G.chess, t = typeOf(m.piece), n = Math.ceil(G.plies / 2), back = side === 'w' ? 0 : 7;
  if (n <= 6 && t === QUEEN) return "Farzinni erta chiqarma! Raqib uni quvlab, donalarini tekin chiqarib oladi.";
  if (n <= 4 && t === PAWN && [0, 7].includes(m.to & 7)) return "Chetdagi piyodalarni qimirlatib vaqt yo'qotma! Markaz — e va d piyodalar!";
  if (n <= 8 && t === KNIGHT && [0, 7].includes(m.to & 7)) return "Chetdagi ot — xira ot! Otni markazga, f3 yoki c3 ga chiqar.";
  if (n <= 6 && t === KING && !(m.flags & F_CASTLE)) return "Shohni bekorga qimirlatma! Endi rokirovka qila olmaysan!";
  if (n >= 10 && n <= 14 && t !== KING && (c.kings[side === 'w' ? 0 : 1] & 7) === 4 && (c.kings[side === 'w' ? 0 : 1] >> 4) === back) return "Hali ham rokirovka qilmading! Shohing markazda sovuq qotib turibdi!";
  return null;
}
async function endGame(st, reason) {
  G.over = true; G.busy = false; updateHud();
  const res = st.result, why = reason || st.reason;
  const winSide = res === '1-0' ? 'w' : res === '0-1' ? 'b' : null;
  if (why === 'mat') { await board.kingFall(G.chess.kings[G.chess.turn ? 1 : 0]); sfx.play('mate'); }
  if (winSide) board.celebrate(winSide);
  const winner = winSide ? G.pl[winSide] : null, loser = winSide ? G.pl[winSide === 'w' ? 'b' : 'w'] : null;
  if (G.mode === 'teach') say([{ who: 'T', text: teacher.end(winner && winner.human), emo: winner && winner.human ? 'grateful' : 'annoyed' }], 3);
  else say(comm.end({ result: winSide ? 'win' : 'draw', reason: why, winner: winner && winner.name, loser: loser && loser.name }), 3);
  const humanWon = winner && winner.human;
  if (G.mode !== 'pvp') { if (humanWon) P.wins++; else if (winSide) P.losses++; else P.draws++; }
  let champNow = false, nextRound = false;
  if (G.mode === 'champ' && humanWon) { if (G.o.round >= CHAMP.length - 1) { P.champion = true; champNow = true; } else { P.round = G.o.round + 1; nextRound = true; } }
  // coins and rating
  let coins = G.capCoins || 0, dRate = null;
  if (G.mode !== 'pvp') {
    const lv = (G.pl.w.human ? G.pl.b : G.pl.w).level || 0;
    if (humanWon) coins += 40 * (lv + 1) + (G.mode === 'champ' ? 150 * (G.o.round + 1) : 0) + (champNow ? 2000 : 0);
    else if (!winSide) coins += 15 + 5 * lv;
    if (G.mode !== 'teach') dRate = rate(humanWon ? 1 : winSide ? 0 : 0.5, LEVELS[lv].elo);
  }
  saveP();
  if (coins) setTimeout(() => addCoins(coins, humanWon ? "g'alaba uchun" : ''), 1500);
  sfx.play(winSide ? (humanWon || G.mode === 'pvp' ? 'win' : 'lose') : 'check');
  await waitTalk(15000);
  if (!G) return;
  // the TV news for a winner
  if (winner && (humanWon || G.mode === 'pvp')) await showNews({ winner: winner.name, loser: loser.name, moves: Math.ceil(G.plies / 2), champion: champNow, round: G.mode === 'champ' ? G.o.round + 1 : 0 });
  if (!G) return;
  $('#overT').textContent = winSide ? (G.mode === 'pvp' ? `${winner.name} yutdi!` : humanWon ? (champNow ? '👑 JAHON CHEMPIONI!' : "G'alaba!") : "Mag'lubiyat") : 'Durang';
  G.overExtra = (coins ? `  •  +${coins} 🪙` : '') + (dRate !== null ? `  •  Reyting ${dRate >= 0 ? '+' : ''}${dRate} (${Math.round(P.rating)})` : '');
  $('#overW').textContent = { mat: 'Mat', pat: 'Pat', takror: 'Uch marta takrorlanish', '50': 'Ellik yurish qoidasi', kuch: 'Mat uchun kuch yetmaydi', taslim: 'Taslim bo\'ldi' }[why] + (nextRound ? ` — keyingi bosqich: ${CHAMP[P.round].name}` : '') + G.overExtra;
  $('#againB').textContent = nextRound ? 'Keyingi bosqich' : 'Yana o\'ynash';
  $('#over').classList.remove('hide');
}
$('#over').addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return; sfx.play('click');
  if (b.dataset.a === 'menu') { $('#over').classList.add('hide'); showMenu(); }
  if (b.dataset.a === 'board') $('#over').classList.add('hide');
  if (b.dataset.a === 'again') {
    const o = G.o; $('#over').classList.add('hide');
    if (o.mode === 'champ') { const r = Math.min(P.round, CHAMP.length - 1); newGame({ mode: 'champ', round: r, level: CHAMP[r].level, color: r % 2 ? 'b' : 'w', opp: CHAMP[r] }); }
    else newGame(o);
  }
});

/* ================= breaking news ================= */
function showNews(v) {
  return new Promise(res => {
    const n = newsReport(v), el = $('#news');
    $('#newsHead').textContent = n.title; $('#newsSay').textContent = n.text;
    $('#newsCrawl').textContent = n.ticker.join('   ●   ') + '   ●   ' + n.ticker.join('   ●   ');
    $('#newsTrophy').textContent = v.champion ? '👑' : '🏆';
    const d = new Date(); $('#newsClock').textContent = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ' • TOSHKENT';
    el.classList.remove('hide'); sfx.stopMusic(); sfx.play('news');
    setTimeout(() => sfx.play('crowd'), 1300);
    for (let i = 0; i < (v.champion ? 90 : 45); i++) { const c = document.createElement('div'); c.className = 'confetti'; c.style.left = Math.random() * 100 + 'vw'; c.style.background = pick(['#ffd21f', '#ff2a2a', '#fff', '#3fa9ff', '#7dff9b']); c.style.animationDuration = 2.5 + Math.random() * 3 + 's'; c.style.animationDelay = Math.random() * 2 + 's'; el.appendChild(c); setTimeout(() => c.remove(), 8000); }
    let closed = false;
    const close = () => { if (closed) return; closed = true; el.classList.add('hide'); hush(); sfx.startMusic('calm'); res(); };
    el.querySelector('.x').onclick = close;
    setTimeout(() => {
      if (closed) return;
      say([{ who: 'N', text: n.text, emo: 'calm' }], 3);
      if (v.champion) say([{ who: 'A', text: `${v.winner}! ${v.winner}! Jahon chempioni! Men bu kunni umrbod eslayman! Dilnoza, yig'layapmanmi? Ha, yig'layapman!`, emo: 'excited' }, { who: 'B', text: `Azamat, ko'z yoshingni art. Lekin... tan olaman, men ham hayajondaman. Tabriklaymiz, chempion!`, emo: 'grateful' }], 3);
      const t0 = Date.now();
      const iv = setInterval(() => { if (closed) { clearInterval(iv); return; } if ((quiet() && Date.now() - t0 > 6000) || Date.now() - t0 > 60000) { clearInterval(iv); setTimeout(close, 1800); } }, 500);
    }, 1900);
  });
}

/* ================= side buttons ================= */
$('#side').addEventListener('click', async e => {
  const b = e.target.closest('[data-a]'); if (!b || !G) return; sfx.play('click');
  const a = b.dataset.a;
  if (a === 'menu') { $('#pause').classList.remove('hide'); }
  if (a === 'cam') { board.view.targetAz += Math.PI / 2; }
  if (a === 'mute') { S.muted = !S.muted; save(); b.textContent = S.muted ? '🔇' : '🔊'; if (S.muted) speech.stop(); toast(S.muted ? "Ovoz o'chirildi" : 'Ovoz yoqildi'); }
  if (a === 'undo') {
    if (G.busy || G.mode === 'champ') return;
    const n = G.mode === 'pvp' ? 1 : (cur().human ? 2 : 1);
    if (G.plies < n) return;
    for (let i = 0; i < n; i++) { G.chess.unmake(); G.sans.pop(); G.plies--; }
    G.over = false; G.last = null; G.sel = null; board.setPosition(G.chess); board.clearArrows(); hush(); analyse(); updateHud(); toast('Yurish qaytarildi');
  }
  if (a === 'hint') {
    if (G.busy || !cur().human) return;
    const an = await analysisNow(); if (!an || !an.best) return;
    board.clearArrows(); board.arrow(an.best.from, an.best.to, 0xffd24a);
    const m = G.chess.find(an.best.from, an.best.to, an.best.promo);
    say([{ who: 'T', text: teacher.hint(moveText(G.chess, m)), emo: S.strict ? 'annoyed' : 'friendly' }], 3);
  }
  if (a === 'resign') {
    if (G.over || G.busy) return;
    const loserSide = G.mode === 'pvp' ? sideOf() : (G.pl.w.human ? 'w' : 'b');
    endGame({ result: loserSide === 'w' ? '0-1' : '1-0' }, 'taslim');
  }
});
$('#pause').addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return; sfx.play('click');
  $('#pause').classList.add('hide');
  if (b.dataset.a === 'settings') openSettings();
  if (b.dataset.a === 'exit') showMenu();
});
$('[data-a=mute]').textContent = S.muted ? '🔇' : '🔊';
wallet();
window.addEventListener('unhandledrejection', e => { if (e.reason === 'undone') e.preventDefault(); });
// hardware back button (Android)
window.__back = () => {
  for (const id of ['#news', '#promo', '#setup', '#champ', '#settings', '#pause', '#over']) { const el = $(id); if (!el.classList.contains('hide') && id !== '#promo') { el.classList.add('hide'); if (id === '#news') { hush(); } return true; } }
  if (G) { $('#pause').classList.remove('hide'); return true; }
  return false;
};
// test hooks (only with #debug in the address)
if (location.hash === '#debug') window.__dbg = { G: () => G, onSquare, newGame, showNews, board, say };
