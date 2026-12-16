// Progress saved on this device only (localStorage).

const KEY = 'buzz-buzz-buzz:v1';

export interface Progress {
  /** Lesson id -> move ids the camera has seen you copy. */
  lessonMoves: Record<number, string[]>;
  /** Level id -> best stars (1-3). */
  bestStars: Record<number, number>;
  /** Level id -> best score. */
  bestScore: Record<number, number>;
  cameraSetupDone: boolean;
  muted: boolean;
}

const fresh = (): Progress => ({
  lessonMoves: {},
  bestStars: {},
  bestScore: {},
  cameraSetupDone: false,
  muted: false,
});

let cache: Progress | null = null;

export function load(): Progress {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    cache = raw ? { ...fresh(), ...JSON.parse(raw) } : fresh();
  } catch {
    cache = fresh();
  }
  return cache!;
}

export function save(update: (p: Progress) => void): Progress {
  const p = load();
  update(p);
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* private mode: keep it in memory */
  }
  return p;
}

export function lessonDone(lessonId: number, moveCount = 3): boolean {
  return (load().lessonMoves[lessonId]?.length ?? 0) >= moveCount;
}

/** Level N unlocks when lesson N is finished. */
export function levelUnlocked(levelId: number): boolean {
  return lessonDone(levelId);
}
