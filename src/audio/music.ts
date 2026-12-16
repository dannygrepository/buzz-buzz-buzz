// Everything you hear is made here with the Web Audio API: no audio files, no licences.

import { load, save } from '../state';

let ac: AudioContext | null = null;
let master: GainNode;
let noise: AudioBuffer;

export function audio(): AudioContext {
  if (!ac) {
    ac = new AudioContext({ latencyHint: 'interactive' });
    master = ac.createGain();
    master.gain.value = load().muted ? 0 : 0.8;
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -14;
    master.connect(comp).connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state === 'suspended') void ac.resume();
  return ac;
}

export function out(): GainNode {
  audio();
  return master;
}

export function setMuted(m: boolean) {
  save((p) => (p.muted = m));
  if (ac) master.gain.setTargetAtTime(m ? 0 : 0.8, ac.currentTime, 0.02);
}

export const isMuted = () => load().muted;

const mtof = (m: number) => 440 * 2 ** ((m - 69) / 12);

function env(g: GainNode, t: number, peak: number, attack: number, decay: number) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
}

function kick(t: number) {
  const a = audio();
  const o = a.createOscillator();
  const g = a.createGain();
  o.frequency.setValueAtTime(140, t);
  o.frequency.exponentialRampToValueAtTime(45, t + 0.18);
  env(g, t, 0.9, 0.003, 0.28);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + 0.35);
}

function noiseHit(t: number, type: BiquadFilterType, freq: number, peak: number, decay: number) {
  const a = audio();
  const s = a.createBufferSource();
  s.buffer = noise;
  const f = a.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  const g = a.createGain();
  env(g, t, peak, 0.002, decay);
  s.connect(f).connect(g).connect(master);
  s.start(t, Math.random() * 0.5);
  s.stop(t + decay + 0.05);
}

function tone(t: number, midi: number, dur: number, type: OscillatorType, peak: number, opts: { cutoff?: number; vibrato?: number } = {}) {
  const a = audio();
  const o = a.createOscillator();
  o.type = type;
  o.frequency.value = mtof(midi);
  const g = a.createGain();
  env(g, t, peak, 0.01, dur);
  let node: AudioNode = o;
  if (opts.cutoff) {
    const f = a.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = opts.cutoff;
    f.Q.value = 2;
    node = node.connect(f);
  }
  if (opts.vibrato) {
    const lfo = a.createOscillator();
    const lg = a.createGain();
    lfo.frequency.value = 7;
    lg.gain.value = opts.vibrato;
    lfo.connect(lg).connect(o.frequency);
    lfo.start(t);
    lfo.stop(t + dur + 0.1);
  }
  node.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.1);
}

export const BPM = 100;
export const BEAT = 60 / BPM;
export const INTRO_BEATS = 8; // two bars of count-in
export const SONG_BARS = 36; // ~86 s of dancing, ~91 s in all
export const TOTAL_BEATS = INTRO_BEATS + SONG_BARS * 4;

// F major: I  V  vi  IV
const CHORDS = [
  [53, 57, 60],
  [48, 52, 55],
  [50, 53, 57],
  [46, 50, 53],
];
// A small, hummable lead per level (scale degrees in F major pentatonic as midi).
const LEADS: number[][] = [
  [72, 69, 72, 74, 72, 69, 65, 67],
  [69, 72, 74, 77, 74, 72, 69, 72],
  [77, 74, 72, 74, 77, 79, 77, 74],
];

export interface Song {
  /** Seconds since beat 0 of the song (negative before it starts). */
  now(): number;
  /** Fractional beat number. */
  beat(): number;
  stop(): void;
  readonly duration: number;
}

export function playSong(level: number): Song {
  const a = audio();
  const start = a.currentTime + 0.25;
  const lead = LEADS[(level - 1) % LEADS.length];
  let nextBeat = 0;
  let stopped = false;

  const schedule = () => {
    if (stopped) return;
    const horizon = a.currentTime + 0.2;
    while (nextBeat < TOTAL_BEATS + 1 && start + nextBeat * BEAT < horizon) {
      const b = nextBeat;
      const t = start + b * BEAT;
      if (b < INTRO_BEATS) {
        // Count-in: soft hats, then a woodblock on each beat of bar 2.
        noiseHit(t, 'highpass', 7000, 0.15, 0.05);
        if (b >= 4) tone(t, b === 7 ? 84 : 79, 0.08, 'sine', 0.35);
      } else if (b === TOTAL_BEATS) {
        // Big happy last chord.
        kick(t);
        for (const m of CHORDS[0]) tone(t, m + 12, 1.6, 'triangle', 0.18);
        tone(t, 77, 1.6, 'sawtooth', 0.08, { cutoff: 2200, vibrato: 6 });
      } else {
        const sb = b - INTRO_BEATS;
        const bar = Math.floor(sb / 4);
        const inBar = sb % 4;
        const chord = CHORDS[bar % 4];
        const section = Math.floor(bar / 8) % 2; // A / B
        kick(t);
        if (inBar === 2 && section === 1) kick(t + BEAT / 2);
        if (inBar % 2 === 1) noiseHit(t, 'bandpass', 1800, 0.45, 0.14);
        noiseHit(t + BEAT / 2, 'highpass', 8000, 0.12, 0.04);
        noiseHit(t, 'highpass', 8000, 0.08, 0.03);
        // Bouncy bass.
        tone(t, chord[0] - 12, BEAT * 0.4, 'triangle', 0.5);
        if (inBar === 1 || inBar === 3) tone(t + BEAT / 2, chord[0], BEAT * 0.3, 'triangle', 0.3);
        // Arpeggio sparkle.
        for (let i = 0; i < 2; i++) {
          tone(t + (i * BEAT) / 2, chord[(inBar * 2 + i) % 3] + 12, BEAT * 0.35, 'square', 0.045, { cutoff: 2600 });
        }
        // The buzzy bee lead in B sections.
        if (section === 1) {
          const note = lead[(sb * 2) % lead.length];
          if (inBar !== 3) tone(t, note, BEAT * 0.8, 'sawtooth', 0.07, { cutoff: 1900, vibrato: 5 });
        }
      }
      nextBeat++;
    }
  };
  schedule();
  const timer = window.setInterval(schedule, 25);

  const latency = () => (a.outputLatency || 0) + (a.baseLatency || 0);
  return {
    now: () => a.currentTime - start - latency(),
    beat: () => (a.currentTime - start - latency()) / BEAT,
    stop() {
      stopped = true;
      clearInterval(timer);
    },
    duration: TOTAL_BEATS * BEAT + 1.6,
  };
}
