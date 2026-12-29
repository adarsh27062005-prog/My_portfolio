/** Small helpers the scenes and figures share. */
import type { Live } from './world';

/** What is flying right now, for whoever wants to steer it: the hands and the film. `rest` names the nearest place at which nothing is half way through. */
export const flight: { live: Live | null; rest(y: number): number; at: { y: number; k: string; next?: string; h: number; f: number } | null; cues(): [number, number][]; ready(): number } = { live: null, rest: y => y, at: null, cues: () => [], ready: () => 1 };

/**
 * A scene plays only where the CSS pins its stage. Turning a tablet or dragging a window can change that at any moment,
 * so `on` and `off` run each time it does: `on` starts the scene, `off` puts the plain layout back.
 */
export function whenPinned(stage: HTMLElement, on: () => void, off: () => void) {
  let was: boolean | null = null;
  const look = () => { const is = getComputedStyle(stage).position === 'sticky'; if (is === was) return; was = is; if (is) on(); else off(); };
  look(); addEventListener('resize', look);
}

/**
 * Pinned scenes have moments, and the browser only knows positions. When the Tab key lands on something
 * that is faded out or covered, `where` names the scroll position at which it is on show, or null to stay.
 */
export function tabbed(root: HTMLElement, where: (el: HTMLElement) => number | null) {
  root.addEventListener('focusin', e => {
    const el = e.target as HTMLElement; if (!el.matches(':focus-visible')) return;
    requestAnimationFrame(() => { const y = where(el), l = (window as any).lenis; if (y === null || Math.abs(y - scrollY) < 4) return; l ? l.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y); });
  });
}

/** Scroll position of a pinned scene at progress p. */
export const moment = (root: HTMLElement, p: number) => { const r = root.getBoundingClientRect(); return r.top + scrollY + (r.height - innerHeight) * p; };

/** Takes inline styles off again. */
export const wipe = (els: (HTMLElement | SVGElement)[], ...props: string[]) => els.forEach(e => props.forEach(p => e.style.removeProperty(p)));

/** Is this element on the screen right now? A figure that plays by itself asks before every frame, so nothing works on out of sight. */
export function inView(el: Element) { const at = { on: true }; new IntersectionObserver(([e]) => { at.on = e.isIntersecting; }).observe(el); return at; }

/** What lies on a picture stays unseen until the picture is there. On a slow line it would float in empty space. */
export const withPicture = (img: HTMLImageElement, on: HTMLElement) => {
  if (img.complete) return; const show = () => on.removeAttribute('data-bare'); on.setAttribute('data-bare', '');
  img.addEventListener('load', show, { once: true }); img.addEventListener('error', show, { once: true });
};
