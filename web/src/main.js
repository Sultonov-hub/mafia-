import { REGIONS, OFFICES, TOPICS, COUNTRIES } from './data.js';
import { newGame, tick, dateStr, dateOf, durStr, money, holder, hokim, fullName, shortName, trait, addNews, addInbox, moodRegion, signBill, vetoBill, applyChange, newTask, clamp, rnd, pick, TERM_DAYS, monthRevenue, monthSpend, recalcApproval, makePerson } from './game.js';
import { parse, norm } from './parser.js';
import { describe, execute, resolve } from './exec.js';
import { reportScene, presidentLine, officialReply, inspectResult, randomEvent, pressQuestions, JOURNALISTS } from './reports.js';
import { Speech } from './speech.js';

const $ = id => document.getElementById(id);
const IMG = window.IMG || {};
const ANCHORS = [['Malika Yusupova', 1], ['Jasur Karimov', 0], ['Nilufar Rahimova', 1], ['Sardor Aliyev', 0], ['Dilnoza Tursunova', 1], ['Bekzod Qodirov', 0], ['Madina Ergasheva', 1], ['Otabek Nazarov', 0], ['Kamola Saidova', 1], ['Azizbek Hamidov', 0]];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const KEY = 'prz.save.v1';
let S = null, tabName = 'inbox', selCountry = 'kz';
const speech = new Speech();
let voiceOn = localStorage.getItem('prz.voice') !== 'off';

// ---------- saving ----------
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }
function load() { try { const t = localStorage.getItem(KEY); return t ? JSON.parse(t) : null; } catch (e) { return null; } }

// ---------- portraits ----------
const photoOf = id => { try { return localStorage.getItem('prz.ph.' + id); } catch (e) { return null; } };
function avatarSvg(p) {
  const h = p.hue || 210, ini = ((p.first || ' ')[0] + (p.sur || ' ')[0]).toUpperCase();
  return `<svg viewBox="0 0 100 120" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g${p.id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${h},35%,32%)"/><stop offset="1" stop-color="hsl(${h},40%,16%)"/></linearGradient></defs><rect width="100" height="120" fill="url(#g${p.id})"/><circle cx="50" cy="46" r="20" fill="hsl(${h},20%,70%)" opacity=".55"/><path d="M12 120 C14 86 30 74 50 74 C70 74 86 86 88 120Z" fill="hsl(${h},25%,${p.female ? 55 : 12}%)" opacity=".8"/>${p.female ? '' : '<path d="M44 76 L50 98 L56 76Z" fill="#eee" opacity=".6"/>'}<text x="50" y="52" text-anchor="middle" font-size="15" font-weight="700" fill="#fff" font-family="sans-serif">${ini}</text></svg>`;
}
function face(p, big) {
  if (!p) return avatarSvg({ id: 'x', first: '?', sur: '?', hue: 220 });
  if (p.me) return `<img src="${big ? IMG.orion : IMG.orionFace}" alt="Janob Orion">`;
  if (p.anchor != null) return `<img src="${IMG['a' + p.anchor]}" alt="">`;
  const ph = photoOf(p.id); return ph ? `<img src="${ph}" alt="">` : avatarSvg(p);
}
const av = (p, s = 34) => `<span class="av" style="width:${s}px;height:${s}px">${face(p)}</span>`;
const ME = { me: true, first: 'Orion', sur: '', female: false };

// ---------- voice ----------
const MANNER = { calm: 'calm', angry: 'angry', sad: 'calm', worried: 'curious', confident: 'friendly', proud: 'friendly', grateful: 'grateful', friendly: 'friendly', serious: 'calm', scared: 'curious', news: 'news' };
function voiceFor(p, emo) {
  if (p && p.anchor != null) return { voice: p.female ? 'f1' : 'm1', role: 'narrator', manner: 'news', pitch: 1, rate: 1 };
  return { voice: p && p.female ? 'f1' : 'm1', role: 'emotional', manner: MANNER[emo] || 'calm', pitch: 1, rate: 1 };
}
function speak(p, text, emo, done) { if (!voiceOn || !speech.ready()) { done && done(); return; } speech.say(text, voiceFor(p, emo), done); }

// ---------- toast & breaking news ----------
function toast(t) { $('toast').innerHTML = ''; const d = document.createElement('div'); d.textContent = t; $('toast').appendChild(d); setTimeout(() => d.remove(), 2600); }
let brkT = 0;
let pendingBrk = null;
function breaking(n) {
  if ($('dlg').classList.contains('on')) { pendingBrk = n; return; }
  const a = S.anchor % 10; $('brkI').src = IMG['a' + a]; $('brkT').textContent = n.head; $('brk').classList.add('on');
  clearTimeout(brkT); brkT = setTimeout(() => $('brk').classList.remove('on'), 5200);
}

// ---------- scenes (someone speaks, with portrait) ----------
let sceneQ = [], sceneDone = null, curScene = null;
function scenes(list, done, opts) {
  sceneQ = list.filter(s => s && (s.who || s.me || s.p)); sceneDone = done; nextScene(opts);
}
function nextScene(opts) {
  const s = sceneQ.shift();
  if (!s) { curScene = null; if (sceneDone) { const f = sceneDone; sceneDone = null; f(); } else closeDlg(); return; }
  curScene = s;
  const p = s.me ? ME : s.p || S.people[s.who];
  $('dlg').classList.add('on'); $('dlg').classList.toggle('me', !!s.me);
  $('dPh').innerHTML = face(p, true) + (s.emo ? `<span class="emo">${EMO[s.emo] || ''}</span>` : '');
  $('dNm').textContent = s.me ? 'Prezident janob Orion' : s.name || fullName(p);
  $('dTt').textContent = s.me ? "O'zbekiston Respublikasi Prezidenti" : s.title || (p.title || p.prev || '');
  $('dTx').textContent = '';
  typeText(s.text);
  speech.stop(); speak(p, s.text, s.emo);
  const last = !sceneQ.length;
  $('dOps').innerHTML = ''; $('dRep').style.display = 'none';
  if (!last || !opts) addOp('Davom etish ›', 'pri', () => nextScene(opts));
  else showOpts(opts);
}
const EMO = { angry: 'g\'azabda', sad: 'xafa', worried: 'xavotirda', confident: 'ishonchli', proud: 'mamnun', grateful: 'minnatdor', friendly: 'samimiy', serious: 'jiddiy', scared: 'qo\'rquvda', calm: 'xotirjam' };
let typeTm = 0;
function typeText(t) { clearInterval(typeTm); let i = 0; const el = $('dTx'); typeTm = setInterval(() => { i += 2; el.textContent = t.slice(0, i); if (i >= t.length) clearInterval(typeTm); }, 18); }
function addOp(label, cls, f) { const b = document.createElement('button'); b.className = 'btn sm ' + (cls || 'ghost'); b.textContent = label; b.onclick = () => { clearInterval(typeTm); f(); }; $('dOps').appendChild(b); }
function showOpts(o) {
  $('dOps').innerHTML = '';
  for (const x of o.buttons || []) addOp(x.label, x.cls, x.f);
  if (o.input) { $('dRep').style.display = 'flex'; $('dIn').value = ''; $('dIn').placeholder = o.placeholder || $('dIn').placeholder; $('dSend').onclick = () => { const v = $('dIn').value.trim(); if (v) o.input(v); }; }
}
function closeDlg() { $('dlg').classList.remove('on'); speech.stop(); clearInterval(typeTm); refresh(); save(); if (pendingBrk) { const n = pendingBrk; pendingBrk = null; breaking(n); } }

