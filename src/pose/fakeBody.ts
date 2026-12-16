// DEV ONLY (?fakebody in the URL while running `npm run dev`): a pretend dancer
// for testing screens without a camera. Never included in production builds.
import { LM, type Pt } from './moves';
import type { MoveId } from '../data/moves';

declare global {
  // eslint-disable-next-line no-var
  var __fakeMove: MoveId | null | undefined;
}

export const FAKE = import.meta.env.DEV && new URLSearchParams(location.search).has('fakebody');
export const FAKE_AUTO = FAKE && new URLSearchParams(location.search).get('fakebody') === 'auto';

const KEYS: MoveId[] = ['armsLeft', 'armsRight', 'armsUp', 'hipsLeft', 'hipsRight', 'turnWiggle', 'stompLeft', 'stompRight', 'jump'];
if (FAKE) {
  window.addEventListener('keydown', (e) => {
    const i = Number(e.key) - 1;
    globalThis.__fakeMove = KEYS[i] ?? null;
  });
  window.addEventListener('keyup', () => (globalThis.__fakeMove = null));
}

export function fakeVideo(): HTMLVideoElement {
  const c = document.createElement('canvas');
  c.width = 480;
  c.height = 640;
  const g = c.getContext('2d')!;
  const paint = () => {
    const grd = g.createLinearGradient(0, 0, 0, 640);
    grd.addColorStop(0, '#d8d2c4');
    grd.addColorStop(1, '#a89f8c');
    g.fillStyle = grd;
    g.fillRect(0, 0, 480, 640);
    g.fillStyle = '#8a7f6a';
    g.fillRect(0, 520, 480, 120);
    requestAnimationFrame(paint);
  };
  paint();
  const v = document.createElement('video');
  v.muted = true;
  v.playsInline = true;
  v.srcObject = c.captureStream(30);
  void v.play();
  return v;
}

export function fakeNorm(move: MoveId | null | undefined, t: number): Pt[] {
  const b: Pt[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, v: 1 }));
  const set = (i: number, x: number, y: number, v = 1) => (b[i] = { x, y, v });
  const sway = Math.sin(t * 5.2) * 0.01;
  set(LM.nose, 0.5 + sway, 0.18);
  set(LM.leftEar, 0.46 + sway, 0.17);
  set(LM.rightEar, 0.54 + sway, 0.17);
  set(LM.leftShoulder, 0.4, 0.3);
  set(LM.rightShoulder, 0.6, 0.3);
  set(LM.leftElbow, 0.37, 0.42);
  set(LM.rightElbow, 0.63, 0.42);
  set(LM.leftWrist, 0.37, 0.53);
  set(LM.rightWrist, 0.63, 0.53);
  set(LM.leftHip, 0.44, 0.58);
  set(LM.rightHip, 0.56, 0.58);
  set(LM.leftKnee, 0.44, 0.74);
  set(LM.rightKnee, 0.56, 0.74);
  set(LM.leftAnkle, 0.44, 0.9);
  set(LM.rightAnkle, 0.56, 0.9);
  const shift = (ids: number[], dx: number, dy: number) => ids.forEach((i) => (b[i] = { ...b[i], x: b[i].x + dx, y: b[i].y + dy }));
  switch (move) {
    case 'armsLeft': set(LM.leftElbow, 0.33, 0.2); set(LM.leftWrist, 0.3, 0.08); break;
    case 'armsRight': set(LM.rightElbow, 0.67, 0.2); set(LM.rightWrist, 0.7, 0.08); break;
    case 'armsUp': set(LM.leftWrist, 0.42, 0.05); set(LM.rightWrist, 0.58, 0.05); set(LM.leftElbow, 0.38, 0.17); set(LM.rightElbow, 0.62, 0.17); break;
    case 'hipsLeft': shift([LM.leftHip, LM.rightHip, LM.leftKnee, LM.rightKnee], -0.07, 0); break;
    case 'hipsRight': shift([LM.leftHip, LM.rightHip, LM.leftKnee, LM.rightKnee], 0.07, 0); break;
    case 'turnWiggle': set(LM.leftShoulder, 0.6, 0.3); set(LM.rightShoulder, 0.4, 0.3); set(LM.nose, 0.5, 0.18, 0.1); break;
    case 'stompLeft': set(LM.leftKnee, 0.42, 0.62); set(LM.leftAnkle, 0.43, 0.76); break;
    case 'stompRight': set(LM.rightKnee, 0.58, 0.62); set(LM.rightAnkle, 0.57, 0.76); break;
    case 'jump': shift(Object.values(LM), 0, -0.08); break;
  }
  return b;
}
