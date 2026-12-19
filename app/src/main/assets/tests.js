// Multilevel formati: topshiriq yaratish, tekshirish va ball hisoblash
(function (root) {
'use strict';
var C = root.Core, AI = C.AI;
function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘`ʻʼ]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
function words(s) { return (String(s || '').match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g) || []).length; }
function level() { var l = root.S.level || 'B1'; return { A1: 'B1', A2: 'B1+', B1: 'B2', B2: 'B2+ to C1', C1: 'C1' }[l] || 'B2'; }

var TF = ['True', 'False', 'No Information'];
var PARTS = {
  R1: { k: 'R', n: 6, name: 'Reading Part 1', uz: "Matndagi 6 bo'sh joyni BITTA so'z bilan to'ldiring. So'z matnning boshqa joyida bor.", type: 'gap',
    p: 'A text of 190-230 words with exactly 6 gaps written as (1)____ ... (6)____. Each missing item is ONE word that appears elsewhere in the same text in exactly the same form. Schema: {"title":str,"passage":str,"q":[{"a":"the one word","why":"short Uzbek explanation"} x6]}' },
  R2: { k: 'R', n: 8, name: 'Reading Part 2', uz: "8 ta e'longa mos gapni tanlang. Ikkita gap ortiqcha.", type: 'match',
    p: 'Eight short notices/adverts (30-40 words each) on one theme and 10 statements, two of them extra. Each notice matches exactly one statement; statements must paraphrase, not repeat. Schema: {"title":str,"options":[10 statements],"q":[{"q":"full text of the notice","a":index of its statement 0-9,"why":"short Uzbek explanation"} x8]}' },
  R3: { k: 'R', n: 6, name: 'Reading Part 3', uz: "6 xatboshiga sarlavha tanlang. Ikkita sarlavha ortiqcha.", type: 'match',
    p: 'A text of 6 paragraphs (60-80 words each) marked I, II, III, IV, V, VI, each on its own line, and 8 headings, two of them extra distractors. Schema: {"title":str,"passage":str with \\n\\n between paragraphs,"options":[8 headings],"q":[{"q":"Paragraph I","a":index of heading,"why":"short Uzbek explanation"} x6]}' },
  R4: { k: 'R', n: 9, name: 'Reading Part 4', uz: "4 ta test va 5 ta True / False / No Information.", type: 'mix',
    p: 'An article of 400-450 words. First 4 multiple choice questions with 4 options each, then 5 statements to judge True / False / No Information (use all three answers at least once). Schema: {"title":str,"passage":str with \\n\\n between paragraphs,"q":[{"q":str,"o":[4 options],"a":index,"why":"short Uzbek explanation"} x4, {"q":str,"tf":"True"|"False"|"No Information","why":"short Uzbek explanation"} x5]}' },
  R5: { k: 'R', n: 6, name: 'Reading Part 5', uz: "Xulosadagi 4 bo'shliqni matndan bitta so'z bilan to'ldiring, keyin 2 ta test.", type: 'mix',
    p: 'An academic-style text of 380-430 words at C1 level. Then 4 summary sentences each with one gap ____ to be filled with ONE word taken from the passage in exactly the same form, then 2 multiple choice questions with 4 options. Schema: {"title":str,"passage":str with \\n\\n,"q":[{"q":"sentence with ____","gap":"the one word","why":"short Uzbek explanation"} x4, {"q":str,"o":[4 options],"a":index,"why":"short Uzbek explanation"} x2]}' },
  L1: { k: 'L', n: 8, name: 'Listening Part 1', uz: "Gapni eshitib, eng mos javobni tanlang. Ikki marta o'qiladi.", type: 'mix', split: true,
    p: 'Eight separate short spoken remarks or questions from everyday life, each with 3 possible replies, only one of which is natural and correct. Schema: {"title":"Short replies","q":[{"say":"the spoken line","o":[3 replies],"a":index,"why":"short Uzbek explanation"} x8]}' },
  L2: { k: 'L', n: 6, name: 'Listening Part 2', uz: "Nutqni eshitib, bo'shliqlarga bitta so'z va/yoki son yozing.", type: 'gap2',
    p: 'A monologue of 190-230 words (announcement, guided tour or radio information) and 6 notes with one gap ____ each, in the order of the recording. Each answer is ONE word or ONE number that is spoken in the recording in exactly that form; write numbers as digits in both script and answer. Schema: {"title":str,"script":[{"s":"A","t":"2-3 sentences"}...],"q":[{"q":"note with ____","gap":"answer","why":"short Uzbek explanation"} x6]}' },
  L3: { k: 'L', n: 4, name: 'Listening Part 3', uz: "4 so'zlovchini mos gapga ulang. Ikkita gap ortiqcha.", type: 'match',
    p: 'Four different speakers, each talking for 45-60 words about the same topic, and 6 statements, two of them extra. Match each speaker with one statement. The speakers must paraphrase, never repeat the statement. Schema: {"title":str,"script":[{"s":"A","t":"Speaker one. ..."},{"s":"B","t":"Speaker two. ..."},{"s":"C","t":"Speaker three. ..."},{"s":"D","t":"Speaker four. ..."}],"options":[6 statements],"q":[{"q":"Speaker 1","a":index,"why":"short Uzbek explanation"} x4]}' },
  L4: { k: 'L', n: 5, name: 'Listening Part 4', uz: "Yo'l ko'rsatishni eshitib, joylarni xaritadan toping.", type: 'match', local: true },
  L5: { k: 'L', n: 6, name: 'Listening Part 5', uz: "Uchta suhbat, har biriga ikkitadan test.", type: 'mix',
    p: 'Three separate conversations between two people (110-130 words each). Two multiple choice questions with 3 options for each conversation. Begin each conversation with a line by speaker "N": "Extract one." / "Extract two." / "Extract three.". Schema: {"title":str,"script":[{"s":"N"|"A"|"B","t":str}...],"q":[{"q":"Extract 1: question","o":[3 options],"a":index,"why":"short Uzbek explanation"} x6]}' },
  L6: { k: 'L', n: 6, name: 'Listening Part 6', uz: "Ma'ruzani eshitib, bo'shliqlarga bitta so'z yozing.", type: 'gap2',
    p: 'A lecture of 260-310 words at B2-C1 level and 6 sentences with one gap ____ each, in the order of the recording. Each answer is ONE word spoken in the lecture in exactly that form. Schema: {"title":str,"script":[{"s":"A","t":"2-3 sentences"}...],"q":[{"q":"sentence with ____","gap":"answer","why":"short Uzbek explanation"} x6]}' }
};

// ---- Listening 4: xarita va yo'l ko'rsatish to'liq ilovaning o'zida tuziladi, shuning uchun javob doim aniq
function mapTest() {
  var slots = []; [1, 2, 3].forEach(function (r) { ['left', 'right'].forEach(function (s) { [1, 2].forEach(function (k) { slots.push({ r: r, s: s, k: k }); }); }); });
  slots = shuffle(slots); var L = 'ABCDEFGH'.split(''), let8 = slots.slice(0, 8), marks = slots.slice(8);
  let8.sort(function (a, b) { return a.r - b.r || (a.s < b.s ? -1 : a.s > b.s ? 1 : a.k - b.k); }).forEach(function (x, i) { x.l = L[i]; });
  var ln = shuffle(['Café', 'Bank', 'Pharmacy', 'Museum', 'Post office', 'Hotel']).slice(0, 4); marks.forEach(function (m, i) { m.name = ln[i]; });
  var theme = pick([{ t: 'Greenfield Town Centre', p: ['library', 'sports centre', 'art gallery', 'bookshop', 'cinema', 'police station', 'language school'] }, { t: 'Riverside Holiday Park', p: ['swimming pool', 'restaurant', 'playground', 'bike hire shop', 'first aid room', 'mini market', 'tennis courts'] }, { t: 'Westbrook Campus', p: ['science block', 'student canteen', 'computer centre', 'main hall', 'medical centre', 'sports hall', 'admissions office'] }]);
  var ask = shuffle(let8).slice(0, 5), pl = shuffle(theme.p).slice(0, 5), ord = ['', 'first', 'second', 'third'];
  var lines = [{ s: 'A', t: 'Welcome to ' + theme.t + '. My name is Helen and I am going to tell you where everything is. You are standing at the main entrance, at the bottom of your map. Main Avenue goes straight ahead from here, and three streets cross it.' }];
  var open = shuffle(['Let us begin with the PLACE.', 'Many visitors ask me about the PLACE.', 'Now, if you need the PLACE, listen carefully.', 'You will probably want to visit the PLACE too.', 'And finally, the PLACE.']);
  open.splice(4, 0, open.splice(open.indexOf('And finally, the PLACE.'), 1)[0]); open.unshift(open.splice(open.indexOf('Let us begin with the PLACE.'), 1)[0]);
  ask.forEach(function (x, i) {
    var mate = marks.filter(function (m) { return m.r === x.r && m.s === x.s; })[0], other = x.s === 'left' ? 'right' : 'left', d;
    var go = pick(['Go straight ahead along Main Avenue and take the ' + ord[x.r] + ' turning on the ' + x.s + '.', 'Walk up Main Avenue ' + (x.r === 1 ? 'to the first crossroads' : 'until you reach the ' + ord[x.r] + ' crossroads') + ' and turn ' + x.s + ', not ' + other + '.']);
    if (mate && Math.random() < 0.6) d = go + ' You will see the ' + mate.name.toLowerCase() + ' there, and the ' + pl[i] + ' is right beside it.';
    else d = go + (x.k === 1 ? ' It is the first building you come to, right on the corner.' : ' Do not stop at the first building. Keep walking, and it is the second one, at the end of the street.');
    lines.push({ s: 'A', t: open[i].replace('PLACE', pl[i]) + ' ' + d });
  });
  lines.push({ s: 'A', t: 'I hope you enjoy your visit. If you get lost, come back to the entrance and ask me.' });
  return { title: theme.t, script: lines, map: { slots: let8.concat(marks) }, options: let8.map(function (x) { return x.l; }), letters: true,
    q: ask.map(function (x, i) { return { q: pl[i].charAt(0).toUpperCase() + pl[i].slice(1), a: let8.indexOf(x), why: ord[x.r] + ' turning, ' + x.s + ', ' + (x.k === 1 ? 'first' : 'second') + ' building' }; }) };
}
function mapSvg(m) {
  var W = 340, H = 330, cx = 170, out = '<svg class="map" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Xarita"><rect width="' + W + '" height="' + H + '" rx="10" fill="#eef3ea"/><rect x="' + (cx - 11) + '" y="14" width="22" height="' + (H - 34) + '" fill="#fff"/>';
  [1, 2, 3].forEach(function (r) { out += '<rect x="10" y="' + (H - 30 - r * 85) + '" width="' + (W - 20) + '" height="18" fill="#fff"/>'; });
  m.slots.forEach(function (s) { var x = s.s === 'left' ? (s.k === 1 ? 92 : 18) : (s.k === 1 ? 188 : 262), y = H - 30 - s.r * 85 - 41; var t = s.l || s.name;
    out += '<rect x="' + x + '" y="' + y + '" width="60" height="36" rx="3" fill="' + (s.l ? '#1f3fa8' : '#d8dfce') + '"/><text x="' + (x + 30) + '" y="' + (y + 23) + '" text-anchor="middle" font-size="' + (s.l ? 18 : 10.5) + '" font-weight="' + (s.l ? 700 : 600) + '" fill="' + (s.l ? '#fff' : '#33412a') + '">' + t + '</text>'; });
  return out + '<text x="' + cx + '" y="' + (H - 6) + '" text-anchor="middle" font-size="12" font-weight="700" fill="#b3122c">▲ Main entrance</text></svg>';
}

function strip(s) { return norm(s); }
function check(id, v) {
  var P = PARTS[id]; if (!v || !Array.isArray(v.q) || v.q.length !== P.n) return 'there must be exactly ' + P.n + ' questions in q';
  var full = norm((v.passage || '') + ' ' + (v.script || []).map(function (x) { return x.t; }).join(' ')), bad = null;
  if (P.k === 'L' && !P.split && (!Array.isArray(v.script) || !v.script.length || full.length < 200)) return 'script is missing or too short';
  if (P.k === 'R' && id !== 'R2' && full.length < 500) return 'passage is missing or too short';
  if (id === 'R1') { v.q.forEach(function (q, i) { q.gap = String(q.a || '').trim(); if (v.passage.indexOf('(' + (i + 1) + ')') < 0) bad = 'gap (' + (i + 1) + ') is not in the passage'; }); }
  if (P.type === 'match') {
    var need = { R2: 10, R3: 8, L3: 6 }[id], used = {};
    if (!Array.isArray(v.options) || v.options.length !== need) return 'options must contain exactly ' + need + ' items';
    v.q.forEach(function (q) { if (!(q.a >= 0 && q.a < need)) bad = 'an answer index is out of range'; if (used[q.a]) bad = 'one option is the answer to two questions'; used[q.a] = 1; });
    if (bad) return bad;
    var ix = shuffle(v.options.map(function (_, i) { return i; })); v.q.forEach(function (q) { q.a = ix.indexOf(q.a); }); v.options = ix.map(function (i) { return String(v.options[i]).replace(/^\s*[A-J][.)]\s+/, ''); });
  }
  v.q.forEach(function (q, i) {
    if (q.tf) { q.o = TF.slice(); q.a = TF.indexOf(q.tf); if (q.a < 0) bad = 'tf must be True, False or No Information'; }
    else if (q.gap != null) { q.gap = String(q.gap).trim(); if (!q.gap || norm(q.gap).indexOf(' ') >= 0) bad = 'answer ' + (i + 1) + ' must be one single word or number'; else if ((' ' + full + ' ').indexOf(' ' + norm(q.gap) + ' ') < 0) bad = 'the word "' + q.gap + '" does not appear in the text in that form'; }
    else if (q.o) { if (!(q.a >= 0 && q.a < q.o.length) || q.o.length < 3) bad = 'options or answer index wrong in question ' + (i + 1); else { var right = q.o[q.a]; q.o = shuffle(q.o); q.a = q.o.indexOf(right); } }
    else if (P.type !== 'match') bad = 'question ' + (i + 1) + ' has no options or gap';
    if (P.split && !q.say) bad = 'question ' + (i + 1) + ' has no spoken line';
  });
  return bad;
}
// Test darhol ochiladi: avval fonda tayyorlangan yangisi, bo'lmasa ilova ichidagisi. Keyingisi fonda tayyorlanadi
function ready(id) { var S = root.S, f = S.bank[id] && S.bank[id].shift(); if (!f) { var n = S.seen[id] || 0; S.seen[id] = n + 1; f = JSON.parse(JSON.stringify(root.Bank[id][n % root.Bank[id].length])); if (PARTS[id] && !PARTS[id].local) check(id, f); var ak = 'b_' + id + '_' + n % root.Bank[id].length; if (root.Aud && root.Aud[ak]) f.aid = ak; } f.id = id; C.save(); if (!(PARTS[id] || {}).local) refill(id); return f; }
var que = [], busy = false;
function refill(id) { if (que.indexOf(id) < 0) que.push(id); if (!busy) { busy = true; setTimeout(work, 20000); } }
async function work() {
  var S = root.S, d = C.day(); if (!S.rf || S.rf.d !== d) S.rf = { d: d, n: 0 };
  if (!que.length || !S.key || S.rf.n >= 8) { busy = false; que = []; return; } var id = que.shift(); S.rf.n++;
  try { var v = PARTS[id] ? await fresh(id) : await freshS(id); (S.bank[id] = S.bank[id] || []).push(v); S.bank[id] = S.bank[id].slice(-2); C.save(); } catch (e) { if (e && e.kind !== 'bad') que = []; }
  setTimeout(work, 12000);
}
async function make(id) { return ready(id); }
async function fresh(id, topic) {
  var P = PARTS[id];
  var v = await AI.json({ sys: 'You write original, error-free exam material for the Uzbekistan Multilevel (CEFR B1-C1) English test. British English. Facts must be plausible and harmless. Exactly one answer is defensible for each question. Return ONLY JSON.', temp: 0.9, lite: true, limit: 100000, first: 60000, max: 12000,
    msgs: [{ role: 'user', text: 'Create ' + P.name + '. Difficulty: ' + level() + '. Topic area: ' + (topic || pick(root.Plan.days).t) + '. Make it fresh (seed ' + Math.floor(Math.random() * 1e6) + ').\n' + P.p }] }, function (v) { return check(id, v); });
  v.id = id; return v;
}
function right(q, ans) { if (q.gap != null) return norm(ans) === norm(q.gap); return ans != null && ans !== '' && +ans === q.a; }
function grade(t, ans) { var ok = 0; t.q.forEach(function (q, i) { if (right(q, ans[i])) ok++; }); return ok; }
// 35 tadan to'g'ri javob -> 75 ballik taxminiy shkala (10 = B1, 18 = B2, 28 = C1 chegarasi)
function band(ok, n) { var r = ok / n * 35, P = [[0, 0], [10, 38], [18, 51], [28, 65], [35, 75]]; for (var i = 1; i < P.length; i++) if (r <= P[i][0]) { var a = P[i - 1], b = P[i]; return Math.round(a[1] + (r - a[0]) / (b[0] - a[0]) * (b[1] - a[1])); } return 75; }
function lev(s) { return s >= 65 ? 'C1' : s >= 51 ? 'B2' : s >= 38 ? 'B1' : 'B1 dan past'; }

// ================================================================ Writing
var WR = { W11: { name: 'Writing Task 1.1', min: 45, max: 70, t: 10, d: "Do'stga norasmiy xat, 50 so'z atrofida", p: 'an informal letter to a friend, about 50 words' },
  W12: { name: 'Writing Task 1.2', min: 120, max: 150, t: 20, d: "Rasmiy xat, 120-150 so'z", p: 'a formal letter to a manager or organiser, 120-150 words' },
  W2: { name: 'Writing Part 2', min: 180, max: 200, t: 30, d: "Onlayn muhokamaga javob, 180-200 so'z", p: 'a post for an online discussion giving reasons and examples, 180-200 words' } };
var LET = { W11: 'Write a letter to your friend about the situation below. Say how you feel and what you are going to do. Write about 50 words.', W12: 'Write a letter to the manager. Describe your feelings about the situation and explain what should be done. Write 120-150 words.' };
var SIT = ['Your language club has announced that all weekend classes are cancelled from next month and the fee stays the same.', 'The fitness club you belong to is going to close its swimming pool for repairs for three months.', 'Your local library has decided to stop lending printed books and will offer only electronic ones.', 'The organiser of a summer camp you paid for has moved it to another city.', 'The bus company has cancelled the only evening bus to your neighbourhood.', 'Your college canteen is going to raise its prices and stop serving hot meals.', 'The volunteer group you belong to wants every member to work on Sundays.', 'The company where you work plans to ban mobile phones during the working day.'];
function wprompt(id, topic) {
  if (id !== 'W2') return { id: id, text: pick(SIT) + '\n\n' + LET[id] };
  var q = ['Is it better to learn a language online or in a classroom?', 'Should students do a job while they are studying?', 'Do social networks help friendships or damage them?', 'Is it better to live in a big city or in a small town?', 'Should public transport be free for everybody?', 'Will artificial intelligence replace teachers?', 'Is it better to travel alone or with other people?', 'Should children be given pocket money?'];
  return { id: id, text: 'You are taking part in an online discussion for language learners. The question is:\n\n"' + pick(q) + '"\n\nPost your response, giving reasons and examples. Write 180-200 words.' };
}
var SCALE = 'Use this 0-5 scale with halves: 5 = clear C1, 4 = solid B2, 3.5 = borderline B2, 3 = B1, 2 = A2, 1 = A1, 0 = nothing relevant. Be strict and realistic, like an official examiner: never inflate, never invent mistakes that are not there. All comments in Uzbek (Latin script), addressed to the student as "sen", in the voice of a very strict teacher; criticise the work and the laziness, never the person. Quote English only inside [en]...[/en].';
async function gradeW(id, prompt, o) {
  var W = WR[id], typed = o.text, n = typed ? words(typed) : 0;
  var v = await AI.json({ sys: 'You are a strict official examiner of the Uzbekistan Multilevel (CEFR) English test. ' + SCALE, temp: 0.2, deep: true,
    msgs: [{ role: 'user', files: (o.photos || []).map(function (p) { return { name: p, mime: 'image/jpeg' }; }), text: 'TASK (' + W.p + '):\n' + prompt + '\n\n' + (typed ? 'STUDENT TEXT (' + n + ' words):\n"""' + typed + '"""' : 'The student wrote the answer by hand; read the photos. If they do not show handwriting answering this task, or it cannot be read, set readable to false. Transcribe exactly, keeping every mistake.') +
      '\n\nJSON: {"readable":bool,"text":"exact transcription (empty string if typed)","task":0-5,"cohesion":0-5,"lexis":0-5,"grammar":0-5,"errors":[{"wrong":"exact fragment","right":"correction","why":"Uzbek rule, one sentence"} up to 12, most important first],"comment":"2-3 Uzbek sentences: verdict and the single most important thing to fix","model":"improved B2+ version of the student\'s own answer, in English, within the word limit"}' }] },
    function (v) { if (v.readable === false) return null; return ['task', 'cohesion', 'lexis', 'grammar'].some(function (k) { return !(v[k] >= 0 && v[k] <= 5); }) ? 'criteria must be numbers 0-5' : null; });
  if (v.readable === false) return { unread: true };
  if (!typed) { typed = v.text || ''; n = words(typed); }
  if (n < W.min * 0.85) v.task = Math.min(v.task, 2.5); if (n < W.min * 0.5) { v.task = Math.min(v.task, 1); v.cohesion = Math.min(v.cohesion, 2); }
  v.words = n; v.text = typed; v.errors = (v.errors || []).filter(function (e) { return e && e.wrong && norm(e.wrong) !== '' && e.wrong !== e.right; });
  v.score = Math.round((v.task + v.cohesion + v.lexis + v.grammar) / 4 * 15); v.kind = 'W'; return v;
}

// ================================================================ Speaking
var SP = { S11: { name: 'Speaking Part 1.1', d: '3 ta qisqa savol, har biriga 30 soniya' }, S12: { name: 'Speaking Part 1.2', d: 'Ikki rasmni solishtirish, 3 savol' }, S2: { name: 'Speaking Part 2', d: "1 daqiqa tayyorlanish, 2 daqiqa gapirish" }, S3: { name: 'Speaking Part 3', d: "Yoqlab va qarshi fikrlar, 2 daqiqa gapirish" } };
async function makeS(id) { var v = ready(id); turns(v); return v; }
async function freshS(id, topic) {
  var ask = { S11: '3 short personal questions on different everyday topics. {"q":[3 strings]}',
    S12: 'Two contrasting photographs described in words (the app cannot show photos): each 25-35 words, vivid and concrete, plus 2 follow-up questions. {"picA":str,"picB":str,"q":["What do you see in these two pictures?", str, str]}',
    S2: 'One photograph described in 25-35 words and 3 related questions about the student\'s experience and opinion, to be answered in one 2-minute talk. {"picA":str,"q":[3 strings]}',
    S3: 'One debatable statement with 3 points for and 3 points against. {"topic":str,"for":[3 short points],"against":[3 short points]}' }[id];
  var v = await AI.json({ sys: 'You write original speaking tasks for the Uzbekistan Multilevel (CEFR) English test. Return ONLY JSON.', temp: 1, lite: true, msgs: [{ role: 'user', text: 'Topic area: ' + (topic || pick(root.Plan.days).t) + '. Seed ' + Math.floor(Math.random() * 1e6) + '.\n' + ask }] },
    function (v) { if (id === 'S3') return v.topic && (v.for || []).length === 3 && (v.against || []).length === 3 ? null : 'need topic, 3 for, 3 against'; if (!Array.isArray(v.q) || v.q.length !== 3) return 'q must have 3 items'; if (id !== 'S11' && !v.picA) return 'picA is missing'; if (id === 'S12' && !v.picB) return 'picB is missing'; return null; });
  v.id = id; return v;
}
function turns(v) { var id = v.id; v.turns = id === 'S11' ? v.q.map(function (q) { return { q: q, prep: 0, sec: 30 }; }) : id === 'S12' ? v.q.map(function (q, i) { return { q: q, prep: 0, sec: i ? 30 : 45 }; }) :
    id === 'S2' ? [{ q: v.q.join(' '), prep: 60, sec: 120 }] : [{ q: 'Give a balanced argument on this topic: ' + v.topic, prep: 60, sec: 120 }];
}
async function gradeS(id, task, recs) {
  var list = recs.map(function (r, i) { return 'Audio ' + (i + 1) + ' (' + Math.round(r.sec) + ' s recorded of ' + r.max + ' s) answers: ' + r.q; }).join('\n');
  var v = await AI.json({ sys: 'You are a strict official examiner of the Uzbekistan Multilevel (CEFR) English speaking test. Listen to the recordings themselves: judge the real pronunciation, pauses and stress, not only the words. ' + SCALE, temp: 0.2, deep: true,
    msgs: [{ role: 'user', files: recs.map(function (r) { return { name: r.name, mime: 'audio/aac' }; }), text: SP[id].name + '\n' + (task.picA ? 'Picture A: ' + task.picA + '\n' : '') + (task.picB ? 'Picture B: ' + task.picB + '\n' : '') + (task.topic ? 'Topic: ' + task.topic + '\nFor: ' + task.for.join('; ') + '\nAgainst: ' + task.against.join('; ') + '\n' : '') + list +
      '\n\nIf a recording has no English speech, write "" for its transcript and score accordingly; never guess words that were not said. JSON: {"transcripts":[one string per audio, exact words with mistakes],"fluency":0-5,"lexis":0-5,"grammar":0-5,"pronunciation":0-5,"errors":[{"wrong":str,"right":str,"why":"Uzbek rule, one sentence"} up to 8],"sounds":"Uzbek: which words or sounds were mispronounced and how to fix them","comment":"2-3 Uzbek sentences: verdict and what to fix first","model":"a strong B2 sample answer in English, 60-120 words"}' }] },
    function (v) { return ['fluency', 'lexis', 'grammar', 'pronunciation'].some(function (k) { return !(v[k] >= 0 && v[k] <= 5); }) || !Array.isArray(v.transcripts) ? 'criteria must be numbers 0-5 and transcripts an array' : null; });
  var said = v.transcripts.reduce(function (a, t) { return a + words(t); }, 0), need = recs.reduce(function (a, r) { return a + r.max; }, 0);
  v.words = said; v.text = v.transcripts.join('\n\n'); v.score = Math.round((v.fluency + v.lexis + v.grammar + v.pronunciation) / 4 * 15);
  if (said < 3) v.score = 0; else if (said < need * 0.6) v.score = Math.min(v.score, 37);       // juda kam gapirilgan
  v.errors = (v.errors || []).filter(function (e) { return e && e.wrong && e.wrong !== e.right; }); v.kind = 'S'; return v;
}

// ================================================================ uyga vazifa
async function makeHw(d) {
  var w = d.words.map(function (i) { return root.Plan.words[i].en; }), v = null;
  var errs = root.S.errs.slice(-6).map(function (e) { return e.wrong + ' -> ' + e.right; }).join('; ');
  try { v = await AI.json({ sys: 'You prepare homework for an Uzbek student of English aiming at ' + root.S.goal + ', now at level ' + d.lv + '; sentences must fit that level. Uzbek must be natural, Latin script. Return ONLY JSON.', temp: 0.8, lite: true, limit: 25000, msgs: [{ role: 'user', text: 'Grammar of the lesson: ' + d.g + '. Level: ' + d.lv + '. Topic: ' + d.t + '. Words: ' + w.join(', ') + '. Earlier mistakes: ' + (errs || 'none') + '.\nJSON: {"tr":[8 Uzbek sentences to translate into English; each needs the grammar of the lesson and, where natural, one of the words],"sp":"one 2-minute speaking topic in English with 3 guiding questions"}' }] },
    function (v) { return (v.tr || []).length === 8 && v.sp ? null : 'need 8 sentences in tr and sp'; }); } catch (e) { v = null; }
  var wid = d.lv === 'A1' || d.lv === 'A2' ? 'W11' : ['W11', 'W12', 'W2'][(d.n - 1) % 3], wp = wprompt(wid);
  var items = [{ k: 'words', t: w.length + " ta so'zni yodla va yoz", d: "Har bir so'zni tarjimasi bilan 2 martadan, yoniga O'ZING tuzgan gapni qo'lda yoz. Keyin suratga ol.", list: w }];
  items.push(v ? { k: 'tr', t: "8 ta gapni tarjima qil", d: "Inglizchaga o'gir, daftaringga qo'lda yoz. Mavzu: " + d.g + '.', list: v.tr } : { k: 'tr', t: "10 ta gap tuz", d: "Daftaringga shu mavzuda 10 ta inglizcha gap yoz: " + d.g + '.', list: [] });
  if (d.lv === 'A1') items.push({ k: 'tr', n: 5, t: "5 ta gap: " + d.t, d: "Shu mavzuda o'zing haqingda 5 ta sodda inglizcha gapni qo'lda yoz.", list: [] }); else items.push({ k: 'wr', t: WR[wid].name, d: WR[wid].d + ". Qo'lda yoz, so'zlarini sana.", wid: wid, p: wp.text });
  items.push({ k: 'sp', t: "2 daqiqa gapir", d: "To'xtamay gapir, ovozingni yozib topshir.", p: v ? (Array.isArray(v.sp) ? v.sp.join(' ') : typeof v.sp === 'string' ? v.sp : JSON.stringify(v.sp)) : 'Talk for two minutes about: ' + d.t + '. Say what you think, give reasons and one real example from your life.' });
  items.forEach(function (x) { x.st = 'new'; x.score = null; x.tries = 0; });
  return { n: d.n, g: d.g, date: C.day(), items: items };
}
async function gradeHw(hw, it, files) {
  if (it.k === 'wr') { var r = await gradeW(it.wid, it.p, { photos: files }); if (r.unread) return r; r.pct = Math.min(100, Math.round(r.score / 60 * 100)); return r; }
  if (it.k === 'sp') { var s = await gradeS('S2', {}, [{ name: files[0], sec: files.sec || 0, max: 120, q: it.p }]); s.pct = Math.min(100, Math.round(s.score / 60 * 100)); return s; }
  var what = it.k === 'words' ? 'The student had to write each of these words twice with its Uzbek translation and one own English sentence: ' + it.list.join(', ') + '. Judge completeness (how many of the ' + it.list.length + ' words are done), spelling, and whether the sentences are correct and really their own.' :
    it.list.length ? 'The student had to translate these sentences into English by hand:\n' + it.list.map(function (x, i) { return (i + 1) + '. ' + x; }).join('\n') + '\nAccept every correct translation, not just one.' : it.d;
  var v = await AI.json({ sys: 'You check handwritten homework of an Uzbek student of English. Read the photos carefully. ' + SCALE.replace(/^Use this.*?relevant\. /, ''), temp: 0.2, deep: true, msgs: [{ role: 'user', files: files.map(function (f) { return { name: f, mime: 'image/jpeg' }; }), text: 'Lesson grammar: ' + hw.g + '\n' + what + '\n\nIf the photo is not this homework or cannot be read, set readable to false. JSON: {"readable":bool,"done":number of items actually done,"total":number required,"correct":number fully correct,"errors":[{"wrong":"exactly what is written","right":str,"why":"Uzbek rule, one sentence"} up to 14],"missing":[items not done],"comment":"2-3 Uzbek sentences"}' }] },
    function (v) { return v.readable === false || (v.done >= 0 && v.total > 0 && v.correct >= 0) ? null : 'done, total and correct must be numbers'; });
  if (v.readable === false) return { unread: true };
  v.total = it.list.length || it.n || 10; v.done = Math.min(v.done, v.total); v.correct = Math.min(v.correct, v.done); v.errors = (v.errors || []).filter(function (e) { return e && e.wrong && e.wrong !== e.right; });
  v.pct = Math.round((v.done * 0.4 + v.correct * 0.6) / v.total * 100); v.kind = 'H'; return v;
}
// AI bo'lmaganda: namuna va nazorat ro'yxati bilan o'zini tekshirish
var SELF = { W: ["Topshiriqning hamma qismiga javob berdim", "Salom va xayr uslubga mos", "Har gapda ega va fe'l bor", "Kamida 3 ta bog'lovchi ishlatdim", "So'z soni chegarada", "Imlo, artikl va s ni tekshirdim"], S: ["Vaqtning ko'p qismini to'ldirdim", "Javob, sabab va misol aytdim", "Uzun jimlik bo'lmadi", "Bog'lovchi iboralar ishlatdim", "Zamonlarni to'g'ri qo'lladim", "So'z oxirlarini aniq aytdim"] };
root.Tests = { SELF: SELF, PARTS: PARTS, WR: WR, SP: SP, make: make, check: check, grade: grade, right: right, band: band, lev: lev, mapSvg: mapSvg, mapTest: mapTest, wprompt: wprompt, gradeW: gradeW, makeS: makeS, gradeS: gradeS, makeHw: makeHw, gradeHw: gradeHw, norm: norm, words: words, shuffle: shuffle, pick: pick };
})(window);
