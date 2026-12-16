export type MoveId =
  | 'armsLeft'
  | 'armsRight'
  | 'armsUp'
  | 'hipsLeft'
  | 'hipsRight'
  | 'turnWiggle'
  | 'stompLeft'
  | 'stompRight'
  | 'jump';

export interface MoveInfo {
  id: MoveId;
  name: string;
  /** Short label for cues in the lane. */
  short: string;
  /** Glyph drawn on the cue. */
  glyph: string;
  /** How to do it, spoken to a little bee. */
  how: string;
}

export const MOVES: Record<MoveId, MoveInfo> = {
  armsLeft: { id: 'armsLeft', name: 'Arms left', short: 'Arm L', glyph: '←', how: 'Raise your left arm up high, like you are pointing at a flower.' },
  armsRight: { id: 'armsRight', name: 'Arms right', short: 'Arm R', glyph: '→', how: 'Raise your right arm up high. Wave hello to the sun!' },
  armsUp: { id: 'armsUp', name: 'Arms up', short: 'Arms up', glyph: '↑', how: 'Both arms up over your antennae. Hooray, nectar!' },
  hipsLeft: { id: 'hipsLeft', name: 'Hips left', short: 'Hip L', glyph: '⇠', how: 'Pop your hips out to your left. Keep your shoulders still.' },
  hipsRight: { id: 'hipsRight', name: 'Hips right', short: 'Hip R', glyph: '⇢', how: 'Pop your hips out to your right. Sassy bee!' },
  turnWiggle: { id: 'turnWiggle', name: 'Turn around and wiggle your bum', short: 'Wiggle', glyph: '↻', how: 'Turn your back to the camera and wiggle that fuzzy bum.' },
  stompLeft: { id: 'stompLeft', name: 'Stomp left', short: 'Stomp L', glyph: '⤓', how: 'Lift your left foot high, then stomp it down.' },
  stompRight: { id: 'stompRight', name: 'Stomp right', short: 'Stomp R', glyph: '⤓', how: 'Lift your right foot high, then stomp it down.' },
  jump: { id: 'jump', name: 'Jump', short: 'Jump', glyph: '⤒', how: 'Both feet off the ground. Boing!' },
};

export interface Lesson {
  id: number;
  title: string;
  moves: [MoveId, MoveId, MoveId];
}

export const LESSONS: Lesson[] = [
  { id: 1, title: 'Arms', moves: ['armsLeft', 'armsRight', 'armsUp'] },
  { id: 2, title: 'Hips', moves: ['hipsLeft', 'hipsRight', 'turnWiggle'] },
  { id: 3, title: 'Legs', moves: ['stompLeft', 'stompRight', 'jump'] },
];

export interface Level {
  id: number;
  title: string;
  moves: MoveId[];
}

export const LEVELS: Level[] = [
  { id: 1, title: 'Arms', moves: [...LESSONS[0].moves] },
  { id: 2, title: 'Arms + Hips', moves: [...LESSONS[0].moves, ...LESSONS[1].moves] },
  { id: 3, title: 'Arms + Hips + Legs', moves: [...LESSONS[0].moves, ...LESSONS[1].moves, ...LESSONS[2].moves] },
];
