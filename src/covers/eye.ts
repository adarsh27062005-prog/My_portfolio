/** A drawn eye for the 4:2:1 figure: vessels that branch, and the three signs for each quarter. 600 by 600, middle at 300. */
import { rnd } from './contour';
type P = [number, number];
const R = 286, NX = 158, NY = 296, f = (v: number) => +v.toFixed(1);
const at = (c: P[], t: number): P => { const u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return [0, 1].map(i => c.reduce((s, p, j) => s + p[i] * k[j], 0)) as P; };
const line = (p: P[]) => 'M' + p.map(q => `${f(q[0])} ${f(q[1])}`).join('L');
/** The four main vessels, one for each quarter: upper left, upper right, lower right, lower left. */
const arms: P[][] = [
  [[NX, NY], [140, 214], [104, 168], [150, 66]], [[NX, NY], [186, 96], [342, 42], [540, 176]],
  [[NX, NY], [190, 500], [350, 556], [532, 432]], [[NX, NY], [142, 372], [108, 432], [158, 532]],
];
let seed = 1; const r = () => rnd(seed++, 11);
/** Vessels thin out as they split. Each piece is [path, width]. */
function twig(x: number, y: number, a: number, len: number, w: number, out: [string, number][]) {
  const p: P[] = [[x, y]], turn = (r() - .5) * .16, n = Math.round(len / 9);
  for (let i = 0; i < n; i++) { a += turn + (r() - .5) * .22; x += Math.cos(a) * 9; y += Math.sin(a) * 9; if (Math.hypot(x - 300, y - 300) > R - 10) break; p.push([x, y]); if (w > 1.7 && i > 2 && i % 5 === 4) twig(x, y, a + (r() > .5 ? 1 : -1) * (.5 + r() * .5), len * (.42 + r() * .2), w * .62, out); }
  if (p.length > 2) out.push([line(p), w]);
}
export const vessels = (() => {
  seed = 1; const out: [string, number][] = [];
  arms.forEach((c, q) => { const p: P[] = []; for (let i = 0; i <= 40; i++) p.push(at(c, i / 40)); for (let i = 0; i < 40; i += 10) out.push([line(p.slice(i, i + 11)), [9, 7.6, 6.2, 4.8][i / 10]]); [.2, .34, .48, .62, .76, .9].forEach((t, i) => { const [x, y] = at(c, t), [x2, y2] = at(c, t + .02), a = Math.atan2(y2 - y, x2 - x), side = (i % 2 ? 1 : -1) * (q === 1 || q === 0 ? 1 : -1); twig(x, y, a + side * (.55 + r() * .35), [120, 150, 135, 130, 100, 60][i] * (q % 3 ? 1 : .55), 3.8 - i * .2, out); }); });
  return out;
})();
const mid = (q: number) => [[-1, -1], [1, -1], [1, 1], [-1, 1]][q];
/** Bleeding: more than 20 spots in the quarter, which is where the rule draws its line. */
export const spots = [0, 1, 2, 3].map(q => { const [sx, sy] = mid(q), out: number[][] = []; for (let i = 0; out.length < 23 && i < 400; i++) { const x = 300 + sx * (20 + rnd(i, q + 20) * 240), y = 300 + sy * (20 + rnd(i, q + 30) * 240), s = 3.4 + rnd(i, q + 40) ** 2 * 8; if (Math.hypot(x - 300, y - 300) > 258 || Math.hypot(x - NX, y - NY) < 56 || out.some(o => Math.hypot(o[0] - x, o[1] - y) < o[2] + s + 5)) continue; out.push([f(x), f(y), f(s), f(rnd(i, q + 50) * 180)]); } return out; });
/** Beaded vein: the main vessel turns into a string of beads. */
export const beads = arms.map((c, q) => { const n = q % 3 ? 15 : 9, a = q % 3 ? .27 : .3, b = q % 3 ? .82 : .92; return [...Array(n)].map((_, i) => { const [x, y] = at(c, a + (b - a) * i / (n - 1)); return [f(x), f(y), i % 2 ? 7 : 11.5]; }); });
/** Tangled small vessels. */
export const tangles = [[96, 212], [408, 214], [402, 392], [98, 392]].map(([x, y], q) => { const p: P[] = []; for (let i = 0; i <= 120; i++) { const t = i / 120 * Math.PI * 2; p.push([x + 27 * Math.sin(3 * t + q) + 13 * Math.cos(5 * t), y + 23 * Math.sin(4 * t + q * 2) + 12 * Math.cos(2 * t + 1)]); } return line(p) + 'Z'; });
export const nerve = [NX, NY], rim = R;
