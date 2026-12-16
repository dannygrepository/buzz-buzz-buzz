import { audio, out } from './music';

function buzz(f0: number, f1: number, dur: number, peak: number, type: OscillatorType = 'sawtooth') {
  const a = audio();
  const t = a.currentTime + 0.005;
  const o = a.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const lfo = a.createOscillator();
  const lg = a.createGain();
  lfo.frequency.value = 32;
  lg.gain.value = f0 * 0.06;
  lfo.connect(lg).connect(o.frequency);
  const f = a.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 2400;
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(f).connect(g).connect(out());
  o.start(t);
  lfo.start(t);
  o.stop(t + dur + 0.05);
  lfo.stop(t + dur + 0.05);
}

function chime(notes: number[], step = 0.07, peak = 0.18) {
  const a = audio();
  notes.forEach((m, i) => {
    const t = a.currentTime + 0.005 + i * step;
    const o = a.createOscillator();
    o.type = 'sine';
    o.frequency.value = 440 * 2 ** ((m - 69) / 12);
    const g = a.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    o.connect(g).connect(out());
    o.start(t);
    o.stop(t + 0.5);
  });
}

export const sfx = {
  perfect() {
    buzz(420, 880, 0.18, 0.16);
    chime([84, 88, 91], 0.05, 0.12);
  },
  good() {
    buzz(380, 620, 0.14, 0.12);
  },
  miss() {
    buzz(190, 110, 0.28, 0.1);
  },
  tick() {
    chime([72, 76, 79, 84]);
  },
  click() {
    buzz(500, 700, 0.06, 0.06, 'triangle');
  },
  join() {
    buzz(600, 1000, 0.3, 0.06);
  },
};
