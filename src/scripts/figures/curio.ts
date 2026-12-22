/**
 * A one-screen platformer in the spirit of Curio. The topic is Adarsh: nine shards, each with a line of the résumé, and the
 * trophy behind the last door. Fixed-step physics, no engine, sound synthesised on the fly.
 */
import { glyph, outline } from '../letters';
import { bugs as BUGS, door, first, last as LAST, shards } from '../../data/level';

const INK = '#14123C', RED = '#FF0051', BLUE = '#008BFB', WHITE = '#F8F9FC';
/** Sky, the two sides of a peak, the four sides of a bug, its eye, and the sparks. Blue on the page. White on the console, which stands in a blue room. */
const DAY = [BLUE, '#2B9EFC', '#54B1FD', '#FFFFFF', '#E9ECF1', '#C9CFE0', '#AEB6CF', INK, WHITE], SNOW = [WHITE, '#EEF1F6', '#E1E6EF', '#4DB2FF', BLUE, '#0069C9', '#0057A8', WHITE, BLUE];
const GROUND = [[-6, 14], [16.2, 27], [29.4, 41], [43.6, 78]], PLAT = [[9.6, 5.35, 3.4], [19.6, 5.3, 3], [23.4, 3.95, 3], [33.4, 5.3, 2.6], [36.8, 3.95, 3.2], [49.4, 5.2, 3.2]];
const SHARD = [[6, 6.5], [11.3, 4.4], [18, 6.5], [21.1, 4.35], [24.9, 3], [31.2, 6.5], [38.4, 3], [45.6, 6.5], [51, 4.25]], BUG = [[12.6, 6.86], [25.4, 6.86], [35, 6.86], [39.6, 6.86], [48.6, 6.86], [54.4, 6.86]];
const GATE = 58.5, CUP = 62.4, FLOOR = 7.3, VIEW = 9, NEED = 7;
const PEAKS = [...Array(26)].map((_, i) => { const r = (k: number) => { const s = Math.sin(i * 91.7 + k * 37.3) * 43758.5; return s - Math.floor(s); }; return [i * 2.3 - 6 + r(1) * 1.2, 1.6 + r(2) * 2.4, 1.6 + r(3) * 3.1, .3 + r(4) * .4]; });

