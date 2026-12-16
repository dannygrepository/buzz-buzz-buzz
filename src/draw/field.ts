import { C, drawMiniBee } from './bee';

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const PETAL_SETS = [
  ['#F5C79A', '#FFB8A0'], // peach -> pink
  ['#F6CD6B', '#FFE49A'], // honey
  ['#FFF3C4', '#FFFFFF'], // butter
  ['#F5C79A', '#F6CD6B'], // peach -> honey
];

/** A soft pastel blob flower. (x, y) is the base of the stem. open is 0..1. */
export function drawFlower(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  open: number,
  variant: number,
  time: number,
  sway = 0,
) {
  const stemH = size * (0.55 + 0.45 * Math.min(1, open * 1.4));
  const tipX = x + sway * size * 0.15;
  const tipY = y - stemH;
  ctx.save();
  ctx.lineCap = 'round';
  // Stem and leaf.
  ctx.strokeStyle = '#8FB873';
  ctx.lineWidth = Math.max(2, size * 0.06);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x - sway * size * 0.05, y - stemH * 0.5, tipX, tipY);
  ctx.stroke();
  ctx.fillStyle = C.sage;
  ctx.beginPath();
  ctx.ellipse(x + size * 0.12, y - stemH * 0.35, size * 0.16, size * 0.06, -0.6, 0, Math.PI * 2);
  ctx.fill();

  // Head.
  const r = size * 0.32 * (0.35 + 0.65 * open);
  const [a, b] = PETAL_SETS[variant % PETAL_SETS.length];
  const petals = 5 + (variant % 2);
  ctx.translate(tipX, tipY);
  ctx.rotate(Math.sin(time * 1.5 + variant) * 0.08 + sway * 0.2);
  for (let i = 0; i < petals; i++) {
    const ang = (i / petals) * Math.PI * 2 + variant;
    const spread = r * (0.35 + 0.65 * open);
    const px = Math.cos(ang) * spread * 0.7;
    const py = Math.sin(ang) * spread * 0.7;
    const g = ctx.createRadialGradient(0, 0, r * 0.1, px, py, r * 0.9);
    g.addColorStop(0, b);
    g.addColorStop(1, a);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(px, py, r * 0.62, r * 0.44, ang, 0, Math.PI * 2);
    ctx.fill();
  }
  // Glowing centre (the inspo's little red-orange ball).
  if (open > 0.3) {
    ctx.globalAlpha = Math.min(1, (open - 0.3) * 2);
    const cg = ctx.createRadialGradient(-r * 0.08, -r * 0.08, 1, 0, 0, r * 0.3);
    cg.addColorStop(0, '#F3A65A');
    cg.addColorStop(1, C.ember);
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.26, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

interface Flower { x: number; depth: number; open: number; target: number; variant: number; pop: number }
interface Petal { x: number; y: number; vx: number; vy: number; rot: number; vr: number; size: number; color: string; life: number }
interface Flyer { x: number; y: number; tx: number; ty: number; phase: number; r: number; facing: number }

export interface Field {
  bloom(strength: number): void;
  setSwarm(count: number): void;
  setBeatPhase(fn: (() => number) | null): void;
  burst(x: number, y: number, n: number): void;
}

/** The one meadow behind everything; screens use it to bloom and swarm. */
export let theField: Field | null = null;

export function createField(canvas: HTMLCanvasElement): Field {
  const ctx = canvas.getContext('2d')!;
  let w = 0;
  let h = 0;
  const flowers: Flower[] = [];
  const petals: Petal[] = [];
  const flyers: Flyer[] = [];
  let swarmTarget = 3;
  let beatPhase: (() => number) | null = null;

  const resize = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    flowers.length = 0;
    const n = Math.round(w / 38);
    for (let i = 0; i < n; i++) {
      const depth = Math.random();
      flowers.push({
        x: Math.random() * w,
        depth,
        open: Math.random() * 0.4,
        target: Math.random() < 0.55 ? 1 : 0.25,
        variant: Math.floor(Math.random() * 8),
        pop: 0,
      });
    }
    flowers.sort((a, b) => a.depth - b.depth);
  };
  resize();
  window.addEventListener('resize', resize);

  const groundY = (x: number, depth: number) =>
    h * (0.62 + depth * 0.34) + Math.sin(x / (160 + depth * 90) + depth * 9) * 14 * (1 - depth * 0.5);

  const field: Field = {
    bloom(strength) {
      const closed = flowers.filter((f) => f.target < 1);
      const count = Math.max(1, Math.round(strength * 3));
      for (let i = 0; i < count && closed.length; i++) {
        const f = closed.splice(Math.floor(Math.random() * closed.length), 1)[0];
        f.target = 1;
        f.pop = 1;
        field.burst(f.x, groundY(f.x, f.depth) - 40, reducedMotion() ? 3 : 10);
      }
      // Keep the meadow alive: let a few old blooms close again.
      const open = flowers.filter((f) => f.target === 1);
      if (open.length > flowers.length * 0.8) open[Math.floor(Math.random() * open.length)].target = 0.25;
    },
    setSwarm(count) {
      swarmTarget = count;
    },
    setBeatPhase(fn) {
      beatPhase = fn;
    },
    burst(x, y, n) {
      for (let i = 0; i < n; i++) {
        const set = PETAL_SETS[Math.floor(Math.random() * PETAL_SETS.length)];
        petals.push({
          x, y,
          vx: (Math.random() - 0.5) * 220,
          vy: -80 - Math.random() * 180,
          rot: Math.random() * 6,
          vr: (Math.random() - 0.5) * 8,
          size: 4 + Math.random() * 6,
          color: Math.random() < 0.15 ? C.ember : set[0],
          life: 1,
        });
      }
    },
  };

  let last = performance.now();
  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = now / 1000;
    const calm = reducedMotion();
    const beat = beatPhase ? beatPhase() : (t * 100) / 60;
    const bounce = calm ? 0 : Math.pow(1 - (beat % 1), 3);

    // Sky: hazy butter fading into peach near the horizon, with a soft sun.
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#FFF7D8');
    sky.addColorStop(0.45, C.haze);
    sky.addColorStop(0.75, '#FBE3B8');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    const sun = ctx.createRadialGradient(w * 0.78, h * 0.18, 10, w * 0.78, h * 0.18, Math.max(w, h) * 0.45);
    sun.addColorStop(0, 'rgba(255,255,255,0.9)');
    sun.addColorStop(0.15, 'rgba(255,236,170,0.6)');
    sun.addColorStop(1, 'rgba(255,243,196,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, w, h);

    // Rolling hills, back to front.
    const hills = ['#DCE7B4', '#CADFA6', C.sage];
    hills.forEach((col, i) => {
      const d = i / 2;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w + 20; x += 20) ctx.lineTo(x, groundY(x, d * 0.6) - 40 + i * 30);
      ctx.lineTo(w, h);
      ctx.fill();
    });
    // Warm haze over the hills.
    const haze = ctx.createLinearGradient(0, h * 0.5, 0, h);
    haze.addColorStop(0, 'rgba(255,243,196,0.45)');
    haze.addColorStop(1, 'rgba(245,199,154,0.15)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, h * 0.5, w, h * 0.5);

    // Flowers.
    for (const f of flowers) {
      f.open += (f.target - f.open) * Math.min(1, dt * (f.target > f.open ? 4 : 0.6));
      f.pop = Math.max(0, f.pop - dt * 2.5);
      const size = 44 + f.depth * 90;
      const sway = Math.sin(t * 1.2 + f.x * 0.01) * 0.6 + bounce * 0.3;
      drawFlower(ctx, f.x, groundY(f.x, f.depth), size * (1 + f.pop * 0.25), f.open, f.variant, t, sway);
    }

    // Swarm of mini bees drifting about.
    while (flyers.length < swarmTarget) {
      const fromLeft = Math.random() < 0.5;
      flyers.push({
        x: fromLeft ? -30 : w + 30,
        y: h * (0.2 + Math.random() * 0.5),
        tx: Math.random() * w,
        ty: h * (0.15 + Math.random() * 0.55),
        phase: Math.random() * 10,
        r: 7 + Math.random() * 6,
        facing: fromLeft ? 1 : -1,
      });
    }
    if (flyers.length > swarmTarget) flyers.length = swarmTarget;
    for (const b of flyers) {
      if (Math.hypot(b.tx - b.x, b.ty - b.y) < 30) {
        b.tx = Math.random() * w;
        b.ty = h * (0.15 + Math.random() * 0.55);
      }
      const dx = b.tx - b.x;
      b.x += Math.sign(dx) * Math.min(Math.abs(dx), dt * 90);
      b.y += (b.ty - b.y) * dt * 0.8 + Math.sin(t * 3 + b.phase) * 0.6;
      if (Math.abs(dx) > 2) b.facing = Math.sign(dx);
      drawMiniBee(ctx, b.x, b.y - bounce * 4, b.r, t + b.phase, b.facing);
    }

    // Drifting petals.
    if (!calm && Math.random() < dt * 3) {
      petals.push({
        x: -10, y: Math.random() * h * 0.7, vx: 40 + Math.random() * 40, vy: 10,
        rot: 0, vr: 2, size: 4 + Math.random() * 4, color: C.peach, life: 3,
      });
    }
    for (let i = petals.length - 1; i >= 0; i--) {
      const p = petals[i];
      p.vy += 120 * dt * (p.life > 1 ? 0.1 : 1);
      p.vx *= 1 - dt * 0.8;
      p.x += (p.vx + Math.sin(t * 2 + i) * 20) * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      p.life -= dt * 0.45;
      if (p.life <= 0 || p.y > h + 20) {
        petals.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.min(1, p.life);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  theField = field;
  return field;
}
