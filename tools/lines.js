// Barcha ovozli matnlarni ro'yxat qilib beradi (render.py uchun)
globalThis.Core = {}; const A = '../app/src/main/assets/';
globalThis.Course = require(A + 'course.js'); globalThis.Lines = require(A + 'lines.js'); globalThis.Score = require(A + 'score.js');
const EXQ = new Set(Course.EX.flatMap(x => x.p1.concat(x.p2, [x.p3, x.p4])));
const F = require(A + 'flow.js'), a = F.all(), o = [];
a.uz.forEach(t => o.push({ h: F.hash(t), k: 'uz', t })); a.en.forEach(t => o.push({ h: F.hash(t), k: 'en', t, v: EXQ.has(t) ? 'ex' : undefined })); a.w.filter(w => !a.en.includes(w)).forEach(t => o.push({ h: F.hash(t), k: 'w', t }));
o.filter(x => x.k !== 'uz').forEach(x => o.push(Object.assign({}, x, { h: x.h + 's', s: 1 })));   // sekin varianti alohida yoziladi
if (new Set(o.map(x => x.h)).size !== o.length) throw new Error('hash takrorlandi');
console.log(JSON.stringify(o));
