"""The photos of the two events: crops and small copies of the originals, without their camera data. The originals are only read.
    python tools/events.py "D:/path/to/images"        writes public/img/events
`full` pictures open when a photo is clicked, the others stand on the page."""
import sys
from pathlib import Path
from PIL import Image, ImageOps
SRC = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parents[2] / 'images'); OUT = Path(__file__).resolve().parents[1] / 'public/img/events'; OUT.mkdir(parents=True, exist_ok=True)
G, M = SRC / 'genesis', SRC / 'innovation mela'
# name: file, crop in parts of the photo (left, top, right, bottom), widths on the page, quality
PAGE = {
    'genesis-team': (G / 'AOC00883.jpg.jpeg', (.0733, .0749, .9467, .9461), (720, 1200, 1800), 74),
    'genesis-frame': (G / 'WhatsApp Image 2026-12-22 at 10.58.43 PM.jpeg', (0, 0, 1, 1), (360, 640), 78),
    'mela-team': (M / 'WhatsApp Image 2026-12-22 at 10.59.51 PM.jpeg', (.0867, .1099, .9533, .9760), (720, 1200), 76),
    'mela-hand': (M / 'AOC05478.jpg.jpeg', (.2387, .0200, .7293, 1), (360, 640), 80),
}
FULL = {'genesis-team': 1800, 'genesis-frame': 900, 'mela-team': 1500, 'mela-hand': 1800}
for name, (file, (l, t, r, b), widths, q) in PAGE.items():
    im = ImageOps.exif_transpose(Image.open(file)).convert('RGB'); w, h = im.size; part = im.crop((round(l * w), round(t * h), round(r * w), round(b * h)))
    for n in widths:
        s = part.resize((n, round(n * part.height / part.width)), Image.LANCZOS); s.save(OUT / f'{name}-{n}.webp', quality=q, method=6); print(f'{name}-{n}.webp', s.size, (OUT / f'{name}-{n}.webp').stat().st_size // 1024, 'KB')
    n = FULL[name]; s = im.resize((n, round(n * h / w)), Image.LANCZOS); s.save(OUT / f'{name}-full.webp', quality=78, method=6); print(f'{name}-full.webp', s.size, (OUT / f'{name}-full.webp').stat().st_size // 1024, 'KB')
# The same two events in the timeline, 1.6 : 1.
WHEN = Path(__file__).resolve().parents[1] / 'public/img/when'
for name, (file, (l, t, r, b)) in {'genesis': (PAGE['genesis-frame'][0], (.02, .245, .98, .646)), 'mela': (PAGE['mela-hand'][0], (.10, .02, .90, .769))}.items():
    im = ImageOps.exif_transpose(Image.open(file)).convert('RGB'); w, h = im.size; s = im.crop((round(l * w), round(t * h), round(r * w), round(b * h))); print(name, f'{s.width / s.height:.3f}'); ImageOps.fit(s, (720, 450), Image.LANCZOS).save(WHEN / f'{name}.webp', quality=80, method=6)
