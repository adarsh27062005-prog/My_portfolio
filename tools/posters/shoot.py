"""Takes the poster pictures for the letters of the name, the skills and the timeline, and cuts the two photos of the timeline. Start the site first (npm run dev), then: python tools/posters/shoot.py"""
import io, shutil, sys
from pathlib import Path
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parents[2]; url = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:4321'; page = root / 'src/pages/lab/posters.astro'; page.parent.mkdir(exist_ok=True); shutil.copy(root / 'tools/posters/posters.astro', page)
keys = ['retino', 'ifdcs', 'anomaly', 'curio', 'rail', 'casefile', 'evaluator', 'analytics', 'curio2', 'cit', 'apps']; out = root / 'public/img/posters'; out.mkdir(parents=True, exist_ok=True)
def save(m, k):
    for w, tail in ((720, ''), (460, '-s')): m.resize((w, w * 2 // 3), Image.LANCZOS).save(out / f'{k}{tail}.webp', quality=60 if tail else 80, method=6)
    print(k, (out / f'{k}.webp').stat().st_size, (out / f'{k}-s.webp').stat().st_size)

try:
    with sync_playwright() as p:
        b = p.chromium.launch(); g = b.new_page(viewport=dict(width=1300, height=900), device_scale_factor=2); [(g.goto(url + '/lab/posters/', wait_until='load'), g.wait_for_timeout(2500)) for _ in range(2)]   # the server reloads a page it has just learned about
        g.add_style_tag(content='*{transition:none!important;animation:none!important}'); shots = {}
        for k in keys:
            g.evaluate("document.querySelectorAll('[data-cover]').forEach(c=>c.classList.add('go'))"); g.wait_for_timeout(150); shots[k] = Image.open(io.BytesIO(g.locator('#' + k).screenshot())).convert('RGB')
            if g.evaluate("document.querySelectorAll('[data-cover]:not(.go)').length"): raise SystemExit(k + ' was not fully drawn, nothing saved')
        [save(m, k) for k, m in shots.items()]
        b.close()
finally:
    page.unlink(missing_ok=True)
# The timeline: the team at NitroStack, and the two projects of the Smart India Hackathon in one picture, parted along the page's slant.
W, H = 720, 450; when = root / 'public/img/when'; when.mkdir(exist_ok=True)
t = Image.open(root / 'public/img/win-team-1800.webp').convert('RGB'); k = max(W / t.width, H / t.height) * 1.05; t = t.resize((round(t.width * k), round(t.height * k)), Image.LANCZOS); x, y = round((t.width - W) * .5), round((t.height - H) * .45)
t.crop((x, y, x + W, y + H)).save(when / 'nitrostack.webp', quality=80, method=6)
a, b = [Image.open(out / f'{k}.webp').convert('RGB') for k in ('retino', 'ifdcs')]; m = Image.new('L', (W * 2 + 400, H * 2 + 100), 0); ImageDraw.Draw(m).polygon([(W * 1.14, 0), (m.width, 0), m.size, (W * .829, m.height)], fill=255)
s = Image.new('RGB', (W, H), '#14123C'); s.paste(a, (-150, -15)); s.paste(b, (100, -15), m.crop((200, 0, 200 + 2 * b.width, 2 * b.height)).resize(b.size, Image.LANCZOS)); s.save(when / 'sih.webp', quality=80, method=6)
