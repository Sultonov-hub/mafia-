// Bridge to the engine: a Web Worker when possible, otherwise the main thread (with a short delay so the UI can paint).
import { Chess, search } from './engine.js';
let worker = null, seq = 0; const waiting = {}, jobs = {};
function runHere(fen, history, opt) {
  const c = new Chess(fen); c.keys = history.concat([c.hashKey()]);
  const r = search(c, opt); const m = r.move;
  return { move: m ? { from: m.from, to: m.to, promo: m.promo } : null, score: c.turn ? -r.score : r.score, depth: r.depth, san: m ? c.san(m) : null };
}
try {
  if (typeof __WORKER_SRC === 'string' && typeof Worker !== 'undefined') {
    worker = new Worker(URL.createObjectURL(new Blob([__WORKER_SRC], { type: 'text/javascript' })));
    worker.onmessage = e => { const f = waiting[e.data.id]; delete waiting[e.data.id]; delete jobs[e.data.id]; f && f(e.data); };
    // if the worker cannot run on this phone, finish its jobs here
    worker.onerror = () => { worker = null; for (const id in jobs) { const j = jobs[id], f = waiting[id]; delete jobs[id]; delete waiting[id]; setTimeout(() => f && f(runHere(j.fen, j.history, j.opt)), 30); } };
  }
} catch (e) { worker = null; }
// score is always from white's point of view (centipawns, mate ~ ±30000)
export function think(chess, opt) {
  const fen = chess.fen(), history = chess.keys.slice(0, -1);
  return new Promise(res => {
    if (worker) { const id = ++seq; waiting[id] = res; jobs[id] = { fen, opt, history }; worker.postMessage({ id, fen, opt, history }); return; }
    setTimeout(() => res(runHere(fen, history, opt)), 30);
  });
}
// difficulty levels (Elo is only a rough feeling)
export const LEVELS = [
  { id: 0, name: "Boshlang'ich", elo: 600, opt: { depth: 1, time: 300, noise: 260, blunder: 0.35 } },
  { id: 1, name: 'Havaskor', elo: 1000, opt: { depth: 2, time: 500, noise: 140, blunder: 0.15 } },
  { id: 2, name: 'Razryadchi', elo: 1400, opt: { depth: 3, time: 800, noise: 60, blunder: 0.05 } },
  { id: 3, name: 'Usta', elo: 1800, opt: { depth: 5, time: 1500, noise: 20 } },
  { id: 4, name: 'Grossmeyster', elo: 2200, opt: { depth: 8, time: 2500 } },
  { id: 5, name: 'Jahon chempioni', elo: 2500, opt: { depth: 20, time: 4500 } }
];