// ---------- running orders ----------
function runActions(acts, ctx = {}, then) {
  const sc = [];
  for (const a of acts) {
    if (a.type === 'tone') continue;
    sc.push(...execute(S, a, ctx));
  }
  S.decrees.unshift({ day: S.day, text: acts.map(a => a.src || a.text).join(' ') }); if (S.decrees.length > 40) S.decrees.length = 40;
  recalcApproval(S); save();
  showBreaking();
  scenes(sc, then || closeDlg);
}
let lastNewsSeen = 0;
function showBreaking() { const n = S.news.find(n => n.breaking && n.day === S.day && !n.shown); if (n) { n.shown = true; breaking(n); } }

// ---------- top bar & map ----------
function refresh() {
  if (!S) return;
  const st = S.stats, left = TERM_DAYS * S.term - S.day;
  $('top').innerHTML = `<div class="date"><b>${dateStr(S.day)}</b><br><span class="mut">${S.term}-muddat • ${Math.floor(left / 30)} oy qoldi</span></div>` +
    chip('Xalq roziligi', Math.round(st.approval) + '%') + chip("YaIM o'sishi", st.gdp.toFixed(1).replace('.', ',') + '%') + chip('Inflyatsiya', st.infl.toFixed(1).replace('.', ',') + '%') + chip('Ishsizlik', st.unemp.toFixed(1).replace('.', ',') + '%') + chip('Budjet zaxirasi', money(Math.max(0, S.cash))) +
    `<button class="btn pri sm" id="bDay">Keyingi kun ›</button><button class="btn sm" id="bWeek">Hafta ››</button>`;
  $('bDay').onclick = () => advance(1); $('bWeek').onclick = () => advance(7);
  drawMap(); drawNav(); drawTab();
}
const chip = (l, v) => `<div class="chip">${l}<b>${v}</b></div>`;
const moodCol = m => m >= 60 ? '#3aa66b' : m >= 45 ? '#d9a441' : '#c9583f';
function drawMap() {
  let svg = `<svg viewBox="0 0 440 218" preserveAspectRatio="xMidYMid meet">`;
  for (const r of REGIONS) if (r.id !== 'TK') svg += `<path class="rg" data-r="${r.id}" d="${r.d}" fill="${moodCol(S.regions[r.id].mood)}"/>`;
  const tk = REGIONS[0]; svg += `<circle data-r="TK" class="rg" cx="${tk.cx}" cy="${tk.cy}" r="4.5" fill="${moodCol(S.regions.TK.mood)}" stroke="#fff" stroke-width="1.2"/>`;
  const out = { JI: [262, 86], TO: [334, 78], NG: [376, 96], AN: [394, 124], FA: [374, 160], SI: [292, 162], SU: [306, 206], XO: [118, 132] };
  for (const r of REGIONS) {
    if (r.id === 'TK') { svg += `<text x="${tk.cx - 6}" y="${tk.cy - 5}" text-anchor="end" font-size="8" font-weight="700" fill="#fff" stroke="#0b1424" stroke-width="2.2" paint-order="stroke" pointer-events="none">Toshkent</text>`; continue; }
    const o = out[r.id];
    if (o) svg += `<line x1="${r.cx}" y1="${r.cy}" x2="${o[0]}" y2="${o[1] - 3}" stroke="#eef1f6" stroke-width=".6" pointer-events="none"/><text x="${o[0]}" y="${o[1] + 5}" text-anchor="${r.id === 'AN' ? 'start' : 'middle'}" font-size="8" font-weight="600" fill="#eef1f6" pointer-events="none">${r.short} ${Math.round(S.regions[r.id].mood)}%</text>`;
    else svg += `<text x="${r.cx}" y="${r.cy}" text-anchor="middle" font-size="${r.id === 'JI' ? 7 : 8.5}" font-weight="700" fill="#0b1424" pointer-events="none">${r.short}</text><text x="${r.cx}" y="${r.cy + 9}" text-anchor="middle" font-size="7" fill="#0b1424" pointer-events="none">${Math.round(S.regions[r.id].mood)}%</text>`;
  }
  svg += '</svg>';
  $('mapBox').innerHTML = `<div class="lg">Viloyatlar kayfiyati</div><div class="lg2"><span><i style="background:#3aa66b"></i>mamnun</span><span><i style="background:#d9a441"></i>o'rtacha</span><span><i style="background:#c9583f"></i>norozi</span></div>` + svg;
  $('mapBox').querySelectorAll('[data-r]').forEach(el => el.onclick = () => regionSheet(el.dataset.r));
}

// ---------- nav & tabs ----------
const TABS = [['inbox', '📥', 'Kun tartibi'], ['farmon', '✍️', 'Farmon'], ['kadr', '👥', 'Kadrlar'], ['qonun', '📜', 'Qonunlar'], ['world', '🌍', 'Xalqaro'], ['budjet', '💰', 'Budjet'], ['tv', '📺', 'QMG TV']];
function drawNav() {
  const nIn = S.inbox.length;
  $('nav').innerHTML = TABS.map(([k, i, n]) => `<button data-t="${k}" class="${tabName === k ? 'on' : ''}"><span class="i">${i}</span>${n}${k === 'inbox' && nIn ? `<span class="badge">${nIn}</span>` : ''}</button>`).join('');
  $('nav').querySelectorAll('button').forEach(b => b.onclick = () => { tabName = b.dataset.t; drawNav(); drawTab(); });
}
function drawTab() {
  const T = $('tab'); $('tabX').innerHTML = '';
  $('tabT').textContent = TABS.find(t => t[0] === tabName)[2];
  ({ inbox: tabInbox, farmon: tabFarmon, kadr: tabKadr, qonun: tabQonun, world: tabWorld, budjet: tabBudjet, tv: tabTv })[tabName](T);
}

