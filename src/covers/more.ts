/**
 * Five more pictures in the language of the six posters, 720 by 480: the two internships and the three projects beside the main ones.
 * Each shows what the work is about, and none of them shows a measured number. Moving parts carry a class, see components/Pic.astro.
 */
const INK = '#14123C', DEEP = '#2F2B6B', RED = '#FF0051', WINE = '#D90045', ROSE = '#FF5C8D', BLUE = '#008BFB', SEA = '#2B9EFC', SKY = '#5CB5FF', WHITE = '#F8F9FC', PALE = '#D7DCE8', MIST = '#BFC6DA';
const n = (v: number) => +v.toFixed(1), each = (k: number, f: (i: number) => string) => [...Array(k)].map((_, i) => f(i)).join('');
const R = (x: number, y: number, w: number, h: number, c: string, a = '') => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${c}" ${a}/>`;
const C = (x: number, y: number, r: number, c: string, a = '') => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${c}" ${a}/>`;
const P = (d: string, c: string, a = '') => `<path d="${d}" fill="${c}" ${a}/>`;
const S = (d: string, c: string, w: number, a = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${a}/>`;
/** A block with the site's cut corners */
const F = (x: number, y: number, w: number, h: number, k: number, c: string, a = '') => P(`M${n(x)} ${n(y)}H${n(x + w - k)}L${n(x + w)} ${n(y + k)}V${n(y + h)}H${n(x + k)}L${n(x)} ${n(y + h - k)}Z`, c, a);
/** Always the same chance, so the picture never changes. */
const chance = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;
/** The A from Curio, its feet on (x, y) */
const hero = (x: number, y: number, s: number, c: string) => `<g transform="translate(${n(x)} ${n(y)}) scale(${s})">${P('M-24 0L-20 -34Q-18 -48 -4 -48H4Q18 -48 20 -34L24 0H9V-15H-9V0Z', c)}<g data-eyes>${C(-7, -33, 6.2, WHITE)}${C(9, -33, 6.2, WHITE)}<g class="look">${C(-7, -33, 3, INK)}${C(9, -33, 3, INK)}</g></g></g>`;

/** A container yard: every container is one student's image on Docker Hub, and the checked ones carry a tick. */
const evaluator = (() => {
  const W = 124, H = 58, tone: Record<string, string> = { [INK]: DEEP, [WHITE]: PALE, [SKY]: SEA, [RED]: WINE };
  const box = (x: number, y: number, c: string, i = -1) => R(x, y, W, H, c) + each(i < 0 ? 9 : 6, k => R(x + 9 + k * 12.3, y + 8, 5.2, H - 16, tone[c])) + (i < 0 ? '' : F(x + W - 41, y + 14, 30, 30, 6, c === WHITE ? INK : WHITE) + S(`M${x + W - 33} ${y + 29.500}l5.500 5.500 9.500 -11`, c === WHITE ? WHITE : INK, 4, `class="tick" style="--i:${i}"`));
  const yard = [[INK, WHITE, SKY], [WHITE, SKY, INK, WHITE, SKY], [SKY, INK], [INK, WHITE, SKY, WHITE], [WHITE, SKY, INK, SKY, WHITE], [SKY, INK, WHITE]]; let t = 0;
  return R(0, 0, 720, 480, BLUE) + [[-60, 250], [66, 150], [196, 212], [322, 96], [452, 150], [582, 58], [708, 190]].map(([x, y]) => each(8, k => y + k * 50 < 440 ? R(x, y + k * 50, 122, 46, SEA) : '')).join('') +
    yard.map((s, c) => s.map((k, r) => box(-22 + c * 130, 424 - 62 * (r + 1), k, t++)).join('')).join('') + R(0, 424, 720, 56, INK) +
    `<g class="crane">${S('M262 134L286 -260M342 134L318 -260', INK, 5)}${R(250, 128, 104, 13, INK)}${R(256, 141, 7, 12, INK)}${R(341, 141, 7, 12, INK)}${box(240, 152, RED)}</g>`;
})();

/** A curve from a table, one value that does not belong, and a forecast: the known part is solid, the expected part is hatched and opens like a fan. */
const analytics = (() => {
  const y = [402, 396, 380, 386, 392, 368, 346, 352, 360, 338, 312, 320, 326, 300, 288, 296, 270, 262, 274, 250, 236], x = (i: number) => i * 20.4, end = x(20), top = y[20], bad = 12;
  const mid = (v: number) => top - 26 * ((v - end) / 90) - 62 * ((v - end) / 312) ** 2, fan = (a: number, b: number, c: string) => { const up: string[] = [], down: string[] = []; for (let v = end; v <= 730; v += 23) { const t = (v - end) / 312, w = t ** .86; up.push(`${n(v)} ${n(mid(v) - a * w)}`); down.unshift(`${n(v)} ${n(mid(v) + b * w)}`); } return P(`M${up.join('L')}L${down.join('L')}Z`, c); };
  return R(0, 0, 720, 480, WHITE) + [80, 160, 240, 320, 400].map(v => R(0, v, 720, 2, PALE)).join('') +
    `<g class="fan">${fan(128, 150, '#CFE8FE')}${fan(80, 94, '#8FCCFD')}${fan(34, 40, BLUE)}</g>` + `<g class="hatch">${each(24, i => { const v = end + 17 + i * 13; return R(v, mid(v), 5, 490 - mid(v), INK); })}</g>` +
    P(`M${x(bad - 1)} ${y[bad - 1] + 4}L${x(bad)} 84L${x(bad + 1)} ${y[bad + 1] + 4}Z`, RED, 'class="spike"') + C(x(bad), 74, 17, RED, 'class="spot"') +
    P(`M-4 480V${y[0]}${y.map((v, i) => `L${n(x(i))} ${v}`).join('')}V480Z`, INK) + C(end, top, 15, INK) + C(end, top, 6.500, WHITE);
})();

/** The Footprints Case: bare feet cross the snow to the inn, and nobody is in them. Curio is already on the trail. */
const curio2 = (() => {
  const r = chance(41), snow = each(46, () => { const x = r() * 720, y = r() * 300; return C(x, y, 1.4 + r() * 2.2, WHITE); });
  const pane = (x: number, y: number, w: number, h: number) => R(x, y, w, h, WHITE) + R(x + w / 2 - 2, y, 4, h, INK) + R(x, y + h / 2 - 2, w, 4, INK);
  const tower = R(96, 118, 74, 230, DEEP) + P('M90 124L133 38L176 124Z', DEEP) + R(124, 156, 18, 34, SKY);
  const far = R(170, 236, 150, 120, SEA) + P('M154 246L200 178H300L338 246Z', PALE) + pane(196, 268, 34, 36);
  const inn = R(330, 188, 330, 172, BLUE) + P('M308 204L372 96H618L684 204Z', WHITE) + P('M372 96L420 204H308Z', PALE) + R(560, 62, 34, 62, WINE) + P('M554 66L560 50H594L600 66Z', WHITE) + pane(366, 232, 52, 54) + pane(576, 232, 52, 54) + F(462, 230, 74, 130, 12, INK) + F(470, 238, 58, 122, 10, RED) + C(518, 302, 4.5, WHITE);
  /** A bare foot from above: the sole, the heel and five toes */
  const foot = (x: number, y: number, s: number, t: number, side: number, i: number) => `<g transform="translate(${n(x)} ${n(y)}) rotate(${t}) scale(${n(s * side)} ${n(s * .72)})"><g class="step" style="--i:${i}">${P('M-9 -8C-10 -20 9 -22 10 -9C10 0 5 4 5 12C6 24 -7 25 -7 13C-7 4 -9 1 -9 -8Z', RED)}${[[-8, -24, 4.4], [-1.5, -28, 3.6], [4, -27.500, 3.1], [8.500, -24.500, 2.700], [12, -20, 2.400]].map(([a, b, c]) => C(a, b, c, RED)).join('')}</g></g>`;
  // Left, right, left: each step a little shorter than the one before
  const way = [0, .2, .385, .555, .71, .85].map((t, i) => { const k = 1.3 - t * .78, o = (i % 2 ? 15 : -15) * k; return [252 + 236 * t + o * .5, 456 - 88 * t + o * .72, k, 62 - t * 22]; });
  return R(0, 0, 720, 480, INK) + tower + far + inn + P('M-4 356C120 334 230 344 330 354S600 356 724 340V484H-4Z', WHITE) + P('M-4 424C70 398 150 404 214 440L236 484H-4Z', PALE) + snow + way.map(([x, y, s, t], i) => foot(x, y, s, t, i % 2 ? 1 : -1, i)).join('') + `<g class="guide">${hero(112, 432, 2.3, BLUE)}</g>`;
})();

/** Loose squares fall into a tidy stacked chart, one colour for each of the three data sets. */
const cit = (() => {
  const u = 36, a = 31, base = 440, r = chance(7), cols = 20, at = (c: number) => 1 + c * u, high = [2, 2, 3, 2, 4, 3, 5, 4, 6, 5, 6, 7, 7, 8, 7, 9, 8, 10, 10, 11];
  const colour = (h: number, k: number) => k < h * .42 ? INK : k < h * .8 ? WHITE : RED;
  const rest = each(cols, c => each(high[c], k => R(at(c), base - u * (k + 1), a, a, colour(high[c], k), `class="fall" style="--c:${c};--k:${k};--y:${-Math.round(180 + r() * 300)}px;--t:${Math.round(r() * 80 - 40)}deg"`)));
  // The ones still in the air, fewer and calmer to the right
  const air = [[14, 60, -24], [70, 176, 18], [62, 22, 40], [122, 108, -12], [136, 254, 30], [186, 44, 14], [214, 170, -34], [258, 92, 22], [22, 262, 8], [306, 28, -18], [338, 140, 12], [396, 62, -8]];
  return R(0, 0, 720, 480, BLUE) + rest + air.map(([x, y, t], i) => R(-a / 2, -a / 2, a, a, [WHITE, INK, RED][i % 3], `transform="translate(${x + 15} ${y + 15}) rotate(${t})"`)).join('') + R(0, base - 3, 720, 43, INK);
})();

/** Three apps, three fields: agents that hand work to each other, a line found in a document, a cell found in a sheet. */
const apps = (() => {
  const field = (x0: number, x1: number, c: string) => P(`M${x0 + 34} 0H${x1 + 34}L${x1 - 34} 480H${x0 - 34}Z`, c), cw = 74, ch = 52;
  const link = (a: number[], b: number[]) => S(`M${a[0]} ${a[1]}L${b[0]} ${b[1]}`, INK, 9), A = [140, 96], B = [62, 226], D = [188, 268], E = [84, 390];
  /** An agent looks at the one it hands its work to. */
  const agent = ([x, y]: number[], r: number, c: string, to: number[]) => { const a = Math.atan2(to[1] - y, to[0] - x), u = Math.cos(a), v = Math.sin(a), e = c === INK ? WHITE : INK; return C(x, y, r, c) + [-1, 1].map(k => R(x + k * r * .26 + u * r * .26 - r * .09, y + v * r * .24 - r * .27, r * .18, r * .54, e, `rx="${n(r * .09)}"`)).join(''); };
  const lines = [[96, 150], [128, 168], [160, 132], [192, 164], [224, 158], [256, 120], [288, 166], [320, 148], [352, 160], [384, 96]];
  return R(0, 0, 720, 480, RED) + [[A, B], [A, D], [B, D], [B, E], [D, E]].map(([a, b]) => link(a, b)).join('') + agent(A, 46, INK, D) + agent(B, 37, WHITE, E) + agent(D, 37, WHITE, B) + agent(E, 37, WHITE, A) +
    field(240, 480, WHITE) + lines.map(([y, w], i) => R(290 - (y - 96) * .14, y - 14, w, 14, i === 4 ? BLUE : MIST)).join('') + `<g class="glass"><clipPath id="lens"><circle cx="386" cy="217" r="62"/></clipPath>${C(386, 217, 62, WHITE)}<g clip-path="url(#lens)">${R(318, 148, 110, 26, MIST)}${R(318, 200, 132, 34, BLUE)}${R(318, 260, 84, 26, MIST)}</g>${C(386, 217, 62, 'none', `stroke="${INK}" stroke-width="13"`)}${S('M431 262L472 303', INK, 18)}</g>` +
    field(480, 760, INK) + `<g stroke="#6D69B0" stroke-width="1.600">${each(8, i => `<path d="M${n(514 - (40 + i * ch) * .1417)} ${40 + i * ch}H720"/>`)}${each(3, i => `<path d="M${560 + i * cw} 40V480"/>`)}</g>` + each(24, i => { const c = i % 3, r = Math.floor(i / 3); return i === 13 ? R(561 + c * cw, 41 + r * ch, cw - 1.600, ch - 1.600, RED, 'class="cell"') : R(574 + c * cw, 61 + r * ch, [44, 34, 46, 28, 40][(i * 3) % 5], 10, c ? '#8C8AB4' : MIST); });
})();

export const more: Record<string, string> = { evaluator, analytics, curio2, cit, apps };
