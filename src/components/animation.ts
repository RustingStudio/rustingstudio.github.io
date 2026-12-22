import type { SceneOptions } from './scene';

export type Paint = (time: number, width: number, height: number, pointer: { x: number; y: number }) => void;

// All visible canvases share one browser callback. A still frame never keeps it alive.
type Tick = (now: number) => void;
const active = new Set<Tick>();
let frame = 0;
function run(now: number) {
  active.forEach(tick => tick(now));
  frame = active.size ? requestAnimationFrame(run) : 0;
}

export function animate(canvas: HTMLCanvasElement, opt: SceneOptions, shader: boolean, create: () => Paint) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const tile = canvas.closest('.gr-tile');
  const pointer = { x: 0, y: 0 };
  let paint: Paint | undefined;
  let width = 0, height = 0, visible = false, hovered = false;
  let tx = 0, ty = 0, last = 0, time = (opt.seed ?? 0) + 1.3;
  const interval = 1000 / (shader || tile ? 30 : 60);
  const tick = (now: number) => {
    const elapsed = now - last;
    if (elapsed < interval - 0.5) return;
    const dt = last ? Math.min(0.06, elapsed / 1000) : 0;
    last = now;
    time += dt;
    const ease = 1 - Math.exp(-6 * dt);
    pointer.x += (tx - pointer.x) * ease;
    pointer.y += (ty - pointer.y) * ease;
    paint!(time, width, height, pointer);
  };
  const move = (e: PointerEvent) => {
    tx = e.clientX / innerWidth - 0.5;
    ty = e.clientY / innerHeight - 0.5;
  };
  const update = () => {
    const shown = visible && !document.hidden && width > 0 && height > 0;
    const play = shown && !opt.still && !motion.matches &&
      (tile ? hovered || tile.matches(':focus-visible') : opt.interactive !== false);
    if (shown) {
      paint ??= create();
      const ratio = Math.min(devicePixelRatio, shader ? 1 : 2,
        Math.sqrt((shader ? 640000 : tile ? 165000 : 1800000) / (width * height)));
      const w = Math.round(width * ratio), h = Math.round(height * ratio);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      paint(time, width, height, pointer);
    }
    if (play) {
      active.add(tick);
      if (!frame) frame = requestAnimationFrame(run);
      if (opt.interactive !== false) window.addEventListener('pointermove', move, { passive: true });
    } else {
      active.delete(tick);
      if (!active.size) { cancelAnimationFrame(frame); frame = 0; }
      last = 0;
      window.removeEventListener('pointermove', move);
    }
  };
  const enter = (event: Event) => { hovered = (event as PointerEvent).pointerType !== 'touch'; update(); };
  const leave = () => { hovered = false; update(); };
  const resize = new ResizeObserver(([entry]) => {
    width = entry.contentRect.width;
    height = entry.contentRect.height;
    update();
  });
  const visibility = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); });
  resize.observe(canvas);
  visibility.observe(canvas);
  motion.addEventListener('change', update);
  document.addEventListener('visibilitychange', update);
  tile?.addEventListener('pointerenter', enter);
  tile?.addEventListener('pointerleave', leave);
  tile?.addEventListener('focus', update);
  tile?.addEventListener('blur', update);
  return () => {
    visible = false;
    update();
    resize.disconnect();
    visibility.disconnect();
    motion.removeEventListener('change', update);
    document.removeEventListener('visibilitychange', update);
    tile?.removeEventListener('pointerenter', enter);
    tile?.removeEventListener('pointerleave', leave);
    tile?.removeEventListener('focus', update);
    tile?.removeEventListener('blur', update);
  };
}