export function mount(el: HTMLElement, reduced: boolean, auto = false) {
  const [SKY, FAR, NEAR, B1, B2, B3, B4, EYE, SPARK] = auto ? SNOW : DAY;
  const q = <T extends Element>(s: string) => el.querySelector<T>(s)!, cv = q<HTMLCanvasElement>('[data-cv]'), g = cv.getContext('2d')!, tell = q<HTMLElement>('[data-tell]'), play = q<HTMLButtonElement>('[data-play]'), pad = q<HTMLElement>('[data-pad]'), snd = q<HTMLButtonElement>('[data-sound]'), got = q<HTMLElement>('[data-got]'), pips = [...el.querySelectorAll<HTMLElement>('[data-pip]')];
  const pic = (src: string) => { const i = new Image(); i.src = src; return i; }, cup = pic('/trophy/000.webp');
  let W = 0, H = 0, u = 1, cam = 0, raf = 0, last = 0, acc = 0, t = 0, on = false, seen = false, won = false, warned = false, hold = 0, open = 0, sound = false, ac: AudioContext | null = null;
  const keys: Record<string, boolean> = {}, me = { x: 2, y: FLOOR, vx: 0, vy: 0, ground: true, coyote: 0, buffer: 0, face: 1, squash: 0, hurt: 0 };
  let left: number[] = [], bits: (number | string)[][] = [];
  const count = () => SHARD.length - left.length;
  const score = () => { got.textContent = `${count()} of ${SHARD.length}`; pips.forEach((p, i) => p.toggleAttribute('data-on', !left.includes(i))); };
  const reset = () => { left = SHARD.map((_, i) => i); bits = []; won = warned = false; hold = open = 0; Object.assign(me, { x: 2, y: FLOOR, vx: 0, vy: 0, ground: true, face: 1, hurt: 0 }); cam = -.2; tell.textContent = first; score(); };
  const beep = (a: number, b: number, d: number, type: OscillatorType = 'triangle') => { if (!sound || !ac) return; const o = ac.createOscillator(), v = ac.createGain(), n = ac.currentTime; o.type = type; o.frequency.setValueAtTime(a, n); o.frequency.exponentialRampToValueAtTime(b, n + d); v.gain.setValueAtTime(.09, n); v.gain.exponentialRampToValueAtTime(.0001, n + d); o.connect(v).connect(ac.destination); o.start(n); o.stop(n + d); };
  const say = (s: string, sec = 0) => { if (auto && !on) return; if (tell.textContent !== s) tell.textContent = s; hold = sec; };
  const size = () => { const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); W = r.width; H = r.height; cv.width = Math.round(W * d); cv.height = Math.round(H * d); g.setTransform(d, 0, 0, d, 0, 0); u = H / VIEW; draw(); };
  const burst = (x: number, y: number, c: string) => { for (let i = 0; i < 12; i++) bits.push([x, y, Math.cos(i * .52) * (3 + i % 3), Math.sin(i * .52) * (3 + i % 3) - 4, .55, c]); };
  const step = (dt: number) => {
    const go = won ? 0 : (keys.right ? 1 : 0) - (keys.left ? 1 : 0); me.vx += (go * 7.4 - me.vx) * Math.min(1, dt * (me.ground ? 14 : 7)); if (go) me.face = go;
    me.vy += (keys.up && me.vy < 0 ? 38 : 66) * dt; me.coyote -= dt; me.buffer -= dt; me.hurt -= dt; hold -= dt;
    if (me.buffer > 0 && me.coyote > 0) { me.vy = -17.4; me.buffer = me.coyote = 0; me.ground = false; me.squash = -.35; beep(280, 620, .13); }
    const py = me.y; me.x = Math.max(.6, me.x + me.vx * dt); me.y += me.vy * dt; const was = me.ground; me.ground = false;
    const land = (y: number) => { me.y = y; me.vy = 0; me.ground = true; me.coyote = .09; if (!was) me.squash = .4; };
    if (me.vy >= 0) { for (const [a, b] of GROUND) if (me.x > a - .3 && me.x < b + .3 && py <= FLOOR + .05 && me.y >= FLOOR) land(FLOOR); for (const [x, y, w] of PLAT) if (me.x > x - .3 && me.x < x + w + .3 && py <= y + .05 && me.y >= y) land(y); }
    if (me.y > VIEW + 2) { const g0 = [...GROUND].reverse().find(([a]) => a < me.x)!; me.x = Math.max(2, Math.min(me.x, g0[1]) - 1.4); me.y = FLOOR - 3; me.vy = 0; beep(300, 90, .3, 'sawtooth'); }
    const hit = (a: number[], h: number) => Math.abs(a[0] - me.x) < .78 && Math.abs(a[1] - (me.y - .55)) < h;
    left = left.filter(i => { if (!hit(SHARD[i], .95)) return true; burst(SHARD[i][0], SHARD[i][1], RED); beep(620, 1240, .16); say(shards[i], 5); return false; }); if (got.textContent![0] !== String(count())) score();
    if (me.hurt <= 0) for (const b of BUG) if (hit(b, .7)) { me.hurt = .9; me.vx = -me.face * 9; me.vy = -8; me.ground = false; burst(b[0], b[1], SPARK); beep(240, 110, .22, 'sawtooth'); break; }
    if (!warned && me.x > 9.4) { warned = true; if (hold < 2.6) say(BUGS, 3); }
    const ok = count() >= NEED; open += ((ok ? 1 : 0) - open) * Math.min(1, dt * 6); if (!ok && me.x > GATE - .8) { me.x = GATE - .8; say(door(count()), 2); }
    if (!won && me.x > CUP - 1) { won = true; say(LAST, 99); burst(CUP, FLOOR - 2.4, RED); burst(CUP, FLOOR - 1.4, SPARK); [523, 659, 784, 1046].forEach((n, i) => setTimeout(() => beep(n, n, .2), i * 120)); play.textContent = 'Play again'; play.dataset.end = ''; play.hidden = false; }
    me.squash *= Math.exp(-dt * 11); for (const b of bits as number[][]) { b[0] += b[2] * dt; b[1] += b[3] * dt; b[3] += 30 * dt; b[4] -= dt; } bits = bits.filter(b => (b[4] as number) > 0);
  };
  const poly = (c: string, ...p: number[]) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.fill(); };
  /** A block with the same cut corners as everything else on the page. */
  const slab = (x: number, y: number, w: number, h: number, c: number) => poly(INK, x, y + c, x + c, y, x + w, y, x + w, y + h - c, x + w - c, y + h, x, y + h);
  const shard = (x: number, y: number, s: number, a: number) => { const w = s * .44 * (.35 + .65 * Math.abs(Math.cos(a))), h = s * .66, m = x - w * .16, n = y - h * .2; poly('#FF6A95', x, y - h, m, n, x - w, n); poly(RED, x, y - h, x + w, n, m, n); poly('#D90045', x - w, n, m, n, x, y + h); poly('#A80038', m, n, x + w, n, x, y + h); poly('rgba(255,255,255,.75)', x - w * .1, y - h * .82, m - w * .1, n - h * .1, x - w * .62, n - h * .1); };
  const bug = (x: number, y: number, s: number, k: number) => {
    g.strokeStyle = INK; g.lineWidth = s * .07; g.lineCap = 'round'; for (let i = -1; i < 2; i++) for (const d of [-1, 1]) { const w = reduced ? 0 : Math.sin(k * 9 + i * 2 + d) * .07 * s; g.beginPath(); g.moveTo(x + i * s * .2, y + s * .1); g.lineTo(x + i * s * .3 + d * s * .1 + w, y + s * .44); g.stroke(); }
    g.beginPath(); g.moveTo(x - s * .36, y - s * .12); g.lineTo(x - s * .56, y - s * .42); g.moveTo(x - s * .26, y - s * .2); g.lineTo(x - s * .34, y - s * .52); g.stroke();
    poly(B1, x - s * .5, y + s * .04, x - s * .24, y - s * .28, x + s * .02, y - s * .02); poly(B2, x - s * .24, y - s * .28, x + s * .26, y - s * .3, x + s * .02, y - s * .02); poly(B3, x + s * .26, y - s * .3, x + s * .52, y + s * .04, x + s * .02, y - s * .02); poly(B4, x - s * .5, y + s * .04, x + s * .02, y - s * .02, x + s * .52, y + s * .04, x + s * .28, y + s * .24, x - s * .28, y + s * .24);
    g.fillStyle = EYE; g.beginPath(); g.arc(x - s * .32, y - s * .02, s * .065, 0, 7); g.fill();
  };
  const draw = () => {
    g.fillStyle = SKY; g.fillRect(0, 0, W, H); const X = (x: number) => (x - cam) * u, Y = (y: number) => y * u;
    for (const [x, w, h, k] of PEAKS) { const px = (x - cam * k) * u, b = Y(FLOOR); if (px + w * u < 0 || px - w * u > W) continue; poly(FAR, px - w * u, b, px, b - h * u, px + w * .16 * u, b); poly(NEAR, px, b - h * u, px + w * u * .8, b, px + w * .16 * u, b); }
    const c = u * .2; for (const [a, b] of GROUND) if (X(b) > 0 && X(a) < W) poly(INK, X(a), Y(FLOOR) + c, X(a) + c, Y(FLOOR), X(b) - c, Y(FLOOR), X(b), Y(FLOOR) + c, X(b), H, X(a), H); for (const [x, y, w] of PLAT) slab(X(x), Y(y), w * u, u * .36, u * .14);
    const cw = u * 1.5, ch = cup.naturalWidth ? cw * cup.naturalHeight / cup.naturalWidth : 0; if (ch && X(CUP) < W + cw) g.drawImage(cup, X(CUP) - cw / 2, Y(FLOOR) - ch * .985, cw, ch);
    const gx = X(GATE), up = open * 3.1 * u; if (gx > -u * 2 && gx < W + u) { slab(gx - u * .12, Y(FLOOR - 4.4), u * 1.14, u * .5, u * .14); g.save(); g.beginPath(); g.rect(gx - u, Y(FLOOR - 3.9), u * 3, u * 3.9); g.clip(); for (let i = 0; i < 3; i++) { g.fillStyle = INK; g.fillRect(gx + u * (.08 + i * .34), Y(FLOOR - 3.9) - up, u * .14, u * 3.9); } g.restore(); }
    const bob = reduced ? 0 : Math.sin(t * 3.2) * .07; for (const i of left) { const [x, y] = SHARD[i]; if (X(x) > -u && X(x) < W + u) shard(X(x), Y(y + bob), u * .92, reduced ? .5 : t * 1.5 + x); } for (const [x, y] of BUG) if (X(x) > -u && X(x) < W + u) bug(X(x), Y(y), u * .95, t);
    for (const b of bits as number[][]) { g.globalAlpha = Math.min(1, b[4] * 3); g.fillStyle = b[5] as unknown as string; const s = u * .16, x = X(b[0]), y = Y(b[1]); g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s * .6, y); g.lineTo(x, y + s); g.lineTo(x - s * .6, y); g.fill(); } g.globalAlpha = 1;
    // The player is the A from the name at the top of the page, with eyes where its window would be.
    const sh = u * 1.16 * (1 - me.squash * .45), sw = u * 1.16 * (1 + me.squash * .45), px = X(me.x), fy = Y(me.y), blink = me.hurt > 0 && Math.floor(me.hurt * 12) % 2; g.save(); g.translate(px, fy); g.transform(1, 0, reduced ? 0 : -me.vx * .018, 1, 0, 0); if (blink) g.globalAlpha = .35;
    const [body] = glyph('A', sw * .92, sh * .98, { t: sw * .3, b: sh * .25, r: sh * .36 }), run = me.ground && !reduced ? Math.min(1, Math.abs(me.vx) / 5) : 0; [[0, 7, 0], [3, 4, Math.PI]].forEach(([a, b, o]) => { const up = Math.max(0, Math.sin(t * 17 + o)) * run * sh * .15; body[a][1] -= up; body[b][1] -= up; });
    g.fillStyle = INK; g.fill(new Path2D(outline([body], -sw * .46, -sh * .98)));
    const ex = me.face * u * .06, ey = -sh * .74; for (const d of [-1, 1]) { g.fillStyle = WHITE; g.beginPath(); g.arc(ex + d * u * .13, ey, u * .115, 0, 7); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(ex + d * u * .13 + me.face * u * .035, ey + (me.vy > 2 ? .03 : 0) * u, u * .058, 0, 7); g.fill(); } g.restore();
  };
  /** With nobody at the keys the level plays itself. It works out where a short and a long jump would come down and takes one that lands on solid ground. */
  let stuck = 0; const pilot = (d: number) => {
    const x = me.x, up = FLOOR - me.y, fall = (h: number) => Math.sqrt(2 * Math.max(0, h + up) / 66), lands = [fall(0), .264 + fall(2.29), .458 + fall(3.98)].map(t => x + 7.4 * t), fine = (a: number) => GROUND.some(([l, r]) => a > l + .3 && a < r - .7) && !BUG.some(q => Math.abs(q[0] - a) < 1.5), soon = (a: number, r: number) => a > x && a - x < r;
    keys.right = true; if (me.ground) {
      const edge = up > .5 ? PLAT.some(([l, , w]) => soon(l + w, .5)) : GROUND.some(([, r]) => soon(r, .8)), bug = up < .5 && BUG.some(q => soon(q[0], 1.7)), last = up < .5 && (GROUND.some(([, r]) => soon(r, .3)) || BUG.some(q => soon(q[0], 1.1))), high = up < .5 && left.some(i => SHARD[i][1] < 5 && soon(SHARD[i][0], 2.6));
      let go = 0; if (edge && up > .5 && fine(lands[0])) go = 0; else if (edge || bug) go = fine(lands[1]) ? 1 : fine(lands[2]) || last ? 2 : 0; else if (high && fine(lands[2])) go = 2; if (go) { press('up', false); press('up', true); long = go === 2; }
    } else if (!long || me.vy > -1) press('up', false);
    stuck = won || Math.abs(me.vx) < .4 ? stuck + d : 0; if (stuck > 3.2) { stuck = 0; reset(); }
  }; let long = false;
  const loop = (n: number) => { raf = 0; const d = Math.min(.05, (n - last) / 1000); last = n; t += d; if (auto && !on && seen) pilot(d); if (on || (auto && seen)) { acc += d; while (acc > 1 / 120) { step(1 / 120); acc -= 1 / 120; } } const goal = Math.max(-.2, me.x - (W / u) * .36); cam += (goal - cam) * Math.min(1, d * 5); draw(); if (seen && (on || !reduced)) raf = requestAnimationFrame(loop); };
  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  const map: Record<string, string> = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'up', w: 'up', ' ': 'up' };
  const press = (k: string, down: boolean) => { if (k === 'up' && down && !keys.up) me.buffer = .12; keys[k] = down; };
  const start = () => { if (won || (auto && !on)) { reset(); keys.right = keys.up = false; } on = true; play.hidden = true; delete play.dataset.end; if (matchMedia('(pointer:coarse)').matches) pad.hidden = false; cv.focus({ preventScroll: true }); wake(); };
  play.onclick = start; cv.addEventListener('pointerdown', () => { if (!on) start(); });
  cv.addEventListener('keydown', e => { if (e.key === 'Escape') { cv.blur(); return; } const k = map[e.key]; if (!k || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); if (!on || (won && k === 'up')) { start(); return; } press(k, true); }); cv.addEventListener('keyup', e => { const k = map[e.key]; if (k) press(k, false); }); cv.addEventListener('blur', () => { if (auto) on = false; if (pad.hidden) for (const k in keys) keys[k] = false; });
  pad.querySelectorAll<HTMLElement>('button').forEach(b => { const k = b.dataset.key!; b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); press(k, true); }); for (const ev of ['pointerup', 'pointercancel']) b.addEventListener(ev, () => press(k, false)); });
  snd.onclick = () => { sound = !sound; ac ??= new AudioContext(); ac.resume(); snd.setAttribute('aria-pressed', String(sound)); snd.textContent = sound ? 'Turn sound off' : 'Turn sound on'; beep(620, 1240, .16); };
  if (auto) { seen = false; reset(); new ResizeObserver(size).observe(cv); cup.onload = () => draw(); return { run(is: boolean) { if (is === seen) return; seen = is; if (is) wake(); } }; }
  reset(); new ResizeObserver(size).observe(cv); cup.onload = () => { if (!raf) draw(); }; new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }).observe(cv);
}
