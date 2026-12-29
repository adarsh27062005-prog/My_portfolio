/** Draws a hand as clear glass: one body with a bright edge, its joints as points, and the pinch as the one red thing. The lesson and the page use the same drawing. */
import { BONES, type Point } from './read';

export interface Tint { line: string; dot: string; hot: string; body: string; k: number }
/** The drawing has to stand out from every room, and from whatever stands in it. */
export const TINTS: Record<string, Tint> = {
  ink: { line: '#F8F9FC', dot: '#5CB8FF', hot: '#FF0051', body: '#8C8AD0', k: .24 }, paper: { line: '#14123C', dot: '#008BFB', hot: '#FF0051', body: '#5D6BB8', k: .2 },
  blue: { line: '#F8F9FC', dot: '#F8F9FC', hot: '#FF0051', body: '#14123C', k: .42 }, red: { line: '#F8F9FC', dot: '#F8F9FC', hot: '#14123C', body: '#14123C', k: .36 },
};
TINTS.white = TINTS.sheet = TINTS.paper;
const PALM = [0, 1, 5, 9, 13, 17], THICK = [.34, .31, .27, .25, .3, .28, .25, .23, .3, .28, .25, .23, .3, .28, .25, .23, .28, .25, .22, .2, .3];   // one for each bone, in sizes of the palm

export class Painter {
  private pad = document.createElement('canvas'); private p = this.pad.getContext('2d')!;
  constructor(private x: CanvasRenderingContext2D, private dpr = 1) {}
  private body(pts: Point[], size: number, less: number) {
    const p = this.p; p.beginPath(); PALM.forEach((k, i) => i ? p.lineTo(...pts[k]) : p.moveTo(...pts[k])); p.closePath(); p.fill();
    BONES.forEach(([a, b], i) => { p.lineWidth = Math.max(.5, THICK[i] * size - less); p.beginPath(); p.moveTo(...pts[a]); p.lineTo(...pts[b]); p.stroke(); });
  }
  /** `pts` in pixels, `size` the length of the palm, `held` 0 open to 1 pinching, `k` how much of it is there. */
  hand(pts: Point[], size: number, held: number, k: number, t: Tint) {
    if (k <= 0 || size < 4) return; const { x, p, pad, dpr } = this, xs = pts.map(q => q[0]), ys = pts.map(q => q[1]), m = size * .3 + 4, l = Math.min(...xs) - m, u = Math.min(...ys) - m, w = Math.min(1400, Math.max(...xs) - l + m), h = Math.min(1400, Math.max(...ys) - u + m), W = Math.ceil(w * dpr), H = Math.ceil(h * dpr);
    if (pad.width < W || pad.height < H) { pad.width = Math.max(pad.width, W); pad.height = Math.max(pad.height, H); } p.setTransform(1, 0, 0, 1, 0, 0); p.globalCompositeOperation = 'source-over'; p.clearRect(0, 0, W, H); p.setTransform(dpr, 0, 0, dpr, -l * dpr, -u * dpr); p.lineCap = p.lineJoin = 'round'; p.fillStyle = p.strokeStyle = t.body;
    this.body(pts, size, 0); x.globalAlpha = t.k * k; x.drawImage(pad, 0, 0, W, H, l, u, w, h);
    p.fillStyle = p.strokeStyle = t.line; this.body(pts, size, 0); p.globalCompositeOperation = 'destination-out'; this.body(pts, size, 3); x.globalAlpha = .95 * k; x.drawImage(pad, 0, 0, W, H, l, u, w, h);   // what is left is the edge of the whole hand
    x.globalAlpha = .34 * k; x.strokeStyle = t.line; x.lineWidth = 1; x.beginPath(); for (const [a, b] of BONES) { x.moveTo(...pts[a]); x.lineTo(...pts[b]); } x.stroke();
    x.globalAlpha = k; x.fillStyle = t.dot; x.beginPath(); const r = Math.max(1.4, size * .026); for (const [a, b] of pts) { x.moveTo(a + r, b); x.arc(a, b, r, 0, 7); } x.fill();
    const c: Point = [(pts[4][0] + pts[8][0]) / 2, (pts[4][1] + pts[8][1]) / 2]; if (held > 0) this.dot(c, size * .17 * held, t, k); x.globalAlpha = 1;
  }
  dot(c: Point, r: number, t: Tint, k = 1) { const x = this.x; x.globalAlpha = k; x.fillStyle = t.hot; x.beginPath(); x.arc(...c, r, 0, 7); x.fill(); x.globalAlpha = .4 * k; x.strokeStyle = t.hot; x.lineWidth = 2; x.beginPath(); x.arc(...c, r * 1.7, 0, 7); x.stroke(); x.globalAlpha = 1; }
  /** Where the fingers will meet: a ring that closes with them. */
  ring(c: Point, r: number, t: Tint, k = 1) { const x = this.x; x.globalAlpha = .9 * k; x.strokeStyle = t.line; x.lineWidth = 2; x.beginPath(); x.arc(...c, r, 0, 7); x.stroke(); x.globalAlpha = 1; }
  /** What the two hands hold between them. It gets thinner the further it is pulled. */
  band(a: Point, b: Point, r: number, t: Tint, k = 1) {
    const x = this.x, dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, mid = r * Math.max(.09, Math.exp(-d / (r * 11))), q = .3;
    x.globalAlpha = k; x.fillStyle = t.hot; x.beginPath(); x.moveTo(a[0] + nx * r, a[1] + ny * r);
    for (const s of [1, -1]) { const p = s > 0 ? a : b, e = s > 0 ? b : a, f = s > 0 ? 1 : -1; x.bezierCurveTo(p[0] + dx * q * f + nx * mid * f, p[1] + dy * q * f + ny * mid * f, e[0] - dx * q * f + nx * mid * f, e[1] - dy * q * f + ny * mid * f, e[0] + nx * r * f, e[1] + ny * r * f); x.arc(e[0], e[1], r, Math.atan2(ny * f, nx * f), Math.atan2(-ny * f, -nx * f), true); }
    x.fill(); x.globalAlpha = 1;
  }
  /** A cut frame around the thing a pinch would press. */
  frame(r: DOMRect, t: Tint, k: number) { const x = this.x, o = 7 + 6 * (1 - k), c = 11, l = r.left - o, u = r.top - o, w = r.width + 2 * o, h = r.height + 2 * o; x.globalAlpha = k; x.strokeStyle = t.hot; x.lineWidth = 3; x.beginPath(); x.moveTo(l, u); x.lineTo(l + w - c, u); x.lineTo(l + w, u + c); x.lineTo(l + w, u + h); x.lineTo(l + c, u + h); x.lineTo(l, u + h - c); x.closePath(); x.stroke(); x.globalAlpha = 1; }
}
