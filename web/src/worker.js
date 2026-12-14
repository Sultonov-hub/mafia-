// Runs the engine off the main thread so animations stay smooth while the bot thinks.
import { Chess, search } from './engine.js';
self.onmessage = e => {
  const { id, fen, opt, history } = e.data;
  const c = new Chess(fen);
  if (history) c.keys = history.concat([c.hashKey()]);   // repetition awareness
  const r = search(c, opt || {});
  const m = r.move;
  self.postMessage({ id, move: m ? { from: m.from, to: m.to, promo: m.promo } : null, score: c.turn ? -r.score : r.score, depth: r.depth, san: m ? c.san(m) : null });
};
