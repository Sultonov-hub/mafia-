// Shaxmat 3D — QMG Studio & Orion AI. Game flow: intro, menu, modes, analysis, commentary, teacher and TV news.
import { Chess, START, PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING, BLACK, F_CASTLE, F_EP, F_PROMO, sqName, typeOf, colorOf, material } from './engine.js';
import { think, LEVELS } from './ai.js';
import { Board3D } from './board3d.js';
import { Sfx } from './sfx.js';
import { Speech } from './speech.js';
import { Commentary, newsReport, openingName, NAME, ACC } from './talk.js';
import { Teacher, reasons, moveWords, hanging, TEACHER_STYLES } from './coach.js';
import { CHAMPIONS } from './champions.js';
import { BOARDS, SETS, PROMO, hashCode, normCode, unlocked } from './styles.js';
import { RANKS, rankOf, crownTasks, crownProgress } from './ranks.js';
import { Tri, Tri3D, botMove, TOPO, COLORS as TRI_COLORS, KING as TKING } from './tri.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const pick = a => a[Math.floor(Math.random() * a.length)];

/* ================= settings and progress ================= */
const DEF = { name: 'Siz', name2: "Do'stingiz", level: 2, color: 'w', comm: 'on', strict: 1, speed: 1, rot: 1, music: 0.45, sfx: 0.8, muted: false, cine: 'off', quality: 'mid', skill: 'nur' };
let S = Object.assign({}, DEF);
try { Object.assign(S, JSON.parse(localStorage.getItem('shaxmat.settings') || '{}')); } catch (e) { }
const save = () => { try { localStorage.setItem('shaxmat.settings', JSON.stringify(S)); } catch (e) { } };
let P = { round: 0, champion: false, wins: 0, losses: 0, draws: 0, rating: 800, lastDaily: '', streak: 0 };
try { Object.assign(P, JSON.parse(localStorage.getItem('shaxmat.progress') || '{}')); } catch (e) { }
const saveP = () => { try { localStorage.setItem('shaxmat.progress', JSON.stringify(P)); } catch (e) { } };

const CHAMP = CHAMPIONS;   // the 19 world champions, from Steinitz to Javohir Sindarov
if (!Array.isArray(P.beaten)) P.beaten = [];

/* ================= engines of the show ================= */
const sfx = new Sfx(); sfx.vol = S.sfx; sfx.musicVol = S.music; sfx.track = S.track ?? Math.floor(Math.random() * 6);
const speech = new Speech();
const comm = new Commentary();
if (!S.tstyle) S.tstyle = S.strict === 0 ? 'mehr' : 'jahl';
let teacher = new Teacher(S.tstyle);
if (!Array.isArray(P.owned)) P.owned = []; if (!Array.isArray(P.usedCodes)) P.usedCodes = []; if (!P.stats) P.stats = {}; P.best = Math.max(P.best || 0, P.rating);
if (!unlocked('board', S.board || 0, P)) S.board = 0; if (!unlocked('set', S.set || 0, P)) S.set = 0;
const board = new Board3D($('#cv'), { onSquare: sq => onSquare(sq), sfx, quality: S.quality, board: S.board || 0, set: S.set || 0 });
board.speed = S.speed; board.cineMode = 'off';

/* ================= rating and attack effects (all free, all open) ================= */
export const SKILLS = [
  { id: 'nur', name: 'Sehrli nur', color: '#86ecff', desc: "Asl zarba: dushman nurga aylanib parchalanadi." },
  { id: 'olov', name: 'Olov', color: '#ff6a1a', desc: "Dushman alangalanib yonadi va kulga aylanadi." },
  { id: 'muz', name: 'Muz', color: '#8fe8ff', desc: "Dushman muzlab qotadi, so'ng muz parchalariga sochiladi." },
  { id: 'chaqmoq', name: 'Chaqmoq', color: '#c4b4ff', desc: "Osmondan chaqmoq tushadi, dushman uchqunlarga aylanadi." },
  { id: 'soya', name: 'Soya', color: '#9a40ff', desc: "Dushmanni qora tuman yutib, yer ostiga tortadi." },
  { id: 'oltin', name: 'Oltin', color: '#ffd24a', desc: "Dushman oltinga aylanib, oltin zarralarga sochiladi." }
];
function wallet() { const r = RANKS[rankOf(P)]; $('#wRate').textContent = `${r.icon} ${r.name} • ${Math.round(P.rating)}`; }
function openShop() {
  const l = $('#shopList'); l.innerHTML = '';
  for (const k of SKILLS) {
    const eq = S.skill === k.id;
    const d = document.createElement('div'); d.className = 'sk' + (eq ? ' eq' : '');
    d.innerHTML = `<div class="orb" style="background:radial-gradient(circle at 35% 35%,#fff,${k.color} 45%,#0000 72%);color:${k.color}"></div><div class="tx"><b>${k.name}</b><small>${k.desc}</small></div>` +
      (eq ? '<span class="gold">✓ Tanlangan</span>' : `<button class="btn" data-eq="${k.id}">Tanlash</button>`);
    l.appendChild(d);
  }
  $('#shop').classList.remove('hide');
}
$('#shop').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; sfx.play('click');
  if (b.dataset.a === 'close') { $('#shop').classList.add('hide'); return; }
  if (b.dataset.eq) { S.skill = b.dataset.eq; save(); openShop(); toast(SKILLS.find(x => x.id === S.skill).name + ' zarbasi tanlandi'); return; }
});
function rate(score, oppElo) { const exp = 1 / (1 + Math.pow(10, (oppElo - P.rating) / 400)); const d = Math.round(24 * (score - exp)); P.rating = Math.max(100, P.rating + d); P.best = Math.max(P.best || 0, P.rating); return d; }

/* ================= voice and subtitles ================= */
// who: A Azamat (man), B Dilnoza (woman), T teacher, N news anchor
const WHO = { A: { name: 'AZAMAT — sharhlovchi', voice: 'm1' }, B: { name: 'DILNOZA — sharhlovchi', voice: 'f1' }, T: { name: 'USTOZ', voice: 'm1' }, N: { name: 'QMG TV — DIKTOR', voice: 'f1' } };
const MANNER = { excited: 'friendly', joking: 'joking', sarcastic: 'sceptical', angry: 'angry', annoyed: 'irritated', thinking: 'curious', calm: 'calm', friendly: 'friendly', grateful: 'grateful', surprised: 'curious', happy: 'joking', curious: 'curious' };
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
  // prepare the next two lines while this one is spoken, so they start without waiting
  if (canTalk()) for (const n of Q.slice(0, 2)) speech.prefetch(sayable(n.text), voiceFor(n));
  let finished = false, shown = false, guard = null;
  const show = () => { if (shown) return; shown = true; shownAt = Date.now(); showSub(l); guard = setTimeout(done, Math.min(45000, l.text.length * 120 + 6000)); };
  let shownAt = 0;
  const done = () => { if (finished) return; finished = true; clearTimeout(guard); clearTimeout(late); show(); const min = Math.min(5000, 1200 + l.text.length * 35) - (Date.now() - shownAt); setTimeout(() => { hideSub(); nextLine(); }, Math.max(300, min)); };
  const late = setTimeout(show, 8000);   // if the voice never reports its start, show the text anyway
  if (canTalk()) speech.say(sayable(l.text), voiceFor(l), done, show);
  else { show(); clearTimeout(guard); clearTimeout(late); setTimeout(done, Math.max(2200, l.text.length * 60)); }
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

