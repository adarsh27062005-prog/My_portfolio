/**
 * Today's hot spots for the globe in front of IFDCS. NASA's FIRMS service publishes every heat reading of the satellite NOAA-20 as an open table, renewed all day.
 * node tools/fires.mjs   writes public/live/fires.json. If NASA cannot be reached, the last snapshot stays, and the page shows the date of whatever it has.
 */
import { readFile, writeFile } from 'node:fs/promises';
const SRC = 'https://firms.modaps.eosdis.nasa.gov/data/active_fire/noaa-20-viirs-c2/csv/J1_VIIRS_C2_Global_24h.csv', OUT = new URL('../public/live/fires.json', import.meta.url), CELL = .3, MOST = 11000;
const stop = m => { console.warn(`fires: ${m}. The last snapshot stays.`); process.exit(0); };
let text; try { const r = await fetch(SRC, { signal: AbortSignal.timeout(60000) }); if (!r.ok) stop(`the server answered ${r.status}`); text = await r.text(); } catch (e) { stop(String(e.message ?? e)); }
const [head, ...rows] = text.trim().split('\n'), at = Object.fromEntries(head.trim().split(',').map((k, i) => [k, i])); if (!('latitude' in at) || !('frp' in at) || rows.length < 5000) stop(`only ${rows.length} rows`);
// One point for each cell of about 30 km: its strongest reading. The number on the page counts every reading.
// The table reaches back further than a day, so it is cut to the 24 hours before its newest reading.
const read = rows.map(r => r.split(',')).map(c => [+c[at.latitude], +c[at.longitude], +c[at.frp], Date.parse(`${c[at.acq_date]}T${c[at.acq_time].padStart(4, '0').replace(/(..)(..)/, '$1:$2')}Z`)]).filter(r => r.every(Number.isFinite)), last = read.reduce((a, r) => Math.max(a, r[3]), 0), day = read.filter(r => r[3] > last - 864e5), total = day.length, iso = t => new Date(t).toISOString().slice(0, 16) + 'Z', from = iso(last - 864e5), to = iso(last);
const cells = new Map();
for (const [la, lo, f] of day) {
  const k = `${Math.floor(la / CELL)},${Math.floor(lo / (CELL / Math.max(.2, Math.cos(la * Math.PI / 180))))}`, was = cells.get(k); if (!was || was[2] < f) cells.set(k, [la, lo, f]); }
const pts = [...cells.values()].sort((a, b) => b[2] - a[2]).slice(0, MOST), buf = Buffer.alloc(pts.length * 5); pts.forEach(([la, lo, f], i) => { buf.writeInt16LE(Math.round(la * 300), i * 5); buf.writeInt16LE(Math.round(lo * 180), i * 5 + 2); buf.writeUInt8(Math.min(255, Math.round(Math.log2(1 + f) * 26)), i * 5 + 4); });
await writeFile(OUT, JSON.stringify({ satellite: 'NOAA-20', source: 'NASA FIRMS', from, to, total, shown: pts.length, points: buf.toString('base64') })); const was = JSON.parse(await readFile(OUT, 'utf8')); console.log(`fires: ${was.total} readings from ${was.from} to ${was.to}, ${was.shown} points, ${(JSON.stringify(was).length / 1024).toFixed(0)} KB`);
