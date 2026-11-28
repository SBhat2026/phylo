// Synthesised WebAudio cues. Off by default; starts only after a user gesture (call from handlers).
let ctx = null;
function ac() {
  try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); } catch { ctx = null; }
  return ctx;
}
function tone(freq, t0, dur, type = 'sine', vol = 0.06) {
  const a = ac(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(vol, a.currentTime + t0);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + t0 + dur);
  o.connect(g); g.connect(a.destination); o.start(a.currentTime + t0); o.stop(a.currentTime + t0 + dur + 0.02);
}
export const cues = {
  tick: (depth = 1) => tone(330 * Math.pow(1.12, depth), 0, 0.12, 'triangle'),
  swoosh: () => { tone(220, 0, 0.18, 'sawtooth', 0.02); tone(440, 0.05, 0.15, 'sine', 0.02); },
  win: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 0.35)); try { navigator.vibrate?.(30); } catch { /* ignore */ } },
  miss: () => tone(180, 0, 0.2, 'sine', 0.04),
};
export function play(name, enabled, arg) { if (enabled && cues[name]) cues[name](arg); }