/* ================= maqom (rank) ================= */
function rankNews(before) {
  const now = rankOf(P); if (now <= before) return;
  const r = RANKS[now];
  setTimeout(() => { toast(`${r.icon} Yangi maqom: ${r.name}!`); sfx.play('promote');
    say(r.crown ? [{ who: 'A', text: `Tarixiy lahza! ${S.name === 'Siz' ? 'Mehmonimiz' : S.name} QMG Chempionlik tojiga sazovor bo'ldi! Bu — eng oliy maqom.`, emo: 'excited' }, { who: 'B', text: "Bu toj faqat sabr, mehnat va har bir bo'limdagi g'alabalar bilan olinadi. Chin dildan tabriklaymiz!", emo: 'grateful' }]
      : [{ who: 'A', text: `Tabriklaymiz! Yangi maqom: ${r.name}.`, emo: 'excited' }, { who: 'B', text: "QMG Chempionlik toji sari yana bir qadam!", emo: 'friendly' }], 2); }, 1500);
  // newly reached boards and sets
  for (const [L, k] of [[BOARDS, 'board'], [SETS, 'set']]) L.forEach((it, i) => { if (i >= 2 && P.best >= it.need && !(P.seen || []).includes(it.id)) { (P.seen = P.seen || []).push(it.id); setTimeout(() => toast(`🔓 Ochildi: ${it.name}`), 3500); } });
  saveP();
}
function openRank() {
  const ri = rankOf(P), r = RANKS[ri], nx = RANKS[Math.min(ri + 1, RANKS.length - 1)];
  let h = `<div class="rk-now"><span class="rk-ic">${r.icon}</span><div><b>${r.name}</b><small>Reyting ${Math.round(P.rating)} • eng yuqori ${Math.round(P.best)}</small></div></div>`;
  if (ri < RANKS.length - 1 && !nx.crown) h += `<div class="rk-bar"><i style="width:${Math.max(3, Math.min(100, (P.rating - r.need) / (nx.need - r.need) * 100))}%"></i></div><div class="note">Keyingi maqom: ${nx.icon} ${nx.name} — reyting ${nx.need}</div>`;
  h += `<h3>👑 QMG Chempionlik toji uchun kurash — ${Math.round(crownProgress(P) * 100)}%</h3><div class="rk-tasks">`;
  for (const t of crownTasks(P)) h += `<div class="${t.have >= t.need ? 'ok' : ''}"><span>${t.have >= t.need ? '✓' : '•'} ${t.t}</span><b>${Math.min(t.have, t.need)}/${t.need}</b></div>`;
  h += `</div><div class="rk-list">${RANKS.map((x, i) => `<span class="${i <= ri ? 'on' : ''}">${x.icon} ${x.name}${x.crown ? '' : ' ' + x.need}</span>`).join('')}</div>`;
  $('#rankBody').innerHTML = h; $('#rank').classList.remove('hide');
}
$('#rank').addEventListener('click', e => { if (e.target.closest('[data-a=close]')) { sfx.play('click'); $('#rank').classList.add('hide'); } });

/* ================= boards and piece sets ================= */
function openLooks(then) {
  looksThen = then || null;
  const card = (L, kind, cur) => L.map((it, i) => { const op = unlocked(kind, i, P); return `<button class="lk${i === cur ? ' on' : ''}${op ? '' : ' lock'}" data-k="${kind}" data-i="${i}"><b>${op ? '' : '🔒 '}${it.name}</b><small>${it.desc}</small><em>${op ? (i === cur ? '✓ Tanlangan' : 'Ochiq') : `Reyting ${it.need} yoki promo kod`}</em></button>`; }).join('');
  $('#lkBoards').innerHTML = card(BOARDS, 'board', S.board || 0);
  $('#lkSets').innerHTML = card(SETS, 'set', S.set || 0);
  $('#looksGo').classList.toggle('hide', !looksThen);
  $('#looks').classList.remove('hide');
}
let looksThen = null;
$('#looks').addEventListener('click', e => {
  const c = e.target.closest('.lk');
  if (c) {
    const k = c.dataset.k, i = +c.dataset.i;
    if (!unlocked(k, i, P)) { sfx.play('angry'); toast(`🔒 ${k === 'board' ? BOARDS[i].name : SETS[i].name}: reyting ${(k === 'board' ? BOARDS : SETS)[i].need} kerak yoki promo kod`); return; }
    sfx.play('place');
    if (k === 'board') { S.board = i; board.setBoardStyle(i); } else { S.set = i; board.setPieceSet(i, G ? G.chess : new Chess(START)); }
    save(); openLooks(looksThen); return;
  }
  const b = e.target.closest('[data-a]'); if (!b) return; sfx.play('click');
  if (b.dataset.a === 'close') $('#looks').classList.add('hide');
  if (b.dataset.a === 'go') { $('#looks').classList.add('hide'); const f = looksThen; looksThen = null; if (f) f(); }
  if (b.dataset.a === 'code') usePromo($('#promoIn').value);
});
function usePromo(raw) {
  const code = normCode(raw); if (code.length < 6) { toast('Promo kodni kiriting'); return; }
  const h = hashCode(code), item = PROMO[h];
  if (!item) { sfx.play('angry'); toast("Bunday promo kod yo'q"); return; }
  if (P.usedCodes.includes(h)) { sfx.play('angry'); toast('Bu promo kod allaqachon ishlatilgan'); return; }
  P.usedCodes.push(h); if (!P.owned.includes(item)) P.owned.push(item); saveP();
  const it = item === 'all' ? { name: 'Barcha taxta va donalar' } : [...BOARDS, ...SETS].find(x => x.id === item);
  sfx.play('promote'); toast(`🎁 Ochildi: ${it.name}`); $('#promoIn').value = ''; openLooks(looksThen);
}

