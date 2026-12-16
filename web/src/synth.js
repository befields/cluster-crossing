// Offline synthesizer: makes the music loops and sound effects as raw samples (no audio files needed).
export const SR = 44100;
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
const saw = (ph) => 2 * (ph - Math.floor(ph + 0.5));

export const GAME_SONG = { bpm: 124, bars: 16, seed: 7, drums: true, lead: true, bright: 1,
  chords: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]] };
export const MENU_SONG = { bpm: 100, bars: 8, seed: 3, drums: true, lead: false, bright: 0.6,
  chords: [[53, 57, 60, 64], [55, 59, 62, 66], [52, 55, 59, 62], [57, 60, 64, 67]] };

// returns [left, right] Float32Arrays
export function renderSong(s) {
  const beat = 60 / s.bpm, bar = beat * 4;
  const total = Math.floor(bar * s.bars * SR);
  const L = new Float32Array(total), R = new Float32Array(total), duck = new Float32Array(total);
  const rnd = rng(s.seed * 7919);
  const add = (i, v, pan) => { if (i < 0 || i >= total) return; L[i] += v * (1 - Math.max(0, pan)); R[i] += v * (1 + Math.min(0, pan)); };

  const pad = (t0, dur, f, amp, pan) => {
    const s0 = Math.floor(t0 * SR), n = Math.floor(dur * SR);
    let p1 = 0, p2 = 0.3, p3 = 0.7, lp = 0; const cut = 0.04 + 0.05 * s.bright;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const env = Math.min(1, t / 0.25) * Math.min(1, (dur - t) / 0.2);
      p1 += f / SR; p2 += f * 1.006 / SR; p3 += f * 0.994 / SR;
      lp += ((saw(p1) + saw(p2) + saw(p3)) / 3 - lp) * cut;
      add(s0 + i, lp * env * amp * 2.2, pan);
    }
  };
  const bass = (t0, dur, f, amp) => {
    const s0 = Math.floor(t0 * SR), n = Math.floor(dur * SR);
    let ph = 0, lp = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const env = Math.exp(-t * 6) * Math.min(1, t / 0.004) * Math.min(1, (dur - t) / 0.01);
      ph += f / SR;
      const v = saw(ph) * 0.6 + Math.sin(ph * 2 * Math.PI) * 0.6;
      lp += (v - lp) * (0.03 + 0.25 * Math.exp(-t * 18));
      add(s0 + i, lp * env * amp, 0);
    }
  };
  const pluck = (t0, dur, f, amp, pan) => {
    const s0 = Math.floor(t0 * SR), n = Math.floor(dur * 1.6 * SR), echo = Math.floor(0.375 * SR);
    let ph = 0, lp = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const env = Math.exp(-t * 14) * Math.min(1, t / 0.002);
      ph += f / SR;
      const sq = (ph - Math.floor(ph)) < 0.5 ? 1 : -1;
      lp += (sq * 0.5 + saw(ph * 1.003) * 0.5 - lp) * (0.08 + 0.25 * s.bright * Math.exp(-t * 20));
      add(s0 + i, lp * env * amp, pan);
      add(s0 + i + echo, lp * env * amp * 0.3, -pan);
    }
  };
  const lead = (t0, dur, f, amp) => {
    const s0 = Math.floor(t0 * SR), n = Math.floor((dur + 0.15) * SR), echo = Math.floor(0.25 * SR);
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const env = Math.min(1, t / 0.02) * (t < dur ? 1 : Math.exp(-(t - dur) * 25)) * (0.8 + 0.2 * Math.exp(-t * 4));
      const vib = 1 + 0.005 * Math.sin(t * 2 * Math.PI * 5.5) * Math.min(1, t * 3);
      ph += f * vib / SR;
      const tri = 1 - 4 * Math.abs((ph - Math.floor(ph)) - 0.5);
      const v = tri * 0.7 + Math.sin(ph * 4 * Math.PI) * 0.2;
      add(s0 + i, v * env * amp, 0.1);
      add(s0 + i + echo, v * env * amp * 0.25, -0.5);
    }
  };
  const kick = (t0, amp) => {
    const s0 = Math.floor(t0 * SR), n = Math.floor(0.4 * SR);
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      ph += (45 + 110 * Math.exp(-t * 30)) / SR;
      add(s0 + i, Math.sin(ph * 2 * Math.PI) * Math.exp(-t * 9) * amp, 0);
      const k = s0 + i; if (k < total) duck[k] = Math.max(duck[k], Math.exp(-t * 6));
    }
  };
  const snare = (t0, amp) => {
    const s0 = Math.floor(t0 * SR), n = Math.floor(0.25 * SR);
    let hp = 0, prev = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR, noise = rnd() * 2 - 1;
      hp = 0.85 * (hp + noise - prev); prev = noise;
      add(s0 + i, (hp * Math.exp(-t * 16) + Math.sin(t * 2 * Math.PI * 190) * Math.exp(-t * 30) * 0.5) * amp, 0);
    }
  };
  const hat = (t0, amp) => {
    const s0 = Math.floor(t0 * SR), n = Math.floor(0.06 * SR);
    let prev = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR, noise = rnd() * 2 - 1;
      add(s0 + i, (noise - prev) * Math.exp(-t * 70) * amp, 0.25); prev = noise;
    }
  };

  for (let b = 0; b < s.bars; b++) {
    const ch = s.chords[b % s.chords.length], t0 = b * bar, second = b >= s.bars / 2;
    ch.forEach((n, k) => pad(t0, bar, midi(n + 12), 0.035, (k - (ch.length - 1) / 2) * 0.35));
    for (let i = 0; i < 8; i++) bass(t0 + i * beat / 2, beat / 2 * 0.9, midi(ch[0] - 12 + (i % 4 === 3 ? 12 : 0)), 0.22);
    for (let i = 0; i < 16; i++) {
      const idx = (i * 2 + Math.floor(i / 4)) % ch.length, oct = (i % 8 < 4) ? 12 : 24;
      const amp = (i % 4 === 0 ? 0.075 : 0.05) * (second || !s.lead ? 1 : 0.7);
      pluck(t0 + i * beat / 4, beat / 4, midi(ch[idx] + oct), amp, i % 2 === 0 ? -0.4 : 0.4);
    }
    if (s.drums) for (let i = 0; i < 4; i++) {
      kick(t0 + i * beat, 0.55);
      if (i % 2 === 1) snare(t0 + i * beat, 0.22);
      hat(t0 + i * beat + beat / 2, 0.07);
      if (b % 2 === 1) hat(t0 + i * beat + beat * 0.75, 0.035);
    }
    if (s.lead && second) {
      let t = 0;
      while (t < 4) {
        const len = rnd() < 0.5 ? 0.5 : 1;
        if (rnd() < 0.8) {
          let tone = ch[Math.floor(rnd() * ch.length)] + 24;
          if (rnd() < 0.25) tone += 2;
          lead(t0 + t * beat, len * beat * 0.95, midi(tone), 0.09);
        }
        t += len;
      }
    }
  }
  for (let i = 0; i < total; i++) {
    const d = 1 - duck[i] * 0.35;
    L[i] = Math.tanh(L[i] * d * 1.1); R[i] = Math.tanh(R[i] * d * 1.1);
  }
  return [L, R];
}

