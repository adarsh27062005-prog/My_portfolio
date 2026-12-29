import gsap from 'gsap';
import { covers } from './covers';
import { edges } from './edges';
import { keepPlace, navColour, reduced, watchHeight } from './shell';
import { flight } from './stage';
import { warm } from './warm';
import type { Live } from './world';

/** The live machine at the top of a project page. Until it is ready, its photograph stands there, taken at the same moment (START, the same numbers as in tools/rooms.py). */
const ORDER = ['retino', 'ifdcs', 'anomaly', 'curio', 'rail', 'casefile'], START = [.5, .66, .4, .47, .4, .24];
function machine() {
  const hero = document.querySelector<HTMLElement>('[data-hero]'); if (!hero || reduced) return;
  const k = ORDER.indexOf(hero.dataset.hero!), stage = hero.querySelector<HTMLElement>('[data-stage]')!; let live: Live | null = null, seen = true, t = 0; const at = START[k];
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (!seen) live?.stop(); }, { rootMargin: '4% 0px' }).observe(hero);
  gsap.ticker.add((_, ms) => { if (!live || !seen || document.hidden) return; t += ms / 1000; const down = Math.min(1, Math.max(0, scrollY / innerHeight)); live.frame({ i: 0, n: 1, h: 0, f: 0, p: Math.min(1, at + .012 * Math.sin(t * .7) + .3 * down) }, Math.min(.05, ms / 1000), ms); });
  const load = () => import('../world/director').then(m => m.direct(stage, [stage], k)).then(l => { if (!l) return; live = flight.live = l; const go = () => { if (stage.dataset.ready === undefined) { setTimeout(go, 60); return; } requestAnimationFrame(() => requestAnimationFrame(() => stage.classList.add('live'))); }; go(); }).catch(() => {});
  const soon = () => setTimeout(load, matchMedia('(pointer:fine)').matches ? 700 : 1200), start = () => document.readyState === 'complete' ? soon() : addEventListener('load', soon);   // after the turn of the page
  (document as any).prerendering ? document.addEventListener('prerenderingchange', start, { once: true }) : start();   // a page prepared in advance waits until it is opened
}

/** One square for every case. Few cases that went wrong stand open at the end of the last row; many are spread the way they came. */
function units(cv: HTMLCanvasElement) {
  const [total, off] = cv.dataset.units!.split(',').map(Number), x = cv.getContext('2d')!, wrong = new Set<number>(), open = total < 1000 && off > 0; let W = 0, H = 0, cols = 1, u = 1, d = 1, k = reduced ? 1 : 0, near = false;
  if (off < 0) wrong.add(-off - 1); else if (open) for (let i = total - off; i < total; i++) wrong.add(i); else { let s = total * 7 + 13; while (wrong.size < off) { s = (s * 16807) % 2147483647; wrong.add(s % total); } }
  const size = () => { W = cv.clientWidth; if (!W) return; d = Math.min(2, devicePixelRatio || 1); u = Math.min(W < 500 ? 34 : 54, Math.max(4, Math.sqrt(W * W * (total > 1000 ? .3 : .42) / total))); cols = Math.max(1, Math.round(W / u)); u = W / cols; H = Math.ceil(total / cols) * u; cv.style.height = `${H}px`; if (!near) return; cv.width = Math.round(W * d); cv.height = Math.round(H * d); draw(); };
  const draw = () => {
    x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H); if (!k) return; const ink = getComputedStyle(cv).color, a = u - Math.max(1, u * .16), front = k * 1.25 * cols; x.lineWidth = Math.max(1, Math.min(2.5, a * .08));
    for (let i = 0; i < total; i++) {
      const c = i % cols, r = Math.floor(i / cols), s = Math.min(1, Math.max(0, (front - c - Math.sin(r * 12.9) * cols * .06) / (cols * .16))); if (s <= 0) continue;
      const w = a * s, px = c * u + (a - w) / 2, py = r * u + (a - w) / 2, bad = wrong.has(i), more = bad && total > 1000 ? 1 : 0; if (bad && open) { x.strokeStyle = ink; x.strokeRect(px + x.lineWidth / 2, py + x.lineWidth / 2, w - x.lineWidth, w - x.lineWidth); } else { x.fillStyle = bad ? '#FF0051' : ink; x.fillRect(px - more, py - more, w + 2 * more, w + 2 * more); }
    }
  };
  new ResizeObserver(size).observe(cv.parentElement!); size(); new IntersectionObserver((es, o) => { if (!es[0].isIntersecting) return; o.disconnect(); near = true; size(); }, { rootMargin: '70% 0px' }).observe(cv); if (reduced) return;
  new IntersectionObserver((es, o) => { if (!es[0].isIntersecting) return; o.disconnect(); const t0 = performance.now(), run = (n: number) => { const v = Math.min(1, (n - t0) / 1100); k = 1 - (1 - v) ** 2; draw(); if (v < 1) requestAnimationFrame(run); }; requestAnimationFrame(run); }, { rootMargin: '0px 0px -18% 0px' }).observe(cv);
}

// In small steps, like the front page, so that the first touch is answered at once.
const steps = [machine, () => covers(reduced), () => edges(reduced), navColour, ...[...document.querySelectorAll<HTMLCanvasElement>('[data-units]')].map(c => () => units(c)), watchHeight, keepPlace, () => warm(reduced)];
const step = () => { steps.shift()!(); if (steps.length) setTimeout(step); }; step();
