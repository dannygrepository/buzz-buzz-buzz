# Bees: Design

> Episode 1 of a series designing playful apps for non-human clients.
> Exported from the Design Dashboard on 2026-12-16. This file is the source of truth for design decisions. Update it as the build changes.

## Client

Honeybees

## Research

What we learned about them. Weight 5 = central to the design, 1 = background detail.

- **waggle dance** (5, core)
- **directions and angles** (4, major)
- **ultraviolet vision** (4, major)
- **dancing** (4, major)
- **flowers** (3, notable)
- **dancing in the dark** (3, notable)
- **sunlight** (3, notable)
- **figure eights** (3, notable)
- **waggle time = distance** (3, notable)
- **sun compass** (3, notable)
- **colony** (2, supporting)
- **round dance** (2, supporting)
- **vibrations** (2, supporting)
- **nectar guides** (2, supporting)
- **scent marks** (2, supporting)
- **antennae** (2, supporting)
- **polarized light** (2, supporting)
- **forager** (2, supporting)
- **pollen baskets** (1, detail)
- **can’t see red** (1, detail)
- **five eyes** (1, detail)
- **buzz** (1, detail)
- **flower constancy** (1, detail)
- **hive** (1, detail)

## The problem

How might we help young bees learn the wiggle dance so they can help their little bee friends find food without getting lost.

## What we’re building

We're building an instructional game for bees. Yup. Bees. This game is a cross between DDR and the game 'Flower'. There will be two different areas of the app. The first is the learning section - this is recorded learning videos to teach the moves. First lesson is arms, arms left, arms right, arms up, arms down. Next lessons is hips, hips left, hips right, turn around and wiggle your bum. Last lesson is legs, stomp left, stomp right, jump. The game section is like DDR where the moves you learned will be shown to you streaming on the page. As the music plays, you gain points and more members of your hive join you on screen as you navigate through a field of flowers. Level 1 is just arms, level two is arms and hips, level 3 is arms, hips, and legs. The app should use the phone or computer camera to track the person and register if they're doing the moves correctly.

## Color

Vibe: “think yellow and gold, pastels and fuzzy colors like a warm sunny hazy summer day”

Use colors in golden-ratio proportions: each covers about 0.618× the area of the one before it.

| Role | Name | Hex | Share of the design |
|---|---|---|---|
| Dominant | Butter Haze | `#FFF3C4` | 42% |
| Supporting 1 | Sunlit Honey | `#F6CD6B` | 26% |
| Supporting 2 | Fuzzy Peach | `#F5C79A` | 16% |
| Supporting 3 | Buzzing Umber | `#5A3E1B` | 10% |
| Accent | Pollen Ember | `#D9822B` | 6% |

```css
:root {
  --color-1: #fff3c4; /* Butter Haze, 42% */
  --color-2: #f6cd6b; /* Sunlit Honey, 26% */
  --color-3: #f5c79a; /* Fuzzy Peach, 16% */
  --color-4: #5a3e1b; /* Buzzing Umber, 10% */
  --color-5: #d9822b; /* Pollen Ember, 6% */
}
```

## Typography

| Role | Font |
|---|---|
| Headline | Sniglet |
| Body | Atkinson Hyperlegible |

All fonts are on Google Fonts:

```html
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Sniglet&family=Atkinson+Hyperlegible&display=swap">
```

## Inspiration

- ![inspiration](design/inspo-01.jpg)
- ![inspiration](design/inspo-02.jpg)
- ![inspiration](design/inspo-03.webp)

## Sketches

- ![sketch 1](design/sketch-01.jpg)

## Open questions

_None from the board. The build skill will still ask about platform, scope, screens and stack._

- [x] Platform, scope, screens and stack: all answered in the build interview (2026-12-16), see below.

## Build decisions

Recorded from the design-to-app interview on 2026-12-16. "Claude's call" marks a detail Claude decided when the interview left it open.

### Concept
- **Client and audience:** Honeybees are the client. In practice, a human dances in front of the camera playing a young forager bee. The video audience is curious grown-ups and kids who enjoy the bit.
- **Core loop:** Move cues float up a honeycomb lane to a target ring on the beat. Do the move as the cue reaches the ring to score Perfect, Good or Miss. The flower field drifts by around you.
- **Magic moment:** Both at once. Streaks make hive bees swarm in from the edges and dance alongside you, and every correct move makes flowers burst into bloom with drifting petals.
- **Tone:** Silly and cosy. Warm, goofy and encouraging; a miss gets a gentle "Bzz, try again".

### Scope for v1
- **Must-haves:**
  1. Camera move detection: real pose tracking that judges all 9 moves
  2. Three lessons with animated bee demos
  3. Three levels with music
  4. Hive swarm and field bloom
- **Out of scope:** accounts and online leaderboards, multiplayer (one dancer at a time), custom songs or a level editor, native mobile apps.
- **Moves (3 per lesson):**
  - Arms: arms left, arms right, arms up ("arms down" is the rest pose)
  - Hips: hips left, hips right, turn around and wiggle your bum
  - Legs: stomp left, stomp right, jump
- **Levels:** Level 1 uses arms; Level 2 arms and hips; Level 3 arms, hips and legs.
- **Progression:** Level N unlocks when Lesson N is finished. A lesson is finished when the camera has seen you copy each of its 3 moves once. There is no unlock shortcut, not even for filming.
- **End state:** No lose state; the song always plays to the end. Results show score, best streak, hive size and 1–3 honey-drop stars.
- **Scoring:** Perfect / Good / Miss with a combo multiplier ("50x" in the sketch).
- **Strictness:** Medium. About ±250 ms for Good and about ±120 ms for Perfect, with tighter pose checks.

