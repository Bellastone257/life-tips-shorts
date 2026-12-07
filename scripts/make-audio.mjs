// Generates original, royalty-free music + sound effects (no copyright risk).
import fs from 'node:fs';
const SR = 44100;

function wav(path, samples) {
  const buf = Buffer.alloc(44 + samples.length * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + samples.length * 2, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((s, i) => buf.writeInt16LE(Math.max(-1, Math.min(1, s)) * 32767 * 0.9, 44 + i * 2));
  fs.writeFileSync(path, buf);
}
const len = (sec) => new Float32Array(Math.floor(sec * SR));
const tri = (p) => 2 * Math.abs(2 * (p - Math.floor(p + 0.5))) - 1;

// pop: fast upward sine chirp
{ const s = len(0.12); let ph = 0;
  for (let i = 0; i < s.length; i++) { const t = i / SR; ph += (400 + t * 9000) / SR; s[i] = Math.sin(2 * Math.PI * ph) * Math.exp(-t * 35); }
  wav('public/sfx/pop.wav', s); }
// sparkle: quick high arpeggio
{ const s = len(0.45); const notes = [1568, 2093, 2637, 3136];
  for (let i = 0; i < s.length; i++) { const t = i / SR; const n = Math.min(3, Math.floor(t / 0.06)); const lt = t - n * 0.06;
    s[i] = Math.sin(2 * Math.PI * notes[n] * t) * Math.exp(-lt * 18) * 0.6; }
  wav('public/sfx/sparkle.wav', s); }
// whoosh: filtered noise swell
{ const s = len(0.4); let lp = 0;
  for (let i = 0; i < s.length; i++) { const t = i / SR; const a = 0.02 + 0.25 * Math.sin(Math.PI * t / 0.4); lp += a * ((Math.random() * 2 - 1) - lp); s[i] = lp * Math.sin(Math.PI * t / 0.4) * 1.5; }
  wav('public/sfx/whoosh.wav', s); }

// tick: short wooden click
{ const s = len(0.08);
  for (let i = 0; i < s.length; i++) { const t = i / SR; s[i] = Math.sin(2 * Math.PI * 1800 * t) * Math.exp(-t * 90) * 0.8; }
  wav('public/sfx/tick.wav', s); }
// ding: correct-answer chime (two bell tones)
{ const s = len(0.9);
  for (let i = 0; i < s.length; i++) { const t = i / SR; const b = (f, d) => t > d ? Math.sin(2 * Math.PI * f * (t - d)) * Math.exp(-(t - d) * 5) : 0;
    s[i] = (b(1318.5, 0) + b(1975.5, 0.1)) * 0.5; }
  wav('public/sfx/ding.wav', s); }
/* old bouncy track kept for reference
// music: bouncy 8-bar loop, 128 BPM, major pentatonic, plucky triangle + soft bass + tick
{ const bpm = 128, beat = 60 / bpm, bars = 8, s = len(bars * 4 * beat);
  const midi = (m) => 440 * 2 ** ((m - 69) / 12);
  const mel = [72, 76, 79, 76, 81, 79, 76, 74, 72, 74, 76, 79, 76, 74, 72, -1,
               74, 77, 81, 77, 79, 77, 74, 72, 76, 79, 84, 81, 79, 76, 74, 72];
  const chords = [48, 45, 41, 43, 48, 45, 41, 43];
  for (let i = 0; i < s.length; i++) {
    const t = i / SR; const step = Math.floor(t / (beat / 2)); const st = t - step * (beat / 2);
    const m = mel[(step) % mel.length];
    let v = 0;
    if (m > 0) v += tri(midi(m) * t) * Math.exp(-st * 9) * 0.32;
    const bar = Math.floor(t / (4 * beat)); const bt = t % beat;
    v += Math.sin(2 * Math.PI * midi(chords[bar % 8]) * t) * Math.exp(-bt * 4) * 0.35;
    v += (Math.random() * 2 - 1) * Math.exp(-((t + beat / 2) % beat) * 60) * 0.08; // offbeat hat
    s[i] = v;
  }
  wav('public/music.wav', s); }
*/
// music: calm lo-fi loop, 84 BPM, soft electric-piano chords + gentle bass + soft hats
{ const bpm = 84, beat = 60 / bpm, bars = 8, s = len(bars * 4 * beat);
  const midi = (m) => 440 * 2 ** ((m - 69) / 12);
  const chords = [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65]];
  const mel = [76, -1, 74, 72, -1, 71, 72, -1, 69, -1, 71, 72, 74, -1, 72, -1];
  for (let i = 0; i < s.length; i++) {
    const t = i / SR; const bar = Math.floor(t / (4 * beat)); const ch = chords[bar % 4]; const bt = t % (2 * beat);
    let v = 0;
    for (const m of ch) v += Math.sin(2 * Math.PI * midi(m) * t) * (0.6 + 0.4 * Math.sin(2 * Math.PI * 5 * t)) * Math.exp(-bt * 1.2) * 0.07;
    v += Math.sin(2 * Math.PI * midi(ch[0] - 24) * t) * Math.exp(-(t % beat) * 2.5) * 0.25;
    const step = Math.floor(t / (beat / 2)); const m = mel[step % 16]; const st = t - step * (beat / 2);
    if (m > 0 && bar % 2 === 1) v += Math.sin(2 * Math.PI * midi(m) * t) * Math.exp(-st * 4) * 0.12;
    v += (Math.random() * 2 - 1) * Math.exp(-((t + beat / 2) % beat) * 80) * 0.04;
    s[i] = v;
  }
  wav('public/music.wav', s); }
console.log('audio generated');
