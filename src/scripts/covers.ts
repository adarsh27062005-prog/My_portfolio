/** A picture plays once, when a good part of it is on the screen. */
export function covers(reduced: boolean) {
  const all = document.querySelectorAll<HTMLElement>('[data-cover]');
  // A lazy picture that is clipped to nothing would never load, so they are called when their row comes close.
  const near = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; near.unobserve(e.target); e.target.querySelectorAll('img').forEach(i => { i.loading = 'eager'; }); }), { rootMargin: '90% 0px' }); all.forEach(c => near.observe(c));
  if (reduced) { all.forEach(c => c.classList.add('go')); return; }
  const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; io.unobserve(e.target); const go = () => e.target.classList.add('go'), img = e.target.querySelector('img'); img && !img.complete ? img.decode().then(go, go) : go(); }), { threshold: .4 }); all.forEach(c => io.observe(c));
  // The A in Curio looks at the pointer.
  if (matchMedia('(pointer:fine)').matches) all.forEach(c => { const me = c.querySelector<SVGGElement>('[data-eyes]'); if (!me) return; c.parentElement!.addEventListener('pointermove', e => { const r = me.getBoundingClientRect(), a = Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); me.style.setProperty('--ex', `${(Math.cos(a) * 13).toFixed(1)}px`); me.style.setProperty('--ey', `${(Math.sin(a) * 13).toFixed(1)}px`); }, { passive: true }); });
}