### Screens and flow
- **Screens:**
  1. Title ("BUZZ BUZZ BUZZ")
  2. Camera setup (one-time: "step back until your whole body fits in the hive frame")
  3. Lessons list
  4. Lesson
  5. Level select
  6. Game
  7. Results
  - There is no Settings screen. A sound toggle sits in a corner button.
- **Navigation:** Title → Lessons → Lesson (prev/next through 3 moves) → back. Title → Play → Level select → Game → Results → Play again or Title. Every screen has a back button to Title. Camera setup shows the first time the camera is needed.
- **No camera:** A friendly stop screen ("I need to see you dance!") with a Try again button. Lesson demos still play but can't be ticked off.
- **Sketch → screens:**
  - Sketch "Intro" → Title
  - Sketch "Lesson" → Lesson ("Lesson 1 · 1. Arms left", bee demo, « prev / next »)
  - Sketch "Game" (both frames) → Game (multiplier and level header, dancer in the centre, move cue at the bottom)

### Interaction
- **Platform:** Web, phone first, with the phone propped upright and the front camera on.
- **Orientation:** A portrait panel. On landscape screens (laptops) the portrait panel sits in the centre and the flower field and swarm fill the sides.
- **Input:** The camera is the only dance input. Menus use tap or click; there is no keyboard fallback for moves.
- **Self view:** Your real, mirrored camera feed is the stage, with a bee overlay drawn on you: antennae, wings and stripes that follow your pose landmarks.
- **Compositing:** The field frames the camera. The feed sits in a soft honeycomb frame, flowers grow up from the bottom edge, and bees fly in over the top.
- **Cue lane (Claude's call):** A vertical lane on the right side of the stage, so cues float upward without covering your body.

### Look, sound and motion
- **Palette use:**
  - Butter Haze is the sky and background.
  - Sunlit Honey is panels and the cue lane.
  - Fuzzy Peach is flowers and secondary buttons.
  - Buzzing Umber is text, outlines and bee stripes.
  - Pollen Ember is Perfect hits, primary buttons and the score.
  - A sixth colour, **Meadow Sage `#B9D39A`**, is added for grass and stems. The exact hex is Claude's call.
- **Fonts:** Sniglet for titles, score and hit callouts; Atkinson Hyperlegible for everything else. No extra fonts.
- **Art style:** Soft pastel blobs in the style of the pastel-flower inspo. Chunky rounded shapes, soft gradients and a fuzzy glow. Everything is drawn in code with Canvas and SVG; there are no external art assets.
- **Animation:** Bouncy and lively. Everything bobs to the beat, petals drift, hits squash and stretch, and blooms burst.
- **Sound:** Music and effects are generated in code with the Web Audio API: a bouncy synth track and buzzy hit sounds. There are no licence issues. A corner button mutes sound.
- **Accessibility:** Text contrast is checked. Body text is Buzzing Umber on light backgrounds, and Pollen Ember is never used for small text.

### Content
- **Title:** "Buzz Buzz Buzz".
- **Voice:** The copy talks to you as a bee: "Hi, little forager!" Buttons read "Lessons" and "Play". Hits read "Bee-utiful!" (Perfect), "Good buzz" (Good) and "Bzz, try again" (Miss). Results say "Your hive found the flowers!"
- **Songs:** About 90 seconds each at the same tempo (100 BPM) for every level. Difficulty comes only from adding move types. The beat maps are generated in code.

### Tech
- **Stack:** Vite + TypeScript, with HTML/CSS screens, Canvas for the stage, and MediaPipe Pose Landmarker (`@mediapipe/tasks-vision`) for in-browser body tracking.
- **Persistence:** `localStorage` stores finished lessons and best stars per level.
- **Hosting:** GitHub Pages, deployed by a GitHub Actions workflow. Pages serves over HTTPS, which the camera needs.

### Tuning decided during the build (Claude's call, 2026-12-16)
- **Arms left / right:** raise that arm up high, as the sketch's "Arms left" bee does. The demo bee works like a mirror, so its screen-left arm is your left arm.
- **Cue rhythm:** one cue at the start of every bar (2.4 s apart at 100 BPM). A rest bar always follows "turn around and wiggle", and no move appears three times in a row. Levels 2 and 3 lean towards their newest moves.
- **Freshness:** a move only counts if you were out of it within the last 1.2 s, so holding your arms up the whole song doesn't score.
- **Scoring:** Perfect is 100 points and Good is 50. The multiplier is ×1, rising by 1 every 8 hits in a row, up to ×4.
- **Hive:** a new bee joins every 4 hits in a row, up to 16. Misses never take bees away.
- **Stars:** finishing earns 1 star. Accuracy counts a Perfect as 1 and a Good as 0.6; 50% earns 2 stars and 80% earns 3.
- **Lessons:** hold the move for 0.3 s to earn the tick.

### Repo
- **Name:** `dannygrepository/buzz-buzz-buzz`
- **Visibility:** Public (confirmed)
- **License:** MIT
- **README:** Credits (MediaPipe, Google Fonts) and how to run. A short line about the client and the problem opens the README for context.
