import { ScrollTrigger } from 'gsap/ScrollTrigger';

const all = <T extends Element>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];

/** Slanted top edges. A section arrives on a slant and the slant is flat by the time it lands. */
export function edges(reduced: boolean) {
  if (reduced) return;
  all<HTMLElement>('[data-edge]').forEach(e => {
    const from = e.parentElement!;
    // Right under an opening the slant grows first, so it covers nothing before the reader moves.
    const late = e.dataset.edge === 'late', put = (k: number) => { e.style.transform = `scaleY(${((1 - k) * (late ? Math.min(1, k * 4) : 1)).toFixed(4)})`; };
    e.style.display = 'block'; if (late) put(0); ScrollTrigger.create({ trigger: from, start: 'top bottom', end: 'top top', onUpdate: s => put(s.progress) });
  });
}
