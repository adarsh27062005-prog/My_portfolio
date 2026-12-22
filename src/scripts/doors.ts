/** The three further projects. Their real screens are only for a mouse, so only then are they fetched, a little before the row comes into view. */
export function doors() {
  const ul = document.querySelector<HTMLElement>('[data-doors]'); if (!ul || !matchMedia('(hover:hover) and (pointer:fine)').matches) return;
  new IntersectionObserver((es, io) => { if (es.some(e => e.isIntersecting)) { io.disconnect(); ul.querySelectorAll('img').forEach(i => { i.loading = 'eager'; }); } }, { rootMargin: '70% 0px' }).observe(ul);
}