// ------------------------------------------------------------- sound effects (mono)
function wave(w, ph) {
  const f = ph - Math.floor(ph);
  if (w === 'square') return f < 0.5 ? 0.7 : -0.7;
  if (w === 'tri') return 1 - 4 * Math.abs(f - 0.5);
  if (w === 'saw') return (2 * f - 1) * 0.7;
  return Math.sin(ph * 2 * Math.PI);
}
function tone(dur, freq, amp, decay, w) {
  const n = Math.floor(dur * SR), d = new Float32Array(n);
  let ph = 0, lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    ph += freq(t) / SR;
    const env = Math.min(1, t / 0.003) * Math.exp(-t * decay * 0.3) * Math.min(1, (dur - t) / 0.01);
    lp += (wave(w, ph) - lp) * 0.35;
    d[i] = lp * env * amp;
  }
  return d;
}
function noise(dur, amp, decay, cutoff, seed) {
  const r = rng(seed), n = Math.floor(dur * SR), d = new Float32Array(n);
  let lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    lp += (r() * 2 - 1 - lp) * (cutoff + 0.2 * Math.exp(-t * 8));
    d[i] = lp * Math.exp(-t * decay) * amp * 2;
  }
  return d;
}
function arp(notes, step, amp, tail, w = 'square') {
  const n = Math.floor((notes.length * step + tail) * SR), d = new Float32Array(n);
  notes.forEach((note, k) => {
    const t = tone(step + tail * 0.6, () => midi(note), amp, 6, w), off = Math.floor(k * step * SR);
    for (let i = 0; i < t.length && off + i < n; i++) d[off + i] += t[i] * 0.8;
  });
  return d;
}
const join = (a, b) => { const d = new Float32Array(a.length + b.length); d.set(a); d.set(b, a.length); return d; };
const mix = (a, b) => { const d = new Float32Array(Math.max(a.length, b.length)); for (let i = 0; i < d.length; i++) d[i] = (a[i] || 0) + (b[i] || 0); return d; };

export const SFX = {
  hop: () => tone(0.09, (t) => 380 + (760 - 380) * t / 0.09, 0.35, 40, 'tri'),
  bump: () => tone(0.1, () => 140, 0.4, 30, 'square'),
  orb: () => join(tone(0.06, () => 1318, 0.28, 10, 'square'), tone(0.16, () => 1760, 0.28, 18, 'square')),
  splash: () => noise(0.5, 0.6, 7, 0.05, 11),
  hit: () => mix(noise(0.35, 0.5, 10, 0.25, 12), tone(0.35, (t) => 220 * Math.exp(-t * 6), 0.6, 8, 'sine')),
  correct: () => arp([72, 76, 79, 84], 0.075, 0.3, 0.35),
  wrong: () => join(tone(0.18, () => 233, 0.3, 3, 'saw'), tone(0.35, (t) => 175 - t * 40, 0.3, 4, 'saw')),
  gate: () => tone(0.45, (t) => 200 + t * 1600, 0.25, 4, 'sine'),
  tick: () => tone(0.04, () => 1500, 0.3, 60, 'square'),
  move: () => tone(0.05, () => 900, 0.2, 40, 'tri'),
  select: () => arp([79, 86], 0.06, 0.25, 0.12),
  levelup: () => arp([67, 71, 74, 79, 83, 86, 91], 0.07, 0.28, 0.5),
  gameover: () => arp([69, 64, 60, 57, 52], 0.18, 0.3, 0.8, 'tri'),
  life: () => arp([84, 88, 91, 96, 91, 96], 0.05, 0.25, 0.3),
  start: () => arp([60, 67, 72, 76, 79], 0.06, 0.3, 0.45),
};
