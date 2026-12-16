# Buzz Buzz Buzz 🐝

A camera dance game for honeybees, from episode 1 of a series about designing playful apps for non-human clients.

**The problem:** how might we help young bees learn the waggle dance, so they can lead their friends to food without getting lost?

You play a young forager. First you learn 9 moves in three lessons (Arms, Hips, Legs) by copying a cartoon bee; the camera ticks off each move when it sees you do it. Then you dance them in time to the music. Every move you land makes the meadow bloom, and every streak brings more of your hive flying in to dance with you.

▶️ **Watch the episode:** _link coming soon_
🌼 **Play it:** https://dannygrepository.github.io/buzz-buzz-buzz/

## How to run

You need [Node.js](https://nodejs.org) 20 or newer and a webcam.

```bash
npm install
npm run dev
```

Open the address it prints (for example http://localhost:5173), allow the camera, and step back until your whole body is in the frame. To try it on your phone, open the "Network" address on a phone on the same Wi-Fi. Browsers only allow the camera on `localhost` or HTTPS, so on a phone use the hosted version.

```bash
npm test        # move-detection and scoring tests
npm run build   # production build in dist/
```

## Credits

- Body tracking: [MediaPipe Pose Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker) by Google (Apache 2.0). It runs entirely in your browser, and no video leaves your device.
- Fonts: [Sniglet](https://fonts.google.com/specimen/Sniglet) and [Atkinson Hyperlegible](https://fonts.google.com/specimen/Atkinson+Hyperlegible) from Google Fonts (SIL Open Font License).
- Music and sound effects are generated in code with the Web Audio API. All the art is drawn in code.
- Design: see [DESIGN.md](DESIGN.md). Build plan: [PLAN.md](PLAN.md).

## License

[MIT](LICENSE)
