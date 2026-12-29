import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { GAP, glyph, outline, pen } from './letters';
import { Name } from './name';
import { inView } from './stage';
import { zoom, type Print } from './zoom';

const $ = <T extends Element>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!, $$ = <T extends Element>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v)), span = (v: number, a: number, b: number) => clamp((v - a) / (b - a));
const near = (el: Element, then: () => void, margin = '120% 0px') => new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); then(); } }, { rootMargin: margin }).observe(el);

/** The year stands still and changes with the entries. A red chip marks the one you are at. */
export function timeline(reduced: boolean) {
  const root = $<HTMLElement>('[data-time]'); if (!root || reduced) return; const list = $<HTMLElement>('[data-groups]', root), yrs = $$<HTMLElement>('[data-yr]', root), ens = $$<HTMLElement>('[data-en]', root), chip = $<HTMLElement>('[data-chip]', root);
  // The last digit of the year. Its box is shared: while the year changes, the new digit grows from below and the old one gives way.
  const num = $<SVGElement>('.num4', root), old4 = $<SVGPathElement>('[data-last]', num), new4 = $<SVGPathElement>('[data-next]', num), ends = [...num.dataset.ends!], BW = 560, BH = 162, gap = BH * GAP, dw = (BW - gap * 3) / 4, ink = pen(BW, BH, 4);
  // The picture under the year belongs to the entry you are at. The next one is wiped in the way you are going.
  const frame = $<HTMLElement>('[data-view]', root), pic = (n: number) => { const p = ens[n]?.dataset.pic; return p && p !== 'open' ? `/img/${p}` : ''; }; let ready = false, held = '';
  const cap = $<HTMLElement>('[data-cap]', root), words = ens.map(e => $('.what', e).textContent!);
  const show = (n: number, back: boolean) => {
    cap.textContent = words[n]; if (!ready) return; const src = pic(n); frame.classList.toggle('open', ens[n].dataset.pic === 'open'); [n + 1, n - 1, n + 2].forEach(k => { if (pic(k)) new Image().src = pic(k); }); if (src === held) return; held = src;
    const old = [...frame.children] as HTMLElement[]; old.slice(0, -2).forEach(o => o.remove()); if (!src) { old.forEach(o => o.classList.add(back ? 'l' : 'r')); setTimeout(() => old.forEach(o => o.remove()), 820); return; }
    const im = new Image(800, 500); im.alt = ''; im.src = src; im.className = back ? 'r' : 'l'; frame.append(im); im.decode().catch(() => {}).then(() => { im.getBoundingClientRect(); im.className = ''; setTimeout(() => old.forEach(o => o.remove()), 820); });
  };
  const roll = { f: 0 }; let top = 0, E: number[] = [], now = -1, H = 0, at = 0, goal = -1, long = 0, by = -1, soon = 0;
  const size = () => { H = innerHeight; const b = list.getBoundingClientRect().top; top = b + scrollY; long = list.offsetHeight; E = ens.map(e => e.getBoundingClientRect().top - b); };
  const paint = () => {
    const k = clamp(Math.floor(roll.f + .001), 0, ends.length - 1), q = clamp((roll.f - k) * 1.06 - .03, 0, 1), g = gap * Math.min(1, q * 9, (1 - q) * 9), h = (BH - g) * q, put = (p: SVGPathElement, c: string | undefined, y: number, v: number) => p.setAttribute('d', c && v > 1.5 ? outline(glyph(c, dw, v, ink), (dw + gap) * 3, y) : '');
    put(old4, ends[k], 0, BH - g - h); put(new4, ends[k + 1], BH - h, h);
  };
  const render = () => {
    // On a phone the line lies at .38 of the screen. Beside the list everything has to pass while the picture stands still, so the line sinks from .5 to .84.
    if (innerWidth <= 820) at = scrollY + H * .38 - top; else { const a = top - H * .5; at = clamp((scrollY - a) / Math.max(200, long - H * .34)) * long; }
    let n = 0; while (n < ens.length - 1 && at > E[n + 1] - 12) n++; if (by >= 0) n = by; const k = yrs.indexOf(ens[n].closest('[data-yr]')!);
    // The roll runs on its own clock, so it always ends on a whole digit wherever the scroll stops.
    if (k !== goal) { if (goal < 0) roll.f = k; else gsap.to(roll, { f: k, duration: .95, ease: 'power3.out', overwrite: true, onUpdate: paint }); goal = k; }
    paint();
    if (n !== now) { ens[now]?.removeAttribute('data-on'); ens[n].setAttribute('data-on', ''); const back = n < now; now = n; clearTimeout(soon); if (innerWidth <= 820) show(n, back); else soon = window.setTimeout(() => show(n, back), 90); chip.style.transform = `translate3d(0,${E[n]}px,0)`; }
  };
  const all = () => { size(); render(); };
  ens.forEach((e, i) => e.addEventListener('pointerenter', p => { if (p.pointerType === 'mouse' && innerWidth > 820) { by = i; render(); } })); list.addEventListener('pointerleave', () => { if (by >= 0) { by = -1; render(); } });   // the one under the mouse, as long as it is there
  all(); document.fonts.ready.then(all); addEventListener('resize', all); ScrollTrigger.create({ trigger: root, start: 'top bottom', end: 'bottom top', onUpdate: render, onRefresh: all }); near(root, () => { ready = true; show(Math.max(0, now), false); });
}

