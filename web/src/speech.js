// Uzbek speech: uses the phone's TTS engine (RHVoice etc.) through the Android bridge,
// or the browser's speechSynthesis when an Uzbek voice exists. Otherwise it stays silent
// and the game falls back to its synthesized "babble" voices.
import { speakNumbers } from './numbers.js';
export class Speech {
  constructor() {
    this.native = window.NativeTTS || null;
    this.mode = 'all'; // all | host | off
    this.cb = {}; this.n = 0; this.webVoice = null;
    this.st = {};
    window.__ttsDone = id => { const st = this.st[id]; delete this.st[id]; if (st) st(); const f = this.cb[id]; delete this.cb[id]; if (f) f(); };
    // the phone tells us the moment the voice really starts: the subtitle appears exactly then
    window.__ttsStart = id => { const f = this.st[id]; delete this.st[id]; if (f) f(); };
    this.web = !this.native && typeof speechSynthesis !== 'undefined';
    if (this.web) {
      const pick = () => { try { const v = speechSynthesis.getVoices(); this.webVoice = v.find(x => /^uz/i.test(x.lang)) || null; } catch (e) { } };
      pick(); try { speechSynthesis.onvoiceschanged = pick; } catch (e) { }
    }
  }
  status() {
    if (this.native) { try { return this.native.status(); } catch (e) { return 'none'; } }
    if (this.web) return this.webVoice ? 'uz' : 'none';
    return 'none';
  }
  ready() { return this.mode !== 'off' && this.status() === 'uz'; }
  wants(kind) { return this.ready() && (this.mode === 'all' || kind === 'host'); }
  clean(t) {
    return speakNumbers(String(t).replace(/[«»"“”]/g, '').replace(/[ʻ‘’`ʼ]/g, "'").replace(/ — /g, ', ').replace(/—/g, ', ').replace(/…(?=\s+[a-zʻ'])/g, ',').replace(/…/g, '.').replace(/×2/g, ' ikki barobar').replace(/\s+/g, ' ').trim());
  }
  // v = { pitch, rate }
  say(text, v, done, start) {
    const id = 'u' + (++this.n);
    if (done) this.cb[id] = done;
    const t = this.clean(text);
    if (this.native) {
      try {
        const gap = this.native.engine && this.native.engine() === 'gapiring';
        if (start) { if (gap && this.native.speak2 && v.voice) this.st[id] = start; else start(); }
        if (this.native.speak2 && v.voice) this.native.speak2(t, v.voice, v.role || 'emotional', v.manner || '', v.pitch, v.rate, id);
        else this.native.speak(t, v.pitch, v.rate, id, false);
        return id;
      } catch (e) { window.__ttsDone(id); return null; }
    }
    if (start) start();
    if (this.web && this.webVoice) {
      try {
        const u = new SpeechSynthesisUtterance(t); u.voice = this.webVoice; u.lang = this.webVoice.lang; u.pitch = Math.max(0, Math.min(2, v.pitch)); u.rate = v.rate;
        u.onend = u.onerror = () => window.__ttsDone(id); speechSynthesis.speak(u); return id;
      } catch (e) { }
    }
    window.__ttsDone(id); return null;
  }
  // ask the phone to prepare a line in advance (Gapiring), so it starts right away when its turn comes
  prefetch(text, v) {
    if (!this.native || !this.native.prefetch || !v || !v.voice) return;
    try { this.native.prefetch(this.clean(text), v.voice, v.role || 'emotional', v.manner || ''); } catch (e) { }
  }
  stop() { this.cb = {}; this.st = {}; if (this.native) { try { this.native.stop(); } catch (e) { } } else if (this.web) { try { speechSynthesis.cancel(); } catch (e) { } } }
  engine() { if (this.native && this.native.engine) { try { return this.native.engine(); } catch (e) { } } return this.status(); }
  retry() { if (this.native) try { this.native.retry(); } catch (e) { } }
  openSettings() { if (this.native) try { this.native.openTtsSettings(); } catch (e) { } }
  openStore() { if (this.native) try { this.native.openRhvoice(); } catch (e) { } }
}
