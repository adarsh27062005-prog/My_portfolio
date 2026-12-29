import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { legs } from '../data/legs';
import { moment, tabbed, whenPinned, wipe } from './stage';
import { type Door, passage } from './world';
import { zoom } from './zoom';

const N = 120, span = (p: number, a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));

/**
 * One full turn as 120 cut-out frames. The files are fetched once; only the frames around the current angle, plus a coarse turn, stay decoded.
 * Two neighbours are blended per draw and nothing here reads layout while the page scrolls. The angle follows the scroll like a heavy object: it lags, then settles on a whole frame.
 */
export function winScene(reduced: boolean) {
  const root = document.querySelector<HTMLElement>('[data-win]'); if (!root) return;
  const $ = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!, cv = $<HTMLCanvasElement>('[data-cup]'), g = cv.getContext('2d')!, stage = $('[data-stage]');
  const small = matchMedia('(max-width:820px)').matches, step = small ? 2 : 1, COARSE = 6, KEEP = 16, blob: Blob[] = [], bmp: (ImageBitmap | undefined)[] = [], busy = new Set<number>(); let pos = 8, aim = 8, hand = 0, spin = 0, shown = -1, near = false;
  const wrap = (i: number) => ((i % N) + N) % N, far = (a: number, b: number) => { const d = Math.abs(wrap(a) - wrap(b)); return Math.min(d, N - d); }, have = (i: number) => { i = wrap(i); if (bmp[i]) return i; for (let d = 1; d < N / 2; d++) { if (bmp[wrap(i - d)]) return wrap(i - d); if (bmp[wrap(i + d)]) return wrap(i + d); } return -1; };
  const draw = () => {
    const x = Math.round(pos * 50) / 50; if (x === shown) return; const a = Math.floor(x / step) * step, t = (x - a) / step, i = have(a), j = have(a + step); if (i < 0) return; shown = x;
    g.globalCompositeOperation = 'copy'; g.globalAlpha = i === j ? 1 : 1 - t; g.drawImage(bmp[i]!, 0, 0, cv.width, cv.height);
    if (i !== j && t > .01) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = t; g.drawImage(bmp[j]!, 0, 0, cv.width, cv.height); }
  };
  const keep = (i: number, more = 0) => i % COARSE === 0 || i === 8 || far(i, pos) <= KEEP + more;   // asked for up to KEEP, held a little longer, so that none is opened and closed over and over
  const open = async (i: number) => { if (bmp[i] || busy.has(i) || !blob[i]) return; busy.add(i); try { const b = await createImageBitmap(blob[i], small ? { resizeWidth: 330, resizeHeight: 781 } : undefined); if (keep(i, 6)) { bmp[i] = b; if (far(i, pos) < 2 * COARSE) shown = -1; } else b.close(); } catch { /* its neighbour stands in */ } busy.delete(i); };
  const tend = () => {   // true once every frame around the angle is ready
    let all = true; const c = Math.round(pos / step) * step;
    for (let d = 0; d <= KEEP; d += step) for (const i of [wrap(c + d), wrap(c - d)]) if (!bmp[i]) { all = false; if (busy.size < 5) open(i); }
    for (let i = 0; i < N; i++) if (bmp[i] && !keep(i, 6)) { bmp[i]!.close(); bmp[i] = undefined; } return all;
  };
  const get = async (i: number) => { try { blob[i] = await (await fetch(`/trophy/${String(i).padStart(3, '0')}.webp`)).blob(); if (keep(i)) await open(i); } catch { /* same */ } };
  new IntersectionObserver(async ([e], io) => {
    if (!e.isIntersecting) return; io.disconnect(); await get(8); shown = -1; draw(); if (reduced) return;
    const all = [...Array(N / step).keys()].map(k => k * step).filter(i => i !== 8), order = [...all.filter(i => i % (2 * COARSE) === 0), ...all.filter(i => i % (2 * COARSE) && i % COARSE === 0), ...all.filter(i => i % COARSE)];
    let k = 0; await Promise.all([...Array(6)].map(async () => { while (k < order.length) await get(order[k++]); }));   // a coarse turn first, then the steps between
  }, { rootMargin: '220% 0px' }).observe(root);
  const prints = [...root.querySelectorAll<HTMLButtonElement>('[data-zoom]')], info = prints.map(b => ({ src: b.dataset.zoom!, w: +b.dataset.w!, h: +b.dataset.h!, alt: b.querySelector('img')!.alt })); prints.forEach((b, i) => { b.setAttribute('aria-label', 'Enlarge photo: ' + info[i].alt); b.onclick = () => zoom(info, i, b.querySelector('img')); });
  if (reduced) return;

  new IntersectionObserver(([e]) => { near = e.isIntersecting; }, { rootMargin: '30% 0px' }).observe(cv);
  // By hand: drag to turn, let go and it keeps going for a moment.
  let grab = false, last = 0; cv.addEventListener('pointerdown', e => { grab = true; last = e.clientX; spin = 0; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!grab) return; const d = (e.clientX - last) * -.28; last = e.clientX; hand += d; spin = spin * .6 + d * .4; });
  ['pointerup', 'pointercancel'].forEach(n => cv.addEventListener(n, () => { grab = false; }));
  let was = NaN, ready = false;
  gsap.ticker.add(() => {
    if (!near) return; if (!grab) { hand += spin; spin *= .95; if (Math.abs(spin) < .01) spin = 0; }
    const to = aim + hand, rest = to === was && !grab, goal = rest ? Math.round(to / step) * step : to; was = to;   // once nothing turns it any more, it comes to rest on a whole frame
    if (rest && ready && pos === goal && shown !== -1) return;
    pos = Math.abs(goal - pos) < .004 ? goal : pos + (goal - pos) * (rest ? .1 : .13); ready = tend(); draw();
  });

  const a = $('[data-a]'), b = $('[data-b]'), say = $('[data-say]'), more = $('[data-more]'), out = gsap.parseEase('power3.out'), io = gsap.parseEase('power2.inOut'), inn = gsap.parseEase('power2.in');
  let flat = false, now = 0, T = 2.3; const FLY = legs[legs.length - 1].fly, inside = $('[data-in]'); let wide = innerWidth, B = { al: 0, aw: 1, bl: 0, bw: 1 };
  const measure = () => { wide = stage.clientWidth; T = Math.max(.1, root.offsetHeight / stage.offsetHeight - 1); B = { al: a.offsetLeft, aw: a.offsetWidth, bl: b.offsetLeft, bw: b.offsetWidth }; };
  /** `q` counts screens. The first FLY of them are the last flight of the section above: the trophy stands in the envelope the camera flies into. */
  const render = (p: number) => {
    now = p; if (flat) return; const q = p * T, f = Math.min(1, q / FLY), k = io(span(q, FLY * .86, FLY + .5)), w = out(span(q, FLY * .84, FLY + .52)), t = span(q, FLY + .42, FLY + .78);
    stage.style.visibility = f <= .47 ? 'hidden' : ''; stage.style.pointerEvents = f < 1 ? 'none' : ''; root.dataset.on = f > .95 ? 'ink' : 'red'; if (f >= 1) stage.style.clipPath = '';
    inside.style.transform = f < 1 ? `scale(${(.4 + .6 * inn(span(f, .4, 1))).toFixed(4)})` : ''; inside.style.opacity = f < .72 ? span(f, .49, .7).toFixed(3) : '';
    aim = 8 - 120 * 1.5 * (1 - out(span(q, FLY * .4, FLY + .9))) + 26 * span(q, FLY + 1, T);
    cv.style.transform = `translate3d(${((1 - k) * 13.5).toFixed(3)}vw,0,0)`;
    // Both words come out from behind the trophy: neither shows on the other side of it.
    const mid = (36.5 + (1 - k) * 13.5) / 100 * wide, xa = (1 - w) * (mid - B.al), xb = (1 - w) * (mid - B.bl - B.bw); a.style.transform = `translate3d(${xa.toFixed(1)}px,0,0)`; b.style.transform = `translate3d(${xb.toFixed(1)}px,0,0)`; a.style.clipPath = w < 1 ? `inset(-20% ${Math.max(0, B.al + xa + B.aw - mid).toFixed(1)}px -20% -20%)` : ''; b.style.clipPath = w < 1 ? `inset(-20% -20% -20% ${Math.max(0, mid - B.bl - xb).toFixed(1)}px)` : '';
    [say, more].forEach((el, i) => { const q = out(span(t, i * .25, .75 + i * .25)); el.style.opacity = String(q); el.style.transform = `translate3d(0,${(1 - q) * 30}px,0)`; });
  };
  // The section above says in every frame where its envelope is open. Without its graphics the room opens as a diamond, like the one on top of the trophy.
  passage.draw = (f: number, door: Door) => { if (flat || f >= 1) { stage.style.clipPath = ''; return; } const d = io(span(f, .47, .99)) * 104; stage.style.clipPath = door ? `polygon(${door.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')})` : `polygon(50% ${50 - d}%,${50 + d}% 50%,50% ${50 + d}%,${50 - d}% 50%)`; };
  whenPinned(stage, () => { flat = false; root.dataset.scene = ''; render(now); }, () => { flat = true; delete root.dataset.scene; delete root.dataset.on; wipe([stage, inside, cv, a, b, say, more], 'clip-path', 'visibility', 'transform', 'opacity', 'pointer-events'); });
  ScrollTrigger.create({ trigger: root, start: 'top top', end: 'bottom bottom', onUpdate: s => render(s.progress), onRefresh: s => { measure(); render(s.progress); } });
  ScrollTrigger.create({ trigger: stage, start: 'top bottom', end: 'bottom top', onUpdate: s => { if (flat) aim = 8 + (s.progress - .42) * 190; } });   // on a phone everything is simply there and only the trophy turns
  tabbed(root, () => flat || now * T > FLY + .75 && now < .97 ? null : moment(root, (FLY + .85) / T));
}
