import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { withPicture } from './stage';
import { zoom } from './zoom';

/** The photos of the two events. A team photo opens on Adarsh and widens until everybody is in it. */
export function campus(reduced: boolean) {
  const root = document.querySelector<HTMLElement>('[data-campus]'); if (!root) return;
  const prints = [...root.querySelectorAll<HTMLButtonElement>('[data-zoom]')], info = prints.map(b => ({ src: b.dataset.zoom!, w: +b.dataset.w!, h: +b.dataset.h!, alt: b.querySelector('img')!.alt }));
  prints.forEach((b, i) => { b.setAttribute('aria-label', `Enlarge photo${b.querySelector('[data-tag]') ? ' with me in it' : ''}: ${info[i].alt}`); b.onclick = () => zoom(info, i, b.querySelector('img')); });
  root.querySelectorAll<HTMLElement>('[data-tag]').forEach(t => withPicture(t.parentElement!.querySelector('img')!, t));
  if (reduced) return;
  root.querySelectorAll<HTMLElement>('[data-pull]').forEach(el => {
    const [x, y] = el.dataset.pull!.split(' ').map(Number), tag = el.parentElement!.querySelector<HTMLElement>('[data-tag]')!, NEAR = 2.15;
    // The person starts near the middle of the frame, but the photo always fills it.
    const put = (p: number) => {
      const q = 1 - (1 - p) ** 2, s = NEAR + (1 - NEAR) * q, hold = (v: number, c: number) => Math.min(0, Math.max(1 - s, c - v * s)), tx = hold(x, .5 + (x - .5) * q), ty = hold(y, .42 + (y - .42) * q);
      el.style.transform = s > 1.0005 ? `translate3d(${(tx * 100).toFixed(3)}%,${(ty * 100).toFixed(3)}%,0) scale(${s.toFixed(4)})` : ''; tag.classList.toggle('off', p < .86);
    };
    ScrollTrigger.create({ trigger: el.parentElement, start: 'top 82%', end: 'center 50%', onUpdate: s => put(s.progress), onRefresh: s => put(s.progress) });
  });
}
