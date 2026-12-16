import { describe, expect, it } from 'vitest';
import { buildBeatmap } from './beatmap';
import { CAMERA_LAG, judgeFrame, newScore, stars, multiplier, type Score } from './judge';
import { noMoves } from '../pose/moves';
import { LEVELS } from '../data/moves';
import { BEAT, TOTAL_BEATS } from '../audio/music';

describe('beatmap', () => {
  it('uses only the level’s moves, in time order, inside the song', () => {
    for (const level of LEVELS) {
      const cues = buildBeatmap(level.id);
      expect(cues.length).toBeGreaterThan(25);
      for (const c of cues) expect(level.moves).toContain(c.move);
      for (let i = 1; i < cues.length; i++) expect(cues[i].time).toBeGreaterThan(cues[i - 1].time);
      expect(cues[cues.length - 1].time).toBeLessThan(TOTAL_BEATS * BEAT);
    }
  });

  it('is the same every time', () => {
    expect(buildBeatmap(2)).toEqual(buildBeatmap(2));
  });

  it('never repeats a move three times in a row', () => {
    const cues = buildBeatmap(1);
    for (let i = 2; i < cues.length; i++) {
      expect(cues[i].move === cues[i - 1].move && cues[i].move === cues[i - 2].move).toBe(false);
    }
  });

  it('gives a rest bar after every turn-around', () => {
    const cues = buildBeatmap(3);
    cues.forEach((c, i) => {
      if (c.move === 'turnWiggle' && cues[i + 1]) expect(cues[i + 1].time - c.time).toBeGreaterThanOrEqual(8 * BEAT - 1e-9);
    });
  });
});

describe('judge', () => {
  const setup = () => {
    const cues = [{ move: 'armsUp' as const, time: 10 }];
    const lastOff = {};
    const score: Score = newScore();
    return { cues, lastOff, score };
  };
  const doing = (move: 'armsUp' | null) => ({ ...noMoves(), ...(move ? { [move]: true } : {}) });

  it('perfect when the move lands on the beat', () => {
    const { cues, lastOff, score } = setup();
    judgeFrame(cues, 9.5, doing(null), lastOff, score);
    const r = judgeFrame(cues, 10 + CAMERA_LAG, doing('armsUp'), lastOff, score);
    expect(r[0].hit).toBe('perfect');
    expect(score.score).toBe(100);
  });

  it('good when a bit early or late', () => {
    const { cues, lastOff, score } = setup();
    judgeFrame(cues, 9.5, doing(null), lastOff, score);
    expect(judgeFrame(cues, 10.2 + CAMERA_LAG, doing('armsUp'), lastOff, score)[0].hit).toBe('good');
  });

  it('miss when the window passes', () => {
    const { cues, lastOff, score } = setup();
    expect(judgeFrame(cues, 10.4 + CAMERA_LAG, doing(null), lastOff, score)[0].hit).toBe('miss');
    expect(score.combo).toBe(0);
  });

  it('holding a move from long before does not count', () => {
    const { cues, lastOff, score } = setup();
    judgeFrame(cues, 5, doing(null), lastOff, score);
    for (let t = 5.1; t < 10; t += 0.1) judgeFrame(cues, t, doing('armsUp'), lastOff, score);
    const r = judgeFrame(cues, 10 + CAMERA_LAG, doing('armsUp'), lastOff, score);
    expect(r).toEqual([]);
  });

  it('streaks grow the hive and the multiplier', () => {
    const score = newScore();
    const lastOff = {};
    const cues = Array.from({ length: 8 }, (_, i) => ({ move: 'armsUp' as const, time: 10 + i * 2.4 }));
    let joins = 0;
    for (const c of cues) {
      judgeFrame(cues, c.time - 0.5, doing(null), lastOff, score);
      joins += judgeFrame(cues, c.time + CAMERA_LAG, doing('armsUp'), lastOff, score).filter((r) => r.joined).length;
    }
    expect(score.combo).toBe(8);
    expect(joins).toBe(2);
    expect(score.hive).toBe(3);
    expect(multiplier(8)).toBe(2);
  });

  it('stars: always at least one', () => {
    expect(stars({ ...newScore(), miss: 10 })).toBe(1);
    expect(stars({ ...newScore(), good: 10 })).toBe(2);
    expect(stars({ ...newScore(), perfect: 9, miss: 1 })).toBe(3);
  });
});
