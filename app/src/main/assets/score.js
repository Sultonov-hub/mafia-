// Aytilgan gapni namuna bilan solishtirish va nutq ko'rsatkichlari
(function (root) {
'use strict';
var EXP = { "i'm": 'i am', "i'll": 'i will', "i've": 'i have', "i'd": 'i would', "it's": 'it is', "that's": 'that is', "he's": 'he is', "she's": 'she is', "what's": 'what is', "there's": 'there is', "let's": 'let us', "don't": 'do not', "doesn't": 'does not', "didn't": 'did not', "can't": 'can not', cannot: 'can not', "won't": 'will not', "isn't": 'is not', "we're": 'we are', "they're": 'they are', "you're": 'you are', "wouldn't": 'would not', "haven't": 'have not', "mustn't": 'must not', "we'll": 'we will', "you'll": 'you will', favourite: 'favorite', practise: 'practice', realise: 'realize', travelling: 'traveling', 'check-out': 'check out', checkout: 'check out', okay: 'ok' };
var WEAK = { a: 1, an: 1, the: 1, is: 1, am: 1, are: 1, to: 1, of: 1, in: 1, on: 1, at: 1, for: 1, and: 1, us: 1, it: 1, was: 1, as: 1, have: 1, has: 1 };
// o'quvchi ko'p adashtiradigan jufliklar: quloq aynan shularni farqlashi kerak
var RIV = { think: ['sink', 'tink'], thank: ['sank', 'tank'], three: ['tree', 'free'], this: ['dis', 'these'], they: ['day'], there: ['dare'], mother: ['mudder'], weather: ['wetter'], very: ['wary', 'berry'], live: ['leave'], leave: ['live'], with: ['wit'], well: ['vell', 'bell'], we: ['he'], work: ['walk'], works: ['work', 'walks'], walk: ['work'], cooks: ['cook'], loves: ['love'], want: ['won'], bought: ['boat', 'but'], saves: ['save'], watched: ['watch'], started: ['start'], finished: ['finish'], lived: ['live'], worse: ['worst'], world: ['word'], had: ['head', 'have'], bad: ['bed'], man: ['men'], then: ['den', 'than'], than: ['den', 'then'], health: ['held'], months: ['month'], went: ['want', 'when'], "can't": ['can'], "don't": ['do'], going: ['go'], waiting: ['wait'], years: ['year'], brothers: ['brother'], rooms: ['room'], minutes: ['minute'], nights: ['night'], asked: ['ask'], promised: ['promise'], told: ['tell'] };
var COM = 'he she you me my your not no yes do did go come make good time day big small new old people house school one two some any what when where who how because so but or if up down out now here water food see look like love need take give get know'.split(' ');
var CMD = { repeat: 'repeat', again: 'repeat', 'repeat please': 'repeat', 'say again': 'repeat', next: 'next', skip: 'next', 'next please': 'next', slowly: 'slow', slower: 'slow', stop: 'pause' };
// quloq farqlay olmaydigan, talaffuzi bir xil so'zlar
var HOM = { two: 'to', too: 'to', here: 'hear', their: 'there', buy: 'by', bye: 'by', know: 'no', 'four': 'for', won: 'one', sea: 'see', write: 'right', wear: 'where', whether: 'weather', 'new': 'knew', hour: 'our', hi: 'high', piece: 'peace', meat: 'meet', would: 'wood', week: 'weak', son: 'sun' };
function clean(s) { return String(s).toLowerCase().replace(/[’`]/g, "'").replace(/[^a-z'\- ]/g, ' ').replace(/\[unk\]/g, ' ').replace(/(^|\s)['-]+|['-]+(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim(); }
function raw(s) { var c = clean(s); return c ? c.split(' ') : []; }
function toks(s) { var o = []; raw(s).forEach(function (w) { (EXP[w] || w.replace(/-/g, ' ')).split(' ').forEach(function (x) { o.push(HOM[x] || x); }); }); return o; }
function vocab(t) {      // shu gap uchun quloq lug'ati
  var o = {}; raw(t).forEach(function (w) { w.split('-').forEach(function (x) { if (x) o[x] = 1; }); if (EXP[w]) EXP[w].split(' ').forEach(function (x) { o[x] = 1; }); (RIV[w] || []).forEach(function (x) { o[x] = 1; }); }); COM.forEach(function (w) { o[w] = 1; });
  Object.keys(CMD).forEach(function (k) { k.split(' ').forEach(function (x) { o[x] = 1; }); });
  var bad = root.Oov || {}; return Object.keys(o).filter(function (w) { return !bad[w]; });
}
function score(target, said) {
  var a = toks(target), b = toks(said), n = a.length, m = b.length, d = [], i, j, bad = root.Oov || {};
  for (i = 0; i <= n; i++) { d.push([]); for (j = 0; j <= m; j++) d[i].push(i && j ? (a[i - 1] === b[j - 1] ? d[i - 1][j - 1] + 1 : Math.max(d[i - 1][j], d[i][j - 1])) : 0); }
  var hit = {}; for (i = n, j = m; i && j;) { if (a[i - 1] === b[j - 1] && d[i][j] === d[i - 1][j - 1] + 1) { hit[i - 1] = 1; i--; j--; } else if (d[i - 1][j] >= d[i][j - 1]) i--; else j--; }
  var all = 0, got = 0, miss = [], words = [], k = 0;
  raw(target).forEach(function (w) { var e = (EXP[w] || w.replace(/-/g, ' ')).split(' '), ok = true; e.forEach(function (x) { var z = WEAK[x] ? 0.4 : 1, h = hit[k++] || bad[x] || bad[w]; all += z; if (h) got += z; else ok = false; }); words.push({ w: w, ok: ok }); if (!ok) miss.push(w); });
  miss.sort(function (x, y) { return (WEAK[x] || 0) - (WEAK[y] || 0) || y.length - x.length; });
  return { p: all ? got / all : 0, miss: miss, words: words, heard: m };
}
function cmd(said, target) { var c = clean(said); return CMD[c] && clean(target || '') !== c ? CMD[c] : null; }
var LINK = /\b(however|although|because|for example|for instance|as a result|despite|on the other hand|on the one hand|in addition|moreover|so that|that's why|that is why|firstly|secondly|finally|in my opinion|whereas|while|therefore|all in all|besides|unless|even though)\b/g;
function stats(list) {   // [{t, sec}] -> umumiy ko'rsatkich
  var sec = 0, w = [], link = {}; list.forEach(function (x) { sec += x.sec || 0; w = w.concat(toks(x.t)); (clean(x.t).match(LINK) || []).forEach(function (l) { link[l] = 1; }); });
  var big = w.filter(function (x) { return x.length > 3; }), u = {}; big.forEach(function (x) { u[x] = 1; });
  return { sec: Math.round(sec), words: w.length, wpm: sec > 3 ? Math.round(w.length / sec * 60) : 0, uniq: big.length ? Math.round(Object.keys(u).length / big.length * 100) : 0, link: Object.keys(link) };
}
function pair(a, b) { var o = { '[unk]': 1, repeat: 1, again: 1, next: 1, skip: 1, slowly: 1, stop: 1 }; o[a] = 1; if (b) o[b] = 1; (RIV[a] || []).forEach(function (x) { o[x] = 1; }); return Object.keys(o).filter(function (w) { return !(root.Oov || {})[w]; }); }
root.Score = { pair: pair, score: score, vocab: vocab, cmd: cmd, stats: stats, toks: toks, raw: raw, clean: clean };
if (typeof module !== 'undefined') module.exports = root.Score;
})(typeof window !== 'undefined' ? window : globalThis);
