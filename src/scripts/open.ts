import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Name } from './name';
import { LEAVE } from '../data/legs';
import { whenPinned, wipe } from './stage';

const mix = (a: number, b: number, t: number) => a + (b - a) * t, clamp = (v: number, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a)), io = gsap.parseEase('power3.inOut'), inn = gsap.parseEase('power2.in'), out = gsap.parseEase('power3.out');

export function openScene(reduced: boolean) {
  const root = document.querySelector<HTMLElement>('[data-open]'); if (!root) return;
  const $ = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!, stage = $('[data-stage]'), ground = $('[data-ground]'), print = $('[data-print]'), card = $('[data-card]'), me = $('[data-me]'), both = [...root.querySelectorAll<HTMLElement>('[data-me]')], frame = $('[data-frame]'), shot = $('[data-shot]'), sig = root.querySelector<SVGElement>('[data-sig]')!;
  const texts = [$('[data-line]'), $('[data-side]')], late = [$('[data-bio]'), $('[data-facts]')], el = $('[data-name]'), name = new Name(el);
  if (reduced) { name.rests(); return; }
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches; let live = false, p = 0, F = { l: 0, t: 0, r: 0, b: 0, c: 0 }, M = { x: 0, y: 0, s: 1 }, vw = 0, vh = 0, A = { l: 0, t: 0, w: 1, h: 1 }, K = { l: 0, t: 0, r: 1, b: 1 }, box = { up: 0, down: 0, out: 0 }, gone = false, small = false, u = 0, D = 1, L = 0, V = { x: 0, y: 0 }, at: { x: number; y: number }[] = []; const pass = [print, sig, late[0], late[1]];
  const CHIN = .7;   // the chin in parts of the portrait's height; at rest the letters begin right under it

  // Where the portrait has to land. Both ends are measured from the layout, so any screen works.
  const measure = () => {
    vw = innerWidth; small = vw <= 820; me.style.transform = ''; wipe([sig, ...late], 'transform'); const s = stage.getBoundingClientRect(), f = frame.getBoundingClientRect(), a = me.getBoundingClientRect(), b = shot.getBoundingClientRect(); vh = ground.offsetHeight;
    F = { l: f.left - s.left, t: f.top - s.top, r: f.right - s.left, b: f.bottom - s.top, c: parseFloat(getComputedStyle(frame).getPropertyValue('--cut')) * 16 || 20 };
    M = { x: b.left - a.left, y: b.top - a.top, s: b.width / a.width };
    // The print in parts of the portrait's own size, so both travel as one thing.
    A = { l: a.left - s.left, t: a.top - s.top, w: a.width, h: a.height }; K = { l: (f.left - b.left) / b.width, t: (f.top - b.top) / b.height, r: (f.right - b.left) / b.width, b: (f.bottom - b.top) / b.height };
    Object.assign(card.style, { left: '0', top: '0', width: `${F.r - F.l}px`, height: `${F.b - F.t}px` });
    // The way out: how long the stage is held, how much of that the camera needs to leave, and the point it flies at, seen from each thing it passes.
    D = Math.max(1, root.offsetHeight - stage.offsetHeight); L = small ? 0 : LEAVE * vh; V = { x: vw * .62, y: vh * .5 }; at = pass.map(e => { const r = e.getBoundingClientRect(); return { x: V.x - (r.left - s.left), y: V.y - (r.top - s.top) }; });
    // How far the letters have to rise to leave the screen.
    const n = el.getBoundingClientRect(); box = { up: n.top - s.top, down: Math.max(s.height, innerHeight) - (n.bottom - s.top), out: n.left - s.left }; name.dirty = true;
  };
  // The letters in the middle go first. On a phone the words under the name leave before the letters come down over them.
  const rise = (i: number) => { const a = (small ? .05 : .035) + Math.abs(i - 2.5) * .014; return span(p, a, a + .29); };
  const render = () => {
    if (!live) return;
    const away = inn(span(p, 0, small ? .05 : .1)); texts.forEach((t, i) => { t.style.opacity = String(1 - away); t.style.transform = `translate3d(${(i ? 1 : -1) * away * 5}vw,0,0)`; if (i) t.style.visibility = away > .99 ? 'hidden' : ''; });   // the h1 stays readable for screen readers
    name.dirty = true; gone = p > .43; el.style.visibility = ground.style.visibility = gone ? 'hidden' : ''; el.style.pointerEvents = p > .02 ? 'none' : ''; if (p > .02) name.at = -1;
    const e = io(span(p, .05, .46)), s = mix(1, M.s, e);
    both.forEach(m => { m.style.transformOrigin = e > 0 ? '0 0' : ''; m.style.transform = e > 0 ? `translate3d(calc(-50% + ${M.x * e}px),${M.y * e}px,0) scale(${s})` : ''; });
    // In front of the letters: the head down to the chin, then more and more of the neck and the shirt, until it is the print.
    print.style.visibility = p > .015 ? 'visible' : '';
    if (p > .015) {
      const x = A.l + M.x * e, y = A.t + M.y * e, w = A.w * s, h = A.h * s, l = x + K.l * w, t = y + K.t * h, r = x + K.r * w, b = y + mix(CHIN, K.b, e) * h, c = F.c * s / M.s * e, o = io(span(p, .235, .42));
      print.style.clipPath = `polygon(${l}px ${t}px,${r - c}px ${t}px,${r}px ${t + c}px,${r}px ${b}px,${l + c}px ${b}px,${l}px ${b - c}px)`; card.style.visibility = o > 0 ? '' : 'hidden'; card.style.transform = `translate3d(${l}px,${mix(b, t, o)}px,0) scale(${s / M.s})`;
    }
    root.dataset.on = rise(5) > .64 ? 'ink' : 'paper'; sig.style.setProperty('--p', span(p, .4, .84).toFixed(4));
    const s0 = small ? .36 : .53; late.forEach((b, i) => { const k = out(span(p, s0 + i * .05, s0 + .14 + i * .05)); b.style.opacity = String(k); if (!u) b.style.transform = `translate3d(0,${(1 - k) * 34}px,0)`; });
    // The camera sets off. It passes the print on its right, the words on both sides, and flies on into the dark, where the first machine waits.
    if (!L) return; const d = u ** 1.7; stage.style.backgroundColor = u ? `rgb(20 18 60/${(1 - span(u, 0, .3)).toFixed(3)})` : ''; stage.style.visibility = u >= .99 ? 'hidden' : '';
    pass.forEach((e, i) => { if (!u) { e.style.transformOrigin = ''; if (i < 2) e.style.transform = ''; return; } const near = i < 2 ? .5 : .8, s = 1 / (1 - near * d), x = i === 3 ? .1 * d * vw : -(i < 2 ? .8 * d : .3 * d * d) * vw; e.style.transformOrigin = `${at[i].x.toFixed(1)}px ${at[i].y.toFixed(1)}px`; e.style.transform = `translate3d(${x.toFixed(1)}px,0,0) scale(${s.toFixed(4)})`; e.style.opacity = (1 - span(u, i < 2 ? .86 : .4, i < 2 ? .98 : .75)).toFixed(3); });
  };
  const go = (q: number) => { p = clamp(q * D / Math.max(1, D - L)); u = L ? clamp((q * D - D + L) / L) : 0; render(); };
  whenPinned(stage, () => { live = true; root.dataset.scene = ''; measure(); render(); }, () => {
    live = gone = false; delete root.dataset.scene; delete root.dataset.on; name.draw(); wipe([...texts, ...late, ...both, ground, print, sig, el], 'opacity', 'transform', 'transform-origin', 'visibility', 'clip-path', 'pointer-events', '--p'); wipe([stage], 'background-color', 'visibility');
  });
  const st = ScrollTrigger.create({ trigger: root, start: 'top top', end: () => `+=${Math.max(1, root.offsetHeight - stage.offsetHeight)}`, onUpdate: s => go(s.progress), onRefresh: s => { if (live) go(s.progress); } });
  let lastW = innerWidth; addEventListener('resize', () => { if (innerWidth === lastW && !fine) return; lastW = innerWidth; if (live) { measure(); go(st.progress); } });

  // The name arrives once. Whoever comes back to a place further down finds it standing there.
  const wait = document.documentElement.classList.contains('intro') ? 1.7 : .12; let t0 = -1, came = false; name.fold();
  gsap.ticker.add((t, ms) => {
    if (gone) return; const now = performance.now() / 1000;
    if (!came) { if (p > .01 || !live) { came = true; name.unfold(); } else { if (now < wait) return; if (t0 < 0) t0 = t; came = name.arrive(t - t0); } name.live(); }
    if (name.step(ms / 1000)) name.draw(live && p > .02 ? rise : undefined, box.up, box.down, box.out);
  });
}