$('#duo').addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return; sfx.play('click');
  $('#duo').classList.add('hide');
  if (b.dataset.a === 'table') openLooks(() => newGame({ mode: 'pvp' }));
  if (b.dataset.a === 'bt') openBt();
});
/* ================= Bluetooth: two phones, offline ================= */
const BT = { native: window.NativeBT || null, role: null, id: null, peer: null, color: 'w', linked: false };
function btSend(o) { if (BT.native && BT.linked) try { BT.native.send(JSON.stringify(o)); } catch (e) { } }
function btState() { if (!BT.native) return 'none'; try { return BT.native.state(); } catch (e) { return 'none'; } }
function openBt() { $('#btSheet').classList.remove('hide'); btView('home'); }
function btView(v, extra) {
  const st = btState(), B = $('#btBody');
  if (st === 'none') { B.innerHTML = `<div class="note">Bu qurilmada Bluetooth topilmadi. Bluetooth o'yini faqat Android telefonda ishlaydi.</div>`; return; }
  if (st === 'noperm') { B.innerHTML = `<div class="note">O'yin yaqin atrofdagi telefon bilan ulanishi uchun ruxsat kerak.</div><div class="btns"><button class="btn main" data-a="perm">Ruxsat berish</button></div>`; return; }
  if (st === 'off') { B.innerHTML = `<div class="note">Bluetooth o'chiq.</div><div class="btns"><button class="btn main" data-a="enable">Bluetoothni yoqish</button></div>`; return; }
  if (v === 'home') B.innerHTML = `<ol class="bt-steps"><li>Ikkala telefonda Bluetoothni yoqing va ularni <b>Bluetooth sozlamalarida bir-biriga ulang</b> (juftlang).</li><li>Bir telefonda <b>O'yin yaratish</b> ni bosing — ilova o'yin ID sini beradi.</li><li>Ikkinchi telefonda <b>O'yinga qo'shilish</b> ni bosing, do'stingiz telefonini tanlang va ID ni kiriting.</li></ol>
    <div class="duo-opts"><button class="mbtn" data-a="host"><i>📡</i><span>O'yin yaratish<small>ID beriladi</small></span></button><button class="mbtn" data-a="join"><i>🔗</i><span>O'yinga qo'shilish<small>ID ni kiritasiz</small></span></button></div>
    <div class="btns"><button class="btn" data-a="pair">⚙️ Bluetooth sozlamalari</button></div>`;
  if (v === 'host') B.innerHTML = `<div class="bt-id"><small>O'yin ID</small><b>${BT.id}</b></div><div class="note">Do'stingizga shu ID ni ayting. U «O'yinga qo'shilish» orqali sizning telefoningizni tanlab, ID ni kiritadi.</div>
    <div class="row"><label>Siz qaysi rangda?</label><div class="chips" id="btCol"><button class="chip${BT.color === 'w' ? ' on' : ''}" data-v="w">Oq</button><button class="chip${BT.color === 'b' ? ' on' : ''}" data-v="b">Qora</button><button class="chip${BT.color === 'r' ? ' on' : ''}" data-v="r">Tasodifiy</button></div></div>
    <div class="bt-wait">⏳ ${extra || "Do'stingiz kutilmoqda..."}</div>`;
  if (v === 'join') {
    let list = []; try { list = JSON.parse(BT.native.paired()); } catch (e) { }
    list.sort((a, b) => (b.phone ? 1 : 0) - (a.phone ? 1 : 0));
    B.innerHTML = `<div class="note">Do'stingiz telefonini tanlang (avval Bluetooth sozlamalarida juftlangan bo'lishi kerak):</div><div class="bt-list">${list.length ? list.map(d => `<button class="lk" data-addr="${d.addr}"><b>${d.phone ? '📱 ' : ''}${esc(d.name)}</b><small>${d.addr}</small></button>`).join('') : "<div class='note'>Juftlangan qurilma yo'q.</div>"}</div><div class="btns"><button class="btn" data-a="pair">⚙️ Bluetooth sozlamalari</button><button class="btn" data-a="back">Orqaga</button></div>`;
  }
  if (v === 'pickId') B.innerHTML = `<div class="note">${esc(BT.peerDev)} — do'stingiz ekranidagi o'yin ID sini kiriting:</div><div class="promo-row"><input id="btIdIn" inputmode="numeric" maxlength="4" placeholder="ID" autocomplete="off"><button class="btn main" data-a="connect">Ulanish</button></div><div class="btns"><button class="btn" data-a="back">Orqaga</button></div>`;
  if (v === 'wait') B.innerHTML = `<div class="bt-wait">⏳ ${extra}</div><div class="btns"><button class="btn" data-a="back">Bekor qilish</button></div>`;
  if (v === 'msg') B.innerHTML = `<div class="note">${extra}</div><div class="btns"><button class="btn" data-a="back">Orqaga</button></div>`;
}
const esc = t => String(t).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
$('#btSheet').addEventListener('click', e => {
  const c = e.target.closest('#btCol .chip'); if (c) { BT.color = c.dataset.v; $$('#btCol .chip').forEach(x => x.classList.toggle('on', x === c)); return; }
  const d = e.target.closest('[data-addr]'); if (d) { BT.addr = d.dataset.addr; BT.peerDev = d.querySelector('b').textContent; btView('pickId'); return; }
  const b = e.target.closest('[data-a]'); if (!b) return; sfx.play('click');
  const a = b.dataset.a, N = BT.native;
  if (a === 'close') { if (!BT.linked) { N && N.close(); } $('#btSheet').classList.add('hide'); }
  if (a === 'perm') N.askPerm();
  if (a === 'enable') N.enable();
  if (a === 'pair') N.openSettings();
  if (a === 'back') { N && N.close(); BT.linked = false; btView('home'); }
  if (a === 'host') { BT.role = 'host'; BT.id = String(1000 + Math.floor(Math.random() * 9000)); N.host(); btView('host'); }
  if (a === 'join') { BT.role = 'guest'; btView('join'); }
  if (a === 'connect') { const id = ($('#btIdIn').value || '').trim(); if (!/^\d{4}$/.test(id)) { toast("ID 4 ta raqamdan iborat"); return; } BT.id = id; N.join(BT.addr); btView('wait', `${esc(BT.peerDev)} bilan ulanmoqda...`); }
});
window.__btEvt = (type, data) => {
  if (type === 'perm' || type === 'enabled') { btView('home'); return; }
  if (type === 'listening') return;
  if (type === 'error') { BT.linked = false; btView('msg', esc(data)); return; }
  if (type === 'connected') { BT.linked = true; BT.peerDev = data || BT.peerDev; if (BT.role === 'guest') btSend({ t: 'hello', id: BT.id, name: S.name, rating: Math.round(P.rating), v: 1 }); else btView('host', 'Telefon ulandi, ID tekshirilmoqda...'); return; }
  if (type === 'closed') { const was = BT.linked; BT.linked = false; if (G && G.mode === 'bt' && !G.over) { G.over = true; toast("Bluetooth aloqasi uzildi"); say([{ who: 'A', text: "Aloqa uzildi. Partiya to'xtatildi.", emo: 'calm' }], 2); setTimeout(() => { if (G && G.mode === 'bt') showMenu(); }, 3500); } else if (was && !$('#btSheet').classList.contains('hide')) btView('msg', 'Aloqa uzildi.'); return; }
  if (type !== 'msg') return;
  let m; try { m = JSON.parse(data); } catch (e) { return; }
  if (m.t === 'hello' && BT.role === 'host') {
    if (String(m.id) !== BT.id) { btSend({ t: 'reject', why: "ID noto'g'ri" }); setTimeout(() => { BT.native.close(); BT.linked = false; BT.native.host(); btView('host', "Noto'g'ri ID kiritildi. Kutilmoqda..."); }, 400); return; }
    const mine = BT.color === 'r' ? (Math.random() < 0.5 ? 'w' : 'b') : BT.color;
    btSend({ t: 'welcome', name: S.name, rating: Math.round(P.rating), hostColor: mine });
    startBt(mine, m.name, m.rating);
  }
  if (m.t === 'welcome' && BT.role === 'guest') startBt(m.hostColor === 'w' ? 'b' : 'w', m.name, m.rating);
  if (m.t === 'reject') { btView('msg', `Do'stingiz rad etdi: ${esc(m.why || '')}. ID ni tekshirib, qayta urinib ko'ring.`); BT.native.close(); BT.linked = false; }
  if (!G || G.mode !== 'bt') return;
  if (m.t === 'move' && m.no === G.o.no) { G.pending = m; if (!G.busy) turn(); }
  if (m.t === 'resign' && m.no === G.o.no && !G.over) { const loser = G.o.color === 'w' ? 'b' : 'w'; endGame({ result: loser === 'w' ? '0-1' : '1-0' }, 'taslim'); }
  if (m.t === 'again' && m.no > (G.o.no || 1)) { $('#over').classList.add('hide'); toast("Do'stingiz yangi o'yin boshladi"); newGame({ ...G.o, no: m.no, color: m.color === 'w' ? 'b' : 'w' }); }
  if (m.t === 'bye') { toast("Do'stingiz o'yindan chiqdi"); G.over = true; setTimeout(() => { if (G && G.mode === 'bt') showMenu(); }, 2500); }
};
function startBt(color, oppName, oppRating) {
  $('#btSheet').classList.add('hide'); sfx.play('promote');
  toast(`🔵 ${oppName || "Do'stingiz"} bilan ulandi!`);
  newGame({ mode: 'bt', color, oppName: oppName || "Do'stingiz", oppRating: +oppRating || 1200, no: 1 });
}

