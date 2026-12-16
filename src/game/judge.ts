import type { MoveId } from '../data/moves';
import type { Active } from '../pose/moves';
import type { Cue } from './beatmap';

/** Medium strictness timing windows, in seconds. */
export const WINDOW = { perfect: 0.12, good: 0.25 };
/** The camera and tracker see you a little late; give that back. */
export const CAMERA_LAG = 0.08;
/** A move must be fresh: you must have been out of it within this long before the cue. */
export const FRESH = 1.2;

export type Hit = 'perfect' | 'good' | 'miss';

export interface Score {
  score: number;
  combo: number;
  bestCombo: number;
  perfect: number;
  good: number;
  miss: number;
  hive: number;
}

export const newScore = (): Score => ({ score: 0, combo: 0, bestCombo: 0, perfect: 0, good: 0, miss: 0, hive: 1 });

export const POINTS = { perfect: 100, good: 50 };
export const HIVE_EVERY = 4; // a new bee joins every 4 hits in a row
export const HIVE_MAX = 16;

export const multiplier = (combo: number) => Math.min(4, 1 + Math.floor(combo / 8));

/**
 * Judges one camera frame. Returns the cues judged this frame.
 * `lastOff` remembers when each move was last NOT being done (for freshness).
 */
export function judgeFrame(
  cues: Cue[],
  songTime: number,
  active: Active,
  lastOff: Partial<Record<MoveId, number>>,
  score: Score,
): { cue: Cue; hit: Hit; joined: boolean }[] {
  const seenAt = songTime - CAMERA_LAG;
  for (const k of Object.keys(active) as MoveId[]) if (!active[k]) lastOff[k] = seenAt;

  const out: { cue: Cue; hit: Hit; joined: boolean }[] = [];
  for (const cue of cues) {
    if (cue.result) continue;
    const dt = seenAt - cue.time;
    if (dt < -WINDOW.good) break; // cues are in time order
    if (dt > WINDOW.good) {
      cue.result = 'miss';
      out.push({ cue, hit: 'miss', joined: apply(score, 'miss') });
      continue;
    }
    const fresh = (lastOff[cue.move] ?? -Infinity) >= cue.time - FRESH;
    if (active[cue.move] && fresh) {
      const hit: Hit = Math.abs(dt) <= WINDOW.perfect ? 'perfect' : 'good';
      cue.result = hit;
      out.push({ cue, hit, joined: apply(score, hit) });
    }
  }
  return out;
}

function apply(s: Score, hit: Hit): boolean {
  s[hit]++;
  if (hit === 'miss') {
    s.combo = 0;
    return false;
  }
  s.combo++;
  s.bestCombo = Math.max(s.bestCombo, s.combo);
  s.score += POINTS[hit] * multiplier(s.combo);
  if (s.combo % HIVE_EVERY === 0 && s.hive < HIVE_MAX) {
    s.hive++;
    return true;
  }
  return false;
}

/** 1 star for finishing; 2 at 50% accuracy; 3 at 80%. Perfect counts 1, Good 0.6. */
export function stars(s: Score): 1 | 2 | 3 {
  const total = s.perfect + s.good + s.miss;
  if (!total) return 1;
  const acc = (s.perfect + 0.6 * s.good) / total;
  return acc >= 0.8 ? 3 : acc >= 0.5 ? 2 : 1;
}
