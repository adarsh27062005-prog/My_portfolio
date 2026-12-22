import { cell } from '../../data/sheet';

/** Nine checks over one workbook. Each one points at the cell that failed. */
export function mount(el: HTMLElement) {
  const q = <T extends Element>(s: string) => el.querySelector<T>(s)!, checks = JSON.parse(q<HTMLElement>('[data-checks]').dataset.checks!) as string[][], grid = q<HTMLElement>('[data-grid]'), table = q<HTMLElement>('table');
  const cells = [...el.querySelectorAll<HTMLElement>('[data-k]')], btns = [...el.querySelectorAll<HTMLButtonElement>('[data-i]')], heads = [...el.querySelectorAll<HTMLElement>('th')]; let cur = 4;
  // On a narrow screen the sheet slides until the failed cell is in view.
  const slide = () => {
    const t = cells.find(c => c.dataset.k === checks[cur][2])!, go = (room: number, all: number, at: number) => `${all > room + 2 ? Math.round(Math.min(0, Math.max(room - all, room * .6 - at))) : 0}px`;
    table.style.setProperty('--dx', go(grid.clientWidth, table.offsetWidth, t.offsetLeft + t.offsetWidth / 2)); table.style.setProperty('--dy', go(grid.clientHeight, table.offsetHeight, t.offsetTop + t.offsetHeight / 2));
  };
  const pick = (i: number) => {
    cur = i; const [, sheet, k, why, val] = checks[i]; q('[data-ref]').textContent = `${sheet}!${k}`; q('[data-say]').textContent = why; btns.forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));
    heads.forEach(h => h.toggleAttribute('data-on', h.dataset.c === k[0] || h.dataset.r === k.slice(1))); cells.forEach(c => { const on = c.dataset.k === k, now = on ? val : cell(c.dataset.k!, sheet); c.toggleAttribute('data-on', on); if (c.textContent !== now) c.textContent = now; }); slide();
  };
  btns.forEach((b, i) => b.addEventListener('click', () => pick(i))); slide(); let w = grid.clientWidth; new ResizeObserver(() => { if (grid.clientWidth !== w) { w = grid.clientWidth; slide(); } }).observe(grid);
}
