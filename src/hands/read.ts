/**
 * Reads gestures from the 21 points of each hand (numbered as in MediaPipe: 0 wrist, 4 thumb tip, 8 index tip ...). It knows nothing about cameras or pages: the same points always give the same
 * answer, so it can be tested with made-up hands. Places are in parts of the picture's height, x to the right as in a mirror, y down.
 */
export type Point = [number, number];
export interface Hand { id: number; pts: Point[]; size: number; at: Point; was: Point; from: Point; held: boolean; t0: number; seen: number; spent: boolean; dragged: boolean; open: boolean; gap: number; f: Euro[] }
export interface Read { hands: Hand[]; mode: 'none' | 'aim' | 'drag' | 'zoom'; at: Point | null; zoom: number; drag: Point; tap: Point | null }

const dist = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]), LOST = 220;   // ms a hand may be missing before it counts as gone
/** One Euro filter (Casiez, Roussel, Vogel, 2012): steady when the hand rests, quick when it moves. */
class Euro {
  private x = 0; private dx = 0; private t = -1;
  step(v: number, t: number) { if (this.t < 0) { this.t = t; this.x = v; return v; } const dt = Math.max(.001, (t - this.t) / 1000); this.t = t; const a = (c: number) => 1 / (1 + 1 / (2 * Math.PI * c * dt)), d = (v - this.x) / dt; this.dx += (d - this.dx) * a(1); this.x += (v - this.x) * a(1.7 + 5.5 * Math.abs(this.dx)); return this.x; }
}
export class Reader {
  hands: Hand[] = []; private n = 0; private apart = 0; private mode: Read['mode'] = 'none';
  feed(seen: Point[][], t: number): Read {
    // Which hand is which: the nearest one from the picture before.
    const free = new Set(this.hands); for (const pts of seen) {
      let h: Hand | null = null, d = .34; for (const o of free) { const q = dist(o.pts[9], pts[9]); if (q < d) { d = q; h = o; } }
      if (h) free.delete(h); else { h = { id: this.n++, pts, size: 1, at: [0, 0], was: [0, 0], from: [0, 0], held: false, t0: t, seen: t, spent: false, dragged: false, open: false, gap: 1, f: Array.from({ length: 42 }, () => new Euro()) }; this.hands.push(h); }
      const f = h.f; h.pts = pts.map(([x, y], i) => [f[i * 2].step(x, t), f[i * 2 + 1].step(y, t)]); h.seen = t;
    }
    let tap: Point | null = null; const let_go = (h: Hand) => { if (h.held && !h.spent && !h.dragged && t - h.t0 < 650) tap = h.from; h.held = false; };
    this.hands = this.hands.filter(h => { if (t - h.seen < LOST) return true; h.spent = true; let_go(h); return false; });
    for (const h of this.hands) if (h.seen === t) {
      const p = h.pts; h.size = Math.max(dist(p[0], p[9]), dist(p[5], p[17]) * 1.25, .02); h.gap = dist(p[4], p[8]) / h.size; h.was = h.at; h.at = [(p[4][0] + p[8][0]) / 2, (p[4][1] + p[8][1]) / 2];
      const long = [[8, 6], [12, 10], [16, 14], [20, 18]].map(([a, b]) => dist(p[a], p[0]) / dist(p[b], p[0])), fist = long.filter(k => k < (h.held ? 1.04 : .94)).length > 2; h.open = long.filter(k => k > 1.06).length > 2;
      if (!h.held && (h.gap < .3 || fist)) { h.held = true; h.t0 = t; h.from = h.was = h.at; h.spent = h.dragged = false; } else if (h.held && h.gap > .5 && !fist) let_go(h);   // a pinch or a grip, whatever comes more naturally
    }
    const held = this.hands.filter(h => h.held), out: Read = { hands: this.hands, mode: 'none', at: null, zoom: 0, drag: [0, 0], tap };
    if (held.length > 1) { const d = Math.max(.06, dist(held[0].at, held[1].at)); held.forEach(h => { h.spent = true; }); if (this.mode === 'zoom') out.zoom = Math.max(-.3, Math.min(.3, Math.log(d / this.apart))); this.apart = d; out.mode = 'zoom'; out.at = [(held[0].at[0] + held[1].at[0]) / 2, (held[0].at[1] + held[1].at[1]) / 2]; }
    else if (held.length) { const h = held[0]; out.at = h.at; out.mode = 'aim'; if (!h.spent) { if (h.dragged || dist(h.at, h.from) > .045) { if (h.dragged && h.seen === t) out.drag = [h.at[0] - h.was[0], h.at[1] - h.was[1]]; h.dragged = true; out.mode = 'drag'; } } }
    else if (this.hands.length) { const h = this.hands[0]; out.at = h.at; out.mode = 'aim'; }
    this.mode = out.mode; return out;
  }
}

/** A drawn right hand, open and pinching, in sizes of its palm. The lesson draws it, and the tests feed it to the reader. */
const OPEN: Point[] = [[0, 0], [-.35, -.18], [-.62, -.45], [-.85, -.68], [-1.05, -.88], [-.32, -.95], [-.42, -1.4], [-.47, -1.68], [-.5, -1.93], [-.05, -1], [-.06, -1.5], [-.07, -1.82], [-.07, -2.1], [.18, -.95], [.26, -1.4], [.3, -1.7], [.33, -1.96], [.4, -.82], [.55, -1.15], [.63, -1.36], [.7, -1.56]];
const SHUT: Point[] = [[0, 0], [-.33, -.2], [-.56, -.48], [-.72, -.78], [-.73, -1.09], [-.3, -.95], [-.52, -1.36], [-.67, -1.32], [-.75, -1.12], [-.05, -1], [-.02, -1.46], [-.02, -1.76], [-.03, -2], [.18, -.95], [.3, -1.38], [.36, -1.64], [.4, -1.86], [.4, -.82], [.57, -1.12], [.66, -1.32], [.73, -1.5]];
export const drawn = (x: number, y: number, size: number, pinch: number, left = false, turn = 0): Point[] => OPEN.map(([a, b], i) => { const u = (a + (SHUT[i][0] - a) * pinch) * (left ? -1 : 1), v = b + (SHUT[i][1] - b) * pinch, c = Math.cos(turn), s = Math.sin(turn); return [x + (u * c - v * s) * size, y + (u * s + v * c) * size]; });
export const BONES = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]];
