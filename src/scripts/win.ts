import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { moment, tabbed, whenPinned, wipe } from './stage';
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

  const a = $('[data-a]'), b = $('[data-b]'), say = $('[data-say]'), more = $('[data-more]'), out = gsap.parseEase('power3.out'), io = gsap.parseEase('power2.inOut');
  let flat = false, now = 0; const cx = 36.5;
  const render = (p: number) => {
    now = p; if (flat) return; const wide = io(span(p, 0, .25)) * 134, cy = 46 + 36 * (1 - io(span(p, .02, .34))), k = out(span(p, .1, .42)), t = span(p, .44, .58);
    // The room opens as a diamond, from the diamond on top of the trophy. It starts in the empty space under the links above and rises, so it never covers a line that is still being read.
    stage.style.clipPath = wide < 134 ? `polygon(${cx}% ${cy - wide}%,${cx + wide}% ${cy}%,${cx}% ${cy + wide}%,${cx - wide}% ${cy}%)` : ''; stage.style.visibility = p <= .001 ? 'hidden' : ''; root.dataset.on = wide > cy + 38 ? 'ink' : 'paper';
    aim = 8 - 120 * 1.5 * (1 - out(span(p, .06, .6))) + 26 * span(p, .72, 1);
    cv.style.transform = `translate3d(0,calc(${(1 - k) * 46}% + ${cy - 46}svh),0) scale(${1.16 - .16 * k})`;
    a.style.transform = `translate3d(${(1 - k) * 34}vw,0,0)`; b.style.transform = `translate3d(${(1 - k) * -30}vw,0,0)`; a.style.opacity = b.style.opacity = String(span(p, .16, .3));
    [say, more].forEach((el, i) => { const q = out(span(t, i * .25, .75 + i * .25)); el.style.opacity = String(q); el.style.transform = `translate3d(0,${(1 - q) * 30}px,0)`; });
  };
  whenPinned(stage, () => { flat = false; root.dataset.scene = ''; render(now); }, () => { flat = true; delete root.dataset.scene; delete root.dataset.on; wipe([stage, cv, a, b, say, more], 'clip-path', 'visibility', 'transform', 'opacity'); });
  ScrollTrigger.create({ trigger: root, start: 'top top', end: 'bottom bottom', onUpdate: s => render(s.progress), onRefresh: s => render(s.progress) });
  ScrollTrigger.create({ trigger: stage, start: 'top bottom', end: 'bottom top', onUpdate: s => { if (flat) aim = 8 + (s.progress - .42) * 190; } });   // on a phone everything is simply there and only the trophy turns
  tabbed(root, () => flat || now > .59 && now < .97 ? null : moment(root, .7)); const above = root.previousElementSibling as HTMLElement;
  tabbed(above, el => { const top = moment(root, 0); return !flat && scrollY > top ? Math.min(top, el.getBoundingClientRect().top + scrollY - innerHeight * .4) : null; });   // the scene lies over the end of the section above
}
