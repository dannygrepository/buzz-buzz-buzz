# Buzz Buzz Buzz: Build plan

The source of truth is [DESIGN.md](DESIGN.md). Each milestone ends with something you can demo.

## Screens

| # | Screen | From sketch | Notes |
|---|---|---|---|
| 1 | Title | Intro | "BUZZ BUZZ BUZZ", Lessons / Play buttons, sound toggle |
| 2 | Camera setup | — | One-time: fit your whole body in the hive frame; asks for camera permission |
| 2b | No camera | — | "I need to see you dance!" with a Try again button |
| 3 | Lessons list | — | Arms, Hips, Legs, each with a tick when finished |
| 4 | Lesson | Lesson | "Lesson 1 · 1. Arms left", animated bee demo, live camera bubble, « prev / next » |
| 5 | Level select | — | Levels 1–3, locked until their lesson is finished, best stars |
| 6 | Game | Game | Header (multiplier, level, score), mirrored camera with bee overlay, cue lane on the right, flowers along the bottom, hive swarming in |
| 7 | Results | — | Score, best streak, hive size, 1–3 honey-drop stars, Play again / Title |

## Milestones

1. **Shell and look.** Scaffold Vite + TS, add palette tokens and fonts, a screen router, and the Title, Lessons list and Level select screens over a drawn pastel field with gentle motion. *Demo: click through the menus.*
2. **Camera and bee overlay.** Camera setup, the no-camera screen, and MediaPipe Pose. Show the mirrored feed in a honeycomb frame with antennae, wings and stripes that follow your body. *Demo: stand back and become a bee.*
3. **Moves and lessons.** Add detectors for all 9 moves, the animated bee demo for each move, and the Lesson screen that ticks off once the camera sees the move. Save progress and unlock levels. *Demo: finish the Arms lesson and watch Level 1 unlock.*
4. **The game.** A Web Audio song at 100 BPM, about 90 s per level, with generated beat maps. Cues float up the lane, moves are judged at medium strictness (Perfect / Good / Miss) with a combo multiplier, and the Results screen shows stars. *Demo: play Level 1 to the end.*
5. **Magic.** The hive swarms in on streaks, flowers burst open on hits, petals drift, everything bobs to the beat, hits squash and stretch, and reduced motion is respected. *Demo: the money shot for the video.*
6. **Ship it.** Contrast pass, README (credits and how to run), GitHub Pages workflow, and the live URL.

## File structure

```
index.html
src/
  main.ts            entry: boot, router
  styles.css         palette tokens, fonts, UI
  state.ts           localStorage progress
  router.ts          screen switching
  screens/           title, cameraSetup, noCamera, lessons, lesson, levels, game, results
  pose/
    camera.ts        getUserMedia, mirrored video
    tracker.ts       MediaPipe Pose Landmarker wrapper
    moves.ts         9 move detectors from landmarks
  draw/
    field.ts         sky, grass, flowers, petals
    bee.ts           cartoon bee (demo + swarm)
    overlay.ts       antennae / wings / stripes on the dancer
    lane.ts          cue lane and hit callouts
  audio/
    music.ts         Web Audio song generator and clock
    sfx.ts           buzzy hit sounds
  game/
    beatmap.ts       cue generation per level
    judge.ts         timing and pose judging, scoring
  data/
    moves.ts         move ids, names, lessons, levels
.github/workflows/pages.yml
```