const KIND = { report: ['HISOBOT', '#5b9bd5'], inspect: ['TEKSHIRUV', '#d9a441'], event: ['VOQEA', '#c9583f'], sign: ['IMZOGA', '#d4a64a'], note: ['XABAR', '#98a4ba'], election: ['SAYLOV', '#d4a64a'] };
function tabInbox(T) {
  let h = '';
  if (!S.inbox.length) h += `<div class="mut" style="font-size:12px;padding:10px 2px">Hozircha yangi masala yo'q. Farmon yozing yoki «Keyingi kun»ni bosing.</div>`;
  for (const m of S.inbox) {
    const p = S.people[m.who]; const [k, c] = KIND[m.kind] || ['', '#888'];
    const t = m.kind === 'report' || m.kind === 'inspect' ? (S.tasks.find(x => x.id === m.task) || {}) : {};
    const title = m.kind === 'report' ? `Hisobot: ${t.topic ? TOPICS[t.topic].name : 'topshiriq'}${t.region ? ' — ' + REGIONS.find(r => r.id === t.region).short : ''}` : m.kind === 'inspect' ? `Tekshiruv natijasi${t.region ? ': ' + REGIONS.find(r => r.id === t.region).short : ''}` : m.kind === 'sign' ? 'Qonun imzolash uchun tayyor' : m.kind === 'election' ? 'Saylov natijalari' : (m.text || '').replace(/^Janob Prezident,\s*/, '').slice(0, 60);
    h += `<button class="item" data-m="${m.id}"><span class="bar" style="background:${c}"></span>${p ? av(p, 30) : ''}<span class="t"><b>${esc(title)}</b><span>${p ? esc(fullName(p) + ' • ' + p.title) : ''}</span></span><span class="tag" style="color:${c}">${k}</span></button>`;
  }
  const act = S.tasks.filter(t => t.status === 'active' && t.kind !== 'appoint');
  if (act.length) {
    h += `<div class="sec">BAJARILAYOTGAN TOPSHIRIQLAR (${act.length})</div>`;
    for (const t of act.slice(0, 12)) { const p = S.people[t.who], left = t.due - S.day; h += `<div class="item" style="padding:6px 8px">${av(p, 24)}<span class="t"><b style="font-size:11.5px">${esc(t.kind === 'inspect' ? 'Tekshiruv: ' + (t.object || '') : (t.topic ? TOPICS[t.topic].name : 'Topshiriq'))}${t.region ? ' — ' + REGIONS.find(r => r.id === t.region).short : ''}</b><span>${esc(shortName(p))} • ${left} kun qoldi</span></span></div>`; }
  }
  T.innerHTML = h;
  T.querySelectorAll('[data-m]').forEach(b => b.onclick = () => openItem(S.inbox.find(m => m.id === b.dataset.m)));
}
const done = m => { S.inbox = S.inbox.filter(x => x !== m); save(); };

function openItem(m) {
  if (!m) return;
  const p = S.people[m.who];
  if (m.kind === 'report') {
    const t = S.tasks.find(x => x.id === m.task);
    scenes(reportScene(S, t), null, reportOpts(m, t, p));
  } else if (m.kind === 'inspect') {
    const t = S.tasks.find(x => x.id === m.task); const r = t.result || inspectResult(S, t);
    const buttons = [];
    if (r.kind !== 'yaxshi') {
      buttons.push({ label: 'Aybdorlar ishdan olinsin', cls: 'red', f: () => { done(m); const b = S.people[r.boss]; if (t.region) moodRegion(S, t.region, 4); addNews(S, `${t.object || 'Tashkilot'} rahbariyati ishdan olindi`, `Tekshiruv natijasida ${b ? fullName(b) : 'rahbar'} va bir qator mansabdorlar lavozimidan ozod qilindi.`, 'good', true); showBreaking(); (() => scenes([{ me: true, text: 'Aybdorlar shu bugundan ishdan olinsin. Xalq pulini o\'g\'irlaganlarga joy yo\'q!', emo: 'angry' }, { who: t.who, text: 'Bajariladi, janob Prezident. Buyruq bugunoq ijroga qaratiladi.', emo: 'serious' }]))(); } });
      if (r.kind === 'korrupsiya') buttons.push({ label: 'Ish prokuraturaga', f: () => { done(m); S.stats.corrupt = clamp(S.stats.corrupt - 3); moodRegion(S, t.region, 3); addNews(S, 'Korrupsiya ishi bo\'yicha jinoyat ishi qo\'zg\'atildi', 'Bosh prokuratura tekshiruv materiallari asosida jinoyat ishini qo\'zg\'atdi.', 'good', true); scenes([{ me: true, text: 'Barcha materiallar Bosh prokuraturaga topshirilsin. Qonun hamma uchun bir xil!', emo: 'serious' }, { who: S.posts.prokuror, text: 'Janob Prezident, jinoyat ishi qo\'zg\'atildi. Aybdorlar qonun oldida javob beradi.', emo: 'serious' }]); } });
      buttons.push({ label: 'Kamchiliklar 1 oyda tuzatilsin', f: () => { done(m); runActions([{ type: 'task', who: { id: t.region ? S.posts['hokim:' + t.region] : t.who }, region: t.region, topic: t.topic, days: 30, src: 'Tekshiruvda aniqlangan kamchiliklar 1 oy ichida bartaraf etilsin.' }]); } });
    }
    if (r.liar) buttons.push({ label: 'Soxta hisobot muallifi ishdan olinsin', cls: 'red', f: () => { done(m); runActions([{ type: 'dismiss', target: { id: r.liar }, src: 'Soxta hisobot uchun lavozimdan ozod qilinsin.' }]); } });
    buttons.push({ label: 'Qabul qilindi', f: () => { done(m); closeDlg(); } });
    scenes([{ who: t.who, text: r.text, emo: r.emo }], null, { buttons, input: v => { done(m); orderFrom(v, { who: t.region ? S.posts['hokim:' + t.region] : t.who, boss: r.boss, region: t.region }); } });
  } else if (m.kind === 'event') {
    const buttons = m.opts.map(o => ({ label: o.label, f: () => { done(m); eventAct(o.act, m); } }));
    buttons.push({ label: "E'tiborsiz qoldirish", f: () => { done(m); if (m.region) moodRegion(S, m.region, -3); closeDlg(); } });
    scenes([{ who: m.who, text: m.text, emo: m.emo }], null, { buttons, input: v => { done(m); orderFrom(v, { who: m.who, region: m.region }); }, placeholder: 'O\'z farmoningizni yozing…' });
  } else if (m.kind === 'sign') {
    const b = S.bills.find(x => x.id === m.bill);
    const v1 = b.v1, v2 = b.v2;
    scenes([{ who: m.who, text: `Janob Prezident, «${b.title}» qonuni Qonunchilik palatasida ${v1.yes} ta ovoz bilan qabul qilindi va Senatda ${v2.yes} nafar senator tomonidan ma'qullandi. Imzolash yoki takliflar bilan qaytarish sizning vakolatingizda.`, emo: 'calm' }], null, {
      buttons: [{ label: 'Imzolash', cls: 'pri', f: () => { done(m); signBill(S, b); recalcApproval(S); showBreaking(); scenes([{ me: true, text: `Qonunni imzolayman. U xalqimiz manfaatlariga xizmat qilishiga ishonaman.`, emo: 'confident' }]); } }, { label: 'Qayta ko\'rib chiqishga qaytarish', f: () => { done(m); vetoBill(S, b); closeDlg(); } }]
    });
  } else if (m.kind === 'election') {
    done(m);
    const txt = m.win ? `Janob Prezident, tabriklaymiz! Markaziy saylov komissiyasi ma'lumotiga ko'ra siz ${m.share} foiz ovoz bilan ikkinchi muddatga saylandingiz!` : m.limit ? `Janob Prezident, Konstitutsiyaga ko'ra bir shaxs ketma-ket ikki muddatdan ortiq Prezident bo'la olmaydi. Ikki muddatlik xizmatingiz yakunlandi. Xalq sizni ${Math.round(S.stats.approval)} foiz rozilik bilan kuzatdi.` : `Janob Prezident, saylovda ${m.share} foiz ovoz oldingiz. Bu g'alaba uchun yetarli emas. Vakolatlaringiz yangi Prezidentga topshiriladi.`;
    scenes([{ p: Object.assign(makePerson({}), { first: 'Markaziy saylov', sur: 'komissiyasi', id: 'msk' }), name: 'Markaziy saylov komissiyasi', title: 'Rasmiy natijalar', text: txt, emo: m.win ? 'proud' : 'calm' }], m.win ? closeDlg : () => { closeDlg(); localStorage.removeItem(KEY); showMenu(); });
  } else {
    done(m); scenes([{ who: m.who, text: m.text, emo: m.emo }]);
  }
}
function reportOpts(m, t, p) {
  const finish = tone => {
    done(m);
    const r = officialReply(tone, t, p);
    if (t.said < 95 && !t.lie) { t.status = 'active'; t.created = S.day; t.due = S.day + (tone === 'kind' ? 15 : 10); t.need = 10; if (tone !== 'kind') p.skill = clamp(p.skill + 0.05, 0, 1); }
    scenes([{ me: true, text: presidentLine(tone, t, p), emo: tone === 'angry' ? 'angry' : tone === 'strict' ? 'serious' : 'friendly' }, { who: p.id, text: r.text, emo: r.emo }]);
  };
  return {
    buttons: [
      { label: '😠 Jahl bilan', cls: 'red', f: () => finish('angry') },
      { label: "😐 Qat'iy", f: () => finish('strict') },
      { label: '🙂 Mehribon', cls: 'grn', f: () => finish('kind') },
      { label: 'Tekshiruv yuborish', f: () => { done(m); runActions([{ type: 'inspect', region: t.region, topic: t.topic, object: t.topic ? TOPICS[t.topic].name.toLowerCase() + ' obyektlari' : null, days: 7, src: 'Hisobot to\'g\'riligi tekshirilsin.' }]); } },
      { label: 'Taqdirlash', f: () => { done(m); runActions([{ type: 'award', target: { id: p.id }, src: 'Taqdirlansin.' }]); } },
      { label: 'Ishdan olish', cls: 'red', f: () => { done(m); runActions([{ type: 'dismiss', target: { id: p.id }, src: `${p.title} lavozimidan ozod qilinsin.` }]); } }
    ],
    input: v => { done(m); orderFrom(v, { who: p.id, task: t }); }
  };
}
function eventAct(a, m) {
  a = Object.assign({}, a);
  if (a.type === 'none') { if (a.rel) S.world[a.rel].rel = clamp(S.world[a.rel].rel - 2); closeDlg(); return; }
  if (a.type === 'congrats') { moodRegion(S, m.region, 2); scenes([{ me: true, text: 'Barchangizni chin qalbimdan tabriklayman! Sizlar bilan butun xalqimiz faxrlanadi!', emo: 'friendly' }]); return; }
  if (a.type === 'invest') { S.stats.gdp = clamp(S.stats.gdp + 0.15, -6, 12); S.stats.unemp = clamp(S.stats.unemp - 0.1, 2, 25); moodRegion(S, a.region, 4); addNews(S, `${REGIONS.find(r => r.id === a.region).short}da yangi zavod qurilishi boshlandi`, 'Xorijiy investor bilan kelishuv imzolandi, yangi ish o\'rinlari yaratiladi.', 'good', true); showBreaking(); scenes([{ me: true, text: 'Investorga barcha sharoit yaratilsin. Har bir yangi ish o\'rni — bu bir oilaning baxti.', emo: 'confident' }, { who: m.who, text: 'Janob Prezident, kelishuv imzolandi! Zavod qurilishi shu oyda boshlanadi.', emo: 'proud' }]); return; }
  if (a.who === 'hokim') a.who = { id: S.posts['hokim:' + a.region] }; else if (typeof a.who === 'string') a.who = { id: S.posts[a.who] };
  if (a.target === 'hokim') a.target = { id: S.posts['hokim:' + a.region] };
  a.src = a.src || ''; runActions([a]);
}

