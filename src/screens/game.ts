import { backButton, go, h, register } from '../router';
import { LEVELS, MOVES, type MoveId } from '../data/moves';
import { createTracker, startCamera } from '../pose/camera';
import { createMoveSensor, type Active } from '../pose/moves';
import { C, drawMiniBee } from '../draw/bee';
import { drawBeeOverlay, drawCamera, type Rect } from '../draw/overlay';
import { drawFlower, reducedMotion, theField } from '../draw/field';
import { fitCanvas, loop } from '../draw/canvas';
import { INTRO_BEATS, playSong, type Song } from '../audio/music';
import { sfx } from '../audio/sfx';
import { buildBeatmap, type Cue } from '../game/beatmap';
import { judgeFrame, multiplier, newScore, stars, type Hit, type Score } from '../game/judge';
import { levelUnlocked, load, save } from '../state';
import { withCamera } from './camera';
import { FAKE_AUTO } from '../pose/fakeBody';

/** Seconds a cue takes to float up the lane. */
const APPROACH = 3.6;

const CALLOUT: Record<Hit, string> = {
  perfect: 'Bee-utiful!',
  good: 'Good buzz',
  miss: 'Bzz, try again',
};

interface Bloom { x: number; open: number; size: number; variant: number; born: number }
interface Particle { x: number; y: number; vx: number; vy: number; life: number; color: string; size: number }
interface Buddy { slot: number; x: number; y: number; arrived: number; phase: number }

