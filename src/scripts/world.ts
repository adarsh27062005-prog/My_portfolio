import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { APPROACH, GATE, LEAVE, legs, LENGTH, starts } from '../data/legs';
import { type At, clock, io as smooth, moment, span } from '../world/clock';
import { flight, tabbed, whenPinned, wipe } from './stage';

/**
 * One camera, one move, from the portrait to the trophy. The page owns the words and the clock: it works out where on the flight the reader is, brings the words of a stop
 * once the camera has arrived and takes them away before it leaves. The graphics (src/world) come later and draw into the canvas behind. Without them each stop shows its picture.
 */
export interface View extends At { i: number; p?: number; lit?: number }
export type Door = [number, number][] | null;
export interface Live { frame(v: View, dt: number, ms: number): void; place(i: number, tag: number): { x: number; y: number } | null; door(): Door; aim(x: number | null, y?: number): void; play?(on: boolean): void; stop(): void }
/** The last flight ends in the next section of the page. That section says here how it opens. */
export const passage: { draw?: (f: number, door: Door) => void } = {};

export function world(reduced: boolean) {
  const root = document.querySelector<HTMLElement>('[data-world]'); if (!root || reduced) return;
  const view = root.querySelector<HTMLElement>('[data-view]')!, words = [...root.querySelectorAll<HTMLElement>('[data-gate] > *')], stops = [...root.querySelectorAll<HTMLElement>('[data-stop]')], marks = [...root.querySelectorAll<HTMLElement>('[data-at]')], homes = marks.map(m => m.parentElement!), N = stops.length;
  const tags = stops.map(s => [...s.querySelectorAll<HTMLElement>('[data-tag]')].map(el => ({ el, plate: el.querySelector<HTMLElement>('b')!, line: el.querySelector<HTMLElement>('i')!, v: el.dataset.tag!.split(',').map(Number), w: 0, h: 0, on: false })));
  const slim = matchMedia('(max-width:820px),(max-aspect-ratio:1/1)');
  let live: Live | null = null, on = false, seen = false, was = '', H = innerHeight, W = innerWidth, off = 0, ends = false;
  /** Labels hang on the live machine. Without one, and on narrow screens, they share one place, one at a time. */
  const hung = () => !!live && root.classList.contains('live') && !slim.matches; let hanging = false;
  // Where the opening leaves in front of this stage, the flight starts behind it. Elsewhere it starts when this stage arrives.
  const measure = () => {
    H = view.offsetHeight; W = view.offsetWidth; tags.flat().forEach(t => { t.w = t.plate.offsetWidth; t.h = t.plate.offsetHeight; }); was = '';
    if (!on) return; off = parseFloat(getComputedStyle(root).marginTop) < -1 ? 0 : LEAVE; marks.forEach((m, i) => { m.style.top = `calc(${((i ? starts[stops.indexOf(homes[i])] + .1 : .86) - off).toFixed(3)}*var(--vh))`; });
  };
  const place = () => off - root.getBoundingClientRect().top / H, now = (): View & { y: number } => { const at = place(), y = Math.max(off, at); return { y, lit: off ? span(at, off - .6, off) : span(at, .04, .6), ...moment(y) }; };
  flight.rest = y => {
    if (!on) return y; const top = root.getBoundingClientRect().top + scrollY, q = off + (y - top) / H; if (q < .5 || q >= LENGTH) return y; const m = moment(q), to = q < GATE ? .86 : q < APPROACH ? (q < 1.3 ? .86 : starts[0] + .12) : m.f > 0 && m.i < N - 1 ? (m.f < .4 ? starts[m.i] + legs[m.i].hold - .05 : starts[m.i + 1] + .12) : q; return top + (to - off) * H;
  };
  // The film: how long the camera takes for the title, for each stop and for each flight.
  flight.cues = () => { if (!on) return []; const top = root.getBoundingClientRect().top + scrollY, y = (q: number) => top + (q - off) * H; return [[y(.8), 1.7], [y(1), 2.3], [y(APPROACH), 2.1], ...legs.flatMap((l, i): [number, number][] => [[y(starts[i] + l.hold * .5), 2.3], [y(starts[i] + l.hold), 2.1], [y(starts[i + 1]), l.fly * 3.1]])]; };
  const show = (v: View & { y: number }) => {
    const key = v.y.toFixed(4); if (key === was) return; was = key; flight.at = { y: v.y, k: legs[v.i].k, next: legs[v.i + 1]?.k, h: v.h, f: v.f }; const next = v.f > 0 ? v.i + 1 : -1, here = v.n > .94 && v.f < .03, p = clock(legs[v.i].k, v);
    stops.forEach((s, k) => { const act = (k === v.i && v.n > .02) || k === next; s.classList.toggle('on', act); s.classList.toggle('open', k === v.i && here); if (act && s.dataset.ready === undefined) s.style.setProperty('--in', (k === next ? span(v.f, .3, .8) : k ? 1 : span(v.n, .25, .85)).toFixed(3)); });
    // The title stands in the dark in front of the first machine, and the camera flies between its lines.
    const b = span(v.y, GATE, GATE + .6), s = (.8 + .2 * (1 - (1 - span(v.y, .2, LEAVE)) ** 3)) * (1 + 2.6 * b * b), o = smooth(span(v.y, .3, .64)) * (1 - span(b, .25, .8)); words.forEach(w => { w.style.opacity = o.toFixed(3); w.style.visibility = o > 0 ? '' : 'hidden'; w.style.transform = `scale(${s.toFixed(4)})`; });
    root.dataset.on = stops[v.f > legs[v.i].turn && next < N ? next : v.i].dataset.room!;
    tags.forEach((l, k) => { const now = k === v.i && here ? l.filter(t => p > t.v[0] && p < t.v[1]) : [], one = hung() ? now : now.slice(-1); l.forEach(t => { const is = one.includes(t); if (is !== t.on) { t.on = is; if (!is || !hung()) t.el.classList.toggle('on', is); } }); });
  };
  /** Labels hang on parts of the machine, so they move whenever it does. */
  const hang = (v: View & { y: number }) => {
    if (hung() !== hanging) { hanging = hung(); if (!hanging) wipe(tags.flat().flatMap(t => [t.plate, t.line]), 'transform', '--l'); tags.flat().forEach(t => { t.on = false; t.el.classList.remove('on'); t.el.style.visibility = hanging ? 'hidden' : ''; }); measure(); show(v); }
    if (!hanging) return; const u = H / 100, m = W * .03;
    // A label waits, unseen, until its part is there.
    tags[v.i].forEach(t => { if (!t.on) return; const at = live!.place(v.i, t.v[2]); if (!at) { t.el.classList.remove('on'); return; } const [, , , dx, dy] = t.v, left = dx < 0; let x = at.x + dx * u - (left ? t.w : 0), y = at.y + dy * u - t.h / 2; x = Math.min(W - m - t.w, Math.max(m, x)); y = Math.min(H * .74 - t.h, Math.max(H * .1, y));
      const ex = left ? x + t.w : x, ey = y + t.h / 2, l = Math.hypot(ex - at.x, ey - at.y), a = Math.atan2(ey - at.y, ex - at.x); t.plate.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; t.line.style.transform = `translate3d(${at.x.toFixed(1)}px,${at.y.toFixed(1)}px,0) rotate(${a.toFixed(4)}rad)`; t.line.style.setProperty('--l', `${l.toFixed(1)}px`); t.el.style.visibility = ''; t.el.classList.add('on'); });
  };
  const tick = (_: number, ms: number) => {
    const far = place(); if (far < off - .02 || far >= LENGTH || !seen) flight.at = null; if (!seen || document.hidden || far < off - (off ? 1.1 : .03)) return;   // still behind the opening
    const v = now(), over = v.y >= LENGTH, last = v.i === N - 1 && v.f > 0; show(v); if (over !== ends && (ends = over)) live?.stop(); if (!over) { live?.frame(v, Math.min(.05, ms / 1000), ms); hang(v); }
    if (last || leaving) passage.draw?.(last ? v.f : 0, last && !over && hung() ? live!.door() : null); leaving = last && !over;
  };
  let leaving = false;
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; root.classList.toggle('seen', seen); if (!seen) live?.stop(); }, { rootMargin: '4% 0px' }).observe(view);
  // The graphics load once the page has settled, or as soon as the reader comes close.
  let asked = false, none = false; const load = () => { if (asked || !on) return; asked = true; import('../world/director').then(m => m.direct(root, stops)).then(l => { if (!l) { none = true; return; } live = flight.live = l; root.classList.add('live'); measure(); }).catch(() => { none = true; }); };
  /** How many of the rooms are built, from 0 to 1. Whoever asks wants to fly, so they are built now if they are not yet. */
  flight.ready = () => { load(); return !on || none || (live && !root.classList.contains('live')) ? 1 : stops.filter(s => s.dataset.ready !== undefined).length / N; };
  const close = new IntersectionObserver(([e]) => { if (e.isIntersecting) { close.disconnect(); load(); } }, { rootMargin: slim.matches ? '190% 0px' : '90% 0px' });
  // With a mouse there is usually time to prepare while the opening is being read. Phones wait until the rooms are close.
  const early = () => { if (matchMedia('(pointer:fine)').matches && !(navigator as any).connection?.saveData) setTimeout(load, document.documentElement.classList.contains('intro') ? 4200 : 1800); }; document.readyState === 'complete' ? early() : addEventListener('load', early);
  whenPinned(view, () => { on = true; root.dataset.scene = ''; root.dataset.on = 'ink'; marks.forEach(m => root.append(m)); measure(); show(now()); gsap.ticker.add(tick); close.observe(root); }, () => { on = false; delete root.dataset.scene; delete root.dataset.on; gsap.ticker.remove(tick); live?.stop(); wipe(stops, '--in'); wipe(words, 'opacity', 'visibility', 'transform'); marks.forEach((m, i) => { m.style.removeProperty('top'); homes[i].prepend(m); }); stops.forEach(s => s.classList.remove('on', 'open')); ScrollTrigger.refresh(); });
  new ResizeObserver(measure).observe(view); document.fonts.ready.then(measure);
  // An address that names a place on the flight: the browser looked for it before the places were set.
  const named = marks.find(m => m.id && `#${m.id}` === location.hash), fresh = (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type === 'navigate';
  if (named && fresh) { let moved = false; for (const e of ['wheel', 'touchstart', 'keydown']) addEventListener(e, () => { moved = true; }, { passive: true, once: true }); const go = () => { if (moved || !on) return; const y = named.getBoundingClientRect().top + scrollY, l = (window as any).lenis; l ? l.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y); }; go(); if (document.readyState !== 'complete') addEventListener('load', () => requestAnimationFrame(go), { once: true }); }
  tabbed(root, el => { const i = stops.findIndex(s => s.contains(el)); if (i < 0) return null; const v = now(), r = root.getBoundingClientRect(), held = r.top < 2 && r.bottom > H - 2; return held && v.i === i && v.n > .97 && v.f < .02 ? null : r.top + scrollY + (starts[i] + legs[i].hold * .5 - off) * H; });
  // Curio's screen shows a real level. "Play" brings the console closer and hands it the keys.
  const game = root.querySelector<HTMLElement>('[data-game]'), play = root.querySelector<HTMLAnchorElement>('[data-play-here]');
  if (game && play) { const cv = game.querySelector<HTMLCanvasElement>('canvas')!, start = game.querySelector<HTMLButtonElement>('[data-play]')!; play.addEventListener('click', e => { if (!live || slim.matches) return; e.preventDefault(); start.click(); cv.focus({ preventScroll: true }); root.classList.add('playing'); live?.play?.(true); }); const end = () => { root.classList.remove('playing'); live?.play?.(false); }; cv.addEventListener('blur', end); cv.addEventListener('keydown', e => { if (e.key === 'Escape') { cv.blur(); play.focus({ preventScroll: true }); } }); addEventListener('wheel', () => { if (root.classList.contains('playing')) cv.blur(); }, { passive: true }); }
  // The number under the globe comes from the same file as its points, so the two always agree.
  const count = root.querySelector<HTMLElement>('[data-fires]'); if (count) new IntersectionObserver((es, o) => { if (!es.some(e => e.isIntersecting)) return; o.disconnect(); fetch('/live/fires.json').then(r => r.json()).then((d: { total: number; to: string }) => { count.textContent = d.total.toLocaleString('en-GB'); const t = root.querySelector<HTMLElement>('[data-until]'), w = new Date(d.to); if (t) t.textContent = `${w.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}, ${d.to.slice(11, 16)} UTC`; if (Date.now() - w.getTime() < 2592e5) root.querySelector('[data-fresh]')!.textContent = ', renewed every day'; }).catch(() => {}); }, { rootMargin: '100% 0px' }).observe(root);
}
