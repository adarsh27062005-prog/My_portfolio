/**
 * The alphabet of this site: A D H R S and the digits, drawn for Adarsh's name.
 * A glyph is computed from its size. It takes any width and height while its strokes keep their weight, so a word can stretch like a living thing.
 */
/** The space between two glyphs, and between the ends of one glyph, in parts of the height. */
export const GAP = .045;
export type Loop = [x: number, y: number, corner: number][];
/** t upright stroke, b level stroke, r outer corner, all in the same unit as the size. n: how deep the waist of R, 3 and 8 is cut, 1 is normal. */
export type Pen = { t: number; b: number; r: number; n?: number };

export function glyph(ch: string, w: number, h: number, pen: Pen): Loop[] {
  // Too low for its strokes, a glyph is pressed flat. Too narrow, it gets lighter.
  const k = Math.min(1, h / (pen.b * 3.4)), t = Math.min(pen.t, w * .42), b = Math.min(pen.b * k, h * .3), r = Math.min(pen.r, w * .62, h * .42), i = Math.max(0, r - Math.min(t, b)), m = h * .5, a = m - b / 2, z = m + b / 2, leg = Math.max(h * .3, b * 1.1), u = Math.max(0, Math.min(b * .55, a - b - Math.max(h * GAP, 1.5))), n = t * .09 * (pen.n ?? 1), e = r * .8, ei = Math.max(0, e - Math.min(t, b));
  switch (ch) {
    case 'A': return [[[0, h, 0], [0, 0, r], [w, 0, r], [w, h, 0], [w - t, h, 0], [w - t, h - leg, 0], [t, h - leg, 0], [t, h, 0]], [[t, b, i], [w - t, b, i], [w - t, h - leg - b, 0], [t, h - leg - b, 0]]];
    case 'D': return [[[0, 0, 0], [w, 0, r], [w, h, r], [0, h, 0]], [[t, b, 0], [w - t, b, i], [w - t, h - b, i], [t, h - b, 0]]];
    case 'H': return [[[0, 0, 0], [t, 0, 0], [t, a, 0], [w - t, a, 0], [w - t, 0, 0], [w, 0, 0], [w, h, 0], [w - t, h, 0], [w - t, z, 0], [t, z, 0], [t, h, 0], [0, h, 0]]];
    case 'R': return [[[0, 0, 0], [w - n, 0, r], [w - n, m, e], [w - n - e * .3, m, 0], [w, m, e], [w, h, 0], [w - t, h, 0], [w - t, z, ei], [t, z, 0], [t, h, 0], [0, h, 0]], [[t, b, 0], [w - n - t, b, i], [w - n - t, a, ei], [t, a, 0]]];
    case 'S': return [[[w, b + u, 0], [w - t, b + u, 0], [w - t, b, i], [t, b, i], [t, a, i], [w, a, r], [w, h, r], [0, h, r], [0, h - b - u, 0], [t, h - b - u, 0], [t, h - b, i], [w - t, h - b, i], [w - t, z, i], [0, z, r], [0, 0, r], [w, 0, r]]];
    case '0': return [[[0, 0, r], [w, 0, r], [w, h, r], [0, h, r]], [[t, b, i], [w - t, b, i], [w - t, h - b, i], [t, h - b, i]]];
    case '1': { const x = w * .5 + t * .7; return [[[x - t * 1.75, 0, 0], [x, 0, 0], [x, h, 0], [x - t, h, 0], [x - t, b, 0], [x - t * 1.75, b, 0]]]; }
    case '2': return [[[0, b + u, 0], [0, 0, r], [w, 0, r], [w, z, r], [t, z, i], [t, h - b, 0], [w, h - b, 0], [w, h, 0], [0, h, 0], [0, a, r], [w - t, a, i], [w - t, b, i], [t, b, i], [t, b + u, 0]]];
    case '3': return [[[0, b + u, 0], [0, 0, r], [w - n, 0, r], [w - n, m, e], [w - n - e * .3, m, 0], [w, m, e], [w, h, r], [0, h, r], [0, h - b - u, 0], [t, h - b - u, 0], [t, h - b, i], [w - t, h - b, i], [w - t, z, i], [t * .8, z, 0], [t * .8, a, 0], [w - n - t, a, i], [w - n - t, b, i], [t, b, i], [t, b + u, 0]]];
    case '4': { const y = h * .5; return [[[0, 0, 0], [t, 0, 0], [t, y, 0], [w - t, y, 0], [w - t, 0, 0], [w, 0, 0], [w, h, 0], [w - t, h, 0], [w - t, y + b, 0], [0, y + b, r * .7]]]; }
    case '5': { const y = Math.max(b * 1.3, h * .36), q = y + b; return [[[0, 0, 0], [w, 0, 0], [w, b, 0], [t, b, 0], [t, y, 0], [w, y, r], [w, h, r], [0, h, r], [0, h - b - u, 0], [t, h - b - u, 0], [t, h - b, i], [w - t, h - b, i], [w - t, q, i], [0, q, 0]]]; }
    case '6': { const y = Math.max(b * 1.3, h * .38), q = y + b; return [[[0, 0, r], [w, 0, r], [w, b + u, 0], [w - t, b + u, 0], [w - t, b, i], [t, b, i], [t, y, 0], [w, y, r], [w, h, r], [0, h, r]], [[t, q, 0], [w - t, q, i], [w - t, h - b, i], [t, h - b, i]]]; }
    case '7': { const s = (w * .34) / h, d = t * Math.hypot(1, s); return [[[0, 0, 0], [w, 0, 0], [w, b, 0], [w * .66, h, 0], [w * .66 - d, h, 0], [w - d, b, 0], [0, b, 0]]]; }
    case '8': return [[[n, 0, r], [w - n, 0, r], [w - n, m, e], [w - n - e * .3, m, 0], [w, m, e], [w, h, r], [0, h, r], [0, m, e], [n + e * .3, m, 0], [n, m, e]], [[t + n, b, i], [w - n - t, b, i], [w - n - t, a, ei], [t + n, a, ei]], [[t, z, ei], [w - t, z, ei], [w - t, h - b, i], [t, h - b, i]]];
    case '9': return glyph('6', w, h, pen).map(l => l.map(([x, y, c]) => [w - x, h - y, c]));   // a six turned upside down
  }
  return [];
}

