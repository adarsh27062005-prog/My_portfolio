import { GAP, SHARE, glyph, outline, pen, type Pen } from './letters';

/**
 * The name: six letters that share one line. Point at a letter and it makes a little room for itself, the others move up. Every frame is computed from numbers, so no letter is ever squeezed like a picture.
 */
const clamp = (v: number, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a: number, b: number, t: number) => a + (b - a) * t;

export class Name {
  text: string[]; rest: number[]; share: number[]; v: number[];  // what each letter would like of the line, what it has now, and how fast that changes
  grow: number[];                                                // height
  at = -1;                                                       // the letter someone points at
  still = false;                                                 // no motion wanted: no letter moves
  here: boolean[];                                               // while the name arrives: letters that have come in
  W = 1; H = 1; ink: Pen = { t: 1, b: 1, r: 1 }; dirty = true;
  private paths: SVGPathElement[]; private flood: SVGPathElement | null; private word: SVGElement;
  constructor(public el: HTMLElement) {
    this.text = [...el.dataset.text!]; const all = <T>(v: T) => this.text.map(() => v); this.rest = this.text.map(c => SHARE[c] ?? 1); this.share = [...this.rest]; this.v = all(0); this.grow = all(1); this.here = all(true);
    this.word = el.querySelector('[data-word]')!; this.paths = [...el.querySelectorAll<SVGPathElement>('[data-letter]')]; this.flood = el.querySelector('[data-flood]');
    this.word.removeAttribute('viewBox'); this.size(); new ResizeObserver(() => this.size()).observe(el);
    el.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') this.at = this.hit(e.clientX); }, { passive: true }); el.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') this.at = -1; });
  }
  size() { const W = this.el.clientWidth, H = this.el.clientHeight; if (!W || !H) return; this.W = W; this.H = H; this.ink = pen(W, H, this.text.length); this.dirty = true; if (this.still) this.draw(); }
  /** From now on the script draws the word, not the page's own picture of it. */
  live() { this.word.dataset.live = ''; }
  /** For people who asked for less motion: the finished word, drawn once and again whenever its size changes. */
  rests() { this.still = true; this.draw(); this.live(); }
  private gap() { return Math.min(this.H * GAP, this.W * .012); }
  private want(i: number, at = this.at) { return this.here[i] ? this.rest[i] * (i === at && !this.still ? 1.45 : 1) : 0; }
  /** Which letter is under this point, measured on the line as it will be once it has settled. That way a letter never slips away from the pointer. */
  private hit(px: number) { const left = this.el.getBoundingClientRect().left, g = this.gap(), s = this.text.map((_, i) => this.want(i)), u = (this.W - g * (s.length - 1)) / s.reduce((a, c) => a + c, 0); let x = left - g / 2; for (let i = 0; i < s.length; i++) { x += s[i] * u + g; if (px < x) return i; } return s.length - 1; }

  /** Moves everything a little towards where it wants to be. Returns whether anything still moves. */
  step(dt: number) {
    dt = Math.min(dt, 1 / 30); let busy = this.dirty;
    for (let i = 0; i < this.text.length; i++) {
      const to = this.want(i), a = (to - this.share[i]) * 190 - this.v[i] * 21; this.v[i] += a * dt; this.share[i] = Math.max(0, this.share[i] + this.v[i] * dt); if (Math.abs(to - this.share[i]) > 5e-4 || Math.abs(this.v[i]) > 5e-3) busy = true; else { this.share[i] = to; this.v[i] = 0; }
    }
    return busy;
  }
  /** `rise` 0 to 1 for each letter: from the foot of the screen up past its top, while ink fills it from below. `up`, `down`, `out`: how far there is to go. */
  draw(rise?: (i: number) => number, up = 0, down = 0, out = 0) {
    this.dirty = false; const { W, H } = this, s = this.share, sum = s.reduce((a, c) => a + c, 0) || 1, live = s.filter(v => v > .001).length, g = this.gap(), u = (W - g * Math.max(0, live - 1)) / sum; let x = 0, fill = '';
    for (let i = 0; i < s.length; i++) {
      const w = s[i] * u, k = rise ? rise(i) : 0, wide = clamp(k * 2.4), lap = wide * .5;
      if (w < 1) { this.paths[i].setAttribute('d', ''); continue; }
      const to = (v: number) => v / W * (W + out * 2) - out, a = mix(x, to(x - g / 2), wide) - lap, z = mix(x + w, to(x + w + g / 2), wide) + lap, foot = H + down * Math.min(1, k * 4), top = mix(H - H * this.grow[i], -up - this.ink.r * 2, k * k * (3 - 2 * k));
      this.paths[i].setAttribute('d', foot - top < 2 ? '' : outline(glyph(this.text[i], z - a, foot - top, { ...this.ink, n: 1 - wide }), a, top));
      if (k > .25) { const y = mix(foot, top - 4, clamp((k - .25) / .72) ** 1.15); fill += `M${a.toFixed(1)} ${foot.toFixed(1)}V${y.toFixed(1)}H${z.toFixed(1)}V${foot.toFixed(1)}Z`; }
      x += w + (w > 1 ? g : 0);
    }
    if (this.flood) this.flood.setAttribute('d', fill);
  }

  /** The name spells itself: the first letter takes the whole line, each one after it pushes in and gets its share. */
  arrive(t: number) {
    const came = [0, .2, .36, .5, .62, .73], k = clamp(t / .55); this.here = came.map(c => t >= c); this.grow[0] = 1 - Math.pow(2, -10 * k) * (1 - k);
    return t > 1.6;
  }
  /** Everything folded away, as before the name arrives. */
  fold() { this.share.fill(0); this.share[0] = 1; this.v.fill(0); this.grow[0] = 0; this.here.fill(false); this.here[0] = true; this.dirty = true; }
  unfold() { this.here.fill(true); this.grow.fill(1); this.share = [...this.rest]; this.v.fill(0); this.dirty = true; }
}