/** The pile deals out whichever certificate the list is on. */
export function certificates(reduced: boolean) {
  const root = $<HTMLElement>('[data-certs]'); if (!root) return; const rows = $$<HTMLButtonElement>('[data-row]', root), pile = $<HTMLElement>('[data-pile]', root), cards = $$<HTMLImageElement>('img', pile); let cur = 0, z = cards.length + 1;
  const prints: Print[] = rows.map(b => ({ src: b.dataset.full!, w: +b.dataset.w!, h: +b.dataset.h!, alt: `Certificate: ${b.dataset.n}, ${b.dataset.by}`, title: b.dataset.n, by: b.dataset.by }));
  const pick = (i: number) => {
    if (i === cur) return; cur = i; rows.forEach((r, j) => r.toggleAttribute('data-on', j === i)); const c = cards[i], s = getComputedStyle(c), v = (n: string) => s.getPropertyValue(n), rest = `translate(calc(-50% + ${v('--dx')}),calc(-50% + ${v('--dy')})) rotate(${v('--r')})`; c.getAnimations().forEach(a => a.cancel());
    if (reduced || !pile.offsetParent) { c.style.zIndex = String(z++); return; }
    const out = `translate(calc(-50% + 58%),-56%) rotate(${parseFloat(v('--r')) + 9}deg)`; c.animate([{ transform: rest }, { transform: out }], { duration: 230, easing: 'cubic-bezier(.3,0,.6,1)', fill: 'forwards' }).onfinish = () => { c.style.zIndex = String(z++); c.getAnimations().forEach(a => a.cancel()); c.animate([{ transform: out }, { transform: rest }], { duration: 620, easing: 'cubic-bezier(.16,1,.3,1)' }); };
  };
  const open = (i: number) => zoom(prints, i, pile.offsetParent ? cards[i] : rows[i].querySelector<HTMLImageElement>('.th'), pick);
  rows.forEach((r, i) => { r.addEventListener('pointerenter', e => e.pointerType === 'mouse' && pick(i)); r.addEventListener('focus', () => pick(i)); r.onclick = () => open(i); }); pile.onclick = () => open(cur);
  $$<HTMLButtonElement>('[data-cert]').forEach(b => { const i = rows.findIndex(r => r.dataset.full!.endsWith(`/${b.dataset.cert}.webp`)); b.onclick = () => zoom(prints, i, null, pick); });   // the two internships link to theirs
  // The pile is thrown down once, from beyond the edge of the page, when it first comes into view.
  if (!reduced && pile.offsetParent) { cards.forEach(c => { c.style.visibility = 'hidden'; }); near(pile, () => cards.forEach((c, i) => { const s = getComputedStyle(c), r = parseFloat(s.getPropertyValue('--r')), k = cards.length - 1 - i; c.style.visibility = ''; c.animate([{ transform: `translate(${92 + k * 7}%,${20 + k * 7}%) rotate(${r + 34}deg)` }, { transform: s.transform }], { duration: 900, delay: k * 70, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }); }), '-25% 0px'); }
}

/** The close: the signature is written, and the name grows out of the foot of the page. */
export function closing(reduced: boolean) {
  const root = $<HTMLElement>('[data-end]'); if (!root) return; const mark = $<SVGElement>('[data-mark]', root), el = $<HTMLElement>('[data-name]', root), name = new Name(el), copy = $<HTMLButtonElement>('[data-copy]', root), was = copy.textContent;
  copy.onclick = async () => { try { await navigator.clipboard.writeText(copy.dataset.copy!); copy.textContent = 'Copied'; } catch { copy.textContent = 'Copying is blocked here'; } setTimeout(() => { copy.textContent = was; }, 2200); };
  if (reduced) { name.rests(); mark.classList.add('on'); return; } near(mark, () => mark.classList.add('on'), '0px 0px -18% 0px'); name.live();
  const out = gsap.parseEase('power3.out'), seen = inView(el), rise = (p: number) => { name.grow = name.grow.map((_, i) => out(span(p, i * .075, .6 + i * .075))); name.dirty = true; }; rise(0);
  ScrollTrigger.create({ trigger: el, start: 'top bottom', end: () => `+=${Math.min(innerHeight * .6, el.offsetHeight + 150)}`, onUpdate: s => rise(s.progress), onRefresh: s => rise(s.progress) });
  gsap.ticker.add((_, ms) => { if (seen.on && name.step(ms / 1000)) name.draw(); });
}