/** An outline as path data. Corners are drawn a little fuller than a circle. */
export function outline(loops: Loop[], dx = 0, dy = 0, fat = .62) {
  const f = (v: number) => v.toFixed(1); let s = '';
  for (const L of loops) {
    L.forEach(([x, y, r], j) => {
      const p = L[(j + L.length - 1) % L.length], n = L[(j + 1) % L.length], a = Math.hypot(p[0] - x, p[1] - y), c = Math.hypot(n[0] - x, n[1] - y), k = Math.min(r, a * (p[2] ? .5 : 1), c * (n[2] ? .5 : 1));
      if (k < .05) { s += `${j ? 'L' : 'M'}${f(x + dx)} ${f(y + dy)}`; return; }
      const ax = x + (p[0] - x) / a * k, ay = y + (p[1] - y) / a * k, bx = x + (n[0] - x) / c * k, by = y + (n[1] - y) / c * k;
      s += `${j ? 'L' : 'M'}${f(ax + dx)} ${f(ay + dy)}C${f(ax + (x - ax) * fat + dx)} ${f(ay + (y - ay) * fat + dy)} ${f(bx + (x - bx) * fat + dx)} ${f(by + (y - by) * fat + dy)} ${f(bx + dx)} ${f(by + dy)}`;
    }); s += 'Z';
  }
  return s;
}

/** How wide each glyph wants to be beside the others. */
export const SHARE: Record<string, number> = { A: 1, D: .99, R: 1.02, S: .99, H: 1 };
/** The pen for a word of n glyphs in a box: heavy, but never so heavy that a narrow letter closes up. */
export const pen = (W: number, h: number, n: number): Pen => { const w = W / n, t = Math.min(h * .3, w * .37); return { t, b: Math.min(h * .24, t * .86), r: Math.min(h * .34, w * .52) }; };

/** A word at rest, for the server: one path for each glyph. */
export function word(text: string, W: number, h: number) {
  const g = Math.min(h * GAP, W * .012), q = pen(W, h, text.length), sum = [...text].reduce((a, c) => a + (SHARE[c] ?? 1), 0), u = (W - g * (text.length - 1)) / sum; let x = 0;
  return [...text].map(c => { const w = u * (SHARE[c] ?? 1), d = outline(glyph(c, w, h, q), x); x += w + g; return d; });
}
