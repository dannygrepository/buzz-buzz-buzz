import { go, h, register, backButton } from '../router';
import { LESSONS, LEVELS, MOVES } from '../data/moves';
import { lessonDone, levelUnlocked, load } from '../state';
import { demoPose, drawBee } from '../draw/bee';
import { sfx } from '../audio/sfx';
import { stopCamera } from '../pose/camera';
import { withCamera } from './camera';

/** A little canvas with the bee dancing a move on loop. */
export function beeCanvas(width: number, height: number, moveAt: () => Parameters<typeof demoPose>[0], loop = 1.2) {
  const canvas = h('canvas', { width: width * 2, height: height * 2 });
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  const ctx = canvas.getContext('2d')!;
  let raf = 0;
  const frame = (now: number) => {
    const t = now / 1000;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const size = height * 0.78;
    drawBee(ctx, width / 2, height - 8, size, demoPose(moveAt(), (t / loop) % 1), t);
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return { canvas, stop: () => cancelAnimationFrame(raf) };
}

register('title', (el) => {
  stopCamera();
  const moves = ['armsUp', 'hipsLeft', 'armsRight', 'turnWiggle', 'jump'] as const;
  const bee = beeCanvas(170, 190, () => moves[Math.floor(performance.now() / 2400) % moves.length], 1.2);
  el.append(
    h('h1.buzz-title', {}, h('span', {}, 'BUZZ'), h('span', {}, 'BUZZ'), h('span', {}, 'BUZZ')),
    bee.canvas,
    h('p.subtle', {}, 'Hi, little forager! Learn the dance that leads your hive to the flowers.'),
    h(
      'div.menu',
      {},
      h('button.btn', { onclick: () => { sfx.click(); go('lessons'); } }, 'Lessons'),
      h('button.btn.primary', { onclick: () => { sfx.click(); go('levels'); } }, 'Play'),
    ),
  );
  return bee.stop;
});

register('lessons', (el) => {
  el.append(
    backButton(),
    h('h2', {}, 'Lessons'),
    h('p.subtle', {}, 'Copy the bee. When I see you do a move, it gets a tick.'),
    h(
      'div.cards',
      {},
      ...LESSONS.map((lesson) => {
        const seen = load().lessonMoves[lesson.id]?.length ?? 0;
        return h(
          'button.card',
          { onclick: () => { sfx.click(); withCamera('lesson', { lesson: lesson.id }, () => go('lesson', { lesson: lesson.id, noCam: true })); } },
          h('span.num', {}, String(lesson.id)),
          h(
            'span.body',
            {},
            h('h3', {}, lesson.title),
            h('span.meta', {}, lesson.moves.map((m) => MOVES[m].name).join(' · ')),
          ),
          h('span.badge', { ariaLabel: lessonDone(lesson.id) ? 'finished' : `${seen} of 3 moves` }, lessonDone(lesson.id) ? '✓' : `${seen}/3`),
        );
      }),
    ),
  );
});

export const starText = (n: number) => '🍯'.repeat(n) + '·'.repeat(3 - n);

register('levels', (el) => {
  el.append(
    backButton(),
    h('h2', {}, 'Play'),
    h('p.subtle', {}, 'Finish a lesson to open its level.'),
    h(
      'div.cards',
      {},
      ...LEVELS.map((level) => {
        const open = levelUnlocked(level.id);
        const stars = load().bestStars[level.id] ?? 0;
        return h(
          'button.card',
          { disabled: !open, onclick: () => { sfx.click(); withCamera('game', { level: level.id }); } },
          h('span.num', {}, String(level.id)),
          h(
            'span.body',
            {},
            h('h3', {}, `Level ${level.id}`),
            h('span.meta', {}, open ? level.title : `Finish Lesson ${level.id} (${LESSONS[level.id - 1].title}) to open`),
          ),
          h('span.badge', { ariaLabel: open ? `${stars} stars` : 'locked' }, open ? (stars ? starText(stars) : '▶') : '🔒'),
        );
      }),
    ),
  );
});
