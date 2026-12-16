import { C } from './bee';
import { LM, type Pt } from '../pose/moves';

export interface Rect { x: number; y: number; w: number; h: number }

/** Maps mirrored, normalised video points into a cover-fitted rect. */
export function coverMap(video: HTMLVideoElement, r: Rect) {
  const vw = video.videoWidth || 640;
  const vh = video.videoHeight || 480;
  const s = Math.max(r.w / vw, r.h / vh);
  const dw = vw * s;
  const dh = vh * s;
  const ox = r.x + (r.w - dw) / 2;
  const oy = r.y + (r.h - dh) / 2;
  return {
    dw, dh, ox, oy,
    pt: (p: Pt) => ({ x: ox + p.x * dw, y: oy + p.y * dh, v: p.v }),
  };
}

export function roundRect(ctx: CanvasRenderingContext2D, r: Rect, rad: number) {
  ctx.beginPath();
  ctx.roundRect(r.x, r.y, r.w, r.h, rad);
}

function hexPath(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i + Math.PI / 6;
    const px = x + Math.cos(a) * s;
    const py = y + Math.sin(a) * s;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/** Mirrored camera feed inside a soft honeycomb frame. */
export function drawCamera(ctx: CanvasRenderingContext2D, video: HTMLVideoElement | null, r: Rect, rad = 26) {
  ctx.save();
  roundRect(ctx, r, rad);
  ctx.clip();
  if (video && video.readyState >= 2) {
    const m = coverMap(video, r);
    ctx.save();
    ctx.translate(m.ox + m.dw, m.oy);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, m.dw, m.dh);
    ctx.restore();
    // Warm summer wash so the room blends with the meadow.
    ctx.fillStyle = 'rgba(255, 236, 170, 0.18)';
    ctx.fillRect(r.x, r.y, r.w, r.h);
  } else {
    ctx.fillStyle = 'rgba(246, 205, 107, 0.35)';
    ctx.fillRect(r.x, r.y, r.w, r.h);
  }
  // Hazy vignette at the edges.
  const g = ctx.createRadialGradient(r.x + r.w / 2, r.y + r.h / 2, Math.min(r.w, r.h) * 0.35, r.x + r.w / 2, r.y + r.h / 2, Math.max(r.w, r.h) * 0.75);
  g.addColorStop(0, 'rgba(255,243,196,0)');
  g.addColorStop(1, 'rgba(255,243,196,0.75)');
  ctx.fillStyle = g;
  ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.restore();

  // Honeycomb border.
  ctx.save();
  ctx.lineWidth = 4;
  ctx.strokeStyle = C.umber;
  roundRect(ctx, r, rad);
  ctx.stroke();
  const step = 26;
  const per = (len: number) => Math.max(2, Math.round(len / step));
  const edge = (x0: number, y0: number, x1: number, y1: number) => {
    const n = per(Math.hypot(x1 - x0, y1 - y0));
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      const y = y0 + ((y1 - y0) * i) / n;
      hexPath(ctx, x, y, 8);
      ctx.fillStyle = i % 3 === 0 ? C.ember : C.honey;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  };
  edge(r.x + rad, r.y, r.x + r.w - rad, r.y);
  edge(r.x + rad, r.y + r.h, r.x + r.w - rad, r.y + r.h);
  edge(r.x, r.y + rad, r.x, r.y + r.h - rad);
  edge(r.x + r.w, r.y + rad, r.x + r.w, r.y + r.h - rad);
  ctx.restore();
}

