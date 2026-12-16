import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';
import type { Pt } from './moves';
import { FAKE, fakeNorm, fakeVideo } from './fakeBody';

let stream: MediaStream | null = null;
let video: HTMLVideoElement | null = null;

/** Starts the front camera (once) and resolves with a playing video. Throws if denied. */
export async function startCamera(): Promise<HTMLVideoElement> {
  if (FAKE) return (video ??= fakeVideo());
  if (video && stream?.active) return video;
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('no-camera-api');
  stream = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } },
  });
  video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.srcObject = stream;
  await video.play();
  if (!video.videoWidth) await new Promise((r) => video!.addEventListener('loadedmetadata', r, { once: true }));
  return video;
}

/** Turns the camera (and its light) off. */
export function stopCamera() {
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
  video = null;
}

export const cameraOn = () => (FAKE ? !!video : !!stream?.active);

let landmarker: Promise<PoseLandmarker> | null = null;

const MODEL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

function loadLandmarker(): Promise<PoseLandmarker> {
  if (!landmarker) {
    landmarker = (async () => {
      const files = await FilesetResolver.forVisionTasks(new URL('mediapipe/wasm', document.baseURI).href);
      const make = (delegate: 'GPU' | 'CPU') =>
        PoseLandmarker.createFromOptions(files, {
          baseOptions: { modelAssetPath: MODEL, delegate },
          runningMode: 'VIDEO',
          numPoses: 1,
          minPoseDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });
      try {
        return await make('GPU');
      } catch {
        return await make('CPU');
      }
    })();
    landmarker.catch(() => (landmarker = null));
  }
  return landmarker;
}

export interface Tracked {
  /** Mirrored, normalised 0..1 in the video frame (for drawing). */
  norm: Pt[];
  /** Mirrored, x scaled by aspect ratio (for move detection). */
  body: Pt[];
}

/** Runs pose tracking on each new camera frame. */
export function createTracker() {
  let lm: PoseLandmarker | null = null;
  let lastTime = -1;
  let latest: Tracked | null = null;
  let lastSeen = 0;
  if (FAKE) {
    return {
      ready: Promise.resolve(),
      update(v: HTMLVideoElement): Tracked | null {
        const aspect = (v.videoWidth || 480) / (v.videoHeight || 640);
        const norm = fakeNorm(globalThis.__fakeMove, performance.now() / 1000);
        return { norm, body: norm.map((p) => ({ x: p.x * aspect, y: p.y, v: p.v })) };
      },
    };
  }
  const ready: Promise<void> = loadLandmarker().then((l) => {
    lm = l;
  });

  return {
    ready,
    /** Call every animation frame. Returns the latest pose, or null if no one is there. */
    update(v: HTMLVideoElement): Tracked | null {
      if (!lm || v.readyState < 2) return latest;
      if (v.currentTime === lastTime) return latest;
      lastTime = v.currentTime;
      const now = performance.now();
      const res = lm.detectForVideo(v, now);
      const raw = res.landmarks[0];
      if (raw) {
        const aspect = v.videoWidth / v.videoHeight;
        const norm = raw.map((p) => ({ x: 1 - p.x, y: p.y, v: p.visibility ?? 1 }));
        latest = { norm, body: norm.map((p) => ({ x: p.x * aspect, y: p.y, v: p.v })) };
        lastSeen = now;
      } else if (now - lastSeen > 300) {
        latest = null;
      }
      return latest;
    },
  };
}