// free text from the President, inside a conversation
function orderFrom(text, ctx = {}) {
  const acts = parse(S, text, ctx);
  const tone = acts.find(a => a.type === 'tone');
  const p = S.people[ctx.who];
  if (tone && p && acts.length === 1) {
    const r = officialReply(tone.tone, ctx.task, p);
    scenes([{ me: true, text, emo: tone.tone === 'angry' ? 'angry' : 'friendly' }, { who: p.id, text: r.text, emo: r.emo }]); save(); return;
  }
  if (acts.every(a => a.type === 'unknown') && p) {
    scenes([{ me: true, text, emo: 'calm' }, { who: p.id, text: `Tushundim, janob Prezident. Aytganlaringizni inobatga olaman. Aniq topshiriq bo'lsa, muddat va mas'ulni ham ko'rsating.`, emo: 'calm' }]); return;
  }
  const sc = [{ me: true, text, emo: /!|uyat|nega/.test(text) ? 'angry' : 'serious' }];
  for (const a of acts) if (a.type !== 'tone') sc.push(...execute(S, a, ctx));
  recalcApproval(S); save(); showBreaking(); scenes(sc);
}

// ---------- Farmon tab ----------
const EXAMPLES = ["1 oy ichida Navoiy viloyatidagi asosiy yo'llar ta'mirlansin, mas'ul viloyat hokimi, menga hisobot bersin", "QQS 2 foizga kamaytirilsin", "O'qituvchilar maoshi 20 foizga oshirilsin", "Samarqand viloyati hokimi ishdan olinsin, o'rniga rektor To'xtasinov tayinlansin", "Ishchi guruh tuzilib Sirdaryo viloyatidagi 12-maktabda tekshiruv o'tkazilsin", "Qoraqalpog'istonga ichimlik suvi uchun 500 mlrd so'm ajratilsin", "Xitoy bilan savdo kelishuvi tuzilsin", "Yoshlar bandligi to'g'risida qonun loyihasi ishlab chiqilsin"];
let draft = '';
function tabFarmon(T) {
  T.innerHTML = `<textarea id="dec" placeholder="Farmon yoki topshiriq matnini o'zingiz yozing…">${esc(draft)}</textarea>
  <div class="row" style="margin-top:6px"><button class="btn pri" style="flex:1" id="bParse">Ko'rib chiqish</button><button class="btn ghost sm" id="bClr">Tozalash</button></div>
  <div id="parsed"></div><div class="sec">NAMUNALAR (bosing — matnga tushadi)</div><div class="ex">${EXAMPLES.map(e => `<button>${esc(e)}</button>`).join('')}</div>
  <div class="sec">OXIRGI FARMONLAR</div>${S.decrees.slice(0, 6).map((d, i) => `<div class="prs"><span class="mut" style="font-size:10.5px">PF-${S.decrees.length - i} • ${dateStr(d.day)}</span><br>${esc(d.text)}</div>`).join('') || '<div class="mut" style="font-size:12px">Hali farmon yo\'q</div>'}`;
  $('dec').oninput = e => draft = e.target.value;
  $('bClr').onclick = () => { draft = ''; drawTab(); };
  T.querySelectorAll('.ex button').forEach(b => b.onclick = () => { draft = b.textContent; drawTab(); });
  $('bParse').onclick = () => {
    const txt = $('dec').value.trim(); if (!txt) return;
    const acts = parse(S, txt);
    $('parsed').innerHTML = `<div class="sec">O'YIN TUSHUNGAN BUYRUQLAR</div>` + acts.map(a => `<div class="prs" style="border-color:${a.type === 'unknown' || a.type === 'ask' ? 'var(--r)' : 'var(--g)'}">${esc(describe(S, a))}</div>`).join('') +
      (acts.some(a => a.type !== 'unknown' && a.type !== 'ask') ? `<button class="btn pri" style="width:100%" id="bSign">✍️ Farmonni imzolash</button>` : `<div class="mut" style="font-size:11.5px">Buyruqni aniqroq yozing: kim, nima qiladi, qaysi muddatda.</div>`);
    const bs = $('bSign'); if (bs) bs.onclick = () => { draft = ''; runActions(acts.filter(a => a.type !== 'unknown')); };
    if (acts.some(a => a.type === 'ask')) scenes(execute(S, acts.find(a => a.type === 'ask')));
  };
}

