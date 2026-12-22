import { rnd } from './contour';

/**
 * A plant as a heat sensor sees it from above. Every square is one reading, and its size is the heat.
 * The site is painted from simple shapes: sheds, tanks, a battery of ovens, a railway, a river that stays cold. One store burns.
 */
type Shape = [kind: 'shed' | 'tank' | 'line' | 'store', x: number, y: number, w: number, h: number, heat: number];
const SITE: Shape[] = [
  ['shed', -330, -120, 360, 74, .62], ['shed', -330, -26, 300, 58, .5], ['shed', 78, -150, 250, 92, 1], ['shed', 96, -34, 190, 44, .84], ['shed', -300, 78, 220, 50, .56], ['shed', -40, 66, 92, 118, .72],
  ['tank', -388, 176, 40, 0, .46], ['tank', -290, 188, 40, 0, .5], ['tank', -192, 196, 40, 0, .42], ['tank', 330, 40, 52, 0, .78], ['tank', 424, -52, 38, 0, .6],
  ['line', -500, 244, 1380, 13, .3], ['line', -470, 276, 1350, 13, .24], ['line', -430, -214, 1110, 14, .26], ['store', 172, 128, 122, 100, 1],
];
export const W = 1600, H = 1000, CELL = 25;
export function readings(cx = 1090, cy = 372, turn = -.31) {
  const cs = Math.cos(turn), sn = Math.sin(turn), out: { x: number; y: number; s: number; k: 0 | 1 | 2 | 3 }[] = [];
  for (let j = 0; j < H / CELL; j++) for (let i = 0; i < W / CELL; i++) {
    const x = (i + .5) * CELL, y = (j + .5) * CELL, dx = x - cx, dy = y - cy, u = dx * cs - dy * sn, v = dx * sn + dy * cs, n = rnd(i * 71 + j * 13.7); let heat = 0, fire = false;
    for (const [k, a, b, w, h, t] of SITE) {
      const d = k === 'tank' ? Math.hypot(u - a, v - b) - w : Math.hypot(Math.max(0, Math.abs(u - a - w / 2) - w / 2), Math.max(0, Math.abs(v - b - h / 2) - h / 2)), q = t * Math.max(0, 1 - Math.max(0, d) / (CELL * 1.25)) ** 1.6;
      if (q > heat) { heat = q; fire = k === 'store'; }
    }
    // Land gives off a little heat of its own, water none.
    const river = Math.abs(v - 420 - 70 * Math.sin(u / 260)) < 62, far = Math.max(0, Math.min(1, (x - 410 - .26 * (H - y)) / 540)), land = river ? 0 : (.06 + .08 * n + .06 * Math.max(0, Math.sin(u / 118) * Math.sin(v / 92))) * far ** 1.4; heat = Math.max(heat * (.86 + .2 * n), land);
    if (heat < .012) continue; out.push({ x, y, s: CELL * .9 * Math.sqrt(Math.min(1, heat)), k: fire && heat > .2 ? 3 : heat > .66 ? 2 : heat > .2 ? 1 : 0 });
  }
  return out;
}
/** All squares of one kind as a single path. */
export const squares = (r: ReturnType<typeof readings>, k: number) => r.filter(q => q.k === k).map(({ x, y, s }) => `M${(x - s / 2).toFixed(0)} ${(y - s / 2).toFixed(0)}h${s.toFixed(0)}v${s.toFixed(0)}h-${s.toFixed(0)}z`).join('');
