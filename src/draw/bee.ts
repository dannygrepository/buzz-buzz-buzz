import type { MoveId } from '../data/moves';

export const C = {
  haze: '#FFF3C4',
  honey: '#F6CD6B',
  peach: '#F5C79A',
  umber: '#5A3E1B',
  ember: '#D9822B',
  sage: '#B9D39A',
};

/** Pose of the cartoon bee, in screen space (L = left side of the screen). */
export interface BeePose {
  /** Arm angle from hanging down: 0 = down, PI/2 = straight out, PI = straight up. */
  armL: number;
  armR: number;
  /** Abdomen shift sideways, -1 (screen left) to 1 (screen right). */
  hip: number;
  /** 0 = facing you, 1 = showing its fuzzy back. */
  turn: number;
  /** Bum wiggle, -1..1. */
  wiggle: number;
  /** Leg lift 0..1. */
  legL: number;
  legR: number;
  /** Jump height 0..1. */
  jump: number;
  /** Squash and stretch: 1 = normal, <1 squashed, >1 stretched. */
  squash: number;
}

export const restPose = (): BeePose => ({
  armL: 0.35, armR: 0.35, hip: 0, turn: 0, wiggle: 0, legL: 0, legR: 0, jump: 0, squash: 1,
});

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
/** 0 -> 1 -> hold -> 0 over one loop. */
const pulse = (t: number, up = 0.25, hold = 0.45) => {
  if (t < up) return ease(t / up);
  if (t < up + hold) return 1;
  const r = (t - up - hold) / (1 - up - hold);
  return 1 - ease(Math.min(1, r));
};

/** The demo animation for each move, t in [0, 1) looping. */
export function demoPose(move: MoveId | null, t: number): BeePose {
  const p = restPose();
  const bob = Math.sin(t * Math.PI * 4) * 0.04;
  p.squash = 1 + bob;
  if (!move) return p;
  const k = pulse(t);
  switch (move) {
    case 'armsLeft':
      p.armL = 0.35 + k * 2.4;
      break;
    case 'armsRight':
      p.armR = 0.35 + k * 2.4;
      break;
    case 'armsUp':
      p.armL = p.armR = 0.35 + k * 2.15;
      p.squash = 1 + k * 0.06;
      break;
    case 'hipsLeft':
    case 'hipsRight': {
      const dir = move === 'hipsLeft' ? -1 : 1;
      p.hip = dir * k * (0.9 + Math.sin(t * Math.PI * 8) * 0.1 * k);
      p.armL = p.armR = 0.9; // hands on hips
      break;
    }
    case 'turnWiggle': {
      const turn = t < 0.2 ? ease(t / 0.2) : t > 0.85 ? 1 - ease((t - 0.85) / 0.15) : 1;
      p.turn = turn;
      p.wiggle = turn > 0.6 ? Math.sin(t * Math.PI * 14) : 0;
      break;
    }
    case 'stompLeft':
    case 'stompRight': {
      const lift = t < 0.35 ? ease(t / 0.35) : t < 0.5 ? 1 - ease((t - 0.35) / 0.15) : 0;
      if (move === 'stompLeft') p.legL = lift;
      else p.legR = lift;
      if (t >= 0.5 && t < 0.62) p.squash = 0.88;
      p.armL = p.armR = 0.6;
      break;
    }
    case 'jump': {
      const air = t > 0.15 && t < 0.6 ? Math.sin(((t - 0.15) / 0.45) * Math.PI) : 0;
      p.jump = air;
      p.squash = t < 0.15 ? 1 - ease(t / 0.15) * 0.12 : t > 0.6 && t < 0.72 ? 0.88 : 1 + air * 0.08;
      p.armL = p.armR = 0.35 + air * 2.2;
      p.legL = p.legR = air * 0.35;
      break;
    }
  }
  return p;
}

/**
 * Draw a chubby pastel bee. (x, y) is where its feet touch the ground,
 * size is its full height.
 */