// ---------- Kadrlar ----------
function tabKadr(T) {
  const grp = [['PREZIDENT ADMINISTRATSIYASI', ['admin', 'matbuot']], ['HUKUMAT — VAZIRLAR MAHKAMASI', OFFICES.filter(o => o.branch === 'ijro').map(o => o.key)], ['OLIY MAJLIS', ['spiker', 'senat']], ['NAZORAT VA XAVFSIZLIK', ['prokuror', 'hisob', 'bank', 'dxx']], ['HOKIMLAR', REGIONS.map(r => 'hokim:' + r.id)]];
  let h = `<div class="item" style="border-color:var(--gold)">${av(ME, 36)}<span class="t"><b>Janob Orion</b><span>O'zbekiston Respublikasi Prezidenti • Oliy Bosh Qo'mondon</span></span></div>`;
  for (const [g, keys] of grp) {
    h += `<div class="sec">${g}</div>`;
    for (const k of keys) { const p = holder(S, k); h += p ? `<button class="item" data-p="${p.id}">${av(p, 32)}<span class="t"><b>${esc(fullName(p))}</b><span>${esc(p.title)} • ${esc(trait(p))}</span></span></button>` : `<div class="item"><span class="t"><b class="mut">Bo'sh lavozim</b><span>${esc(k.startsWith('hokim:') ? REGIONS.find(r => r.id === k.slice(6)).head : OFFICES.find(o => o.key === k).title)}</span></span></div>`; }
  }
  const extra = Object.values(S.people).filter(p => p.post && p.post.startsWith('x:'));
  if (extra.length) { h += `<div class="sec">BOSHQA LAVOZIMLAR</div>`; for (const p of extra) h += `<button class="item" data-p="${p.id}">${av(p, 32)}<span class="t"><b>${esc(shortName(p))} ${esc(p.first)}</b><span>${esc(p.title)}</span></span></button>`; }
  T.innerHTML = h; T.querySelectorAll('[data-p]').forEach(b => b.onclick = () => personSheet(b.dataset.p));
}
const bar = (l, v, c) => `<div style="margin:5px 0"><div class="row" style="justify-content:space-between;font-size:11px"><span class="mut">${l}</span><b>${Math.round(v * 100)}</b></div><div class="meter"><i style="width:${v * 100}%;background:${c}"></i></div></div>`;
function personSheet(id) {
  const p = S.people[id];
  $('sheetC').innerHTML = `<div class="row" style="align-items:flex-start;gap:14px"><div style="width:150px;height:190px;border-radius:12px;overflow:hidden;flex:none;background:#2a3d5e">${face(p, true)}</div>
  <div style="flex:1;min-width:0"><div style="font-size:18px;font-weight:800">${esc(fullName(p))}</div><div class="gold" style="font-size:12px">${esc(p.title || 'Lavozimsiz')}${p.rank ? ' • ' + esc(p.rank) : ''}</div><div class="mut" style="font-size:11px;margin:4px 0">${p.age} yosh${p.prev ? ' • avval: ' + esc(p.prev) : ''} • bajargan: ${p.done}, bajarmagan: ${p.failed}, hayfsan: ${p.warned}</div>
  ${bar('Malaka', p.skill, '#5b9bd5')}${bar('Halollik (taxminiy)', clamp(p.honesty + rnd(-0.08, 0.08), 0, 1), '#3aa66b')}${bar('Sadoqat', p.loyalty, '#d4a64a')}${bar('Kayfiyat', p.mood, '#c98fd9')}
  <div class="ex" style="margin-top:8px"><button class="btn sm pri" id="pTask">Topshiriq berish</button><button class="btn sm" id="pRep">Hisobot so'rash</button><button class="btn sm grn" id="pAw">Taqdirlash</button><button class="btn sm" id="pWarn">Hayfsan</button><button class="btn sm red" id="pOut">Ozod qilish</button><button class="btn sm ghost" id="pPh">📷 Rasm qo'yish</button><button class="btn sm ghost" id="pX">Yopish</button></div></div></div>`;
  $('sheet').classList.add('on');
  const cl = () => $('sheet').classList.remove('on');
  $('pX').onclick = cl;
  $('pTask').onclick = () => { cl(); draft = `${p.title} ${p.sur}ga topshiriq: `; tabName = 'farmon'; refresh(); };
  $('pRep').onclick = () => { cl(); scenes([{ me: true, text: `${p.sur}, ishlaringiz qanday? Qisqacha hisobot bering.`, emo: 'serious' }, { who: p.id, text: statusLine(p), emo: p.mood > 0.6 ? 'confident' : 'worried' }], null, { buttons: [{ label: 'Yaxshi, davom eting', cls: 'grn', f: () => { p.mood = clamp(p.mood + 0.05, 0, 1); closeDlg(); } }, { label: 'Yopish', f: closeDlg }], input: v => orderFrom(v, { who: p.id }) }); };
  $('pAw').onclick = () => { cl(); runActions([{ type: 'award', target: { id: p.id }, src: `${fullName(p)} taqdirlansin.` }]); };
  $('pWarn').onclick = () => { cl(); runActions([{ type: 'warn', target: { id: p.id }, src: `${fullName(p)}ga hayfsan berilsin.` }]); };
  $('pOut').onclick = () => { cl(); draft = `${p.title} ${p.sur} lavozimidan ozod qilinsin, o'rniga `; tabName = 'farmon'; refresh(); };
  $('pPh').onclick = () => pickPhoto(p.id, () => personSheet(id));
}
function statusLine(p) {
  const mine = S.tasks.filter(t => t.who === p.id && t.status === 'active');
  const k = p.post || '';
  let s = mine.length ? `Janob Prezident, hozir ${mine.length} ta topshiriq ustida ishlayapmiz. Eng yaqin muddat — ${Math.max(0, Math.min(...mine.map(t => t.due - S.day)))} kun.` : `Janob Prezident, joriy ishlar rejali davom etmoqda.`;
  if (k.startsWith('hokim:')) { const R = S.regions[k.slice(6)]; s += ` Viloyatda aholi kayfiyati ${Math.round(R.mood)} foiz. ${R.water < 45 ? "Ichimlik suvi bo'yicha muammo hal bo'lmagan." : R.infra < 45 ? "Yo'llar ahvoli og'ir." : 'Vaziyat barqaror.'}`; }
  if (k === 'moliya') s += ` Budjet zaxirasi ${money(Math.max(0, S.cash))}, davlat qarzi ${Math.round(S.debt)} trln so'm.`;
  if (k === 'iqtisod') s += ` Iqtisodiy o'sish ${S.stats.gdp.toFixed(1).replace('.', ',')} foiz, inflyatsiya ${S.stats.infl.toFixed(1).replace('.', ',')} foiz.`;
  if (p.honesty < 0.38) s += ' Hammasi a\'lo darajada!';
  return s;
}
function pickPhoto(id, then) {
  const f = $('file'); f.value = '';
  f.onchange = () => {
    const file = f.files[0]; if (!file) return;
    const rd = new FileReader(); rd.onload = () => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'), W = 220, H = 280, s = Math.max(W / im.width, H / im.height); c.width = W; c.height = H; c.getContext('2d').drawImage(im, (W - im.width * s) / 2, (H - im.height * s) / 4, im.width * s, im.height * s); try { localStorage.setItem('prz.ph.' + id, c.toDataURL('image/jpeg', 0.82)); toast('Rasm saqlandi'); } catch (e) { toast('Xotira to\'ldi'); } then && then(); refresh(); }; im.src = rd.result; }; rd.readAsDataURL(file);
  };
  f.click();
}

