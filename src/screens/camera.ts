import { backButton, go, h, register, type Params, type ScreenName } from '../router';
import { createTracker, startCamera, stopCamera } from '../pose/camera';
import { framing } from '../pose/moves';
import { drawBeeOverlay, drawCamera } from '../draw/overlay';
import { fitCanvas, loop } from '../draw/canvas';
import { load, save } from '../state';
import { sfx } from '../audio/sfx';

/**
 * Get the camera going, then continue to `next`. First time: the setup screen.
 * If the camera can't start: the no-camera screen (or `onFail` if given).
 */
export async function withCamera(next: ScreenName, params: Params, onFail?: () => void) {
  if (!load().cameraSetupDone) return go('cameraSetup', { next, params });
  try {
    await startCamera();
    go(next, params);
  } catch {
    if (onFail) onFail();
    else go('noCamera', { next, params });
  }
}

const HINTS: Record<ReturnType<typeof framing>, string> = {
  none: 'Hmm, I can’t see you yet. Stand in front of the camera!',
  head: 'Move down a bit so I can see your head and antennae.',
  feet: 'Step back so I can see your feet. Bees dance with their legs too!',
  sides: 'Almost! Stand in the middle so I can see both arms.',
  ok: 'I can see all of you! What a beautiful bee. 🐝',
};

register('cameraSetup', (el, params) => {
  const next = (params.next as ScreenName) ?? 'title';
  const nextParams = (params.params as Params) ?? {};
  const canvas = h('canvas');
  const status = h('p.status', {}, 'Waking up the camera…');
  const go_ = h('button.btn.primary', { disabled: true }, 'Let’s dance!');
  el.append(
    backButton(),
    h('h2', {}, 'Bee in the frame'),
    h('p.subtle', {}, 'Prop your phone up, then step back until your whole body fits in the honeycomb.'),
    h('div.stage-wrap', {}, canvas),
    status,
    go_,
  );

  const { ctx, size, stop: stopFit } = fitCanvas(canvas);
  let stopLoop = () => {};
  let okSince = 0;
  let cancelled = false;

  go_.onclick = () => {
    sfx.click();
    save((p) => (p.cameraSetupDone = true));
    go(next, nextParams);
  };

  startCamera()
    .then((video) => {
      if (cancelled) return;
      const tracker = createTracker();
      status.textContent = 'Loading my bee eyes…';
      let ready = false;
      tracker.ready
        .then(() => (ready = true))
        .catch(() => (status.textContent = 'I couldn’t load body tracking. Check your internet and try again.'));
      stopLoop = loop((t) => {
        const r = { x: 4, y: 4, w: size.w - 8, h: size.h - 8 };
        ctx.clearRect(0, 0, size.w, size.h);
        drawCamera(ctx, video, r);
        const tracked = tracker.update(video);
        if (tracked) drawBeeOverlay(ctx, video, r, tracked.norm, t);
        const f = framing(tracked?.norm ?? null);
        if (f === 'ok') {
          okSince ||= t;
          if (t - okSince > 0.8 && go_.disabled) {
            go_.disabled = false;
            sfx.tick();
          }
        } else {
          okSince = 0;
        }
        const msg = HINTS[f];
        if (ready && status.textContent !== msg) {
          status.textContent = msg;
          status.classList.toggle('good', f === 'ok');
        }
      });
    })
    .catch(() => {
      if (!cancelled) go('noCamera', { next, params: nextParams });
    });

  return () => {
    cancelled = true;
    stopLoop();
    stopFit();
  };
});

register('noCamera', (el, params) => {
  stopCamera();
  const next = (params.next as ScreenName) ?? 'title';
  const nextParams = (params.params as Params) ?? {};
  const bee = h('div', { className: 'title-bee', innerHTML: sadBee });
  el.append(
    bee,
    h('h2', {}, 'I need to see you dance!'),
    h(
      'p.subtle',
      {},
      'Your camera is off or blocked. Allow camera access for this page (look for the camera icon near the address bar), then try again. Your video never leaves your device.',
    ),
    h('button.btn.primary', { onclick: () => { sfx.click(); go('cameraSetup', { next, params: nextParams }); } }, 'Try again'),
    h('button.btn.small', { onclick: () => go('title') }, 'Back to the hive'),
  );
});

const sadBee = `<svg viewBox="0 0 140 120" width="140" height="120" aria-hidden="true">
<g stroke="#5A3E1B" stroke-width="4" stroke-linecap="round" fill="none">
<path d="M58 30 Q50 10 40 6"/><path d="M82 30 Q90 10 100 6"/></g>
<circle cx="40" cy="6" r="5" fill="#5A3E1B"/><circle cx="100" cy="6" r="5" fill="#5A3E1B"/>
<ellipse cx="70" cy="80" rx="34" ry="32" fill="#F6CD6B" stroke="#5A3E1B" stroke-width="4"/>
<path d="M38 72 H102 M40 92 H100" stroke="#5A3E1B" stroke-width="9"/>
<circle cx="70" cy="44" r="22" fill="#F6CD6B" stroke="#5A3E1B" stroke-width="4"/>
<ellipse cx="62" cy="42" rx="4" ry="6" fill="#5A3E1B"/><ellipse cx="78" cy="42" rx="4" ry="6" fill="#5A3E1B"/>
<path d="M63 56 Q70 50 77 56" stroke="#5A3E1B" stroke-width="3" fill="none" stroke-linecap="round"/>
<path d="M84 48 q3 6 0 9 q-3 -3 0 -9z" fill="#FFFFFF" stroke="#5A3E1B" stroke-width="1.5"/>
</svg>`;