export function drawBee(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  pose: BeePose,
  time: number,
  opts: { line?: number; flip?: boolean } = {},
) {
  const s = size / 200; // drawn on a 200-unit-tall bee
  const line = opts.line ?? 5;
  ctx.save();
  ctx.translate(x, y - pose.jump * 60 * s);
  ctx.scale(s * (opts.flip ? -1 : 1) / Math.sqrt(pose.squash), s * pose.squash);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = C.umber;
  ctx.lineWidth = line;

  const back = pose.turn > 0.5;
  const hipX = pose.hip * 22 + pose.wiggle * 9;

  // Shadow on the ground.
  ctx.save();
  ctx.globalAlpha = 0.18 * (1 - pose.jump * 0.6);
  ctx.fillStyle = C.umber;
  ctx.beginPath();
  ctx.ellipse(hipX * 0.5, pose.jump * 60, 46 - pose.jump * 14, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Legs.
  const leg = (side: -1 | 1, lift: number) => {
    const hx = hipX + side * 18;
    const fy = -lift * 34;
    ctx.beginPath();
    ctx.moveTo(hx, -46);
    ctx.quadraticCurveTo(hx + side * 10, -26 + fy * 0.6, hx + side * 6, fy - 4);
    ctx.stroke();
    ctx.fillStyle = C.umber;
    ctx.beginPath();
    ctx.ellipse(hx + side * 10, fy - 3, 10, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  leg(-1, pose.legL);
  leg(1, pose.legR);

  const wings = () => {
    const flap = Math.sin(time * 40) * 0.18;
    for (const side of [-1, 1] as const) {
      ctx.save();
      ctx.translate(side * 20, -128);
      ctx.rotate(side * (0.55 + flap));
      const g = ctx.createLinearGradient(0, 0, side * 60, -40);
      g.addColorStop(0, 'rgba(255,255,255,0.95)');
      g.addColorStop(1, 'rgba(255,243,196,0.55)');
      ctx.fillStyle = g;
      ctx.lineWidth = line * 0.7;
      ctx.beginPath();
      ctx.ellipse(side * 34, -14, 38, 22, side * -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(side * 26, 10, 24, 14, side * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.lineWidth = line;
  };

  if (!back) wings();

  // Abdomen (big fuzzy oval) with stripes.
  ctx.save();
  ctx.translate(hipX, -78);
  ctx.rotate(pose.wiggle * 0.12 + pose.hip * 0.12);
  const ab = ctx.createRadialGradient(-12, -14, 6, 0, 0, 52);
  ab.addColorStop(0, '#FFE49A');
  ab.addColorStop(1, C.honey);
  ctx.fillStyle = ab;
  ctx.beginPath();
  ctx.ellipse(0, 0, 40, 48, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = C.umber;
  for (const sy of back ? [-20, 0, 20] : [-16, 8]) {
    ctx.beginPath();
    ctx.ellipse(0, sy, 46, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.ellipse(0, 0, 40, 48, 0, 0, Math.PI * 2);
  ctx.stroke();
  if (back) {
    // Stinger and a fuzzy little bum.
    ctx.fillStyle = C.umber;
    ctx.beginPath();
    ctx.moveTo(-7, 44);
    ctx.lineTo(0, 60);
    ctx.lineTo(7, 44);
    ctx.fill();
  }
  ctx.restore();

  // Thorax.
  ctx.fillStyle = C.umber;
  ctx.beginPath();
  ctx.ellipse(hipX * 0.3, -128, 26, 20, 0, 0, Math.PI * 2);
  ctx.fill();

  // Arms with pollen-ball hands.
  const arm = (side: -1 | 1, angle: number) => {
    const sx = hipX * 0.3 + side * 22;
    const sy = -134;
    const len = 46;
    const a = angle; // 0 down, PI up
    const ex = sx + side * Math.sin(a) * len;
    const ey = sy + Math.cos(a) * len;
    const mx = sx + side * Math.sin(a) * len * 0.5 + side * 8;
    const my = sy + Math.cos(a) * len * 0.5 + 4;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(mx, my, ex, ey);
    ctx.stroke();
    ctx.fillStyle = C.peach;
    ctx.beginPath();
    ctx.arc(ex, ey, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = line * 0.7;
    ctx.stroke();
    ctx.lineWidth = line;
  };
  // Low arms go behind the head; raised arms are drawn after it, in front.
  const RAISED = 1.8;
  if (pose.armL < RAISED) arm(-1, pose.armL);
  if (pose.armR < RAISED) arm(1, pose.armR);

  // Head.
  const hx = hipX * 0.2;
  const hy = -172;
  // Antennae.
  for (const side of [-1, 1] as const) {
    const sway = Math.sin(time * 6 + side) * 4;
    ctx.beginPath();
    ctx.moveTo(hx + side * 10, hy - 22);
    ctx.quadraticCurveTo(hx + side * 18, hy - 50, hx + side * 26 + sway, hy - 58);
    ctx.stroke();
    ctx.fillStyle = C.umber;
    ctx.beginPath();
    ctx.arc(hx + side * 26 + sway, hy - 58, 6.5, 0, Math.PI * 2);
    ctx.fill();
  }
  const hg = ctx.createRadialGradient(hx - 8, hy - 10, 4, hx, hy, 32);
  hg.addColorStop(0, '#FFE8A8');
  hg.addColorStop(1, C.honey);
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.arc(hx, hy, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (!back) {
    // Face: big eyes, peach cheeks, little smile.
    const blink = Math.sin(time * 1.3) > 0.985 ? 0.15 : 1;
    for (const side of [-1, 1] as const) {
      ctx.fillStyle = C.umber;
      ctx.beginPath();
      ctx.ellipse(hx + side * 10, hy - 3, 5.5, 8 * blink, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(hx + side * 10 + 1.8, hy - 6, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(217,130,43,0.45)';
      ctx.beginPath();
      ctx.ellipse(hx + side * 18, hy + 8, 6, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.lineWidth = line * 0.7;
    ctx.beginPath();
    ctx.arc(hx, hy + 6, 7, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
    ctx.lineWidth = line;
  } else {
    wings();
  }
  if (pose.armL >= RAISED) arm(-1, pose.armL);
  if (pose.armR >= RAISED) arm(1, pose.armR);

  ctx.restore();
}

/** A tiny swarm bee seen from the side, for flying around. */
export function drawMiniBee(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  time: number,
  facing = 1,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  ctx.lineWidth = Math.max(1.5, r * 0.14);
  ctx.strokeStyle = C.umber;
  // Wings.
  const flap = Math.sin(time * 50) * 0.5;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.2, -r * 0.9, r * 0.55, r * 0.35 * (1 + flap * 0.4), -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Body.
  ctx.fillStyle = C.honey;
  ctx.beginPath();
  ctx.ellipse(0, 0, r, r * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = C.umber;
  ctx.fillRect(-r * 0.35, -r, r * 0.22, r * 2);
  ctx.fillRect(r * 0.05, -r, r * 0.22, r * 2);
  ctx.restore();
  ctx.stroke();
  // Eye and stinger.
  ctx.fillStyle = C.umber;
  ctx.beginPath();
  ctx.arc(r * 0.6, -r * 0.15, r * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-r, -r * 0.12);
  ctx.lineTo(-r * 1.35, 0);
  ctx.lineTo(-r, r * 0.12);
  ctx.fill();
  ctx.restore();
}
