/**
 * The flat pictures of the timeline, 320 by 200, in the colours of the posters. What they count is real: five years of study, twelve weeks,
 * four months, 24 hours with 140 teams, 40 pitches, 30 contact hours. They are served as files by pages/img/when/[p].svg.ts.
 */
import * as icons from 'simple-icons';
const INK = '#14123C', RED = '#FF0051', BLUE = '#008BFB', WHITE = '#F8F9FC', PAPER = '#E9ECF1', DEEP = '#2F2B6B', MIST = '#BFC6DA', PALE = '#D7DCE8', SKY = '#5CB5FF', ROSE = '#FF5C8D';
const n = (v: number) => +v.toFixed(1), each = (k: number, f: (i: number) => string) => [...Array(k)].map((_, i) => f(i)).join('');
const R = (x: number, y: number, w: number, h: number, c: string, r = 0) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${c}"${r ? ` rx="${r}"` : ''}/>`;
const C = (x: number, y: number, r: number, c: string) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${c}"/>`;
const P = (d: string, c: string) => `<path d="${d}" fill="${c}"/>`;
const S = (d: string, c: string, w = 3, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
/** A block with the site's cut corners */
const cut = (x: number, y: number, w: number, h: number, k: number) => `M${n(x)} ${n(y)}H${n(x + w - k)}L${n(x + w)} ${n(y + k)}V${n(y + h)}H${n(x + k)}L${n(x)} ${n(y + h - k)}Z`;
const F = (x: number, y: number, w: number, h: number, k: number, c: string) => P(cut(x, y, w, h, k), c);
/** The A from Curio, standing on (x, y) */
const hero = (x: number, y: number, s: number, c: string) => `<g transform="translate(${n(x)} ${n(y)}) scale(${s})">${P('M-24 0L-20 -34Q-18 -48 -4 -48H4Q18 -48 20 -34L24 0H9V-15H-9V0Z', c)}${C(-7, -33, 6, WHITE)}${C(9, -33, 6, WHITE)}${C(-4.600, -34.500, 2.800, INK)}${C(11.400, -34.500, 2.800, INK)}</g>`;
const logo = (slug: string, x: number, y: number, s: number, c?: string) => { const i = Object.values(icons as Record<string, any>).find(v => v?.slug === slug)!; return `<path transform="translate(${n(x)} ${n(y)}) scale(${n(s / 24 * 100) / 100})" d="${i.path}" fill="${c ?? '#' + i.hex}"/>`; };

export const years: Record<string, string> = {
  // Five years: three done, the fourth is now
  msc: R(0, 0, 320, 200, INK) + each(5, i => { const x = 25 + i * 54.5, h = 34 + i * 27; return i === 4 ? S(cut(x + 1.5, 200 - h, 49, h + 6, 9), '#6D69B0', 2.5, 'stroke-dasharray="1 7"') : F(x, 200 - h, 52, h + 12, 9, i === 3 ? RED : WHITE); }) + hero(214, 84.500, 1.15, BLUE),
  // Four months of a sheet that grows into a chart
  excel: R(0, 0, 320, 200, BLUE) + each(9, i => S(`M${n(20 + i * 37.5)} 0V200`, SKY, 1.2)) + each(9, i => S(`M0 ${n(18 + i * 22.75)}H320`, SKY, 1.2)) + R(0, 0, 320, 17.4, SKY) + R(0, 0, 19.4, 200, SKY) + R(245, 0, 37.5, 17.4, INK) +
    [2, 4, 5, 7].map((h, i) => each(h, k => R(20 + i * 75 + 2, 200 - 22.75 * (k + 1) + 2.2, 33.500, 18.75, i === 3 ? RED : i === 2 ? WHITE : INK))).join('') + S('M245 200V40.750H282.500V200', WHITE, 3.5),
  // A cloud of machines, one of them mine. Twelve lines lead down from it, one for each week.
  cloud: R(0, 0, 320, 200, PAPER) + each(32 * 13, k => {
    const x = 5 + (k % 32) * 10, y = 5 + Math.floor(k / 32) * 10, base = x > 70 && x < 250 ? 128 - Math.abs(y - 128) : -99, depth = Math.max(base > 100 ? base - 100 : -99, ...[[72, 103, 33], [124, 71, 38], [182, 62, 49], [242, 97, 39]].map(([a, b, r]) => r - Math.hypot(x - a, y - b)));
    if (depth < -12) return ''; const s = depth < 0 ? 2.6 : Math.min(8.4, 5.6 + depth * .3), lit = x + y * 1.7 < 224 + ((x * 7 + y * 3) % 5) * 5, low = y > 120 || (y > 110 && (x * 3) % 40 < 20);
    return R(x - s / 2, y - s / 2, s, s, x === 195 && y === 75 ? RED : depth < 0 ? MIST : low ? INK : lit ? SKY : BLUE);
  }) + each(12, i => { const x = 45 + i * 20; return each([2, 4, 3, 2, 3, 4, 2, 4, 3, 4, 2, 3][i], k => R(x - 2.500, 143 + k * 11, 5, 5, i === 8 ? RED : k > 1 ? MIST : INK)); }),
  // The four parts of the stack by their own logos, and one request that runs through them
  mern: R(0, 0, 320, 200, INK) + S('M0 100H320', BLUE, 3) + ['mongodb', 'express', 'react', 'nodedotjs'].map((s, i) => F(20 + i * 73, 69, 61, 61, 11, '#fff') + logo(s, 32 + i * 73, 81, 37, s === 'react' ? '#149ECA' : undefined)).join('') + C(14.500, 100, 5, RED) + C(305.500, 100, 5, RED),
  // First the wireframe, then the screen
  uiux: R(0, 0, 320, 200, RED) + [72, 178].map((x, i) => F(x - 5, 21, 80, 184, 13, INK) + F(x, 26, 70, 180, 10, i ? '#fff' : PALE) + (i
    ? F(x + 7, 36, 56, 50, 8, BLUE) + C(x + 45, 51, 7, WHITE) + P(`M${x + 7} 78L${x + 25} 56L${x + 41} 86H${x + 14}Z`, INK) + R(x + 7, 95, 44, 8, INK) + R(x + 7, 109, 56, 4.500, MIST) + R(x + 7, 118, 50, 4.500, MIST) + F(x + 7, 133, 38, 17, 5, RED)
    : S(cut(x + 8, 37, 54, 48, 8) + `M${x + 8} 37L${x + 62} 85M${x + 62} 44L${x + 15} 85`, '#8E93AF', 1.8) + S(`M${x + 8} 99H${x + 50}M${x + 8} 111H${x + 62}M${x + 8} 120H${x + 56}`, '#8E93AF', 1.8) + S(cut(x + 8, 134, 36, 15, 5), '#8E93AF', 1.8))).join('') +
    `<path d="M226 144l0 34 8.500 -7.500 6 13.500 7 -3 -6 -13 11.500 -.8z" fill="${INK}" stroke="#fff" stroke-width="2.500" stroke-linejoin="round"/>`,
  // One page of a report
  powerbi: R(0, 0, 320, 200, PAPER) + (() => { const o = 2 * Math.PI * 52, arc = (a: number, b: number, c: string) => `<circle cx="96" cy="100" r="52" fill="none" stroke="${c}" stroke-width="34" stroke-dasharray="${n(o * (b - a) - 3)} ${n(o)}" stroke-dashoffset="${n(-o * a)}" transform="rotate(-90 96 100)"/>`; return arc(0, .52, INK) + arc(.52, .82, BLUE) + arc(.82, 1, RED); })() +
    [104, 88, 70, 46, 30].map((w, i) => R(188, 34 + i * 28.5, 104, 18, PALE) + R(188, 34 + i * 28.5, w, 18, i === 2 ? RED : INK)).join(''),
  // Three qubits, one H and two CNOTs: the circuit that entangles all three
  quantum: R(0, 0, 320, 200, INK) + [48, 100, 152].map(y => S(`M20 ${y}H300`, '#6D69B0', 2)).join('') + F(48, 28, 40, 40, 8, '#fff') + S('M61 38V58M75 38V58M61 48H75', INK, 4.5) +
    [[132, 48], [192, 100]].map(([x, y]) => S(`M${x} ${y}V${y + 68}`, BLUE, 3.5) + C(x, y, 8, BLUE) + `<circle cx="${x}" cy="${y + 52}" r="16" fill="${INK}" stroke="${BLUE}" stroke-width="3.500"/>` + S(`M${x - 16} ${y + 52}H${x + 16}M${x} ${y + 36}V${y + 68}`, BLUE, 3.5)).join('') +
    [48, 100, 152].map((y, i) => F(236, y - 19, 38, 38, 8, RED) + S(`M243.500 ${y + 7}a11.500 11.500 0 0 1 23 0`, '#fff', 3) + S(`M255 ${y + 7}L${[262, 249, 264][i]} ${y - 7}`, '#fff', 3)).join(''),
  // 30 contact hours around one idea
  ambassador: R(0, 0, 320, 200, RED) + each(30, i => { const a = (i / 30) * 2 * Math.PI, r = i % 2 ? 88 : 78; return S(`M${n(160 + Math.cos(a) * 58)} ${n(100 + Math.sin(a) * 58)}L${n(160 + Math.cos(a) * r)} ${n(100 + Math.sin(a) * r)}`, i % 2 ? WHITE : INK, 5); }) + C(160, 93, 33, WHITE) + P('M143 114H177V126H143Z', WHITE) + S('M147 133H173M151 140H169', INK, 5) + S('M150 91L157 100L170 83M157 100V120', INK, 4),
  // A council in its half circle. One seat is mine.
  council: R(0, 0, 320, 200, PAPER) + [[56, 7], [82, 10], [108, 13], [134, 16]].map(([r, k], j) => each(k, i => { const a = Math.PI + (i / (k - 1)) * Math.PI, me = j === 2 && i === 8; return `<g transform="translate(${n(160 + Math.cos(a) * r)} ${n(168 + Math.sin(a) * r)}) rotate(${n(a * 180 / Math.PI + 90)})">${P('M-8 -7H5L8 -4V7H-5L-8 4Z', me ? RED : j === 0 ? BLUE : INK)}</g>`; })).join('') + F(132, 150, 56, 30, 7, INK) + S('M143 165H177', '#fff', 3),
};