/** Antennae, wings, stripes and pollen hands drawn onto the dancer. */
export function drawBeeOverlay(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  r: Rect,
  norm: Pt[],
  time: number,
  turned = false,
) {
  const m = coverMap(video, r);
  const p = (i: number) => m.pt(norm[i]);
  const ls = p(LM.leftShoulder);
  const rs = p(LM.rightShoulder);
  const lh = p(LM.leftHip);
  const rh = p(LM.rightHip);
  if (Math.min(ls.v, rs.v, lh.v, rh.v) < 0.4) return;
  const shoulderW = Math.hypot(rs.x - ls.x, rs.y - ls.y);
  const torso = Math.hypot((ls.x + rs.x) / 2 - (lh.x + rh.x) / 2, (ls.y + rs.y) / 2 - (lh.y + rh.y) / 2);
  const unit = Math.max(shoulderW, torso * 0.6);

  ctx.save();
  roundRect(ctx, r, 26);
  ctx.clip();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Wings at the shoulders, fluttering.
  const flap = Math.sin(time * 30) * 0.15;
  const shMid = { x: (ls.x + rs.x) / 2, y: (ls.y + rs.y) / 2 };
  for (const [side, s] of [[-1, ls], [1, rs]] as const) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(side * (0.25 + flap));
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = C.umber;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(side * unit * 0.55, -unit * 0.35, unit * 0.6, unit * 0.32, side * -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.85;
    ctx.stroke();
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.ellipse(side * unit * 0.4, unit * 0.05, unit * 0.36, unit * 0.2, side * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.85;
    ctx.stroke();
    ctx.restore();
  }

  // Stripes across the torso.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(ls.x, ls.y);
  ctx.lineTo(rs.x, rs.y);
  ctx.lineTo(rh.x, rh.y);
  ctx.lineTo(lh.x, lh.y);
  ctx.closePath();
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = C.honey;
  ctx.fill();
  ctx.clip();
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = C.umber;
  ctx.lineWidth = torso * 0.12;
  for (const f of [0.3, 0.6, 0.9]) {
    ctx.beginPath();
    ctx.moveTo(ls.x + (lh.x - ls.x) * f - unit, ls.y + (lh.y - ls.y) * f);
    ctx.lineTo(rs.x + (rh.x - rs.x) * f + unit, rs.y + (rh.y - rs.y) * f);
    ctx.stroke();
  }
  ctx.restore();

  if (turned) {
    // A stinger for the bum wiggle.
    const hx = (lh.x + rh.x) / 2;
    const hy = (lh.y + rh.y) / 2;
    ctx.fillStyle = C.umber;
    ctx.beginPath();
    ctx.moveTo(hx - unit * 0.1, hy);
    ctx.lineTo(hx, hy + unit * 0.35);
    ctx.lineTo(hx + unit * 0.1, hy);
    ctx.fill();
  }

  // Antennae from the top of the head.
  const nose = p(LM.nose);
  const le = p(LM.leftEar);
  const re = p(LM.rightEar);
  const head = le.v > 0.3 && re.v > 0.3 ? { x: (le.x + re.x) / 2, y: (le.y + re.y) / 2 } : nose;
  const up = { x: head.x - shMid.x, y: head.y - shMid.y };
  const len = Math.hypot(up.x, up.y) || 1;
  const ux = up.x / len;
  const uy = up.y / len;
  const headR = Math.max(Math.hypot(re.x - le.x, re.y - le.y) * 1.0, unit * 0.36);
  const top = { x: head.x + ux * headR * 1.1, y: head.y + uy * headR * 1.1 };
  ctx.strokeStyle = C.umber;
  ctx.fillStyle = C.umber;
  ctx.lineWidth = Math.max(3, unit * 0.04);
  for (const side of [-1, 1]) {
    const sway = Math.sin(time * 5 + side) * headR * 0.12;
    const bx = top.x + side * headR * 0.3;
    const tipX = bx + side * headR * 0.7 + ux * headR * 0.9 + sway;
    const tipY = top.y + uy * headR * 1.1;
    ctx.beginPath();
    ctx.moveTo(bx, top.y);
    ctx.quadraticCurveTo(bx + side * headR * 0.1 + ux * headR * 0.7, top.y + uy * headR * 0.9, tipX, tipY);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(tipX, tipY, Math.max(5, headR * 0.16), 0, Math.PI * 2);
    ctx.fill();
  }

  // Pollen-ball hands.
  for (const i of [LM.leftWrist, LM.rightWrist]) {
    const w = p(i);
    if (w.v < 0.5) continue;
    const g = ctx.createRadialGradient(w.x - 3, w.y - 3, 1, w.x, w.y, unit * 0.14);
    g.addColorStop(0, '#FFE49A');
    g.addColorStop(1, C.ember);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(w.x, w.y, unit * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  ctx.restore();
}
