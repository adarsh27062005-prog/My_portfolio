/** Listens to the page and tells the score what to play: which room is on show, how fast the camera moves, and when words arrive. */
import { flight } from '../scripts/stage';
import { Score, type Place } from './score';

let ctx: AudioContext | null = null, score: Score | null = null, on = false, raf = 0;
const KEYS: Record<string, Place> = { win: 'win', google: 'google' };
const place = (): Place => {
  const w = flight.at; if (w) return w.y < 1.1 ? 'open' : (w.f > .5 ? w.next ?? 'win' : w.k) as Place; const mid = innerHeight * .5;
  for (const s of document.querySelectorAll<HTMLElement>('main > *')) { const r = s.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) return s.id === 'top' ? 'open' : KEYS[s.classList[0]] ?? 'rest'; } return 'rest';
};
let y = 0, v = 0, t0 = 0, was: Place | null = null, open: Element | null = null;
const listen = (t: number) => {
  if (!on || !score) return; raf = requestAnimationFrame(listen); const dt = Math.min(.1, (t - t0) / 1000 || .016), s = Math.abs(scrollY - y) / innerHeight / dt; t0 = t; y = scrollY; v += (Math.min(6, s) - v) * (1 - Math.exp(-dt * 7)); score.fly(v);
  const p = place(); if (p !== was) { if (was && p === 'win') score.arrive('win'); was = p; score.place(p); } const now = document.querySelector('[data-stop].open'); if (now !== open) { open = now; if (now) score.arrive(p); }
};
export const sounding = () => on;
/** Only ever called from a press of a button: browsers keep pages silent until then. */
export function sound(want: boolean) {
  if (want === on) return; on = want; if (want) { ctx ??= new AudioContext({ latencyHint: 'playback' }); score ??= new Score(ctx); ctx.resume(); y = scrollY; v = 0; was = null; open = document.querySelector('[data-stop].open'); score.volume(.62, 1.6); raf = requestAnimationFrame(listen); }
  else { cancelAnimationFrame(raf); score?.volume(0, .7); score?.rest(); setTimeout(() => { if (!on) ctx?.suspend(); }, 1800); }
  dispatchEvent(new CustomEvent('sound', { detail: want }));
}
export const stretch = (k: number | null) => { if (on) score?.stretch(k); };
export const tick = (n = 86, a = .035) => { if (on) score?.ping(n, a); };
document.addEventListener('visibilitychange', () => { if (!ctx || !on) return; document.hidden ? ctx.suspend() : ctx.resume(); });
