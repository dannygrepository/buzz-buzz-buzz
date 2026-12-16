import { describe, expect, it } from 'vitest';
import { createMoveSensor, LM, type Pt } from './moves';

/** A standing body facing the camera, mirrored: your left is on screen left. */
function standing(): Pt[] {
  const b: Pt[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, v: 1 }));
  const set = (i: number, x: number, y: number) => (b[i] = { x, y, v: 1 });
  set(LM.nose, 0.5, 0.15);
  set(LM.leftEar, 0.46, 0.14);
  set(LM.rightEar, 0.54, 0.14);
  set(LM.leftShoulder, 0.42, 0.25);
  set(LM.rightShoulder, 0.58, 0.25);
  set(LM.leftElbow, 0.4, 0.37);
  set(LM.rightElbow, 0.6, 0.37);
  set(LM.leftWrist, 0.4, 0.48);
  set(LM.rightWrist, 0.6, 0.48);
  set(LM.leftHip, 0.45, 0.55);
  set(LM.rightHip, 0.55, 0.55);
  set(LM.leftKnee, 0.45, 0.72);
  set(LM.rightKnee, 0.55, 0.72);
  set(LM.leftAnkle, 0.45, 0.9);
  set(LM.rightAnkle, 0.55, 0.9);
  return b;
}

const activeOf = (r: Record<string, boolean>) => Object.keys(r).filter((k) => r[k]);

function pose(edit: (b: Pt[]) => void) {
  const b = standing();
  edit(b);
  return b;
}

describe('move sensor', () => {
  it('sees nothing when standing still', () => {
    const sense = createMoveSensor();
    expect(activeOf(sense(standing()))).toEqual([]);
  });

  it('sees nothing without a body', () => {
    expect(activeOf(createMoveSensor()(null))).toEqual([]);
  });

  it('arms left, right and up', () => {
    const sense = createMoveSensor();
    sense(standing());
    expect(activeOf(sense(pose((b) => (b[LM.leftWrist] = { x: 0.32, y: 0.08, v: 1 }))))).toEqual(['armsLeft']);
    expect(activeOf(sense(pose((b) => (b[LM.rightWrist] = { x: 0.68, y: 0.08, v: 1 }))))).toEqual(['armsRight']);
    expect(
      activeOf(
        sense(
          pose((b) => {
            b[LM.leftWrist] = { x: 0.44, y: 0.05, v: 1 };
            b[LM.rightWrist] = { x: 0.56, y: 0.05, v: 1 };
          }),
        ),
      ),
    ).toEqual(['armsUp']);
  });

  it('a hand only a little above the shoulder does not count (medium strictness)', () => {
    const sense = createMoveSensor();
    sense(standing());
    expect(activeOf(sense(pose((b) => (b[LM.leftWrist] = { x: 0.35, y: 0.22, v: 1 }))))).toEqual([]);
  });

  it('hips left and right', () => {
    const sense = createMoveSensor();
    sense(standing());
    const shift = (dx: number) =>
      pose((b) => {
        for (const i of [LM.leftHip, LM.rightHip, LM.leftKnee, LM.rightKnee]) b[i] = { ...b[i], x: b[i].x + dx };
      });
    expect(activeOf(sense(shift(-0.08)))).toEqual(['hipsLeft']);
    expect(activeOf(sense(shift(0.08)))).toEqual(['hipsRight']);
    expect(activeOf(sense(shift(0.03)))).toEqual([]);
  });

  it('turn around: shoulders swap, or the face disappears', () => {
    const sense = createMoveSensor();
    sense(standing());
    const swapped = pose((b) => {
      b[LM.leftShoulder] = { ...b[LM.leftShoulder], x: 0.58 };
      b[LM.rightShoulder] = { ...b[LM.rightShoulder], x: 0.42 };
    });
    expect(sense(swapped).turnWiggle).toBe(true);
    const faceless = pose((b) => {
      for (const i of [LM.nose, LM.leftEar, LM.rightEar]) b[i] = { ...b[i], v: 0.1 };
    });
    expect(activeOf(sense(faceless))).toEqual(['turnWiggle']);
  });

  it('stomps lift one foot', () => {
    const sense = createMoveSensor();
    sense(standing());
    expect(activeOf(sense(pose((b) => (b[LM.leftAnkle] = { x: 0.45, y: 0.75, v: 1 }))))).toEqual(['stompLeft']);
    expect(activeOf(sense(pose((b) => (b[LM.rightAnkle] = { x: 0.55, y: 0.75, v: 1 }))))).toEqual(['stompRight']);
  });

  it('jump lifts both feet off the learned floor', () => {
    const sense = createMoveSensor();
    for (let i = 0; i < 10; i++) sense(standing());
    const up = pose((b) => {
      for (const i of Object.values(LM)) b[i] = { ...b[i], y: b[i].y - 0.06 };
    });
    expect(activeOf(sense(up))).toEqual(['jump']);
    expect(activeOf(sense(standing()))).toEqual([]);
  });

  it('ignores limbs it cannot see', () => {
    const sense = createMoveSensor();
    sense(standing());
    expect(activeOf(sense(pose((b) => (b[LM.leftWrist] = { x: 0.32, y: 0.08, v: 0.2 }))))).toEqual([]);
  });
});
