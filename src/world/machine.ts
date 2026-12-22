import { type Object3D, Vector3 } from 'three';
import type { Group } from 'three';
/** What every machine is told each frame. p: progress through its stop (0 to 1). px, py: the pointer (-1 to 1), already smoothed. */
export interface Now { p: number; t: number; dt: number; px: number; py: number; slim: boolean }
/** A point on the machine that a label can hold on to. */
export type Pin = () => Vector3;
export interface Machine { root: Group; update(now: Now): void; pins: Pin[]; name?: (p: number) => number }
export const pin = (o: Object3D, x = 0, y = 0, z = 0): Pin => { const v = new Vector3(); return () => v.set(x, y, z).applyMatrix4(o.matrixWorld); };
