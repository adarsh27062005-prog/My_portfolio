/** What every page shares: smooth scrolling, the menu bar, the titles, and figures that load when the reader gets near them. */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { hold } from './zoom';

gsap.registerPlugin(ScrollTrigger);
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, page = document.documentElement;
const $ = <T extends Element>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
export const $$ = <T extends Element>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];

// Smooth scrolling for wheels only. Touch and reduced motion keep the native scroll.
let lenis: Lenis | null = null;
if (!reduced && matchMedia('(pointer: fine)').matches) {
  lenis = new Lenis({ lerp: .12, anchors: true }); lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis!.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
}
(window as any).lenis = lenis;

// The bar takes the colour of whatever sits under it. A pinned scene changes ground while it plays, so it reports its own.
export function navColour() {
  const bar = $<HTMLElement>('[data-nav]'); if (!bar) return;
  let grounds: HTMLElement[] = []; const here = new Set<Element>();
  const tint = () => { const top = grounds.filter(g => here.has(g)).at(-1); if (top) bar.dataset.on = top.dataset.on ?? top.dataset.theme; };   // the last one lies on top
  // Both margins in per cent: a mix with pixels turns negative on a short screen, and Safari then reports nothing at all.
  const io = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? here.add(e.target) : here.delete(e.target)); tint(); }, { rootMargin: '-4.5% 0px -94.5% 0px' });
  const says = new MutationObserver(tint);   // a scene may change its ground after the last scroll event, for instance after a jump
  const gather = () => { io.disconnect(); says.disconnect(); here.clear(); grounds = $$<HTMLElement>('[data-scene], main [data-theme], footer[data-theme]').filter(s => !s.parentElement!.closest('[data-scene]')); grounds.forEach(s => { io.observe(s); if ('scene' in s.dataset) says.observe(s, { attributes: true, attributeFilter: ['data-on'] }); }); };
  gather(); let w = innerWidth, h = innerHeight; addEventListener('resize', () => { if (innerWidth !== w || Math.abs(innerHeight - h) > 130) { w = innerWidth; h = innerHeight; gather(); } });   // scenes come and go with the layout
  addEventListener('scroll', tint, { passive: true });
}
// If anything ever changes the length of the page (late fonts, larger text), the scroll scenes measure again.
export function watchHeight() {
  const main = $<HTMLElement>('main'); if (!main || reduced) return; let h = main.offsetHeight, wait = 0;
  new ResizeObserver(() => { if (Math.abs(main.offsetHeight - h) < 2) return; h = main.offsetHeight; clearTimeout(wait); wait = window.setTimeout(() => ScrollTrigger.refresh(), 250); }).observe(main);
}
// Turning a phone or a tablet changes the length of every section. The reader stays where they were by section, not by pixel.
export function keepPlace() {
  const marks = $$<HTMLElement>('main > *, [data-at], body > footer'), tops = () => [...marks.map(m => m.getBoundingClientRect().top + scrollY), page.scrollHeight]; let w = innerWidth, h = innerHeight, i = 0, k = 0, noting = 0, turning = 0; const mouse = matchMedia('(pointer:fine)').matches;   // on a phone the height changes with the browser's bars, and nothing should move
  const note = () => { noting = 0; if (turning) return; const T = tops(); i = 0; while (i < marks.length - 1 && T[i + 1] <= scrollY + 2) i++; k = (scrollY - T[i]) / Math.max(1, T[i + 1] - T[i]); };
  note(); addEventListener('scroll', () => { clearTimeout(noting); noting = window.setTimeout(note, 160); }, { passive: true });
  addEventListener('resize', () => {
    if (innerWidth === w && (!mouse || innerHeight === h)) return; w = innerWidth; h = innerHeight; clearTimeout(turning);
    turning = window.setTimeout(() => { ScrollTrigger.refresh(); const T = tops(), y = T[i] + (T[i + 1] - T[i]) * k; lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y); setTimeout(() => { turning = 0; }, 300); }, 130);
  });
}
// Out of the way while reading down, back as soon as the reader scrolls up.
let lastY = 0; const nav = $<HTMLElement>('[data-nav]');
const over = () => nav?.classList.toggle('over', scrollY > 24); over();
addEventListener('scroll', () => { const y = scrollY; over(); if (Math.abs(y - lastY) < 8) return; nav?.classList.toggle('away', y > lastY && y > innerHeight * .5); lastY = y; }, { passive: true });
const menu = $<HTMLDialogElement>('[data-menu]'), open = $<HTMLButtonElement>('[data-menu-open]');
if (menu && open) {
  hold(menu);
  open.onclick = () => { menu.showModal(); open.setAttribute('aria-expanded', 'true'); lenis?.stop(); };
  menu.addEventListener('close', () => { open.setAttribute('aria-expanded', 'false'); lenis?.start(); });
  $$('a, [data-menu-close]', menu).forEach(a => a.addEventListener('click', () => menu.close()));
}

