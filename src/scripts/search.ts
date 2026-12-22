/** Ask my résumé: finds the answer whose words are closest in meaning to a question. No server and no DOM, so tools/ask-test.mjs can run it too.
 *  Every answer is one line I wrote plus a few questions people would ask for it (src/data/answers.json). */
export type Answer = [text: string, place: string, href: string, questions: string];
type Word = { w: string; s: string; v: Float32Array; m: number; stop: boolean };

const STOP = new Set('a an the i you your yours my me mine is are was were am be been being do does did done have has had of to in on at for with and or it its this that these those what which who whom whose when where why how can could would will shall should may might must any some there here s t ll ve re m d if so than then as by from about into out up us we our they them their he she his her tell show give know used use using ever anything something someone please like want need many much often way thing things kind kinds make made makes get got go going also just really very familiar comfortable one ones ok yes hey hi hello more most lot gonna let see whats im ur u'.split(' '));
const DIMS = 96, QUIET = .12;   // small words such as "the" count for little

/** In lower case, without accents: "Résumé, C++?" becomes ["resume", "cpp"]. tools/ask.py splits the same way. */
export const split = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{Mn}/gu, '').replaceAll('c++', 'cpp').replaceAll('r&d', 'research').match(/[a-z0-9]+/g) ?? [];
const stem = (w: string) => { for (const e of ['ations', 'ation', 'ings', 'ing', 'ied', 'ies', 'ed', 'es', 'er', 's', 'e']) if (w.length > e.length + 2 && w.endsWith(e)) return w.slice(0, -e.length); return w; };

export class Search {
  answers: Answer[]; private list: string;
  private at = new Map<string, number>(); private step: Float32Array; private sizes: Uint8Array; private nib: Uint8Array; private max: number; private seen = new Map<string, Word>();
  private all: Word[] = []; private id = new Map<string, number>(); private segs: { a: number; ids: number[]; mean: Float32Array; sum: number; q: string }[] = []; private stems: Set<string>[]; private df = new Map<string, number>();

  constructor(answers: Answer[], list: string, bin: ArrayBuffer) {
    this.answers = answers; this.list = list; const n = new DataView(bin).getUint32(0, true); this.max = new DataView(bin).getFloat32(8, true);
    this.step = new Float32Array(bin, 12, DIMS); this.sizes = new Uint8Array(bin, 12 + DIMS * 4, n); this.nib = new Uint8Array(bin, 12 + DIMS * 4 + n);
    this.stems = answers.map(a => new Set(split(a[0] + ' ' + a[3]).map(stem))); for (const s of this.stems) for (const w of s) this.df.set(w, (this.df.get(w) ?? 0) + 1);
  }

  /** Learns the words and the answers. `rest` is a pause: with one, the work comes in slices of a few milliseconds and the page keeps scrolling smoothly meanwhile. */
  async ready(rest?: () => Promise<unknown>) {
    const words = this.list.split('\n'); for (let i = 0; i < words.length; i++) { this.at.set(words[i], i); if (rest && i % 2500 === 2499) await rest(); }
    for (const [i, a] of this.answers.entries()) { if (rest && i % 3 === 2) await rest(); [a[0], ...a[3].split('|')].forEach((t, k) => {
      const ws = split(t).map(w => this.word(w)), mean = new Float32Array(DIMS); let sum = 0, len = 0; for (const w of ws) { sum += w.m * (w.stop ? QUIET : 1); for (let d = 0; d < DIMS; d++) mean[d] += w.v[d] * w.m; }
      for (const x of mean) len += x * x; len = Math.sqrt(len) || 1; for (let d = 0; d < DIMS; d++) mean[d] /= len;
      this.segs.push({ a: i, mean, sum: sum || 1, q: k ? t : '', ids: ws.map(w => { if (!this.id.has(w.w)) { this.id.set(w.w, this.all.length); this.all.push(w); } return this.id.get(w.w)!; }) });
    }); }
    return this;
  }