/* ================= Birgalikda: three players on a hexagonal board ================= */
let TG = null, triView = null;
const TNAME = { 1: 'piyoda', 2: 'ot', 3: 'fil', 4: 'ruh', 5: 'farzin', 6: 'shoh' }, TACC = { 1: 'piyodasini', 2: 'otini', 3: 'filini', 4: 'ruhini', 5: 'farzinini', 6: 'shohini' };
function openTri() {
  const seats = S.triSeats || [{ name: S.name, bot: 0 }, { name: S.name2, bot: 0 }, { name: "3-o'yinchi", bot: 0 }];
  $('#triSeats').innerHTML = seats.map((x, i) => `<div class="row tri-seat"><label><span class="tdot t${i}"></span>${TRI_COLORS[i]}</label><input type="text" maxlength="18" data-i="${i}" value="${esc(x.name)}"><div class="chips" data-i="${i}"><button class="chip${x.bot ? '' : ' on'}" data-v="0">Odam</button><button class="chip${x.bot ? ' on' : ''}" data-v="1">Bot</button></div></div>`).join('');
  $('#triSetup').classList.remove('hide');
}
$('#triSetup').addEventListener('click', e => {
  const c = e.target.closest('.chips[data-i] .chip'); if (c) { c.parentElement.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === c)); return; }
  const b = e.target.closest('[data-a]'); if (!b) return; sfx.play('click');
  if (b.dataset.a === 'close') $('#triSetup').classList.add('hide');
  if (b.dataset.a === 'looks') openLooks();
  if (b.dataset.a === 'start') {
    const seats = [0, 1, 2].map(i => ({ name: ($(`#triSeats input[data-i="${i}"]`).value.trim() || `${i + 1}-o'yinchi`), bot: +$(`#triSeats .chips[data-i="${i}"] .chip.on`).dataset.v }));
    S.triSeats = seats; save(); $('#triSetup').classList.add('hide'); startTri(seats);
  }
});
function startTri(seats) {
  hush(); G = null; board.menuSpin = false; board.clearArrows(); board.highlight({});
  $('#menu').classList.add('hide'); $('#hud').classList.add('hide'); $('#over').classList.add('hide'); $('#triHud').classList.remove('hide');
  if (!triView) { triView = new Tri3D(board); triView.onCell = triCell; }
  triView.red = null; triView.show(true);
  TG = { g: new Tri(), seats: seats.map(x => ({ ...x, human: !x.bot })), sel: null, busy: false, over: false, gen: (TG ? TG.gen : 0) + 1, caps: [0, 0, 0] };
  triView.setPosition(TG.g); triView.highlight({});
  board.view.targetAz = 0; board.view.az = 0;
  triHud(); sfx.startMusic('calm');
  const n = seats.map(x => callName({ name: x.name, human: !x.bot }));
  say([{ who: 'A', text: `Assalomu alaykum! Bugun noyob partiya: uch kishilik shaxmat. Oq donalar — ${n[0]}, qizil donalar — ${n[1]}, qora donalar — ${n[2]}.`, emo: 'excited' },
       { who: 'B', text: "Bu yerda har bir o'yinchining ikki raqibi bor. Eng muhimi — ikki tomonni birdan kuzatish. Kim birinchi mot qo'ysa, o'sha g'olib!", emo: 'friendly' }], 2);
  setTimeout(triTurn, 600);
}
function triHud() {
  $('#triPl').innerHTML = TG.seats.map((x, i) => `<div class="tpl${TG.g.turn === i && !TG.over ? ' on' : ''}"><span class="tdot t${i}"></span><b>${esc(x.name)}</b><small>${x.bot ? 'Bot' : TRI_COLORS[i]}${TG.caps[i] ? ' • +' + TG.caps[i] : ''}</small></div>`).join('');
}
function triCheckCells() { const g = TG.g, out = []; for (let p = 0; p < 3; p++) if (g.inCheck(p)) out.push(g.kingOf(p)); return out; }
function triTurn() {
  if (!TG || TG.over) return;
  const g = TG.g, p = g.turn, seat = TG.seats[p];
  triHud();
  if (S.rot && TG.seats.filter(x => x.human).length > 1 && seat.human) board.view.targetAz = p * 2 * Math.PI / 3;
  const ms = g.moves(p);
  if (!ms.length) {
    if (g.inCheck(p)) { const ch = g.checkers(p); const lastP = g.last ? g.b[g.last.to] && g.b[g.last.to].p : ch[0]; triEnd(ch.includes(lastP) ? lastP : ch[0], 'mot', p); }
    else triEnd(null, 'pat', p);
    return;
  }
  if (!seat.human) { const gen = TG.gen; TG.busy = true; setTimeout(() => { if (!TG || TG.gen !== gen) return; const m = botMove(g, 1); TG.busy = false; if (m) triPlay(m); }, 900 + Math.random() * 700); }
}
function triCell(cell) {
  if (!TG || TG.over || TG.busy) return;
  const g = TG.g, p = g.turn; if (!TG.seats[p].human) return;
  const x = g.b[cell];
  if (TG.sel !== null) { const m = g.moves(p).find(m => m.from === TG.sel && m.to === cell); if (m) { TG.sel = null; triPlay(m); return; } }
  if (x && x.p === p) { const ms = g.moves(p).filter(m => m.from === cell); if (ms.length) { TG.sel = cell; sfx.play('select'); triView.highlight({ sel: cell, moves: ms, last: g.last, check: triCheckCells() }); return; } }
  TG.sel = null; triView.highlight({ last: g.last, check: triCheckCells() });
}
async function triPlay(m) {
  const g = TG.g, gen = TG.gen, p = g.turn, n = callName({ name: TG.seats[p].name, human: TG.seats[p].human });
  TG.busy = true; TG.sel = null; triView.highlight({ last: g.last });
  const capName = m.cap ? callName({ name: TG.seats[m.capP].name, human: TG.seats[m.capP].human }) : '';
  g.make(m); if (m.cap) TG.caps[p] += { 1: 1, 2: 3, 3: 3, 4: 5, 5: 9, 6: 0 }[m.cap];
  await triView.animate(m, g);
  if (!TG || TG.gen !== gen) return;
  if (m.cap === TKING) { TG.busy = false; triEnd(p, 'shoh', m.capP); return; }
  const checks = triCheckCells();
  triView.highlight({ last: g.last, check: checks });
  if (checks.length) { sfx.play('check'); if (quiet() || Math.random() < 0.6) say([{ who: 'A', text: pick([`Shoh! ${n} hujum qilyapti!`, `${n} shoh berdi!`, `Shoh! Endi qaysi tomondan himoya qilinadi?`]), emo: 'excited' }], 1); }
  else if (m.cap && m.cap >= 3 && quiet()) say([{ who: pick(['A', 'B']), text: pick([`${n} ${capName}ning ${TACC[m.cap]} oldi!`, `Katta yo'qotish: ${capName} ${TNAME[m.cap]}dan ayrildi.`, `${n} ${TACC[m.cap]} olib qo'ydi. ${capName} endi ikki raqibga qarshi qiynaladi.`]), emo: 'excited' }], 1);
  else if (!m.cap && Math.random() < 0.08 && quiet()) say([{ who: pick(['A', 'B']), text: pick(["Uch kishilik shaxmatda eng xavflisi — ikki raqib bir-biri bilan kurashayotganda chetda turgan o'yinchi.", "Markaz bu taxtada hammadan muhim: u yerda uch tomonning chiziqlari kesishadi.", "Qiziq, kim kim bilan ittifoq tuzyapti? Shaxmatda ham diplomatiya bor!", "Bu yerda filning yo'li markazda burilib ketadi. Shuning uchun hisob-kitob qiyinroq."]), emo: 'thinking' }], 1);
  TG.busy = false; triHud(); triTurn();
}
async function triEnd(winner, why, loser) {
  TG.over = true; triHud();
  const gen = TG.gen, W = winner !== null ? TG.seats[winner] : null, Lz = loser !== undefined && loser !== null ? TG.seats[loser] : null;
  const wn = W ? callName({ name: W.name, human: W.human }) : '', ln = Lz ? callName({ name: Lz.name, human: Lz.human }) : '';
  if (W) { sfx.play('mate'); say([{ who: 'A', text: why === 'shoh' ? `${wn} ${ln}ning shohini oldi! Partiya tugadi, ${wn} g'olib!` : `Mot! ${wn} ${ln}ga mot qo'ydi va uch kishilik jangda g'olib bo'ldi!`, emo: 'excited' }, { who: 'B', text: "Ikki raqibga qarshi g'alaba — bu ikki baravar qiyin. Tabriklaymiz!", emo: 'grateful' }], 3); }
  else say([{ who: 'A', text: `Pat! ${ln}ning yuradigan joyi qolmadi. Partiya durang.`, emo: 'calm' }], 3);
  if (W && W.human && W.name === S.name) { const before = rankOf(P); P.stats.tri = (P.stats.tri || 0) + 1; saveP(); rankNews(before); }
  await waitTalk(15000); if (!TG || TG.gen !== gen) return;
  if (W && W.human) await showNews({ winner: W.name, loser: Lz ? Lz.name : '', moves: Math.ceil(TG.g.hist.length / 3), champion: false, round: 0 });
  if (!TG || TG.gen !== gen) return;
  $('#overT').textContent = W ? `${W.name} yutdi!` : 'Durang';
  $('#overW').textContent = W ? (why === 'shoh' ? 'Shoh olindi' : 'Mot') + ` — ${Lz ? Lz.name : ''}` : 'Pat';
  $('#againB').textContent = "Yana o'ynash"; $('#over').classList.remove('hide');
}
function leaveTri() { if (triView) triView.show(false); TG = null; $('#triHud').classList.add('hide'); }
$('#triHud').addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || !TG) return; sfx.play('click');
  if (b.dataset.a === 'exit') { leaveTri(); showMenu(); }
  if (b.dataset.a === 'cam') board.view.targetAz += 2 * Math.PI / 3;
  if (b.dataset.a === 'undo') { if (TG.busy || TG.over || !TG.g.hist.length) return; let k = 0; do { TG.g.unmake(); k++; } while (TG.g.hist.length && !TG.seats[TG.g.turn].human && k < 3); triView.setPosition(TG.g); triView.highlight({ last: TG.g.last }); triHud(); toast('Yurish qaytarildi'); }
});

