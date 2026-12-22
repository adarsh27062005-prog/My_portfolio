/** The workbook on the page. Its values are made up from the cell's name, so the page and the script always agree on them. */
const unit = ['Dental', 'Medical', 'Animal Health', 'Special Mkts'], step = ['post', 'post', 'open', 'cncl'];
const hash = (s: string) => { let x = 7; for (const c of s) x = Math.imul(x ^ c.charCodeAt(0), 16777619) >>> 0; return x; };
const fill: Record<string, (n: number, sheet: string) => string> = {
  A: n => String(700100 + n % 899), B: n => 'OLI-' + (10000 + n % 89999), C: n => String(1 + n % 9), D: n => (n % 9000 / 10).toFixed(2), E: n => String(n % 40 * 5), F: n => unit[n % 4], G: n => step[n % 4],
  H: n => 'ACC-' + (1000 + n % 8999), I: () => 'EARN', J: n => String(20 * (4 + n % 86)), K: n => String(n % 12 * 20), L: n => '2026-06-0' + (1 + n % 4), M: (n, sheet) => sheet === 'Transaction_History' ? String(1100 + n % 60) : '2026-06-04',
};
/** What stands in cell `k`, say F47, of a sheet. */
export const cell = (k: string, sheet: string) => fill[k[0]](hash(k + sheet), sheet);
