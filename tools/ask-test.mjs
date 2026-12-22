/** Tests "Ask my résumé" with the code the browser runs: node tools/ask-test.mjs [-v] ["one question"] */
import { readFileSync } from 'node:fs';
import { Search } from '../src/scripts/search.ts';
const at = p => new URL(`../${p}`, import.meta.url), bin = readFileSync(at('public/ask/words.bin')), S = await new Search(JSON.parse(readFileSync(at('src/data/answers.json'), 'utf8')), readFileSync(at('public/ask/words.txt'), 'utf8'), bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length)).ready();
const one = process.argv.slice(2).find(a => a !== '-v'); if (one) { const r = S.ask(one); r.order.slice(0, 4).forEach(i => console.log(r.score[i].toFixed(2), S.answers[i][0], `(${r.why[i]})`)); console.log('not found:', r.lost, 'links:', S.links(one, r.order[0])); process.exit(); }
const t0 = performance.now(); let count = 0;
for (const [name, list] of Object.entries(JSON.parse(readFileSync(at('tools/ask-questions.json'), 'utf8')))) {
  let first = 0, three = 0, all = 0, shy = [], bold = []; const nothing = [], weak = [], bad = [];
  for (const [q, want] of list) { count++; const r = S.ask(q), hit = i => new RegExp(want).test(S.answers[i][0]), top = r.score[r.order[0]] ?? 0; if (want === '-') { if (r.sure) bold.push(q); nothing.push([+top.toFixed(2), q]); continue; } all++; if (!r.sure) shy.push(q); if (hit(r.order[0])) first++; else bad.push([q, +top.toFixed(2), S.answers[r.order[0]][0].slice(0, 60)]); if (r.order.slice(0, 3).some(hit)) three++; weak.push([+top.toFixed(2), q]); }
  console.log(`${name}: right answer first ${first} of ${all}, in the first three ${three} of ${all}. Of ${nothing.length} questions with no answer here it answers ${bold.length} ${JSON.stringify(bold)}, and it turns away ${JSON.stringify(shy)}`); if (process.argv.includes('-v')) { console.log(bad, weak.sort((a, b) => a[0] - b[0]).slice(0, 10), nothing.sort((a, b) => b[0] - a[0]).slice(0, 5)); }
}
console.log(((performance.now() - t0) / count).toFixed(1), 'ms per question');