  /** The meaning of a word: 96 numbers of 4 bits each, and how much the word counts. */
  private word(w: string): Word {
    let r = this.seen.get(w); if (r) return r; const v = new Float32Array(DIMS), i = [w, w.replace(/s$/, ''), w.replace(/e[sd]$/, ''), w.replace(/ing$/, '')].map(x => this.at.get(x)).find(x => x !== undefined); let m = 0;
    if (i !== undefined) { let l = 0; for (let d = 0; d < DIMS; d++) { const b = this.nib[i * DIMS / 2 + (d >> 1)], x = ((d & 1 ? b >> 4 : b & 15) - 8) * this.step[d]; v[d] = x; l += x * x; } l = Math.sqrt(l) || 1; for (let d = 0; d < DIMS; d++) v[d] /= l; m = this.sizes[i] / 255 * this.max; }
    this.seen.set(w, r = { w, s: stem(w), v, m, stop: STOP.has(w) }); return r;
  }
  private near(a: Word, b: Word) { if (a.s === b.s) return 1; if (b.stop && !a.stop) return 0; let c = 0; for (let d = 0; d < DIMS; d++) c += a.v[d] * b.v[d]; return Math.max(0, c); }

  /** Scores every answer from 0 to 1. `lost` are the words that nothing here comes close to. `sure` is false when the best score is low or the question is mostly about something else. */
  ask(question: string) {
    const ws = split(question).slice(0, 40).map(w => ({ ...this.word(w) })), n = this.answers.length, score = new Float32Array(n), why: string[] = Array(n).fill(''); if (!ws.length) return { score, why, lost: [] as string[], order: [] as number[], sure: false };
    if (ws.every(w => w.stop)) ws.forEach(w => { w.stop = false; }); const known = (w: Word) => this.df.has(w.s); ws.forEach(w => { if (!w.stop && !w.m && !known(w)) w.m = 2; });
    const S = ws.map(q => Float32Array.from(this.all, d => this.near(q, d))), k = ws.map(w => w.m * (w.stop ? QUIET : 1)), K = k.reduce((a, b) => a + b, 0) || 1, mean = new Float32Array(DIMS); let len = 0;
    for (const w of ws) for (let d = 0; d < DIMS; d++) mean[d] += w.v[d] * w.m; for (const x of mean) len += x * x; len = Math.sqrt(len) || 1; const best = Float32Array.from(this.all, (_, i) => Math.max(...S.map(r => r[i]))), top = new Float32Array(n);
    for (const g of this.segs) {
      let fwd = 0, back = 0, m = 0; S.forEach((r, i) => { let b = 0; for (const j of g.ids) if (r[j] > b) b = r[j]; fwd += b * k[i]; }); for (const j of g.ids) back += best[j] * this.all[j].m * (this.all[j].stop ? QUIET : 1); for (let d = 0; d < DIMS; d++) m += g.mean[d] * mean[d];
      const s = .4 * fwd / K + .35 * Math.max(0, m / len) + .25 * back / g.sum; if (!g.q) score[g.a] += .5 * s; else if (s > top[g.a]) { top[g.a] = s; why[g.a] = g.q; }
    }
    const key = ws.filter(w => !w.stop).map(w => [w.s, Math.log(1 + n / (.5 + (this.df.get(w.s) ?? 0)))] as const), sum = key.reduce((a, b) => a + b[1], 0) || 1;
    for (let i = 0; i < n; i++) score[i] = (score[i] + top[i] + .5 * key.reduce((a, [s, x]) => a + (this.stems[i].has(s) ? x : 0), 0) / sum) / 2;
    const order = [...score.keys()].sort((a, b) => score[b] - score[a]), gone = ws.filter((w, i) => !w.stop && Math.max(...S[i]) < .42), weigh = (l: Word[]) => l.reduce((a, w) => a + (w.stop ? 0 : w.m), 0);
    return { score, why, lost: gone.map(w => w.w), order, sure: score[order[0]] >= .34 && weigh(gone) < .5 * weigh(ws) };
  }

  /** For each word of the question, the word of the answer that is closest to it: [question word, answer word, how close]. */
  links(question: string, i: number): [number, number, number][] {
    const q = split(question).map(w => this.word(w)), a = split(this.answers[i][0]).map(w => this.word(w)), out: [number, number, number][] = [];
    q.forEach((w, x) => { if (w.stop) return; let b = -1, s = .3; a.forEach((d, y) => { const c = this.near(w, d); if (c > s) { s = c; b = y; } }); if (b >= 0) out.push([x, b, s]); }); return out;
  }
}
