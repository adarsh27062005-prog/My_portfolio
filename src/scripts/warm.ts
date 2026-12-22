/**
 * The first time Chrome draws a new kind of thing (a picture in a circle, a layer that fades) it builds a small GPU program, 30 to 180 ms each.
 * On a first visit that used to happen in the middle of a scroll. So one tiny sample of each kind is drawn at the foot of the opening, in the paper's
 * own colour, one by one and only while the pointer and the page are still. The first scroll ends it.
 */
const C = '#E9ECF1', LAYER = 'will-change:transform;', TILT = 'transform:rotate(9deg);';
const box = (style: string, inside = '') => `<div style="position:absolute;top:-3.6px;width:9.3px;height:9.3px;${LAYER}${style}">${inside}</div>`;
const clip = (inside: string) => box('', `<div style="position:relative;margin:.4px;width:8.4px;height:8.4px;overflow:hidden;border-radius:3px">${inside}</div>`), spot = 'position:absolute;left:-2px;top:2px;width:7px;height:5px;';
const strip = (style: string) => `<div style="position:fixed;left:0;bottom:-4px;width:100vw;height:5px;${LAYER}transform:translateY(.4px);${style}background:linear-gradient(90deg,${C},#EAEDF2)"></div>`;
const photo = 'src="data:image/webp;base64,UklGRigAAABXRUJQVlA4IBwAAABQAQCdASoQABAAAoBCJZwABAAAAP73a6YjcBAA"', curve = `<svg width="9" height="9" style="position:absolute;inset:0"><path d="M0 0Q9 0 8 8Q0 9 0 0" fill="${C}"/></svg>`;
const samples = [
  box('', `<div style="width:8px;height:8px;border-radius:2px;background:radial-gradient(#EAEDF2,${C})"></div>`),   // the wall behind the portrait, once it moves
  strip('opacity:.6;'), strip(''),   // large things that fade or move by parts of a pixel
  box('', '<img alt="" src="data:image/webp;base64,UklGRiQAAABXRUJQVlA4TBgAAAAvD8ADEA8w7JM+8fMf8Lj/f0T/w////x8=" style="width:8px;height:6px;object-fit:cover;clip-path:circle(30%)">'),   // the eye opens in a circle
  box(`opacity:.6;color:${C};font:8px Arial`, 'a'), box(`${TILT}background:${C}`), box(`${TILT}opacity:.6;color:${C};font:22px Arial`, 'a'),   // text that fades, slanted section edges
  clip(`<i style="${spot}border-radius:3px;background:${C}"></i>`), clip(`<i style="${spot}background:${C};box-shadow:0 1px 3px ${C}"></i>`),   // the dots of the Google picture, the shadows of the certificates
  box('', curve), box('', `${curve}<img alt="" ${photo} style="width:8px;height:8px;border-radius:2px">`),   // curved shapes, product pictures with cut corners
  box('', `<div style="width:8px;height:8px;border-radius:2px;background:linear-gradient(90deg,#EAEDF2,${C})"></div>`),   // headings that light up
  box('', `<img alt="" ${photo} style="width:8px;height:8px;${TILT}">`),   // photos
  box('', `<div style="${TILT}"><svg width="9" height="9" viewBox="0 0 24 24" style="display:block;overflow:hidden" fill="none" stroke="${C}" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="M.6 12a11.4 11.4 0 1 0 3-7.5M0 4v6h6M12 6v6l5 3"/></svg></div>`),   // the drawn icons on the glass slabs
];
export function warm(reduced: boolean) {
  if (reduced || scrollY > 4) return;
  const row = document.createElement('div'); row.setAttribute('aria-hidden', 'true'); row.style.cssText = 'position:fixed;left:0;bottom:0;z-index:1;width:260px;height:1px;overflow:hidden;pointer-events:none'; document.body.append(row);
  let i = 0, still = performance.now() + (document.documentElement.classList.contains('intro') ? 2700 : 2000);   // the page waits while a program is built, so the start belongs to the visitor
  const moved = () => { still = performance.now() + 300; };
  const end = () => { row.remove(); removeEventListener('pointermove', moved); removeEventListener('scroll', end); };
  const next = () => {
    if (!row.isConnected) return; if (document.hidden || performance.now() < still) { setTimeout(next, 100); return; } if (i === samples.length) { end(); return; }
    row.insertAdjacentHTML('beforeend', samples[i]); const e = row.lastElementChild as HTMLElement; e.style.left ||= `${i * 15 + 2.4}px`; i++;
    setTimeout(next, i === samples.length ? 500 : 140);
  };
  addEventListener('pointermove', moved, { passive: true }); addEventListener('scroll', end, { passive: true }); next();
}