// Titles come in once, behind an edge of light.
const seen = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; seen.unobserve(e.target); e.target.classList.add('seen'); setTimeout(() => e.target.classList.add('done'), 1700); }), { rootMargin: '0px 0px -12% 0px' });
$$('.t').forEach(t => seen.observe(t));

// Figures load only when the reader gets near them.
const figs: Record<string, () => Promise<{ mount: (el: HTMLElement, reduced: boolean) => unknown }>> = {
  rule: () => import('./figures/rule'), heat: () => import('./figures/heat'), sheet: () => import('./figures/sheet'),
  curio: () => import('./figures/curio'), rail: () => import('./figures/rail'), email: () => import('./figures/email'),
};
const near = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; near.unobserve(e.target); const el = e.target as HTMLElement; figs[el.dataset.fig!]?.().then(m => m.mount(el, reduced));
}), { rootMargin: '90% 0px' });
$$('[data-fig]').forEach(f => near.observe(f));

// Hands instead of a mouse. Nothing of it is loaded before its button is pressed, and whoever comes from another page of this site with their hands on keeps them on.
const hands = (from: HTMLElement | null, quiet = false) => import('../hands/hands').then(m => m.start(from, quiet)).catch(() => {});
$$<HTMLButtonElement>('[data-hands-open]').forEach(b => b.addEventListener('click', () => hands(b)));
$$<HTMLButtonElement>('[data-play-film]').forEach(b => b.addEventListener('click', () => import('./film').then(m => m.play(b))));
const tones = $$<HTMLButtonElement>('[data-sound-on]'); tones.forEach(b => b.addEventListener('click', () => Promise.all([import('../sound/ear'), import('./deck')]).then(([s]) => s.sound(!s.sounding()))));
addEventListener('sound', e => tones.forEach(b => { b.textContent = (e as CustomEvent<boolean>).detail ? 'Turn off the sound' : 'Turn on the sound'; }));
const resume = () => { try { if (sessionStorage.hands) hands(null, true); } catch {} };
(document as any).prerendering ? document.addEventListener('prerenderingchange', resume, { once: true }) : resume();   // the browser may prepare a page before anyone asks for it

// Into a project: the machine on this page turns into the one that opens the next page. The browser does the rest (see "Pages" in global.css).
$$<HTMLAnchorElement>('a[href^="/work/"]').forEach(a => a.addEventListener('click', e => {
  const from = a.matches('[data-next]') ? a : a.closest('[data-world]') ? $<HTMLElement>('[data-view]') : null; if (!from || a.hash || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
  const line = a.closest('[data-stop]')?.querySelector<HTMLElement>('.line'); from.style.viewTransitionName = 'stage'; line?.style.setProperty('view-transition-name', 'line'); try { sessionStorage.stage = 1; } catch {}
  addEventListener('pageshow', () => { from.style.viewTransitionName = ''; line?.style.removeProperty('view-transition-name'); }, { once: true });
}));
