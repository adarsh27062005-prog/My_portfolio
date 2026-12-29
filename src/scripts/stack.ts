import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { at } from '../data/stack';
import { moment, tabbed, whenPinned, wipe, withPicture } from './stage';

const span = (p: number, a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));

/** Six slabs in a pile. Scrolling lifts them off one by one; only transforms and opacity move. */
export function stackScene(reduced: boolean) {
  const root = document.querySelector<HTMLElement>('[data-stack]'); if (!root) return;
  const $ = <T extends HTMLElement>(s: string, r: ParentNode = root) => r.querySelector<T>(s)!, $$ = <T extends HTMLElement>(s: string, r: ParentNode = root) => [...r.querySelectorAll<T>(s)];
  const stage = $('[data-stage]'), slabs = $$('[data-slab]'), faces = slabs.map(s => $('[data-face]', s)), tools = $$<HTMLButtonElement>('.tool'), name = $('[data-tool]'), where = $('[data-where]'), N = slabs.length;
  let live = false; slabs.forEach((s, i) => withPicture($<HTMLImageElement>('img', s), faces[i]));
  const pick = (t: HTMLButtonElement) => {
    if (t.getAttribute('aria-pressed') === 'true') return; tools.forEach(x => x.setAttribute('aria-pressed', String(x === t)));
    if (!live) { $$('.uses li').forEach(l => l.toggleAttribute('data-on', false)); const s = slabs.find(x => x.contains(t))!; $$('.uses li', s)[$$('.tool', s).indexOf(t)].toggleAttribute('data-on', true); return; }
    const list = t.dataset.use!.split(' ').map(k => at[k]); name.textContent = t.textContent; where.replaceChildren(...list.flatMap(([n, h], i) => { const a = document.createElement('a'); a.href = h; a.textContent = n; return i ? [i === list.length - 1 ? ' and ' : ', ', a] : [a]; }));
  };
  tools.forEach(t => { t.addEventListener('pointerenter', e => e.pointerType === 'mouse' && pick(t)); t.addEventListener('focus', () => pick(t)); t.addEventListener('click', () => pick(t)); });
  if (reduced) return;

  const names = $$<HTMLButtonElement>('[data-names] button'), chip = $('[data-chip]'), spare = $('.spare'), hint = $('.out .s'), foot = [$('[data-names]'), $('[data-out]')], out = gsap.parseEase('power3.out'), io = gsap.parseEase('power2.inOut'), IN = .16, END = .985;
  let S = 0, H = 0, row = 0, pitch = .05, now = -1, p = 0, mx = 0, my = 0, tx = 0, ty = 0, raf = 0;
  // On a phone the names stand under the pile, so the slabs lie as close together as the screen asks. One slab reaches down to .554 of its width.
  const size = () => { S = slabs[0].offsetWidth; H = innerHeight; row = names[0].offsetHeight; const room = names[0].getBoundingClientRect().top - slabs[0].parentElement!.getBoundingClientRect().top; pitch = innerWidth > 820 ? .05 : Math.min(.05, Math.max(.012, (room / S - .554) / 5)); };
  const layout = () => {
    if (!live) return; const e = out(span(p, 0, IN)), q = span(p, IN, END) * N, k = Math.min(N - 1, Math.floor(q)), f = k + (k < N - 1 ? io(span(q - k, .6, 1)) : 0), gap = S * pitch * (1 + (1 - e) * 4), low = f * S * pitch * .48 + (1 - e) * H * .12;
    slabs.forEach((s, i) => {
      const d = i - f, up = Math.max(0, -d), y = d >= 0 ? d * gap : -(up ** 1.35) * H * .95, par = (i - 2.5) * .9; s.style.visibility = up < .99 ? '' : 'hidden';
      s.style.transform = `translate3d(${(up * S * .16 + mx * par * 5).toFixed(1)}px,${(y + low + my * par * 3).toFixed(1)}px,0)`; const lit = d <= 0 ? 1 : span(1 - d, .3, .95); faces[i].style.opacity = String(lit * e); faces[i].style.visibility = Math.abs(d) < .62 ? '' : 'hidden';
    });
    chip.style.transform = `translate3d(0,${(f * row).toFixed(1)}px,0)`; spare.style.opacity = String(span(f, 4.4, 5)); 
    if (innerWidth <= 820) { hint.style.opacity = String(1 - span(f, 4, 4.5)); foot.forEach(x => { x.style.opacity = String(span(e, .72, 1)); }); }   // under the pile, so they wait until it has come together
    const n = Math.round(f);
    if (n !== now) { now = n; names.forEach((b, i) => { if (i === n) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); if (!slabs[n].querySelector('[aria-pressed=true]')) pick(slabs[n].querySelector('.tool')!); }
  };
  const go = () => { raf = 0; mx += (tx - mx) * .09; my += (ty - my) * .09; layout(); if (Math.abs(tx - mx) + Math.abs(ty - my) > .004) raf = requestAnimationFrame(go); };
  if (matchMedia('(pointer:fine)').matches) { stage.addEventListener('pointermove', e => { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; if (!raf) raf = requestAnimationFrame(go); }); stage.addEventListener('pointerleave', () => { tx = ty = 0; if (!raf) raf = requestAnimationFrame(go); }); }
  const show = (i: number) => moment(root, IN + (END - IN) * (i + .3) / N);
  tabbed(root, el => { const i = slabs.findIndex(s => s.contains(el)); return !live ? null : i < 0 ? (p < IN || p > .995 ? show(Math.max(0, now)) : null) : i === now && p > IN && p < .995 ? null : show(i); });
  names.forEach((b, i) => { b.onclick = () => { const y = show(i), l = (window as any).lenis; l ? l.scrollTo(y, { duration: 1.1 }) : scrollTo({ top: y, behavior: 'smooth' }); }; });
  whenPinned(stage, () => { live = true; now = -1; size(); layout(); }, () => { live = false; wipe([...slabs, ...faces, chip, spare, hint, ...foot], 'transform', 'opacity', 'visibility'); });
  addEventListener('resize', () => { size(); layout(); }); document.fonts.ready.then(() => { size(); layout(); });
  ScrollTrigger.create({ trigger: root, start: 'top top', end: 'bottom bottom', onUpdate: s => { p = s.progress; layout(); }, onRefresh: s => { p = s.progress; layout(); } });
}