// ---------- region sheet ----------
function regionSheet(id) {
  const r = REGIONS.find(x => x.id === id), R = S.regions[id], h = hokim(S, id);
  const m = (l, v) => `<div class="kv"><span class="mut">${l}</span><b style="color:${moodCol(v)}">${Math.round(v)}</b></div>`;
  $('sheetC').innerHTML = `<div class="row" style="gap:14px;align-items:flex-start"><div style="flex:1"><div style="font-size:18px;font-weight:800">${r.name}</div><div class="mut" style="font-size:11.5px">Aholi ≈ ${String(r.pop).replace('.', ',')} mln • tashriflar: ${R.visits}</div>
  ${m('Aholi kayfiyati', R.mood)}${m('Ichimlik suvi', R.water)}${m("Yo'llar va infratuzilma", R.infra)}${m("Ta'lim", R.edu)}${m("Sog'liqni saqlash", R.health)}</div>
  <div style="width:46%">${h ? `<button class="item" id="rH">${av(h, 46)}<span class="t"><b>${esc(fullName(h))}</b><span>${esc(h.title)}</span><span>${esc(trait(h))}</span></span></button>` : '<div class="mut">Hokim lavozimi bo\'sh</div>'}
  <div class="grid2"><button class="btn sm pri" id="rT">Topshiriq</button><button class="btn sm" id="rV">Tashrif</button><button class="btn sm" id="rR">Hisobot so'rash</button><button class="btn sm" id="rI">Tekshiruv</button><button class="btn sm red" id="rO">Hokimni almashtirish</button><button class="btn sm ghost" id="rX">Yopish</button></div></div></div>`;
  $('sheet').classList.add('on'); const cl = () => $('sheet').classList.remove('on');
  $('rX').onclick = cl;
  if (h) { $('rH').onclick = () => personSheet(h.id); $('rR').onclick = () => { cl(); scenes([{ me: true, text: `${h.sur}, ${r.name}da vaziyat qanday?`, emo: 'serious' }, { who: h.id, text: statusLine(h), emo: R.mood > 55 ? 'confident' : 'worried' }], null, { buttons: [{ label: 'Yopish', f: closeDlg }], input: v => orderFrom(v, { who: h.id, region: id }) }); }; }
  $('rT').onclick = () => { cl(); draft = `${r.name}da `; tabName = 'farmon'; refresh(); };
  $('rV').onclick = () => { cl(); runActions([{ type: 'visit', region: id, src: `${r.name}ga tashrif.` }]); };
  $('rI').onclick = () => { cl(); runActions([{ type: 'inspect', region: id, object: 'viloyat hokimligi', days: 10, src: `${r.name} hokimligi faoliyati tekshirilsin.` }]); };
  $('rO').onclick = () => { cl(); draft = `${r.head} ${h ? h.sur + ' ' : ''}ishdan olinsin, o'rniga `; tabName = 'farmon'; refresh(); };
}

// ---------- laws ----------
const STAGE = { palata: ['Qonunchilik palatasida', '#5b9bd5'], senat: ['Senatda', '#5b9bd5'], imzo: ['Imzoingizni kutmoqda', '#d4a64a'], kuchda: ['Kuchga kirdi', '#3aa66b'], rad: ['Rad etildi', '#c9583f'], veto: ['Qaytarildi', '#98a4ba'] };
function tabQonun(T) {
  let h = `<div class="mut" style="font-size:11.5px;margin-bottom:6px">Prezident qonunchilik tashabbusi huquqiga ega. Loyiha Qonunchilik palatasida qabul qilinadi (150 deputat), Senatda ma'qullanadi (65 senator) va Prezident imzosidan keyin kuchga kiradi.</div><button class="btn pri sm" id="qNew" style="width:100%;margin-bottom:8px">+ Yangi qonun loyihasi</button>`;
  for (const b of S.bills) { const [s, c] = STAGE[b.stage]; h += `<div class="item" style="display:block"><div class="row" style="justify-content:space-between"><b style="font-size:12.5px">«${esc(b.title)}»</b><span class="tag" style="color:${c}">${s.toUpperCase()}</span></div><div class="mut" style="font-size:11px;margin-top:3px">${esc(b.text || '')}</div>${b.v1 ? `<div style="font-size:11px;margin-top:3px">Palata: <b style="color:#8fe3b4">${b.v1.yes}</b> yoqlab / <b style="color:#ffb4a3">${b.v1.no}</b> qarshi / ${b.v1.abst} betaraf</div>` : ''}${b.v2 ? `<div style="font-size:11px">Senat: <b style="color:#8fe3b4">${b.v2.yes}</b> yoqlab / <b style="color:#ffb4a3">${b.v2.no}</b> qarshi</div>` : ''}</div>`; }
  if (!S.bills.length) h += '<div class="mut" style="font-size:12px">Hali qonun loyihalari yo\'q.</div>';
  T.innerHTML = h; $('qNew').onclick = () => { draft = "«...» to'g'risida qonun loyihasi ishlab chiqilsin"; tabName = 'farmon'; refresh(); };
}

