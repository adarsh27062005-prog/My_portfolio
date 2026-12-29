/** The page as a film: the camera flies by itself, from wherever the reader is to the contact, with the sound on. Any key, wheel or touch hands the page back at that very place. */
import { deck } from './deck';
import { flight } from './stage';

const clamp = (v: number, a = 0, b = 1) => v < a ? a : v > b ? b : v, clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
let stop: (() => void) | null = null; export const playing = () => !!stop, end = () => stop?.();

/** Where the film is at which second: places on the page, each with the seconds it takes to get there from the one before. */
function script() {
  const H = innerHeight, max = document.documentElement.scrollHeight - H, top = (s: string) => { const e = document.querySelector<HTMLElement>(s); return e ? e.getBoundingClientRect().top + scrollY : null; }, out: [number, number][] = [[0, 0]], add = (y: number | null, s: number) => { if (y !== null && y > out.at(-1)![0] + 1) out.push([Math.min(y, max), s]); };
  const open = document.querySelector<HTMLElement>('[data-open]'), stage = open?.querySelector<HTMLElement>('[data-stage]'); if (open && stage) { const all = open.offsetHeight - stage.offsetHeight, main = Math.max(0, all - (innerWidth > 820 ? .7 * H : 0)); add(.03 * main, 1.4); add(main * .5, 3.4); add(main * .84, 3.6); add(main, 2); }
  flight.cues().forEach(([y, s]) => add(y, s));
  document.querySelectorAll<HTMLElement>('[data-film]').forEach(e => { const r = e.getBoundingClientRect(); for (const c of e.dataset.film!.split(',')) { const [s, k] = c.trim().split(' ').map(Number); add(r.top + scrollY + k * (r.height - H), s); } });   // seconds, then how far through the section
  add(max, 2.6); return out;
}
/** One smooth line through all of them that never turns back (Fritsch and Carlson, 1980). */
function curve(cues: [number, number][]) {
  const t: number[] = [], y = cues.map(c => c[0]); cues.reduce((a, c, i) => t[i] = a + c[1], 0); const n = t.length, d = t.slice(1).map((v, i) => (y[i + 1] - y[i]) / (v - t[i])), m = y.map((_, i) => !i || i === n - 1 ? 0 : (2 * d[i - 1] * d[i]) / Math.max(1e-9, d[i - 1] + d[i]));
  return { length: t[n - 1], at(s: number) { let i = 0; while (i < n - 2 && t[i + 1] <= s) i++; const h = t[i + 1] - t[i], u = clamp((s - t[i]) / h), a = u * u, b = a * u; return (2 * b - 3 * a + 1) * y[i] + (b - 2 * a + u) * h * m[i] + (3 * a - 2 * b) * y[i + 1] + (b - a) * h * m[i + 1]; } };
}
/** How long it runs from the top, and where it is at a given second. */
export const length = () => curve(script()).length, where = (t: number) => curve(script()).at(t);

export async function play(opener?: HTMLElement | null) {
  if (stop) return stop(); const page = document.documentElement, fine = matchMedia('(pointer:fine)').matches; let live = true, raf = 0, still = 0, quiet = false;
  const ear = await import('../sound/ear'); if (!ear.sounding()) { quiet = true; ear.sound(true); }
  const over = (e?: Event) => {
    if (!live || (e instanceof KeyboardEvent && /^(Control|Shift|Alt|Meta|Audio|Volume|Media)/.test(e.key)) || (e?.target as HTMLElement | null)?.closest?.('[data-deck]')) return; live = false; stop = null; cancelAnimationFrame(raf); clearTimeout(still); page.classList.remove('film', 'still'); flight.live?.aim(null); if (quiet) ear.sound(false); deck.hide();
    for (const t of WAKE) removeEventListener(t, over, true); removeEventListener('pointermove', move); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); if (!e) opener?.focus({ preventScroll: true });
  }, WAKE = ['wheel', 'touchstart', 'keydown', 'mousedown'] as const;
  const hush = (s = 1.6) => { page.classList.remove('still'); clearTimeout(still); still = window.setTimeout(() => page.classList.add('still'), s * 1000); }, move = (e: PointerEvent) => { if (Math.abs(e.movementX) + Math.abs(e.movementY) > 2) hush(); };
  stop = () => over(); page.classList.add('film'); deck.show('Playing. Any key stops it', () => over()); hush(4.6);
  if (fine && page.requestFullscreen) { await page.requestFullscreen({ navigationUI: 'hide' }).then(() => new Promise(r => setTimeout(r, 650))).catch(() => {}); if (!live) return; }
  for (const t of WAKE) addEventListener(t, over, { capture: true, passive: true }); addEventListener('pointermove', move);
  // The rooms are built before it starts, so that nothing stutters on the way. A slow computer does not wait forever.
  for (let k = flight.ready(), from = performance.now(), n = 0; k < 1 && performance.now() - from < 1e4; k = flight.ready()) { if (n++ === 2) deck.note('Building the rooms'); deck.run(k); hush(4.6); await new Promise(r => setTimeout(r, 120)); if (!live) return; }
  deck.note('Playing. Any key stops it'); hush(4.6);
  const line = curve(script()), l = (window as any).lenis as { scrollTo(y: number, o: object): void } | null, put = (y: number) => l ? l.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y); let t = 0; { let a = 0, b = line.length; const y = scrollY; if (y > 8) { for (let i = 0; i < 40; i++) { const c = (a + b) / 2; line.at(c) < y ? a = c : b = c; } t = a; } if (t > line.length - 3) t = 0; }
  let last = performance.now(), sec = -1, soft = 0; const run = (n: number) => {
    if (!live) return; raf = requestAnimationFrame(run); const dt = Math.min(.05, (n - last) / 1000); last = n; soft = Math.min(1, soft + dt / .8); t += dt * soft; put(line.at(t)); deck.run(t / line.length); const s = Math.floor(t); if (s !== sec) { sec = s; deck.clock(`${clock(s)} of ${clock(line.length)}`); if (s >= 4) deck.note('Playing'); }
    flight.live?.aim(Math.sin(n / 2100) * .5, Math.sin(n / 2900) * .28); if (t >= line.length + .4) over();
  }; raf = requestAnimationFrame(run);
}
