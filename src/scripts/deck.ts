/** The sign for whatever runs by itself: a word on what it is, the sound, and a way to end it. */
const root = document.querySelector<HTMLElement>('[data-deck]'), $ = <T extends HTMLElement>(s: string) => root!.querySelector<T>(s)!;
let end: (() => void) | null = null, away = 0, loud = false, alone = false;   // alone: the sound is all that runs
const heard = (on: boolean) => { if (!root) return; const b = $('[data-switch]'); b.textContent = on ? 'Sound on' : 'Sound off'; b.setAttribute('aria-pressed', String(on)); };
if (root) {
  $('[data-end]').addEventListener('click', () => end?.()); $('[data-switch]').addEventListener('click', () => import('../sound/ear').then(m => m.sound(!m.sounding()))); addEventListener('sound', e => { loud = (e as CustomEvent<boolean>).detail; heard(loud); if (loud && !end) deck.tone(); else if (!loud && alone) deck.hide(); });
}
export const deck = {
  /** `stop` runs when the visitor ends it. `sound`: with a switch for it. */
  show(note: string, stop: () => void, sound = true, label = 'Stop') { if (!root) return; clearTimeout(away); alone = false; end = stop; deck.note(note); deck.clock(''); deck.run(0); $('[data-switch]').hidden = !sound; $('[data-end]').textContent = label; if (root.matches(':popover-open')) root.hidePopover(); root.showPopover(); root.offsetWidth; root.classList.add('on'); },
  note(t: string) { if (root && $('[data-note]').textContent !== t) $('[data-note]').textContent = t; },
  clock(t: string) { if (root) $('[data-clock]').textContent = t; },
  run(k: number) { root?.style.setProperty('--k', k.toFixed(4)); },
  tone() { deck.show('Sound on', () => import('../sound/ear').then(m => m.sound(false)), false, 'Turn it off'); alone = true; },
  hide() { if (!root) return; if (loud && !alone) { deck.tone(); return; } end = null; alone = false; root.classList.remove('on'); deck.run(0); clearTimeout(away); away = window.setTimeout(() => root.matches(':popover-open') && root.hidePopover(), 700); },
};