register('game', (el, params) => {
  const level = LEVELS.find((l) => l.id === params.level) ?? LEVELS[0];
  const hudLevel = h('span', {}, `Level ${level.id}`);
  const hudCombo = h('span', { ariaLabel: 'combo' }, '0x');
  const hudScore = h('span.score', { ariaLabel: 'score' }, '0');
  const canvas = h('canvas', { ariaLabel: 'Dance stage' });
  el.append(
    backButton('Stop'),
    h('div.hud', {}, hudLevel, hudCombo, hudScore),
    h('div.stage-wrap', {}, canvas),
  );

  const { ctx, size, stop: stopFit } = fitCanvas(canvas);
  const cues: Cue[] = buildBeatmap(level.id);
  const score: Score = newScore();
  const lastOff: Partial<Record<MoveId, number>> = {};
  const sensor = createMoveSensor();
  const blooms: Bloom[] = [];
  const particles: Particle[] = [];
  const buddies: Buddy[] = [];
  let callout: { text: string; hit: Hit; t: number } | null = null;
  let video: HTMLVideoElement | null = null;
  let tracker: ReturnType<typeof createTracker> | null = null;
  let song: Song | null = null;
  let finished = false;
  let flash = 0;
  const calm = reducedMotion();

  startCamera()
    .then((v) => {
      video = v;
      tracker = createTracker();
      return tracker.ready;
    })
    .then(() => {
      song = playSong(level.id);
      theField?.setBeatPhase(() => song?.beat() ?? 0);
    })
    .catch(() => go('noCamera', { next: 'game', params: { level: level.id } }));

  const burst = (x: number, y: number, n: number, colors: string[]) => {
    for (let i = 0; i < (calm ? Math.ceil(n / 3) : n); i++) {
      particles.push({
        x, y,
        vx: (Math.random() - 0.5) * 260,
        vy: -60 - Math.random() * 220,
        life: 1,
        color: colors[Math.floor(Math.random() * colors.length)],
        size: 3 + Math.random() * 5,
      });
    }
  };

  const finish = () => {
    if (finished) return;
    finished = true;
    song?.stop();
    const s = stars(score);
    save((p) => {
      p.bestStars[level.id] = Math.max(p.bestStars[level.id] ?? 0, s);
      p.bestScore[level.id] = Math.max(p.bestScore[level.id] ?? 0, score.score);
    });
    setTimeout(() => go('results', { level: level.id, score: { ...score }, stars: s }), 900);
  };

  const stopLoop = loop((t, dt) => {
    const { w, h: hh } = size;
    ctx.clearRect(0, 0, w, hh);
    const songT = song ? song.now() : -10;
    const beat = song ? song.beat() : t * (100 / 60);
    const onBeat = calm ? 0 : Math.pow(1 - (((beat % 1) + 1) % 1), 3);

    // Layout: camera on the left, cue lane on the right, flowers along the bottom.
    const laneW = Math.max(78, Math.min(110, w * 0.25));
    const cam: Rect = { x: 4, y: 4, w: w - laneW - 14, h: hh - 8 };
    const lane: Rect = { x: w - laneW - 2, y: 4, w: laneW - 2, h: hh - 8 };
    const targetY = lane.y + 56;

    // --- Camera and you, the bee.
    drawCamera(ctx, video, cam);
    if (FAKE_AUTO) {
      // Dev only: the pretend dancer nails ~80% of cues, a bit late.
      const due = cues.find((c) => !c.result && Math.abs(songT - 0.15 - c.time) < 0.12);
      globalThis.__fakeMove = due && (due.time * 7) % 5 > 1 ? due.move : null;
    }
    const tracked = video && tracker ? tracker.update(video) : null;
    const active: Active = sensor(tracked?.body ?? null);
    if (video && tracked) drawBeeOverlay(ctx, video, cam, tracked.norm, t, active.turnWiggle);
    if (video && !tracked && song) {
      ctx.font = '700 16px "Atkinson Hyperlegible"';
      ctx.fillStyle = C.umber;
      ctx.textAlign = 'center';
      ctx.fillText('Step into the frame, little bee!', cam.x + cam.w / 2, cam.y + 40);
    }

    // --- Judge.
    if (song && !finished) {
      for (const r of judgeFrame(cues, songT, active, lastOff, score)) {
        callout = { text: CALLOUT[r.hit], hit: r.hit, t };
        if (r.hit === 'miss') {
          sfx.miss();
        } else {
          r.hit === 'perfect' ? sfx.perfect() : sfx.good();
          const bx = cam.x + 30 + Math.random() * (cam.w - 60);
          blooms.push({ x: bx, open: 0, size: r.hit === 'perfect' ? 70 : 52, variant: Math.floor(Math.random() * 8), born: t });
          if (blooms.length > 14) blooms.shift();
          burst(bx, cam.y + cam.h - 50, r.hit === 'perfect' ? 18 : 10, [C.peach, C.honey, '#FFFFFF', C.ember]);
          burst(lane.x + lane.w / 2, targetY, 10, [C.ember, C.honey]);
          theField?.bloom(r.hit === 'perfect' ? 1 : 0.5);
          if (r.hit === 'perfect') flash = 1;
        }
        if (r.joined) {
          sfx.join();
          buddies.push({ slot: buddies.length, x: Math.random() < 0.5 ? -30 : w + 30, y: Math.random() * hh * 0.6, arrived: 0, phase: Math.random() * 6 });
          theField?.setSwarm(3 + score.hive * 2);
        }
      }
      hudCombo.textContent = `${score.combo}x`;
      hudScore.textContent = String(score.score);
      if (songT > song.duration - 1.2 || (cues.every((c) => c.result) && songT > cues[cues.length - 1].time + 2.5)) finish();
    }

    // --- Flowers growing up from the bottom of the frame.
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, hh);
    ctx.clip();
    for (const b of blooms) {
      b.open += (1 - b.open) * Math.min(1, dt * 5);
      const sway = Math.sin(t * 2 + b.x) * 0.4 + onBeat * 0.4;
      drawFlower(ctx, b.x, cam.y + cam.h + 6, b.size * (1 + Math.max(0, 0.3 - (t - b.born))), b.open, b.variant, t, sway);
    }
    ctx.restore();

    // --- The hive swarming in to dance with you.
    const slots = (i: number) => {
      const side = i % 2 === 0 ? -1 : 1;
      const row = Math.floor(i / 2);
      const x = cam.x + cam.w / 2 + side * (cam.w * 0.36 + (row % 2) * 10) - side * (row > 3 ? 30 : 0);
      const y = cam.y + 70 + (row % 4) * (cam.h * 0.18);
      return { x, y };
    };
    buddies.forEach((b, i) => {
      const s = slots(i);
      b.x += (s.x - b.x) * Math.min(1, dt * 2.5);
      b.y += (s.y - b.y) * Math.min(1, dt * 2.5);
      b.arrived = Math.min(1, b.arrived + dt);
      const hop = onBeat * 10;
      const wiggle = Math.sin(t * 6 + b.phase) * 4;
      const facing = s.x < cam.x + cam.w / 2 ? 1 : -1;
      drawMiniBee(ctx, b.x + wiggle, b.y - hop, 13, t + b.phase, facing);
    });

    // --- Cue lane.
    ctx.save();
    ctx.fillStyle = 'rgba(246, 205, 107, 0.55)';
    ctx.strokeStyle = C.umber;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(lane.x, lane.y, lane.w, lane.h, 20);
    ctx.fill();
    ctx.stroke();
    // Target ring that pulses on the beat.
    const ringR = lane.w * 0.36;
    ctx.lineWidth = 4 + onBeat * 3;
    ctx.strokeStyle = flash > 0 ? C.ember : C.umber;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(lane.x + lane.w / 2, targetY, ringR * (1 + onBeat * 0.08), 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    flash = Math.max(0, flash - dt * 3);

    ctx.beginPath();
    ctx.roundRect(lane.x, lane.y, lane.w, lane.h, 20);
    ctx.clip();
    for (const cue of cues) {
      const until = cue.time - songT;
      if (until > APPROACH || until < -0.8) continue;
      const k = until / APPROACH; // 1 at the bottom, 0 at the ring
      const y = targetY + k * (lane.h - 56 - 40);
      const cx = lane.x + lane.w / 2;
      let scale = 1;
      let alpha = 1;
      if (cue.result) {
        const age = -until;
        alpha = Math.max(0, 1 - age * 2.2);
        scale = cue.result === 'miss' ? 1 - age * 0.4 : 1 + age * 1.2;
      }
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(cx, cue.result === 'miss' ? y + (-until) * 60 : y);
      ctx.scale(scale, scale);
      const r = ringR * 0.92;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i + Math.PI / 6;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fillStyle = cue.result === 'miss' ? '#E9DDBD' : cue.result ? C.ember : C.haze;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = C.umber;
      ctx.stroke();
      ctx.fillStyle = C.umber;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `${Math.round(r * 0.95)}px Sniglet`;
      ctx.fillText(MOVES[cue.move].glyph, 0, -r * 0.12);
      ctx.font = `700 ${Math.max(11, Math.round(r * 0.34))}px "Atkinson Hyperlegible"`;
      ctx.fillText(MOVES[cue.move].short, 0, r * 0.55);
      ctx.restore();
    }
    ctx.restore();

    // --- Particles.
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.vy += 420 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt * 1.1;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.size, p.size * 0.6, p.x, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // --- Callout.
    if (callout) {
      const age = t - callout.t;
      if (age > 0.9) callout = null;
      else {
        const pop = calm ? 1 : age < 0.15 ? 0.6 + (age / 0.15) * 0.55 : 1.15 - Math.min(0.15, (age - 0.15) * 0.5);
        ctx.save();
        ctx.globalAlpha = Math.min(1, (0.9 - age) * 4);
        ctx.translate(cam.x + cam.w / 2, cam.y + cam.h * 0.42 - age * 20);
        ctx.scale(pop, pop);
        ctx.rotate(callout.hit === 'miss' ? 0.04 : -0.06);
        ctx.font = `${Math.round(Math.min(callout.hit === 'perfect' ? 44 : 34, cam.w / (callout.text.length * 0.55)))}px Sniglet`;
        ctx.textAlign = 'center';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 9;
        ctx.strokeStyle = callout.hit === 'perfect' ? C.honey : C.haze;
        ctx.strokeText(callout.text, 0, 0);
        ctx.fillStyle = C.umber;
        ctx.fillText(callout.text, 0, 0);
        ctx.restore();
      }
    }

    // --- Count-in and loading.
    const label = !song
      ? video ? 'Getting my bee eyes ready…' : 'Waking up the camera…'
      : beat < INTRO_BEATS - 4 ? 'Get ready!' : beat < INTRO_BEATS ? (['3', '2', '1', 'Buzz!'][Math.floor(beat - (INTRO_BEATS - 4))] ?? '') : '';
    if (label) {
      ctx.save();
      ctx.font = `${label.length > 6 ? 30 : 84}px Sniglet`;
      ctx.textAlign = 'center';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 10;
      ctx.strokeStyle = C.haze;
      const bounce = 1 + onBeat * 0.12;
      ctx.translate(cam.x + cam.w / 2, cam.y + cam.h * 0.4);
      ctx.scale(bounce, bounce);
      ctx.strokeText(label, 0, 0);
      ctx.fillStyle = C.umber;
      ctx.fillText(label, 0, 0);
      ctx.restore();
    }
    // Multiplier badge (the sketch's "50x"), only while it grows the score.
    const mult = multiplier(score.combo);
    if (mult > 1) {
      ctx.save();
      ctx.font = '26px Sniglet';
      ctx.textAlign = 'left';
      ctx.lineWidth = 7;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = C.haze;
      ctx.strokeText(`×${mult} points`, cam.x + 14, cam.y + 36);
      ctx.fillStyle = C.umber;
      ctx.fillText(`×${mult} points`, cam.x + 14, cam.y + 36);
      ctx.restore();
    }
  });

  return () => {
    song?.stop();
    theField?.setBeatPhase(null);
    theField?.setSwarm(3);
    stopLoop();
    stopFit();
  };
});

