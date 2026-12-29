import { legs, starts, APPROACH, GATE, type Key } from '../data/legs';
/** A moment of a stop: n arrived, h how far through its own scene, f left again (0 to 1 each). */
export interface At { n: number; h: number; f: number }
export const mix = (a: number, b: number, t: number) => a + (b - a) * t, clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v)), span = (v: number, a: number, b: number) => clamp((v - a) / (b - a)), io = (t: number) => t * t * (3 - 2 * t);
/** The machine's own time. The workbook runs backwards: from the one bad cell to the whole. The console opens and closes again. */
export const clock = (k: Key, { n, h }: At): number => k === 'retino' ? .1 * n + .9 * h : k === 'earth' ? h : k === 'ifdcs' ? .05 * n + .82 * h : k === 'anomaly' ? .97 - .85 * io(span(h, .16, .97)) : k === 'curio' ? (h < .5 ? mix(.92, .44, io(span(h, .08, .4))) : mix(.44, .92, io(span(h, .6, .92)))) : k === 'rail' ? .07 * n + .91 * h : .03 * n + .95 * h;
/** Which moment of the flight belongs to a place on the page, `y` screens after its beginning. */
export function moment(y: number): At & { i: number } {
  if (y < APPROACH) return { i: 0, n: span(y, GATE, APPROACH), h: 0, f: 0 };
  let i = legs.length - 1; while (i && y < starts[i]) i--; const r = y - starts[i]; return { i, n: 1, h: Math.min(1, r / legs[i].hold), f: clamp((r - legs[i].hold) / legs[i].fly) };
}
