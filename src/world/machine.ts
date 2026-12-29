import { type Object3D, Vector3 } from 'three';
import type { Group } from 'three';
/** What every machine is told each frame. p: progress through its stop (0 to 1). n, f: how far the camera has arrived, and how far it has left again. px, py: the pointer (-1 to 1), already smoothed. */
export interface Now { p: number; t: number; dt: number; px: number; py: number; slim: boolean; n?: number; f?: number }
/** A point on the machine that a label can hold on to. */
export type Pin = () => Vector3;
/** aim: what the camera flies at when it leaves, or comes from. door: the outline of the opening it flies through, in the room's own space (a round one: middle, a point to the right, a point above). */
export interface Machine { root: Group; update(now: Now): void; pins: Pin[]; name?: (p: number) => number; aim?: Pin; door?: Pin[]; play?(on: boolean): void }
export const pin = (o: Object3D, x = 0, y = 0, z = 0): Pin => { const v = new Vector3(); return () => v.set(x, y, z).applyMatrix4(o.matrixWorld); };
