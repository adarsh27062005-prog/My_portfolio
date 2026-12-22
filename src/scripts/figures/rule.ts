/** The 4:2:1 rule. An eye counts as severe when all four quarters bleed, when veins are beaded in two, or when small vessels are tangled in one. */
export function mount(el: HTMLElement) {
  const signs = [...el.querySelectorAll<HTMLButtonElement>('[data-sign]')], quarters = [...el.querySelectorAll<HTMLButtonElement>('[data-quarter]')], verdict = el.querySelector<HTMLElement>('[data-verdict]')!;
  const has = [new Set([0, 1, 2]), new Set<number>(), new Set<number>()], words = ['no', 'one', 'two', 'three', 'four'], many = (n: number) => `${words[n]} quarter${n === 1 ? '' : 's'}`; let cur = 0;
  const say = () => {
    const why = [has[0].size === 4 && 'it bleeds in all four quarters', has[1].size >= 2 && `veins are beaded in ${many(has[1].size)}`, has[2].size >= 1 && `small vessels are tangled in ${many(has[2].size)}`].filter(Boolean) as string[];
    if (why.length) return `Severe: ${why.length > 2 ? `${why[0]}, ${why[1]} and ${why[2]}` : why.join(' and ')}.`;
    const near = [has[0].size && `Bleeding is in ${has[0].size} of 4 quarters.`, has[1].size && 'One quarter has beaded veins, and the rule needs two.'].filter(Boolean); return `Not severe by this rule. ${near.join(' ')}`.trim();
  };
  const show = () => {
    signs.forEach((b, i) => { b.setAttribute('aria-pressed', String(i === cur)); b.querySelectorAll('i').forEach((s, j) => s.toggleAttribute('data-on', j < has[i].size)); });
    quarters.forEach((b, q) => b.setAttribute('aria-pressed', String(has[cur].has(q)))); el.querySelectorAll<SVGElement>('[data-mark]').forEach(m => { const [i, q] = m.dataset.mark!; m.toggleAttribute('data-on', has[+i].has(+q)); });
    const now = say(); if (verdict.textContent !== now) verdict.textContent = now; verdict.toggleAttribute('data-bad', now.startsWith('Severe'));
  };
  signs.forEach((b, i) => b.addEventListener('click', () => { cur = i; show(); }));
  quarters.forEach((b, q) => b.addEventListener('click', () => { has[cur].has(q) ? has[cur].delete(q) : has[cur].add(q); show(); })); show();
}
