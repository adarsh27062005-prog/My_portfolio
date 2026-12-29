import { copyFile, mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';

/* Where the site is online: SITE + SUB. GitHub Pages serves a repository from a folder with its name.
   With an own domain, or on a host that serves from the root, set SITE to that address and SUB to ''. */
const SITE = 'https://adarsh27062005-prog.github.io', SUB = '/My_portfolio';
const online = ['build', 'preview'].some(c => process.argv.includes(c)) ? SUB : '';

/** The source says /img/…, /work/… and so on. In the finished files every such path gets SUB in front. */
const underSub = {
  name: 'under-sub',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      if (!SUB) return; const root = fileURLToPath(dir), esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const top = (await readdir(root, { withFileTypes: true })).filter(f => f.name !== '_astro' && !f.name.endsWith('.html')).map(f => esc(f.name) + (f.isDirectory() ? '/' : '(?![\\w.-])'));
      const path = new RegExp(`(^|[\\s"'\`(,=;])/(?=${top.join('|')})`, 'gm'), front = /(\shref=")\/(?=["#])/g;
      for (const f of await readdir(root, { recursive: true })) {
        if (!/\.(html|css|js|xml)$|^robots\.txt$/.test(f)) continue; const file = join(root, f), was = await readFile(file, 'utf8');
        let now = was.replace(path, `$1${SUB}/`); if (f.endsWith('.html')) now = now.replace(front, `$1${SUB}/`); if (/\.(xml|txt)$/.test(f)) now = now.replaceAll(SITE + '/', `${SITE}${SUB}/`); if (now !== was) await writeFile(file, now);
      }
    },
  },
};

/** The hand control runs on Google's MediaPipe. Its engine (13 MB) is installed with the packages and copied next to its model, so this site needs no other server. */
const from = fileURLToPath(new URL('node_modules/@mediapipe/tasks-vision/', import.meta.url)), to = fileURLToPath(new URL('public/hands/', import.meta.url)); await mkdir(to, { recursive: true });
for (const [a, b] of [['vision_bundle.cjs', 'vision_bundle.js'], ['wasm/vision_wasm_internal.js', 'vision_wasm_internal.js'], ['wasm/vision_wasm_internal.wasm', 'vision_wasm_internal.wasm']]) { const now = await stat(to + b).catch(() => null), then = await stat(from + a).catch(() => null); if (then && now?.size !== then.size) await copyFile(from + a, to + b); }

export default defineConfig({
  site: SITE,
  base: online || '/',
  output: 'static',
  devToolbar: { enabled: false },
  build: { inlineStylesheets: 'always' },   // one page, about 14 KB of styles: sent with it, the first paint does not wait for a second request
  integrations: [underSub],
});