register('results', (el, params) => {
  const score = params.score as Score;
  const s = params.stars as number;
  const levelId = params.level as number;
  const next = LEVELS.find((l) => l.id === levelId + 1);
  const best = load().bestScore[levelId] ?? 0;
  theField?.bloom(3);
  const nextBtn = next && levelUnlocked(next.id)
    ? h('button.btn', { onclick: () => { sfx.click(); go('game', { level: next.id }); } }, `Level ${next.id} »`)
    : next
      ? h('button.btn.small', { onclick: () => withCamera('lesson', { lesson: next.id }, () => go('lesson', { lesson: next.id, noCam: true })) }, `Learn Lesson ${next.id} to open Level ${next.id}`)
      : null;
  el.append(
    h('h2', {}, 'Your hive found the flowers!'),
    h(
      'div.big-stars',
      { ariaLabel: `${s} out of 3 honey stars` },
      ...[1, 2, 3].map((i) => h(`span${i > s ? '.off' : ''}` as 'span', {}, '🍯')),
    ),
    h(
      'div.stat-grid',
      {},
      h('div.stat', {}, h('b', {}, String(score.score)), score.score >= best ? 'Score (best!)' : `Score (best ${best})`),
      h('div.stat', {}, h('b', {}, `${score.bestCombo}x`), 'Best streak'),
      h('div.stat', {}, h('b', {}, `🐝 ${score.hive}`), 'Hive size'),
      h('div.stat', {}, h('b', {}, `${score.perfect}/${score.good}/${score.miss}`), 'Bee-utiful / Good / Miss'),
    ),
    h('p.subtle', {}, s === 3 ? 'A perfect waggle! Every bee knows the way.' : s === 2 ? 'Lovely dancing. Your hive is buzzing!' : 'Every bee starts somewhere. Try again?'),
    h('button.btn.primary', { onclick: () => { sfx.click(); go('game', { level: levelId }); } }, 'Play again'),
    ...(nextBtn ? [nextBtn] : []),
    h('button.btn.small', { onclick: () => go('title') }, 'Back to the hive'),
  );
});
