/**
 * A string chart, the drawing railways plan with: time runs to the right, distance runs up, every train is one line.
 * The first train waits at Vadodara and every train behind it has to wait as well. Same six trains as the figure on the project page.
 */
const TRAINS = [[1, 12.5, 0], [5, 10.6, 1.4], [9, 8.6, 2.6], [13, 6.4, 3.6], [17, 4.2, 4.4], [21, 2, 5]], HOP = 4.6, DWELL = .7;
export const W = 1600, H = 1000, X0 = 585, STEP = 27, FOOT = 915, ROW = 201;
export const X = (t: number) => X0 + t * STEP, Y = (s: number) => FOOT - s * ROW;
/** The line of train i. `jam` 1 is the morning as it went, 0 the replay with one decision changed. */
export function line(i: number, jam: number) {
  const [t0, h2, h3] = TRAINS[i], pts: [number, number][] = []; let t = t0 - 1; pts.push([t, 0]);
  for (let s = 1; s < 5; s++) { t += HOP; pts.push([t, s]); t += DWELL + (s === 2 ? h2 * jam : s === 3 ? h3 * jam : 0); pts.push([t, s]); }
  return pts.slice(0, -1);
}
export const path = (i: number, jam: number) => 'M' + line(i, jam).map(([t, s]) => `${X(t).toFixed(0)} ${Y(s).toFixed(0)}`).join('L');
export const count = TRAINS.length;
/** Where the first train stops for too long. */
export const wait = () => { const l = line(0, 1); return [X(l[3][0]), Y(2), X(l[4][0])] as const; };