// ---------- world ----------
function tabWorld(T) {
  const c = COUNTRIES.find(x => x.id === selCountry), w = S.world[c.id];
  let h = `<div class="item" style="display:block;border-color:var(--gold)"><div class="row">${av(w.leader, 40)}<div style="flex:1"><b>${c.name}</b><div class="mut" style="font-size:11px">Rahbari: ${esc(fullName(w.leader))} (o'ylab topilgan) • savdo ≈ ${w.trade.toFixed(1).replace('.', ',')} mlrd $</div></div><b style="font-size:18px">${Math.round(w.rel)}</b></div>
  <div class="ex" style="margin-top:6px"><button class="btn sm pri" data-a="visit">Davlat tashrifi</button><button class="btn sm" data-a="deal">Savdo kelishuvi</button><button class="btn sm" data-a="talks">Telefon muloqoti</button><button class="btn sm" data-a="aid">Yordam</button><button class="btn sm red" data-a="protest">Norozilik notasi</button></div></div>`;
  h += `<div class="mut" style="font-size:11px;margin:4px 0">Xalqaro obro': <b>${Math.round(S.stats.intl)}</b> • munosabat darajasi (0–100) o'yindagi ko'rsatkich</div>`;
  for (const x of COUNTRIES) { const r = S.world[x.id].rel; h += `<button class="item" data-c="${x.id}" style="padding:6px 9px${x.id === selCountry ? ';border-color:var(--gold)' : ''}"><span style="width:110px;font-size:12px">${x.name}</span><span style="flex:1" class="meter"><i style="width:${r}%;background:${r > 65 ? '#3aa66b' : r > 45 ? '#5b9bd5' : '#c9583f'}"></i></span><b style="width:26px;text-align:right;font-size:12px">${Math.round(r)}</b></button>`; }
  T.innerHTML = h;
  T.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { selCountry = b.dataset.c; drawTab(); });
  T.querySelectorAll('[data-a]').forEach(b => b.onclick = () => runActions([{ type: 'foreign', country: c.id, act: b.dataset.a, src: `${c.name}: ${b.textContent}` }]));
}

// ---------- budget ----------
function tabBudjet(T) {
  const rev = monthRevenue(S), exp = monthSpend(S), f = v => (Math.round(v * 10) / 10).toString().replace('.', ',');
  let h = `<div class="grid2"><div class="item" style="display:block"><span class="mut" style="font-size:11px">Oylik daromad</span><b style="display:block;font-size:17px;color:#8fe3b4">${f(rev)} trln</b></div><div class="item" style="display:block"><span class="mut" style="font-size:11px">Oylik xarajat</span><b style="display:block;font-size:17px;color:#ffb4a3">${f(exp)} trln</b></div><div class="item" style="display:block"><span class="mut" style="font-size:11px">Zaxira</span><b style="display:block;font-size:17px">${money(Math.max(0, S.cash))}</b></div><div class="item" style="display:block"><span class="mut" style="font-size:11px">Davlat qarzi</span><b style="display:block;font-size:17px">${Math.round(S.debt)} trln</b></div></div>`;
  h += `<div class="sec">SOLIQ STAVKALARI (qonun bilan o'zgaradi)</div>` + [["Qo'shilgan qiymat solig'i", S.tax.qqs + '%'], ["Daromad solig'i", S.tax.daromad + '%'], ["Foyda solig'i", S.tax.foyda + '%'], ['Aksiz (indeks)', S.tax.aksiz + '%'], ["Mol-mulk solig'i", S.tax.mulk + '%']].map(([a, b]) => `<div class="kv"><span>${a}</span><b>${String(b).replace('.', ',')}</b></div>`).join('');
  h += `<div class="sec">XARAJATLAR (trln so'm / oy)</div>`;
  const N = { talim: "Ta'lim", sogliq: "Sog'liqni saqlash", mudofaa: 'Mudofaa va xavfsizlik', infra: 'Infratuzilma', ijtimoiy: 'Ijtimoiy himoya', boshqaruv: 'Davlat boshqaruvi' };
  for (const k in N) h += `<div class="kv"><span>${N[k]}</span><span class="row"><button class="btn sm ghost" data-k="${k}" data-d="-0.2">−</button><b style="width:42px;text-align:center">${f(S.spend[k])}</b><button class="btn sm ghost" data-k="${k}" data-d="0.2">+</button></span></div>`;
  h += `<div class="sec">ISH HAQI INDEKSLARI</div><div class="kv"><span>Ish haqi</span><b>${S.pay.maosh}%</b></div><div class="kv"><span>Pensiya</span><b>${S.pay.pensiya}%</b></div><div class="kv"><span>Stipendiya</span><b>${S.pay.stipendiya}%</b></div><div class="mut" style="font-size:11px;margin-top:6px">O'zgartirish uchun farmon yozing: «Pensiyalar 10 foizga oshirilsin».</div>`;
  T.innerHTML = h;
  T.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k, d = +b.dataset.d; S.spend[k] = Math.max(0.3, Math.round((S.spend[k] + d) * 10) / 10); if (k === 'talim') S.stats.edu = clamp(S.stats.edu + d * 2); if (k === 'sogliq') S.stats.health = clamp(S.stats.health + d * 2); moodRegion(S, null, d * 1.5); save(); drawTab(); });
}