/* ================= menu and sheets ================= */
function showMenu() {
  if (TG) leaveTri();
  hush(); G = null; board.clearArrows(); board.highlight({});
  $('#hud').classList.add('hide'); $('#menu').classList.remove('hide');
  board.setPosition(new Chess(START)); board.menuSpin = true;
  $('#crown').classList.toggle('hide', !P.champion);
  wallet(); sfx.startMusic('calm');
}
$('#menu').addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return; sfx.play('click');
  const a = b.dataset.a;
  if (a === 'bot') openSetup('bot');
  else if (a === 'teach') openSetup('teach');
  else if (a === 'pvp') $('#duo').classList.remove('hide');
  else if (a === 'tri') openTri();
  else if (a === 'looks') openLooks();
  else if (a === 'rank') openRank();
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
  if (b.dataset.a === 'looks') openLooks();
  if (b.dataset.a === 'start') { $('#setup').classList.add('hide'); newGame({ mode: setupMode, level: S.level, color: S.color }); }
});
function openChamp() {
  const l = $('#ladder'); l.innerHTML = '';
  CHAMP.forEach((o, i) => {
    const done = P.beaten.includes(o.n);
    const d = document.createElement('div'); d.className = 'rung' + (done ? ' done' : '') + (o.crown ? ' cur' : ''); d.dataset.i = i; d.style.cursor = 'pointer';
    d.innerHTML = `<b>${done ? '✓' : o.n}</b><span>${o.name} <small style="color:#a99f8b">${o.land} • ${o.years}</small>${o.crown ? ' — 👑 amaldagi jahon chempioni' : ''}</span><span class="elo">${LEVELS[o.level].name}</span>`;
    l.appendChild(d);
  });
  if (P.champion) { const d = document.createElement('div'); d.className = 'rung cur'; d.innerHTML = `<b>👑</b><span>${S.name} — jahon chempioni! Tojni himoya qilish uchun istalgan chempion bilan o'ynang.</span>`; l.appendChild(d); }
  $('#champ').classList.remove('hide');
}
function startChamp(i) { const c = CHAMP[i]; P.round = i; saveP(); $('#champ').classList.add('hide'); newGame({ mode: 'champ', round: i, level: c.level, color: i % 2 ? 'b' : 'w', opp: c }); }
$('#champ').addEventListener('click', e => {
  const r = e.target.closest('.rung[data-i]'); if (r) { sfx.play('click'); startChamp(+r.dataset.i); return; }
  const b = e.target.closest('[data-a]'); if (!b) return; sfx.play('click');
  if (b.dataset.a === 'close') $('#champ').classList.add('hide');
  if (b.dataset.a === 'reset') { P.beaten = []; P.champion = false; saveP(); openChamp(); }
  if (b.dataset.a === 'start') { const nxt = CHAMP.findIndex(c => !P.beaten.includes(c.n)); startChamp(nxt < 0 ? CHAMP.length - 1 : nxt); }
});
function openSettings() {
  $('#sName').value = S.name; $('#sName2').value = S.name2;
  const set = (id, v) => $$(`#${id} .chip`).forEach(c => c.classList.toggle('on', c.dataset.v === String(v)));
  set('sComm', S.comm); set('sStrict', S.tstyle); set('sTrack', sfx.track); set('sSpeed', S.speed); set('sRot', S.rot); set('sQual', S.quality);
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
    if (id === 'sComm') S.comm = v; if (id === 'sStrict') { S.tstyle = v; teacher = new Teacher(v); } if (id === 'sTrack') { S.track = +v; sfx.track = +v; sfx.startMusic('calm'); } if (id === 'sSpeed') { S.speed = +v; board.speed = S.speed; } if (id === 'sRot') S.rot = +v; if (id === 'sQual') { S.quality = v; board.setQuality(v); }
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
  if (o.mode === 'bt') { const me = { name: S.name, human: true, local: true }, op = { name: o.oppName || "Do'stingiz", human: true, remote: true }; return o.color === 'w' ? { w: me, b: op } : { w: op, b: me }; }
  const me = o.color === 'r' ? (Math.random() < 0.5 ? 'w' : 'b') : o.color;
  const L = LEVELS[o.level];
  const botName = o.opp ? o.opp.name : `Bot (${L.name})`;
  const p = { w: null, b: null };
  p[me] = { name: S.name, human: true };
  p[me === 'w' ? 'b' : 'w'] = { name: botName, human: false, level: o.level };
  return p;
}
// how the commentators call a player ("Siz" would break the grammar of third-person sentences)
const callName = p => p.human && /^siz$/i.test(p.name.trim()) ? 'Mehmonimiz' : p.name;
function newGame(o) {
  $('#menu').classList.add('hide'); $('#over').classList.add('hide'); $('#hud').classList.remove('hide');
  hush(); board.clearArrows(); board.menuSpin = false;
  const chess = new Chess(o.fen || START);
  G = { o, mode: o.mode, chess, pl: players(o), oppRating: o.oppRating, sel: null, busy: false, sans: [], evalW: 0.2, best: null, an: null, over: false, opening: null, plies: 0, gen: (G ? G.gen : 0) + 1 };
  board.setPosition(chess);
  // attack effects: your chosen one (all are free); strong bots bring their own
  const botSkill = lv => lv >= 3 ? pick(['olov', 'muz', 'chaqmoq', 'soya']) : lv >= 1 ? pick(['nur', 'olov', 'muz']) : 'nur';
  for (const sd of ['w', 'b']) board.skill[sd] = G.pl[sd].human ? S.skill : botSkill(G.pl[sd].level || 0);
  if (G.mode === 'pvp') board.skill.b = S.skill === 'nur' ? 'soya' : S.skill;
  const human = G.mode === 'bt' ? o.color : G.mode === 'pvp' ? 'w' : (G.pl.w.human ? 'w' : 'b');
  board.setSide(human, true);
  $('#pW .nm').textContent = G.pl.w.name; $('#pB .nm').textContent = G.pl.b.name;
  $('#pW .av').textContent = G.pl.w.name[0].toUpperCase(); $('#pB .av').textContent = G.pl.b.name[0].toUpperCase();
  $('[data-a=hint]').classList.toggle('hide', G.mode !== 'teach');
  G.advice = null;
  $('[data-a=undo]').classList.toggle('hide', G.mode === 'champ');
  updateHud(); sfx.startMusic('calm');
  if (G.mode === 'teach') say([{ who: 'T', text: teacher.hello(), emo: teacher.emo }], 3);
  else {
    const fav = G.mode === 'pvp' ? pick([callName(G.pl.w), callName(G.pl.b)]) : callName(G.pl.w.human ? G.pl.w : G.pl.b);
    say(comm.start({ w: callName(G.pl.w), b: callName(G.pl.b), fav: fav === 'Siz' ? 'mehmonimiz' : fav }), 2);
    if (G.mode === 'champ') say(comm.champIntro(o.opp, callName(G.pl.w.human ? G.pl.w : G.pl.b)), 2);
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
  $('#evaltxt').textContent = Math.abs(G.evalW) > 50 ? (G.evalW > 0 ? 'Oq: mot' : 'Qora: mot') : (G.evalW > 0 ? '+' : '') + G.evalW.toFixed(1);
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

// the coach looks deeper than any bot level and shows the best move with its reasons
async function coachAdvise(how) {   // 'silent': just study the position; true: the student asked for help
  const gen = G.gen, ply = G.plies, side = sideOf();
  const r = await think(G.chess, { depth: 14, time: 1800 });
  if (!G || G.gen !== gen || G.plies !== ply || !r.move) return;
  G.an = { ply, score: r.score / 100, best: r.move, san: r.san }; G.evalW = r.score / 100; updateHud();
  const m = G.chess.find(r.move.from, r.move.to, r.move.promo); if (!m) return;
  const sc = (side === 'w' ? r.score : -r.score) / 100;
  const why = reasons(G.chess, m, sc, G.plies), words = moveWords(G.chess, m);
  G.advice = { ply, from: m.from, to: m.to, words, why };
  if (how === 'silent') return;
  board.clearArrows(); board.arrow(m.from, m.to, 0x2e9e4f);
  say([{ who: 'T', text: teacher.hint(words, why), emo: teacher.emo }], 3);
}
function watchIdle() {
  const gen = G.gen, ply = G.plies; let n = 0;
  const tick = () => {
    if (!G || G.gen !== gen || G.plies !== ply || G.over) return;
    if (!G.busy && quiet()) say([{ who: 'T', text: teacher.idle(n++), emo: teacher.emo }], 3);
    if (n < 5) setTimeout(tick, 20000 + Math.random() * 8000);
  };
  setTimeout(tick, 28000);
}
async function turn() {
  if (!G || G.over) return;
  updateHud();
  const p = cur();
  if (G.mode === 'pvp' && S.rot) board.setSide(sideOf());
  if (p.remote) { const pm = G.pending; if (pm && pm.ply === G.plies) { G.pending = null; const m = G.chess.find(pm.from, pm.to, pm.promo || undefined) || G.chess.find(pm.from, pm.to); if (m) play(m); } return; }
  if (p.human) { if (G.mode === 'teach') { coachAdvise('silent'); watchIdle(); } return; }          // wait for taps
  // the bot plays: keep the talk in step first
  G.busy = true; const gen = G.gen;
  $(sideOf() === 'w' ? '#pW .cap' : '#pB .cap').insertAdjacentHTML('beforeend', '<span class="think"> o\'ylayapti…</span>');
  await waitTalk(6000);
  const L = LEVELS[p.level];
  const t0 = Date.now();
  const filler = setTimeout(() => { if (G && G.gen === gen && quiet() && Math.random() < 0.5) say(comm.filler({ thinker: callName(p) }), 1); }, 2600);
  const r = await think(G.chess, L.opt);
  clearTimeout(filler);
  const wait = 700 - (Date.now() - t0); if (wait > 0) await sleep(wait);
  $$('.think').forEach(e => e.remove());
  if (!G || G.gen !== gen || !r.move) return;
  const m = G.chess.find(r.move.from, r.move.to, r.move.promo);
  if (m) await play(m);
}
function onSquare(sq) {
  if (!G || G.over || G.busy || !cur().human || cur().remote) return;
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
  if (G.mode === 'bt' && mover.local) btSend({ t: 'move', from: m.from, to: m.to, promo: m.promo || 0, ply: G.plies, no: G.o.no });
  G.busy = true; G.sel = null; board.clearArrows(); updateHud();
  const before = (G.mode === 'teach' && G.an && G.an.ply === G.plies) ? G.an : await analysisNow();
  if (!G || G.gen !== gen) return;
  const san = c.san(m), type = typeOf(m.piece);
  const info = { from: m.from, to: m.to, type, side, capSq: m.flags & F_EP ? m.to + (c.turn ? 16 : -16) : (m.cap ? m.to : null), promo: m.flags & F_PROMO ? m.promo : 0 };
  if (m.flags & F_CASTLE) { const r0 = c.turn ? 112 : 0, k = (m.to & 7) === 6; info.castle = { from: k ? r0 + 7 : r0, to: k ? r0 + 5 : r0 + 3 }; sfx.play('castle'); }
  const wasBest = before && before.best && before.best.from === m.from && before.best.to === m.to;
  const bestText = before && before.best && !wasBest ? moveWords(c, c.find(before.best.from, before.best.to, before.best.promo) || m) : null;
  // the battle on the board
  await board.move(info);
  if (!G || G.gen !== gen) return;
  c.make(m); G.sans.push(san); G.plies++; G.last = { from: m.from, to: m.to };
  const status = c.status(), check = c.inCheck();
  if (check && !status) sfx.play('check');
  updateHud();
  // what the engine thinks now
  const after = status ? { score: status.result === '1-0' ? 300 : status.result === '0-1' ? -300 : 0, best: null } : await analyse();
  if (!G || G.gen !== gen) return;
  const sgn = side === 'w' ? 1 : -1;
  const swing = before && after ? (after.score - before.score) * sgn : 0;
  const ev = { moverName: callName(mover), oppName: callName(opp), type, to: sqName(m.to), cap: m.cap ? typeOf(m.cap) : 0, check, mate: status && status.reason === 'mat', castle: !!(m.flags & F_CASTLE), promo: info.promo, swing, best: bestText };
  ev.blunder = !!before && swing <= -2.2 && Math.abs(before.score) < 15; ev.mistake = !ev.blunder && swing <= -0.9; ev.great = wasBest && !ev.cap && Math.random() < 0.25 && G.plies > 8;
  // opening name
  if (G.plies <= 10) { const on = openingName(G.sans); if (on && on[1] !== G.opening && on[0].split(' ').length === G.sans.length) { G.opening = on[1]; if (G.mode !== 'teach') say(comm.opening(on[1], {}), 1); } }
  // talk
  if (G.mode === 'teach') await teacherReact(m, side, before, after, swing, wasBest, bestText, ev);
  else {
    const prio = ev.mate || ev.blunder || (ev.cap && ev.cap >= 4) || ev.promo ? 2 : 1;
    say(comm.move(ev), prio);
    if (!status && G.plies % 12 === 0) say(comm.summary({ eval: G.evalW, white: callName(G.pl.w), black: callName(G.pl.b), fav: callName(G.pl.w.human ? G.pl.w : G.pl.b) }), 1);
  }
  if (!G || G.gen !== gen) return;
  if (status) { await endGame(status); return; }
  G.busy = false;
  turn();
}
async function teacherReact(m, side, before, after, swing, wasBest, bestText, ev) {
  const human = G.pl[side].human;
  if (!human) { const t = teacher.oppMove(G.chess, side === 'w' ? BLACK : 0, m); if (t) say([{ who: 'T', text: t, emo: 'thinking' }], 2); return; }
  const adv = G.advice && G.advice.ply === G.plies - 1 ? G.advice : null;
  const r = { best: bestText, bestWhy: adv && !wasBest ? (adv.why[0] || '') : '' };
  r.grade = wasBest || swing > -0.3 ? (wasBest ? 'best' : 'ok') : swing > -0.9 ? 'inaccuracy' : swing > -2.2 ? 'mistake' : 'blunder';
  if (r.grade !== 'best' && r.grade !== 'ok') { const hg = hanging(G.chess, side === 'w' ? 0 : BLACK).find(x => x.gain >= 2); if (hg) r.hang = hg; }
  if (r.grade !== 'best' && r.grade !== 'ok' && after && after.best) {
    const tm = G.chess.find(after.best.from, after.best.to, after.best.promo);
    if (tm) {
      r.threat = moveWords(G.chess, tm);
      if (tm.cap) r.threatCap = typeOf(tm.cap);
      G.chess.make(tm); r.threatCheck = G.chess.inCheck(); G.chess.unmake();
      const osc = (side === 'w' ? -after.score : after.score);
      if (osc > 50) r.mate = true;
    }
  }
  const res = teacher.react(r); if (!res) return;
  if (res.emo === 'angry') sfx.play('angry'); else if (r.grade === 'best') sfx.play('good');
  say([{ who: 'T', text: res.text, emo: res.emo }], 3);
  if (res.undo) {
    G.busy = true;
    await waitTalk(20000);
    if (!G) return;
    G.chess.unmake(); G.sans.pop(); G.plies--; G.last = null; board.setPosition(G.chess); if (before) { G.an = before; G.evalW = before.score; }
    toast("Ustoz yurishni qaytardi — qaytadan o'ylang");
    updateHud(); G.busy = false;
    throw 'undone';   // stops the rest of play()
  }
}
async function endGame(st, reason) {
  G.over = true; G.busy = false; updateHud();
  const res = st.result, why = reason || st.reason;
  const winSide = res === '1-0' ? 'w' : res === '0-1' ? 'b' : null;
  if (why === 'mat') { await board.kingFall(G.chess.kings[G.chess.turn ? 1 : 0]); sfx.play('mate'); }
  if (winSide) board.celebrate(winSide);
  const winner = winSide ? G.pl[winSide] : null, loser = winSide ? G.pl[winSide === 'w' ? 'b' : 'w'] : null;
  if (G.mode === 'teach') say([{ who: 'T', text: teacher.end(winner && winner.human), emo: winner && winner.human ? 'grateful' : 'annoyed' }], 3);
  else say(comm.end({ result: winSide ? 'win' : 'draw', reason: why, winner: winner && callName(winner), loser: loser && callName(loser) }), 3);
  const humanWon = winner && (G.mode === 'bt' ? winner.local : winner.human);
  const rankBefore = rankOf(P);
  if (G.mode !== 'pvp') { if (humanWon) P.wins++; else if (winSide) P.losses++; else P.draws++; }
  const PS = P.stats;
  if (G.mode === 'bot' && humanWon) PS.bot = (PS.bot || 0) + 1;
  if (G.mode === 'champ' && humanWon) PS.champ = (PS.champ || 0) + 1;
  if (G.mode === 'teach') PS.teach = (PS.teach || 0) + 1;
  if (G.mode === 'pvp') PS.pvp = (PS.pvp || 0) + 1;
  if (G.mode === 'bt' && humanWon) PS.bt = (PS.bt || 0) + 1;
  let champNow = false, nextRound = false;
  if (G.mode === 'champ' && humanWon) { const c = CHAMP[G.o.round]; if (!P.beaten.includes(c.n)) P.beaten.push(c.n); if (c.crown) { P.champion = true; champNow = true; } else { P.round = G.o.round + 1; nextRound = true; } }
  // rating (no coins: everything in the game is free and open)
  let dRate = null;
  if (G.mode === 'bt') dRate = rate(humanWon ? 1 : winSide ? 0 : 0.5, G.oppRating || 1200);
  else if (G.mode !== 'pvp') {
    const lv = (G.pl.w.human ? G.pl.b : G.pl.w).level || 0;
    if (G.mode !== 'teach') dRate = rate(humanWon ? 1 : winSide ? 0 : 0.5, LEVELS[lv].elo);
  }
  saveP(); rankNews(rankBefore);
  sfx.play(winSide ? (humanWon || G.mode === 'pvp' ? 'win' : 'lose') : 'check');
  await waitTalk(15000);
  if (!G) return;
  // the TV news for a winner
  if (winner && (humanWon || G.mode === 'pvp')) await showNews({ winner: callName(winner) === 'Mehmonimiz' ? 'Mehmonimiz' : winner.name, loser: loser.name, moves: Math.ceil(G.plies / 2), champion: champNow, round: G.mode === 'champ' ? G.o.round + 1 : 0 });
  if (!G) return;
  $('#overT').textContent = winSide ? (G.mode === 'pvp' ? `${winner.name} yutdi!` : humanWon ? (champNow ? '👑 JAHON CHEMPIONI!' : "G'alaba!") : "Mag'lubiyat") : 'Durang';
  G.overExtra = (dRate !== null ? `  •  Reyting ${dRate >= 0 ? '+' : ''}${dRate} (${Math.round(P.rating)})` : '');
  $('#overW').textContent = { mat: 'Mot', pat: 'Pat', takror: 'Uch marta takrorlanish', '50': 'Ellik yurish qoidasi', kuch: 'Mot uchun kuch yetmaydi', taslim: 'Taslim bo\'ldi' }[why] + (nextRound ? ` — keyingi bosqich: ${CHAMP[P.round].name}` : '') + G.overExtra;
  $('#againB').textContent = nextRound ? 'Keyingi bosqich' : 'Yana o\'ynash';
  $('#over').classList.remove('hide');
}
$('#over').addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return; sfx.play('click');
  if (TG) { $('#over').classList.add('hide'); if (b.dataset.a === 'again') startTri(TG.seats); else if (b.dataset.a === 'menu') { leaveTri(); showMenu(); } return; }
  if (b.dataset.a === 'menu') { $('#over').classList.add('hide'); showMenu(); }
  if (b.dataset.a === 'board') $('#over').classList.add('hide');
  if (b.dataset.a === 'again') {
    const o = G.o; $('#over').classList.add('hide');
    if (o.mode === 'champ') startChamp(Math.min(P.round, CHAMP.length - 1));
    else if (o.mode === 'bt') { const no = (o.no || 1) + 1, color = o.color === 'w' ? 'b' : 'w'; btSend({ t: 'again', no, color }); newGame({ ...o, no, color }); }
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
      if (v.champion) say([{ who: 'A', text: `${v.winner} — yangi jahon chempioni! Hurmatli tomoshabinlar, bu tarixiy lahza. Javohir Sindarovdan keyin yana bir g'alaba!`, emo: 'excited' }, { who: 'B', text: `Chin dildan tabriklaymiz! Bunday g'alaba yillar davomidagi mehnat natijasi.`, emo: 'grateful' }], 3);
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
    if (G.busy || G.mode === 'champ' || G.mode === 'bt') return;
    const n = G.mode === 'pvp' ? 1 : (cur().human ? 2 : 1);
    if (G.plies < n) return;
    for (let i = 0; i < n; i++) { G.chess.unmake(); G.sans.pop(); G.plies--; }
    G.over = false; G.last = null; G.sel = null; board.setPosition(G.chess); board.clearArrows(); hush(); analyse(); updateHud(); toast('Yurish qaytarildi');
  }
  if (a === 'hint') {
    if (G.busy || !cur().human) return;
    hush(); coachAdvise(true);
  }
  if (a === 'resign') {
    if (G.over || G.busy) return;
    const loserSide = G.mode === 'bt' ? G.o.color : G.mode === 'pvp' ? sideOf() : (G.pl.w.human ? 'w' : 'b');
    if (G.mode === 'bt') btSend({ t: 'resign', no: G.o.no });
    endGame({ result: loserSide === 'w' ? '0-1' : '1-0' }, 'taslim');
  }
});
$('#pause').addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return; sfx.play('click');
  $('#pause').classList.add('hide');
  if (b.dataset.a === 'settings') openSettings();
  if (b.dataset.a === 'exit') { if (G && G.mode === 'bt') { btSend({ t: 'bye' }); BT.native && BT.native.close(); } showMenu(); }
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
