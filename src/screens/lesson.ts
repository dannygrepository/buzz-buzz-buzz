import { backButton, go, h, register } from '../router';
import { LESSONS, MOVES } from '../data/moves';
import { cameraOn, createTracker, startCamera } from '../pose/camera';
import { createMoveSensor } from '../pose/moves';
import { demoPose, drawBee } from '../draw/bee';
import { drawBeeOverlay, drawCamera } from '../draw/overlay';
import { fitCanvas, loop } from '../draw/canvas';
import { theField } from '../draw/field';
import { load, save, lessonDone } from '../state';
import { sfx } from '../audio/sfx';
import { withCamera } from './camera';

/** How long you hold a move before it counts in a lesson. */
const HOLD = 0.3;

register('lesson', (el, params) => {
  const lesson = LESSONS.find((l) => l.id === params.lesson) ?? LESSONS[0];
  let step = (params.step as number) ?? 0;
  const noCam = !!params.noCam || !cameraOn();

  const head = h('div.lesson-head', {}, h('h2', {}, `Lesson ${lesson.id} · ${lesson.title}`));
  const stepName = h('div.step-name');
  const ticks = h('div.ticks');
  head.append(stepName, ticks);
  const canvas = h('canvas');
  const status = h('p.status');
  const prev = h('button', { ariaLabel: 'Previous move' }, '« Prev');
  const next = h('button', { ariaLabel: 'Next move' }, 'Next »');
  const pager = h('div.pager', {}, prev, next);
  el.append(backButton(), head, h('div.stage-wrap', {}, canvas), status, pager);

  const seen = () => new Set(load().lessonMoves[lesson.id] ?? []);
  let heldSince = 0;
  let celebrate = 0;

  const paint = () => {
    const move = MOVES[lesson.moves[step]];
    stepName.textContent = `${step + 1}. ${move.name}`;
    ticks.replaceChildren(
      ...lesson.moves.map((m, i) =>
        h(
          `span.tick${seen().has(m) ? '.done' : ''}${i === step ? '.here' : ''}` as 'span',
          { ariaLabel: `${MOVES[m].name}${seen().has(m) ? ', done' : ''}` },
          seen().has(m) ? '✓' : String(i + 1),
        ),
      ),
    );
    prev.disabled = step === 0;
    next.textContent = step === 2 ? (lessonDone(lesson.id) ? 'Play »' : 'Done »') : 'Next »';
    status.classList.remove('good');
    if (lessonDone(lesson.id) && step === 2 && seen().has(move.id)) {
      status.classList.add('good');
      status.textContent = `Lesson done! Level ${lesson.id} is open. Bee-utiful!`;
    } else if (seen().has(move.id)) {
      status.classList.add('good');
      status.textContent = `✓ Got it! ${move.how}`;
    } else if (noCam) {
      status.replaceChildren(
        `${move.how} My camera is off, so I can’t tick this one. `,
        h('button.btn.small', { onclick: () => withCamera('lesson', { lesson: lesson.id, step }, () => go('lesson', { lesson: lesson.id, step, noCam: true })) }, 'Turn camera on'),
      );
    } else {
      status.textContent = `Your turn! ${move.how}`;
    }
  };
  paint();

  prev.onclick = () => {
    sfx.click();
    step = Math.max(0, step - 1);
    heldSince = 0;
    paint();
  };
  next.onclick = () => {
    sfx.click();
    if (step < 2) {
      step++;
      heldSince = 0;
      paint();
    } else if (lessonDone(lesson.id)) {
      withCamera('game', { level: lesson.id });
    } else {
      go('lessons');
    }
  };

  const { ctx, size, stop: stopFit } = fitCanvas(canvas);
  const sensor = createMoveSensor();
  let video: HTMLVideoElement | null = null;
  let tracker: ReturnType<typeof createTracker> | null = null;
  if (!noCam) {
    startCamera()
      .then((v) => {
        video = v;
        tracker = createTracker();
      })
      .catch(() => go('lesson', { lesson: lesson.id, step, noCam: true }));
  }

  const stopLoop = loop((t, dt) => {
    const { w, h: hh } = size;
    ctx.clearRect(0, 0, w, hh);
    const moveId = lesson.moves[step];

    // The teacher bee.
    const beeH = Math.min(hh * (noCam ? 0.8 : 0.6), w * (noCam ? 0.95 : 0.72));
    const pop = celebrate > 0 ? 1 + Math.sin(celebrate * Math.PI) * 0.08 : 1;
    const pose = demoPose(moveId, (t / 1.6) % 1);
    pose.squash *= pop;
    drawBee(ctx, noCam ? w / 2 : w * 0.34, noCam ? hh - 10 : hh * 0.64, beeH, pose, t);
    celebrate = Math.max(0, celebrate - dt * 2);

    if (noCam || !video) return;
    // Your camera bubble, bottom right.
    const bw = Math.min(w * 0.46, 220);
    const bh = Math.min(bw * 1.3, hh * 0.6);
    const r = { x: w - bw - 4, y: hh - bh - 4, w: bw, h: bh };
    drawCamera(ctx, video, r, 18);
    const tracked = tracker?.update(video) ?? null;
    const active = sensor(tracked?.body ?? null);
    if (tracked) drawBeeOverlay(ctx, video, r, tracked.norm, t, active.turnWiggle);
    ctx.font = '700 13px "Atkinson Hyperlegible"';
    ctx.fillStyle = '#5A3E1B';
    ctx.textAlign = 'center';
    ctx.fillText(tracked ? 'You' : 'Looking for you…', r.x + r.w / 2, r.y - 8);

    // Tick a move once it is held for a moment.
    if (active[moveId] && !seen().has(moveId)) {
      heldSince ||= t;
      // Progress ring around the bubble.
      const k = Math.min(1, (t - heldSince) / HOLD);
      ctx.strokeStyle = '#D9822B';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(r.x + r.w / 2, r.y + r.h / 2, Math.min(r.w, r.h) * 0.3, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2);
      ctx.stroke();
      if (t - heldSince >= HOLD) {
        save((p) => {
          const list = new Set(p.lessonMoves[lesson.id] ?? []);
          list.add(moveId);
          p.lessonMoves[lesson.id] = [...list];
        });
        sfx.tick();
        theField?.bloom(1);
        celebrate = 1;
        heldSince = 0;
        paint();
        if (lessonDone(lesson.id)) setTimeout(() => sfx.perfect(), 250);
      }
    } else {
      heldSince = 0;
    }
  });

  return () => {
    stopLoop();
    stopFit();
  };
});