// ---------- TV ----------
function anchorP() { const a = S.anchor % 10; return { anchor: a, first: ANCHORS[a][0].split(' ')[0], sur: ANCHORS[a][0].split(' ')[1], female: !!ANCHORS[a][1], title: 'QMG TV boshlovchisi', id: 'anc' + a }; }
function tabTv(T) {
  const n0 = S.news[0] || { head: '' }, a = anchorP();
  T.innerHTML = `<div class="tv"><img src="${IMG['a' + a.anchor]}" alt=""><span class="brand">QMG TV • Yangiliklar</span><span class="live">JONLI EFIR</span><div class="low"><div class="r"><small>${n0.breaking ? 'SHOSHILINCH XABAR' : 'ASOSIY XABAR'}</small>${esc(n0.head)}</div><div class="tk">${S.news.slice(1, 6).map(n => esc(n.head)).join('  •  ')}</div></div></div>
  <div class="row" style="margin:7px 0"><button class="btn pri sm" style="flex:1" id="tvPlay">▶ Yangiliklarni ko'rish</button><button class="btn sm" style="flex:1" id="tvPress">🎤 Matbuot anjumani</button></div>
  ${S.news.slice(0, 25).map(n => `<div class="news"><b style="color:${n.tone === 'good' ? '#8fe3b4' : n.tone === 'bad' ? '#ffb4a3' : 'inherit'}">${esc(n.head)}</b><span>${dateStr(n.day)} • ${esc(n.text)}</span></div>`).join('')}`;
  $('tvPlay').onclick = () => { const p = anchorP(); scenes([{ p, text: `Assalomu alaykum, aziz tomoshabinlar! QMG TV efirida yangiliklar. Men ${ANCHORS[p.anchor][0]}.`, emo: 'news' }, ...S.news.slice(0, 3).map(n => ({ p, text: `${n.head}. ${n.text}`, emo: 'news' })), { p, text: "Yangiliklar shular bilan yakunlandi. QMG TV bilan qoling!", emo: 'news' }], () => { S.anchor++; closeDlg(); }); };
  $('tvPress').onclick = press;
}
function press() {
  const qs = pressQuestions(S); let i = 0;
  const ask = () => {
    if (i >= qs.length) { S.stats.approval = clamp(S.stats.approval); closeDlg(); return; }
    const q = qs[i++], j = makePerson({ female: Math.random() < 0.5 }); j.title = pick(JOURNALISTS); S.people[j.id] = j;
    const res = (txt, d, emo) => { if (q.region) moodRegion(S, q.region, d); else moodRegion(S, null, d / 2); scenes([{ me: true, text: txt, emo }], ask); };
    scenes([{ who: j.id, text: q.text, emo: 'serious' }], null, {
      buttons: [
        { label: 'Ochiq tan olish', cls: 'grn', f: () => res(`Savolingiz o'rinli. Ochiq aytaman: bu yerda kamchiliklar bor va men ularni yashirmayman. Mas'ullar javob beradi, natijani o'zim nazorat qilaman.`, q.real ? 3 : 1, 'serious') },
        { label: 'Hammasi nazoratda', f: () => res(`Vaziyat to'liq nazoratimizda. Hukumat barcha zarur choralarni ko'rmoqda, xavotirga o'rin yo'q.`, q.real ? -3 : 1, 'calm') },
        { label: 'Aniq va\'da berish', cls: 'pri', f: () => { if (q.region) newTask(S, { kind: 'task', who: S.posts['hokim:' + q.region], region: q.region, topic: S.regions[q.region].water < 45 ? 'suv' : 'yol', due: S.day + 30, need: 30, cost: 0.6, text: 'Matbuot anjumanidagi va\'da' }); res(`Bir oy ichida aniq natija bo'ladi. Bu mening shaxsiy va'dam. Bir oydan keyin shu yerda yana uchrashamiz va hisobot beraman.`, 4, 'confident'); } }
      ], input: v => res(v, /(tan olaman|kamchilik|uzr|javob beradi|nazorat|va'da)/i.test(v) ? 3 : 0, 'serious'), placeholder: 'Javobingizni o\'zingiz yozing…'
    });
  };
  ask();
}

// ---------- time ----------
function advance(n) {
  const before = S.inbox.length, newsBefore = S.news.length && S.news[0];
  for (let i = 0; i < n && !S.over; i++) { tick(S, randomEvent); if (S.inbox.length - before >= 3 && n > 1) break; }
  const got = S.inbox.length - before;
  if (got > 0) toast(`Yangi: ${got} ta masala kun tartibida`);
  const br = S.news.find(x => x.breaking && !x.shown && S.day - x.day < 2); if (br) { br.shown = true; breaking(br); }
  save(); refresh();
  const el = S.inbox.find(m => m.kind === 'election'); if (el) openItem(el);
}

// ---------- menu ----------
function showMenu() {
  document.querySelectorAll('.scr').forEach(s => s.classList.remove('on')); $('menu').classList.add('on');
  $('orionBig').src = IMG.orion; $('bCont').style.display = load() ? 'block' : 'none';
  $('bVoice').textContent = 'Ovoz: ' + (voiceOn ? 'yoqilgan' : "o'chirilgan");
}
function startGame(s) {
  S = s; document.querySelectorAll('.scr').forEach(x => x.classList.remove('on')); $('game').classList.add('on'); tabName = 'inbox'; refresh();
}
$('bNew').onclick = () => {
  if (load() && !confirmNew()) return;
  S = newGame(); startGame(S); save();
  const adm = holder(S, 'admin'), pm = holder(S, 'bosh');
  scenes([{ p: anchorP(), text: `Assalomu alaykum! QMG TV jonli efiri. Bugun yangi saylangan Prezident janob Orion qasamyod qildi. Mamlakat tarixida yangi sahifa ochilmoqda.`, emo: 'news' },
    { me: true, text: `Aziz vatandoshlar! Menga bildirgan ishonchingiz uchun rahmat. Har bir qarorim xalq manfaatiga xizmat qiladi. Ishni bugundan boshlaymiz!`, emo: 'confident' },
    { who: adm.id, text: `Janob Prezident, men ${fullName(adm)}, Administratsiya rahbariman. Farmonlaringizni o'zingiz yozasiz: kimga, nima, qaysi muddatda. Vazirlar va hokimlar hisobot beradi. Xaritadagi viloyatni bossangiz, u yerdagi vaziyat ochiladi.`, emo: 'calm' },
    { who: pm.id, text: `Janob Prezident, hukumat sizning topshiriqlaringizga tayyor. Eng og'riqli masala — Qoraqalpog'istonda ichimlik suvi. Birinchi farmoningizni kutamiz.`, emo: 'serious' }]);
};
function confirmNew() { return window.confirm("Avvalgi o'yin o'chadi. Yangi muddat boshlansinmi?"); }
$('bCont').onclick = () => { const s = load(); if (s) startGame(s); };
$('bVoice').onclick = () => { voiceOn = !voiceOn; localStorage.setItem('prz.voice', voiceOn ? 'on' : 'off'); showMenu(); };
$('bAbout').onclick = () => { $('sheetC').innerHTML = `<b style="font-size:16px">Prezident — O'zbekiston davlat boshqaruvi simulyatori</b><p class="mut" style="font-size:12.5px;line-height:1.5">QMG &amp; Orion AI studio. O'yindagi barcha amaldorlar, jurnalistlar va xorijiy rahbarlar o'ylab topilgan personajlar; haqiqiy shaxslarga hech qanday aloqasi yo'q. Davlat tuzilmasi Konstitutsiyaga asoslangan: Prezident (muddat 7 yil), Oliy Majlis — Qonunchilik palatasi va Senat, Vazirlar Mahkamasi, hokimlar, nazorat organlari. Iqtisodiy raqamlar o'yin uchun soddalashtirilgan. Ovoz: Gapiring (oflayn).</p><button class="btn pri" id="abX">Yopish</button>`; $('sheet').classList.add('on'); $('abX').onclick = () => $('sheet').classList.remove('on'); };
$('sheet').onclick = e => { if (e.target.id === 'sheet') $('sheet').classList.remove('on'); };
setTimeout(showMenu, 2900);
window.__dbg = { get S() { return S; }, parse: t => parse(S, t), advance, openItem, orderFrom };
