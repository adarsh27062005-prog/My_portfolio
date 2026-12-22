/** Lines of equal height through a field, the way a map draws hills. Used for the evidence on the retina and for the ridges of the fingerprint. */
export type Pt = [number, number];

/** All lines on which f equals `level`, inside the box, found on a grid of n by m cells. A line that closes ends where it began. */
export function contours(f: (x: number, y: number) => number, level: number, x0: number, y0: number, w: number, h: number, n: number, m: number): Pt[][] {
  const v: number[][] = []; for (let j = 0; j <= m; j++) { v.push([]); for (let i = 0; i <= n; i++) v[j].push(f(x0 + w * i / n, y0 + h * j / m) - level); }
  // Every edge of the grid that the line crosses gets a name; two crossings of one cell are one piece of the line.
  const at = new Map<string, Pt>(), next = new Map<string, string[]>(), join = (a: string, b: string) => { (next.get(a) ?? next.set(a, []).get(a)!).push(b); (next.get(b) ?? next.set(b, []).get(b)!).push(a); };
  const mix = (a: number, b: number) => a / (a - b), X = (i: number) => x0 + w * i / n, Y = (j: number) => y0 + h * j / m;
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const a = v[j][i], b = v[j][i + 1], c = v[j + 1][i + 1], d = v[j + 1][i], hit: string[] = [];
    if (a > 0 !== b > 0) { const k = `h${i},${j}`; at.set(k, [X(i + mix(a, b)), Y(j)]); hit.push(k); }
    if (b > 0 !== c > 0) { const k = `v${i + 1},${j}`; at.set(k, [X(i + 1), Y(j + mix(b, c))]); hit.push(k); }
    if (d > 0 !== c > 0) { const k = `h${i},${j + 1}`; at.set(k, [X(i + mix(d, c)), Y(j + 1)]); hit.push(k); }
    if (a > 0 !== d > 0) { const k = `v${i},${j}`; at.set(k, [X(i), Y(j + mix(a, d))]); hit.push(k); }
    if (hit.length === 2) join(hit[0], hit[1]); else if (hit.length === 4) { join(hit[0], hit[1]); join(hit[2], hit[3]); }
  }
  const out: Pt[][] = [], done = new Set<string>(), walk = (k: string) => { const line: Pt[] = []; let was = ''; for (;;) { line.push(at.get(k)!); done.add(k); const n = next.get(k)!.find(q => q !== was && !done.has(q)); if (!n) { if (line.length > 2 && next.get(k)!.includes(start)) line.push(line[0]); return line; } was = k; k = n; } }; let start = '';
  for (const [k, l] of next) if (l.length === 1 && !done.has(k)) { start = k; out.push(walk(k)); }
  for (const k of next.keys()) if (!done.has(k)) { start = k; out.push(walk(k)); }
  return out.filter(l => l.length > 4);
}

/** A soft path through the points. */
export function soft(l: Pt[], d = 1) {
  const f = (p: Pt) => `${p[0].toFixed(d)} ${p[1].toFixed(d)}`, mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], round = l.length > 2 && l[0][0] === l.at(-1)![0] && l[0][1] === l.at(-1)![1], p = round ? l.slice(0, -1) : l, n = p.length;
  if (round) return `M${f(mid(p[n - 1], p[0]))}` + p.map((q, i) => `Q${f(q)} ${f(mid(q, p[(i + 1) % n]))}`).join('') + 'Z';
  return `M${f(p[0])}` + p.slice(1, -1).map((q, i) => `Q${f(q)} ${f(mid(q, p[i + 2]))}`).join('') + `L${f(p[n - 1])}`;
}
export const length = (l: Pt[]) => l.reduce((s, p, i) => i ? s + Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0, 0);
/** Numbers that look random and are the same every time. */
export const rnd = (i: number, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
