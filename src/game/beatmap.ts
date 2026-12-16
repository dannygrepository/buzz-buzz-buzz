import type { MoveId } from '../data/moves';
import { LEVELS } from '../data/moves';
import { BEAT, INTRO_BEATS, SONG_BARS } from '../audio/music';

export interface Cue {
  move: MoveId;
  /** Song time in seconds when you should hit the move. */
  time: number;
  result?: 'perfect' | 'good' | 'miss';
}

/** Small seeded random so each level always has the same dance. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

/**
 * One cue at the start of every bar (2.4 s apart at 100 BPM). The last bar
 * is left free, and a turn-around is always followed by a rest bar so you
 * have time to face the camera again.
 */
export function buildBeatmap(levelId: number): Cue[] {
  const level = LEVELS.find((l) => l.id === levelId) ?? LEVELS[0];
  const rand = rng(levelId * 7919);
  const cues: Cue[] = [];
  let last: MoveId | null = null;
  let repeats = 0;
  let newest = 0; // index into level.moves where the newest lesson's moves begin
  if (levelId === 2) newest = 3;
  if (levelId === 3) newest = 6;

  for (let bar = 0; bar < SONG_BARS - 1; bar++) {
    let move: MoveId;
    do {
      // Lean towards the moves this level introduces.
      const fresh = newest > 0 && rand() < 0.55;
      const pool = fresh ? level.moves.slice(newest) : level.moves;
      move = pool[Math.floor(rand() * pool.length)];
    } while (move === last && repeats >= 1);
    repeats = move === last ? repeats + 1 : 0;
    last = move;
    cues.push({ move, time: (INTRO_BEATS + bar * 4) * BEAT });
    if (move === 'turnWiggle') bar++;
  }
  return cues;
}
