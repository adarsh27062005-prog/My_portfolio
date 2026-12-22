import { split, type Answer, type Search } from './search';

type Band = { el: SVGPathElement; now: number[]; to: number[] };   // left, right, top and bottom of the word in the question, the same four of the word in the answer, how close they are

/** Ask my résumé. The search answers while you type, the bars show the score of every answer, and a white band joins every two words that met. */
export function askScene(reduced: boolean) {
  const root = document.querySelector<HTMLElement>('[data-ask]'); if (!root) return; const $ = <T extends Element = HTMLElement>(s: string) => root.querySelector<T>(`[data-${s}]`)!;
  const talk = $('talk'), field = $<HTMLTextAreaElement>('q'), echo = $('echo'), answer = $('answer'), go = $<HTMLAnchorElement>('go'), place = $('place'), said = $('said'), why = $('why'), layer = $<SVGGElement>('bands'), cv = $<HTMLCanvasElement>('bars'), x = cv.getContext('2d')!, tries = [...root.querySelectorAll<HTMLButtonElement>('[data-try]')];
  const sample = echo.textContent!; let S: Search | null = null, result: ReturnType<Search['ask']> | null = null, shown = -1, slid = -1, raf = 0, last = 0, seen = false, typing = 0, saying = 0, W = 0, H = 0, D = 1, loading: Promise<void> | null = null; const heights: number[] = [], bands: Band[] = [];

  /** Writes a line as words with their own boxes. Returns, for every word the search knows, the box it sits in. */
  const words = (el: Element, text: string, lost: string[] = []) => { el.textContent = ''; const at: HTMLElement[] = []; for (const t of text.split(/(\s+)/)) { const own = split(t); if (!own.length) { el.append(t); continue; } const i = document.createElement('i'); i.textContent = t; if (own.every(w => lost.includes(w))) i.className = 'gone'; el.append(i); own.forEach(() => at.push(i)); } return at; };
  let q: HTMLElement[] = [], a: HTMLElement[] = []; const text = () => field.value || (echo.classList.contains('ghost') ? echo.textContent! : '');

  function show(i: number) {   // -1: nothing here answers the question
    if (!S || !result) return; const answers = S.answers;
    if (i !== shown || i < 0) {
      shown = i; const mail = i < 0, [t, at, href] = mail ? ['', 'Contact', '#contact'] : answers[i], out = href === 'resume' ? root!.dataset.resume! : href === 'github' ? root!.dataset.github! : '';
      const raw = text().split(/\s+/).find(w => split(w).some(p => result!.lost.includes(p)))?.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}+#]+$/gu, '');
      a = words(answer, mail ? raw ? `I don’t mention ${raw} on this page.` : 'I don’t answer that on this page.' : t); if (mail) a = []; go.textContent = mail ? 'Write to me' : 'Show me'; go.href = out || href; go.target = out ? '_blank' : ''; go.rel = out ? 'noopener' : ''; place.textContent = at; go.setAttribute('aria-label', mail ? 'Write to me' : `Show me: ${at}`);
    }
    // One band for each word of the question that found a partner
    const box = talk.getBoundingClientRect(), used = new Map<HTMLElement, number[]>(); if (i >= 0) for (const [x, y, s] of S.links(text(), i)) { const f = q[x], t = a[y]; if (!f || !t) continue; const r = f.getBoundingClientRect(), u = t.getBoundingClientRect(), old = used.get(f); const e = r.height * .05, d = u.height * .06; if (!old || old[8] < s) used.set(f, [r.left - box.left - e, r.right - box.left + e, r.top - box.top + e, r.bottom - box.top + e, u.left - box.left - d, u.right - box.left + d, u.top - box.top - d, u.bottom - box.top + d, s]); }
    const near = Math.max(0, ...[...used.values()].map(v => v[8])); why.textContent = i >= 0 && i === result.order[0] && near < .7 && result.why[i] ? `I expected “${result.why[i].replace(/\?$/, '')}?”` : i < 0 ? 'Ask me directly' : '';
    const own = [...new Set(q)]; while (bands.length < own.length) { const el = document.createElementNS('http://www.w3.org/2000/svg', 'path'); layer.append(el); bands.push({ el, now: [], to: [] }); }
    bands.forEach((p, k) => { const t = own[k] && used.get(own[k]); if (t) { if (!p.now.length || p.now[8] < .02) p.now = [t[0], t[1], t[2], t[3], t[0], t[1], t[3] + 2, t[3] + 6, 0]; p.to = t; } else if (p.now.length) p.to = [...p.now.slice(0, 8), 0]; }); wake();
  }

  function update() {
    if (!S) return; const t = text(); result = S.ask(t); q = words(echo, t, result.order.length ? result.lost : []); slid = -1;
    const best = result.sure ? result.order[0] : -1; if (result.order.length) show(best); else { shown = -2; bands.forEach(p => { if (p.now.length) p.to = [...p.now.slice(0, 8), 0]; }); wake(); }
    if (best >= 0) result.order.filter(i => i !== best).slice(0, 3).forEach((i, k) => { if (tries[k]) tries[k].textContent = S!.answers[i][3].split('|')[0]; });
    clearTimeout(saying); if (field.value && result.order.length) saying = window.setTimeout(() => { said.textContent = answer.textContent; }, 900);
  }

  // Everything that moves is drawn in one loop, which sleeps when nothing changes
  function wake() { if (!raf && seen) { last = performance.now(); raf = requestAnimationFrame(tick); } }
  function tick(ms: number) {
    raf = 0; const k = reduced ? 1 : 1 - Math.exp(-(Math.min(50, ms - last) / 1000) * 13); last = ms; let busy = false;
    for (const p of bands) { if (!p.to.length) continue; for (let i = 0; i < 9; i++) { const d = p.to[i] - p.now[i]; if (Math.abs(d) > (i === 8 ? .004 : .3)) { p.now[i] += d * k; busy = true; } else p.now[i] = p.to[i]; } const [l, r, o, b, m, n, t, u, s] = p.now, h = (b + t) / 2, left = `M${l} ${o}V${b}C${l} ${h} ${m} ${h} ${m} ${t}V${u}`, right = `V${t}C${n} ${h} ${r} ${h} ${r} ${b}V${o}`, d = s < .01 ? '' : `${left}H${n}${right}Z`; p.el.setAttribute('d', d); p.el.style.opacity = String(Math.min(1, s * s * 1.1)); }
    if (S && W) {
      const n = S.answers.length, w = W / n, top = result?.order[0] ?? -1; x.setTransform(D, 0, 0, D, 0, 0); x.clearRect(0, 0, W, H);
      for (let i = 0; i < n; i++) { const to = result?.score[i] ?? 0, d = to - (heights[i] ?? 0); if (Math.abs(d) > .002) { heights[i] = (heights[i] ?? 0) + d * k; busy = true; } else heights[i] = to; const h = Math.max(3, Math.pow(heights[i], 1.25) * H), on = i === (slid >= 0 ? slid : shown); x.fillStyle = on ? '#F8F9FC' : '#14123C'; x.globalAlpha = on || (result?.sure && i === top) ? 1 : .3 + .7 * Math.min(1, Math.max(0, heights[i] - .2) * 2.6); x.fillRect(i * w + w * .12, H - h, w * .76, h); }
      x.globalAlpha = 1;
    }
    if (busy) raf = requestAnimationFrame(tick);
  }
  const size = () => { D = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = Math.round(W * D); cv.height = Math.round(H * D); if (S && result) show(slid >= 0 ? slid : shown); bands.forEach(p => { if (p.to.length) p.now = [...p.to]; }); wake(); };

  // The sample question writes itself once, so the bars are seen moving before anyone types
  const stop = () => { clearTimeout(typing); typing = 0; };
  function write(t: string, into: (s: string) => void) { stop(); if (reduced) { into(t); return; } let n = 0; const next = () => { n = Math.min(t.length, n + 1); into(t.slice(0, n)); typing = n < t.length ? window.setTimeout(next, 30) : 0; }; next(); }
  const ghost = (s: string) => { if (field.value) return; echo.classList.add('ghost'); echo.textContent = s; update(); };
  const load = () => loading ??= Promise.all([fetch('/ask/words.txt').then(r => r.text()), fetch('/ask/words.bin').then(r => r.arrayBuffer()), import('../data/answers.json'), import('./search')]).then(async ([list, bin, data, m]) => { S = await new m.Search(data.default as unknown as Answer[], list, bin).ready(() => new Promise(r => setTimeout(r))); if (field.value) update(); else if (seen) write(sample, ghost); }).catch(() => { loading = null; });
  new IntersectionObserver(([e]) => { if (e.isIntersecting) load(); }, { rootMargin: '150% 0px' }).observe(root);
  new IntersectionObserver(([e]) => { const was = seen; seen = e.isIntersecting; if (seen && !was) { size(); if (S && !result) write(sample, ghost); } }, { rootMargin: '-25% 0px' }).observe(root);
  new ResizeObserver(size).observe(cv); document.fonts?.ready.then(size);

  field.addEventListener('input', () => { stop(); echo.classList.toggle('ghost', !field.value); if (!field.value) echo.textContent = sample; if (S) update(); else { echo.textContent = field.value || sample; load(); } });
  field.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); said.textContent = answer.textContent; if (matchMedia('(pointer:coarse)').matches) field.blur(); } });
  talk.addEventListener('submit', e => e.preventDefault());
  tries.forEach(b => b.addEventListener('click', () => { const t = b.textContent!; load(); write(t, s => { field.value = s; echo.classList.remove('ghost'); echo.textContent = s; update(); }); }));
  const slide = (e: PointerEvent) => { if (!S || !result) return; const r = cv.getBoundingClientRect(), i = Math.min(S.answers.length - 1, Math.max(0, Math.floor((e.clientX - r.left) / r.width * S.answers.length))); if (i !== slid) { stop(); slid = i; show(i); } };
  cv.addEventListener('pointerdown', slide); cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons) slide(e); }); cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && result) { slid = -1; show(result.sure ? result.order[0] : -1); } });

  // "/" asks from anywhere, and so does the menu
  const focus = () => { if (matchMedia('(pointer:fine)').matches) field.focus({ preventScroll: true }); }; document.querySelectorAll('a[href="#ask"]').forEach(l => l.addEventListener('click', () => setTimeout(focus, 60))); if (location.hash === '#ask') setTimeout(focus, 400);
  addEventListener('keydown', e => { if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || (e.target as Element).closest?.('input,textarea,select,[contenteditable],dialog[open]')) return; e.preventDefault(); const l = (window as any).lenis; l ? l.scrollTo(root, { duration: 1.2 }) : root.scrollIntoView(); field.focus({ preventScroll: true }); });
}
