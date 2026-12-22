// Turns raw renders, scans and photos into web images. usage: node tools/assets.mjs <scratch dir> <source dir>
import sharp from 'sharp'; import fs from 'node:fs'; import path from 'node:path';
const [,, scratch, src] = process.argv, pub = p => path.join(import.meta.dirname, '..', 'public', p); const mk = d => fs.mkdirSync(pub(d), { recursive: true });
mk('trophy'); mk('certs'); mk('img');
let total = 0; const jobs = [];
for (let i = 0; i < 90; i++) { const f = path.join(scratch, 'trophy/full', `f${String(i).padStart(3, '0')}.png`), n = String(i).padStart(2, '0');
  jobs.push(sharp(f).resize(760).webp({ quality: 74, effort: 6 }).toFile(pub(`trophy/${n}.webp`)).then(r => total += r.size)); }
await Promise.all(jobs); console.log('trophy', (total / 1024).toFixed(0) + 'KB');
const certs = { 'nptel-cloud': 'cloud-computing-p1', 'nptel-quantum': 'introduction-to-quantum-computing-quantum-algorithms-and-qiskit-p1', 'ia-foundation': 'ia-foundation-level-certificate-p1', 'valuehealth': 'internship-completion-certificate-adarsh-santhosh-kumar-p1', 'cit': 'data-science-cit-p1', 'mern': 'full-stack-mern-app-web-development-p1', 'uiux': 'ui-ux-design-traineeship-p1', 'analytics': 'data-analytics-traineeship-p1', 'excel': 'data-analytics-using-ms-excel-p1' };
const dims = {};
for (const [k, f] of Object.entries(certs)) { let s = sharp(path.join(scratch, 'certs', f + '.png')); if (k === 'cit') s = sharp(await s.rotate(-90).toBuffer()); const m = await s.metadata(), b = await (k === 'valuehealth' ? s.extract({ left: 0, top: 0, width: m.width, height: Math.round(m.height * .815) }) : s.trim({ threshold: 12 })).toBuffer();   // the letter keeps its margins
  const r = await sharp(b).resize({ width: 1500, height: 1500, fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toFile(pub(`certs/${k}.webp`)); await sharp(b).resize({ width: 640, height: 640, fit: 'inside' }).webp({ quality: 74 }).toFile(pub(`certs/${k}-s.webp`)); dims[k] = [r.width, r.height, r.size]; }
console.log(dims);
for (const f of fs.readdirSync(path.join(src, 'images/nitrostack'))) { const n = f.includes('(1)') ? 'team' : 'trophy';
