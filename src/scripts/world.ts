import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { tabbed, whenPinned, wipe } from './stage';

/**
 * Six rooms, one pinned stage. The page owns the words: it works out which room is on, how far along its machine is, and cuts the text
 * along the same slanted edge the glass rises on. The graphics (src/world) come later and draw into the canvas behind. Without them each room shows its picture.
 */
export interface View { i: number; p: number; q: number; edge: number; next: number }
export interface Live { frame(v: View, dt: number, ms: number): void; place(i: number, tag: number): { x: number; y: number } | null; play?(on: boolean): void; stop(): void }
const HOLD = 1.62, TURN = .85, LEN = HOLD + TURN, clamp = (v: number) => Math.min(1, Math.max(0, v));

export function world(reduced: boolean) {
  const root = document.querySelector<HTMLElement>('[data-world]'); if (!root || reduced) return;
  const view = root.querySelector<HTMLElement>('[data-view]')!, stops = [...root.querySelectorAll<HTMLElement>('[data-stop]')], marks = [...root.querySelectorAll<HTMLElement>('[data-at]')], N = stops.length;
  const tags = stops.map(s => [...s.querySelectorAll<HTMLElement>('[data-tag]')].map(el => ({ el, plate: el.querySelector<HTMLElement>('b')!, line: el.querySelector<HTMLElement>('i')!, v: el.dataset.tag!.split(',').map(Number), w: 0, h: 0, on: false })));
  const slim = matchMedia('(max-width:820px),(max-aspect-ratio:1/1)');
  let live: Live | null = null, on = false, seen = false, was = '', last = 0, H = innerHeight, W = innerWidth;
  /** Labels hang on the live machine. Without one, and on narrow screens, they share one place, one at a time. */
  const hung = () => !!live && root.classList.contains('live') && !slim.matches; let hanging = false;
  const measure = () => { H = view.offsetHeight; W = view.offsetWidth; tags.flat().forEach(t => { t.w = t.plate.offsetWidth; t.h = t.plate.offsetHeight; }); was = ''; };
  const slope = () => .11 * W / H;
  /** Where the reader is: room i at p of its timeline, and the next room risen by q. */
  const now = (): View => {
    const y = -root.getBoundingClientRect().top / H, i = Math.min(N - 1, Math.max(0, Math.floor(y / LEN + .002))), r = y - i * LEN, q = i < N - 1 ? clamp((r - HOLD) / TURN) : 0, s = slope();
    const p = r < 0 ? .12 * clamp(1 + r / TURN) : r < HOLD ? .12 + .84 * r / HOLD : .96 + .04 * Math.min(1, (r - HOLD) / TURN);
    return { i, p, q, edge: q > 0 ? -s / 2 - .05 + (1.1 + s) * q : -1, next: .12 * q };
  };
  const cut = (el: HTMLElement, a: number, b: number) => { const s = slope() * 50, l = (v: number) => (100 - v * 100).toFixed(2); el.style.clipPath = a <= -.99 && b >= 1.99 ? 'none' : `polygon(0 ${l(b - s / 100)}%,100% ${l(b + s / 100)}%,100% ${l(a + s / 100)}%,0 ${l(a - s / 100)}%)`; };
  const show = (v: View) => {
    const key = `${v.i}|${v.q.toFixed(4)}|${v.p.toFixed(3)}`; if (key === was) return; was = key;
    stops.forEach((s, k) => { const act = k === v.i || (k === v.i + 1 && v.q > 0); s.classList.toggle('on', act); if (!act) return; if (k === v.i) cut(s, v.q > 0 ? v.edge : -1, 2); else cut(s, -1, v.edge); s.classList.toggle('open', (k === v.i ? v.p : v.next) > .1); });
    root.dataset.on = stops[v.edge > .95 ? v.i + 1 : v.i].dataset.room!;
    tags.forEach((l, k) => { const p = k === v.i ? v.p : 0, now = l.filter(t => p > t.v[0] && p < t.v[1]), one = hung() ? now : now.slice(-1); l.forEach(t => { const is = one.includes(t); if (is !== t.on) { t.on = is; if (!is || !hung()) t.el.classList.toggle('on', is); } }); });
  };
  /** Labels hang on parts of the machine, so they move whenever it does. */
  const hang = (v: View) => {
    if (hung() !== hanging) { hanging = hung(); if (!hanging) wipe(tags.flat().flatMap(t => [t.plate, t.line]), 'transform', '--l'); tags.flat().forEach(t => { t.on = false; t.el.classList.remove('on'); t.el.style.visibility = hanging ? 'hidden' : ''; }); measure(); show(v); }
    if (!hanging) return; const u = H / 100, m = W * .03;
    // A label waits, unseen, until its part is there.
    tags[v.i].forEach(t => { if (!t.on) return; const at = live!.place(v.i, t.v[2]); if (!at) { t.el.classList.remove('on'); return; } const [, , , dx, dy] = t.v, left = dx < 0; let x = at.x + dx * u - (left ? t.w : 0), y = at.y + dy * u - t.h / 2; x = Math.min(W - m - t.w, Math.max(m, x)); y = Math.min(H * .74 - t.h, Math.max(H * .1, y));
      const ex = left ? x + t.w : x, ey = y + t.h / 2, l = Math.hypot(ex - at.x, ey - at.y), a = Math.atan2(ey - at.y, ex - at.x); t.plate.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; t.line.style.transform = `translate3d(${at.x.toFixed(1)}px,${at.y.toFixed(1)}px,0) rotate(${a.toFixed(4)}rad)`; t.line.style.setProperty('--l', `${l.toFixed(1)}px`); t.el.style.visibility = ''; t.el.classList.add('on'); });
  };
  const tick = (_: number, ms: number) => { if (!seen || document.hidden) return; const v = now(); show(v); live?.frame(v, Math.min(.05, ms / 1000), ms); hang(v); };
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; root.classList.toggle('seen', seen); if (!seen) live?.stop(); }, { rootMargin: '4% 0px' }); io.observe(view);
  // The graphics load once the page has settled, or as soon as the reader comes close.
  let asked = false; const load = () => { if (asked || !on) return; asked = true; import('../world/director').then(m => m.direct(root, stops)).then(l => { if (!l) return; live = l; root.classList.add('live'); measure(); }).catch(() => {}); };
  const close = new IntersectionObserver(([e]) => { if (e.isIntersecting) { close.disconnect(); load(); } }, { rootMargin: '220% 0px' });
  // With a mouse there is usually time to prepare while the opening is being read. Phones wait until the rooms are close.
  const early = () => { if (matchMedia('(pointer:fine)').matches && !(navigator as any).connection?.saveData) setTimeout(load, document.documentElement.classList.contains('intro') ? 4200 : 1800); }; document.readyState === 'complete' ? early() : addEventListener('load', early);
  whenPinned(view, () => { on = true; root.dataset.scene = ''; root.dataset.on = 'ink'; marks.forEach((m, i) => { root.append(m); m.style.top = `calc(${(i * LEN).toFixed(3)}*var(--vh))`; }); measure(); show(now()); gsap.ticker.add(tick); close.observe(root); }, () => { on = false; delete root.dataset.scene; delete root.dataset.on; gsap.ticker.remove(tick); live?.stop(); wipe(stops, 'clip-path'); marks.forEach((m, i) => { m.style.removeProperty('top'); stops[i].prepend(m); }); stops.forEach(s => s.classList.remove('on', 'open')); delete root.dataset.on; ScrollTrigger.refresh(); });
  new ResizeObserver(measure).observe(view); document.fonts.ready.then(measure);
  tabbed(root, el => { const i = stops.findIndex(s => s.contains(el)); if (i < 0) return null; const v = now(), r = root.getBoundingClientRect(), held = r.top < 2 && r.bottom > H - 2; return held && v.i === i && v.p > .2 && v.q < .05 ? null : root.getBoundingClientRect().top + scrollY + (i * LEN + HOLD * .8) * H; });
  // Curio's screen shows a real level. "Play" brings the console closer and hands it the keys.
  const game = root.querySelector<HTMLElement>('[data-game]'), play = root.querySelector<HTMLAnchorElement>('[data-play-here]');
  if (game && play) { const cv = game.querySelector<HTMLCanvasElement>('canvas')!, start = game.querySelector<HTMLButtonElement>('[data-play]')!; play.addEventListener('click', e => { if (!live || slim.matches) return; e.preventDefault(); start.click(); cv.focus({ preventScroll: true }); root.classList.add('playing'); live?.play?.(true); }); const end = () => { root.classList.remove('playing'); live?.play?.(false); }; cv.addEventListener('blur', end); cv.addEventListener('keydown', e => { if (e.key === 'Escape') { cv.blur(); play.focus({ preventScroll: true }); } }); addEventListener('wheel', () => { if (root.classList.contains('playing')) cv.blur(); }, { passive: true }); }
}
/** Page length of the six rooms in screens, for the stylesheet. */
export const SCREENS = 6 * LEN - TURN + 1.12;
