/** The flight plan of the front page: one camera, one move. The rooms in order, how long each one holds and how long the flight to the next takes, in screens of scrolling.
 *  way: how the camera gets from this room into the next one. */
export type Key = 'retino' | 'earth' | 'ifdcs' | 'anomaly' | 'curio' | 'rail' | 'casefile';
export type Way = 'match' | 'haze' | 'flood' | 'outof' | 'into' | 'lens' | 'mail';
export interface Leg { k: Key; hold: number; fly: number; way: Way; turn: number }   // turn: the moment of the flight at which the next room's colour rules the screen
/** The opening scene leaves during LEAVE screens, with the flight already waiting behind it. At GATE the camera sets off, at APPROACH it stands before the first machine. */
export const LEAVE = .7, GATE = .95, APPROACH = 1.75;
export const legs: Leg[] = [
  { k: 'retino', hold: 1.4, fly: .5, way: 'match', turn: .5 },      // the round retina becomes the round Earth
  { k: 'earth', hold: .95, fly: .6, way: 'haze', turn: .5 },        // down through the haze
  { k: 'ifdcs', hold: 1.15, fly: .6, way: 'flood', turn: .66 },      // into the fire, out of the red cell
  { k: 'anomaly', hold: .95, fly: .7, way: 'outof', turn: .3 },        // the workbook was on a screen
  { k: 'curio', hold: 1.05, fly: .6, way: 'into', turn: .8 },        // into the level on that screen
  { k: 'rail', hold: 1.3, fly: .6, way: 'lens', turn: .72 },        // through the red lens of the signal
  { k: 'casefile', hold: 1.15, fly: .75, way: 'mail', turn: .7 },    // into the opened envelope, where the trophy stands
];
/** Where each leg begins, and the length of the whole flight. */
export const starts = legs.reduce<number[]>((a, l, i) => [...a, a[i] + l.hold + l.fly], [APPROACH]);
export const LENGTH = starts[legs.length];
