import type { MoveId } from '../data/moves';

/**
 * A body landmark in "body space": mirrored like a selfie (your left is on the
 * left of the screen), x scaled by the video's aspect ratio so x and y share
 * units, y pointing down. v is visibility, 0..1.
 */
export interface Pt { x: number; y: number; v: number }

export const LM = {
  nose: 0, leftEar: 7, rightEar: 8,
  leftShoulder: 11, rightShoulder: 12, leftElbow: 13, rightElbow: 14,
  leftWrist: 15, rightWrist: 16, leftHip: 23, rightHip: 24,
  leftKnee: 25, rightKnee: 26, leftAnkle: 27, rightAnkle: 28,
} as const;

/** Medium strictness thresholds, as fractions of torso length. */
export const T = {
  armAboveShoulder: 0.25,
  hipShift: 0.18,
  footLift: 0.22,
  jumpRise: 0.15,
  jumpFeetLevel: 0.15,
  minVisibility: 0.5,
};

const mid = (a: Pt, b: Pt): Pt => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, v: Math.min(a.v, b.v) });
const seen = (...ps: Pt[]) => ps.every((p) => p && p.v >= T.minVisibility);

export type Active = Record<MoveId, boolean>;

export const noMoves = (): Active => ({
  armsLeft: false, armsRight: false, armsUp: false,
  hipsLeft: false, hipsRight: false, turnWiggle: false,
  stompLeft: false, stompRight: false, jump: false,
});

/** Turns a stream of poses into which of the 9 moves you are doing right now. */
export function createMoveSensor() {
  let ground: number | null = null;

  return function sense(body: Pt[] | null): Active {
    const out = noMoves();
    if (!body || body.length < 29) return out;
    const ls = body[LM.leftShoulder];
    const rs = body[LM.rightShoulder];
    const lh = body[LM.leftHip];
    const rh = body[LM.rightHip];
    if (!seen(ls, rs, lh, rh)) return out;
    const sh = mid(ls, rs);
    const hip = mid(lh, rh);
    const torso = Math.hypot(sh.x - hip.x, sh.y - hip.y);
    if (torso < 1e-3) return out;

    // Turned around: shoulders swap sides, or the face disappears.
    const nose = body[LM.nose];
    const faceGone = nose.v < 0.3 && body[LM.leftEar].v < 0.3 && body[LM.rightEar].v < 0.3;
    const swapped = ls.x - rs.x > torso * 0.08;
    out.turnWiggle = swapped || faceGone;

    // Arms. (Skip while turned around: sides are unreliable then.)
    const lw = body[LM.leftWrist];
    const rw = body[LM.rightWrist];
    if (!out.turnWiggle) {
      const lUp = seen(lw) && lw.y < ls.y - torso * T.armAboveShoulder;
      const rUp = seen(rw) && rw.y < rs.y - torso * T.armAboveShoulder;
      const overHead = (w: Pt) => !seen(nose) || w.y < nose.y;
      out.armsUp = lUp && rUp && overHead(lw) && overHead(rw);
      out.armsLeft = lUp && !rUp;
      out.armsRight = rUp && !lUp;

      // Hips: pop the hips sideways under still shoulders.
      const shift = hip.x - sh.x;
      out.hipsLeft = shift < -torso * T.hipShift;
      out.hipsRight = shift > torso * T.hipShift;
    }

    // Legs.
    const la = body[LM.leftAnkle];
    const ra = body[LM.rightAnkle];
    if (seen(la, ra)) {
      const feet = mid(la, ra);
      const level = Math.abs(la.y - ra.y) < torso * T.jumpFeetLevel;
      if (ground === null) ground = feet.y;
      const rise = ground - feet.y;
      out.jump = level && rise > torso * T.jumpRise;
      out.stompLeft = la.y < ra.y - torso * T.footLift;
      out.stompRight = ra.y < la.y - torso * T.footLift;
      // Learn where the floor is while you are standing on it.
      if (!out.jump && level) ground += (feet.y - ground) * 0.08;
      if (feet.y > ground) ground = feet.y;
    }
    return out;
  };
}

/** Is the whole body in frame? Used by camera setup. */
export function framing(norm: Pt[] | null): 'none' | 'feet' | 'head' | 'sides' | 'ok' {
  if (!norm) return 'none';
  const inside = (p: Pt) => p.v >= T.minVisibility && p.x > 0.02 && p.x < 0.98 && p.y > 0.02 && p.y < 0.98;
  if (!inside(norm[LM.leftShoulder]) && !inside(norm[LM.rightShoulder])) return 'none';
  if (!inside(norm[LM.nose])) return 'head';
  if (!inside(norm[LM.leftAnkle]) || !inside(norm[LM.rightAnkle])) return 'feet';
  if (!inside(norm[LM.leftWrist]) || !inside(norm[LM.rightWrist])) return 'sides';
  return 'ok';
}
