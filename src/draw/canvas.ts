/** Keeps a canvas sharp at device pixel ratio and sized to its box. Returns CSS-pixel size. */
export function fitCanvas(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!;
  const size = { w: 1, h: 1 };
  const resize = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const box = canvas.getBoundingClientRect();
    size.w = Math.max(1, box.width);
    size.h = Math.max(1, box.height);
    canvas.width = Math.round(size.w * dpr);
    canvas.height = Math.round(size.h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();
  return { ctx, size, stop: () => ro.disconnect() };
}

/** requestAnimationFrame loop with a stop function. */
export function loop(fn: (t: number, dt: number) => void) {
  let raf = 0;
  let last = performance.now();
  const frame = (now: number) => {
    fn(now / 1000, Math.min(0.05, (now - last) / 1000));
    last = now;
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}
