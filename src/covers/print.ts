import { contours, length, rnd, soft, type Pt } from './contour';

/**
 * A fingerprint of the loop kind, the most common one. The ridges come in from the lower left, turn around the core and leave where they came from.
 * Underneath, the ridges of the first joint run almost level. Where the two families meet, a delta forms by itself.
 */
export const W = 1000, H = 1260, GAP = 31;
const SPINE: Pt[] = [[520, 505], [512, 590], [486, 690], [428, 800], [330, 905], [190, 985], [-60, 1050], [-300, 1090]], BASE = 1330;
const near = (x: number, y: number) => { let best = 1e9; for (let i = 1; i < SPINE.length; i++) { const [ax, ay] = SPINE[i - 1], [bx, by] = SPINE[i], ux = bx - ax, uy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy))); best = Math.min(best, Math.hypot(x - ax - ux * t, (y - ay - uy * t))); } return best; };
const field = (x: number, y: number) => {
  const wob = 13 * Math.sin(x / 118 + y / 210) + 10 * Math.sin(y / 96 - x / 260), a = near(x, y) * .98 + wob * .8, b = (BASE - y) * .92 - 46 * Math.cos((x - 560) / 330) + wob * .5, k = 60, h = Math.max(0, k - Math.abs(a - b)) / k;
  return (Math.min(a, b) - h * h * k * .25) / GAP;
};
/** Inside the fingertip? */
const tip = (x: number, y: number) => { const u = (x - 500) / 462, v = (y - 640) / 612; return Math.abs(u) ** 2.4 + Math.abs(v) ** (v < 0 ? 2.05 : 3.4) < 1; };
/** Text runs from left to right wherever that is possible. */
const ahead = (l: Pt[]) => { let s = 0; for (let i = 1; i < l.length; i++) s += (l[i][0] - l[i - 1][0]) * (l[i][1] < 700 ? 2 : 1); return s < 0 ? [...l].reverse() : l; };

/** All ridges as short pieces, with small breaks like the ones an examiner counts. n is the length, r the distance from the core. */
export function ridges() {
  const out: { d: string; n: number; r: number }[] = [], taken: Pt[] = []; let id = 0;
  const free = (x: number, y: number) => !taken.some(([a, b]) => Math.abs(a - x) < GAP * .8 && Math.abs(b - y) < GAP * .8 && Math.hypot(a - x, b - y) < GAP * .76);
  for (let k = 0; k < 34; k++) for (const l of contours(field, k + .5, -20, -10, W + 40, H + 20, 170, 210)) {
    const mine: Pt[] = [];
    let run: Pt[] = [], left = 260 + rnd(k, 1) * 620;
    const push = () => { const n = length(run); if (run.length > 4 && n > 40) { const s = ahead(run), m = s[Math.floor(s.length / 2)]; out.push({ d: soft(s.filter((_, i) => i % 4 === 0 || i === s.length - 1)), n, r: Math.hypot(m[0] - 520, m[1] - 520) }); } run = []; };
    let skip = 0; for (let i = 0; i < l.length; i++) { const p = l[i], q = l[i - 1] ?? p, step = Math.hypot(p[0] - q[0], p[1] - q[1]); if (skip > 0) { skip -= step; continue; } if (!tip(p[0], p[1]) || !free(p[0], p[1])) { push(); continue; } run.push(p); mine.push(p); left -= step; if (left < 0) { push(); skip = GAP * .72; left = 260 + rnd(++id, 7) * 720; } } push(); taken.push(...mine);
  }
  return out.sort((a, b) => a.r - b.r);
}
