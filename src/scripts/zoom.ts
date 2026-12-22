/** One viewer for every print on the page. A print leaves its place, straightens and comes forward. The controls never move. */
export type Print = { src: string; w: number; h: number; alt: string; title?: string; by?: string };
let d: HTMLDialogElement, im: HTMLImageElement, list: Print[] = [], cur = 0, turn: ((i: number) => void) | undefined;
const q = <T extends HTMLElement>(s: string) => d.querySelector<T>(s)!, lenis = () => (window as any).lenis, at = (i: number) => (i + list.length) % list.length;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, OUT = 'cubic-bezier(.16,1,.3,1)';

/** The page behind an open dialog stays where it is: under the wheel, a finger or the keyboard. Zoomed in, a finger may still move around. */
export function hold(dialog: HTMLDialogElement) {
  dialog.addEventListener('wheel', e => { if (!e.ctrlKey) e.preventDefault(); }, { passive: false });
  dialog.addEventListener('touchmove', e => { if (e.touches.length === 1 && (visualViewport?.scale ?? 1) < 1.02) e.preventDefault(); }, { passive: false });
  dialog.addEventListener('keydown', e => { if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(e.key)) e.preventDefault(); });
}

const put = (i: number) => {
  cur = i; const p = list[i]; im.src = p.src; im.alt = p.alt; im.width = p.w; im.height = p.h; im.style.setProperty('--r', String(p.w / p.h)); im.style.maxWidth = p.w + 'px'; q('[data-cap]').hidden = !p.title; q('b').textContent = p.title ?? ''; q('[data-by]').textContent = p.by ?? '';
  d.setAttribute('aria-label', p.title ? 'Certificate' : 'Photo'); d.querySelectorAll<HTMLElement>('[data-step]').forEach(b => { b.hidden = list.length < 2; }); turn?.(i);
  for (const k of [1, -1]) new Image().src = list[at(i + k)].src;   // the neighbours are fetched ahead
};
const step = async (by: number) => {
  const i = cur = at(cur + by), next = new Image(); next.src = list[i].src; await next.decode().catch(() => 0); if (cur !== i || !d.open) return;
  put(i); im.style.backgroundImage = ''; if (!still) im.animate([{ opacity: 0, transform: `translateX(${by * 6}%) rotate(${by * 1.8}deg)` }, { opacity: 1, transform: 'none' }], { duration: 520, easing: OUT });
};
const shut = () => { if (still) { d.close(); return; } d.classList.add('out'); setTimeout(() => { d.classList.remove('out'); d.close(); }, 190); };

const make = () => {
  d = document.createElement('dialog'); d.className = 'zoom'; d.innerHTML = '<p class="ctl"><button type="button" class="btn" data-step="-1">Previous</button><button type="button" class="btn" data-step="1">Next</button><button type="button" class="btn" data-x>Close</button></p><div class="room" data-room></div><p class="cap" aria-live="polite" data-cap><b></b> <span data-by></span></p>';
  im = new Image(); const room = q('[data-room]'); room.append(im); document.body.append(d); hold(d);
  d.querySelectorAll<HTMLElement>('[data-step]').forEach(b => { b.onclick = () => step(+b.dataset.step!); }); q('[data-x]').onclick = shut;
  d.addEventListener('click', e => { if (e.target === d || e.target === room) shut(); }); d.addEventListener('cancel', e => { e.preventDefault(); shut(); }); d.addEventListener('close', () => lenis()?.start());
  d.addEventListener('keydown', e => { if (list.length > 1 && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) step(e.key === 'ArrowRight' ? 1 : -1); });
};

export function zoom(prints: Print[], i: number, from?: HTMLImageElement | null, onTurn?: (i: number) => void) {
  if (!d) make(); list = prints; turn = onTurn; put(i); d.showModal(); lenis()?.stop();
  im.style.backgroundImage = from?.currentSrc ? `url("${from.currentSrc}")` : '';   // the small print stands in until the large one is there
  if (still || !from?.offsetWidth || !im.offsetWidth) return; const a = from.getBoundingClientRect(), b = im.getBoundingClientRect(), m = new DOMMatrix(getComputedStyle(from).transform), s = Math.max(from.offsetWidth / b.width, from.offsetHeight / b.height);
  im.animate([{ transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px,${a.top + a.height / 2 - b.top - b.height / 2}px) rotate(${Math.atan2(m.b, m.a)}rad) scale(${s})` }, { transform: 'none' }], { duration: 640, easing: OUT });
}
