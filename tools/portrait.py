"""Swap the portrait. One command cuts the person out of the photo, puts the head where the page expects it, completes the
shoulders and turns it black and white. Everything happens on this computer, and the photo itself is not changed.

    python tools/portrait.py "D:/path/photo.jpg"               puts it on the page (public/img/portrait.webp and two smaller ones)
    python tools/portrait.py "D:/path/photo.jpg" --out DIR     writes it somewhere else, with proof.jpg, to look at first
    --zoom 1.05  --right 10  --down -8                         nudge the head by hand (pixels of a picture 1280 high)
    --plain-strap                                              takes the lettering off an orange lanyard (retouched photos garble it)

Best photo: a plain light wall behind (not the colour of the shirt), from the chest up, eyes to the camera, 1500 px or taller.
Then run tools/share.py."""
import argparse, os
import cv2, numpy as np
from scipy import ndimage as ndi
from PIL import Image

a = argparse.ArgumentParser(); a.add_argument('photo'); a.add_argument('--out', default=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'img')); a.add_argument('--zoom', type=float, default=1); a.add_argument('--right', type=float, default=0); a.add_argument('--down', type=float, default=0); a.add_argument('--plain-strap', action='store_true'); o = a.parse_args()
W, H = 1580, 1280                                   # the picture on the page
TOP, NECK, MID = 78, 779, 786                       # where the page expects the top of the hair, the narrowest part of the neck and the middle of the head


def wall(im):
    """The colour behind the person: the median of the top and of both sides."""
    h, w = im.shape[:2]; return np.median(np.concatenate([im[:h // 32].reshape(-1, 3), im[:h * 47 // 100, :max(8, w // 32)].reshape(-1, 3), im[:h * 47 // 100, -max(8, w // 32):].reshape(-1, 3)]), 0)


def body(im, bg):
    """A solid mask of the person."""
    d = cv2.GaussianBlur(np.linalg.norm(im - bg, axis=2), (0, 0), 1.2); solid = cv2.morphologyEx((d > .055).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    lab, n = ndi.label(solid); keep = lab == (1 + int(np.argmax(ndi.sum(solid, lab, range(1, n + 1)))))
    return ndi.binary_fill_holes(np.pad(keep, ((0, 1), (1, 1)), constant_values=((0, 1), (0, 0))))[:-1, 1:-1]


def head(mask):
    """Top of the hair, narrowest row of the neck, middle of the head. Read from the outline, so no face model is needed."""
    rows = np.where(mask.sum(1) > mask.shape[1] * .02)[0]; top = rows[0]; wide = ndi.uniform_filter1d(mask.sum(1).astype(float), 9); h = mask.shape[0]
    big = top + int(np.argmax(wide[top:top + (h - top) // 2]))                                  # the widest row in the upper half is the head
    neck = big + int(np.argmin(wide[big:big + max(20, int((big - top) * 2.6))])); xs = np.where(mask[top:neck])[1]
    return top, neck, float(np.median(xs))


def ell(n): return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))


def strap(im):
    """An orange lanyard without its letters: what is light inside the strap is filled from the strap around it."""
    hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV); on = ((hsv[..., 0] > 4) & (hsv[..., 0] < 18) & (hsv[..., 1] > 185) & (hsv[..., 2] > 120)).astype(np.uint8)
    lab, n = ndi.label(cv2.morphologyEx(on, cv2.MORPH_CLOSE, ell(max(9, im.shape[1] // 90)))); size = ndi.sum(np.ones(on.shape), lab, range(1, n + 1)); whole = np.isin(lab, 1 + np.where(size > on.size * .0012)[0]).astype(np.uint8)
    letters = cv2.dilate(cv2.erode(whole, ell(5)) & (1 - on), ell(5)) & cv2.erode(whole, ell(3)); return cv2.inpaint(im, letters, 6, cv2.INPAINT_TELEA)


def cut(im, bg, y0):
    """Colour and alpha. Hair and skin are far darker than the wall, so there every pixel is weighed between the wall and the nearest sure piece of the head, and single strands survive.
    A shirt can be nearly as light as the wall: below the collar the edge comes from the outline of the whole person. y0: the first row's place on the page."""
    h, w = im.shape[:2]; keep = body(im, bg); k8 = keep.astype(np.uint8); row = np.arange(h)[:, None] + y0
    far = np.linalg.norm(im - bg, axis=2); sure = cv2.erode((cv2.GaussianBlur(far, (0, 0), .7) > .5).astype(np.uint8), ell(3)); lab, n = ndi.label(sure); sure = (lab == 1 + int(np.argmax(ndi.sum(sure, lab, range(1, n + 1))))).astype(np.uint8)
    cloth = (cv2.erode(k8, ell(29)) > 0) & (cv2.GaussianBlur(far, (0, 0), 1.5) < .34) & ~ndi.binary_fill_holes(sure); light = np.where((row[:, 0] > NECK - 40) & (cloth.sum(1) > 5))[0]; collar = row[light[0], 0] - 52 if len(light) else H + 99    # the first row with light cloth well inside the outline; its tips begin about 50 rows higher
    sure |= cv2.erode(k8, ell(121))                                                                                                                                  # deep inside nothing is wall, however light it is: eyes, a shine on the skin
    d, i = ndi.distance_transform_edt(sure == 0, return_indices=True); soft = lambda v: cv2.GaussianBlur(v, (0, 0), 2.2); tone = (soft(im * sure[..., None]) / np.maximum(soft(sure.astype(np.float32)), 1e-3)[..., None])[i[0], i[1]]
    top = np.clip((((bg - im) * (bg - tone)).sum(2) / np.maximum(((bg - tone) ** 2).sum(2), 1e-4) - .09) / .86, 0, 1) * np.clip((46 - d) / 12, 0, 1); top = np.maximum(top, cv2.GaussianBlur(sure.astype(np.float32), (0, 0), .8) * (sure > 0))
    edge = np.clip((cv2.GaussianBlur(cv2.erode(k8, ell(5)).astype(np.float32), (0, 0), 1.) - .25) / .6, 0, 1); low = np.clip((row - collar + 4) / 10, 0, 1).astype(np.float32)
    al = top * (1 - low) + edge * low; al[al < .02] = 0
    A = np.maximum(al, .08)[..., None]; free = np.clip((im - (1 - A) * bg) / A, 0, 1); mix = np.clip((.98 - al) / .3, 0, 1)[..., None]; rgb = im * (1 - mix) + free * mix   # takes the wall out of the edge
    ins = cv2.erode(k8, ell(13)); i = ndi.distance_transform_edt(ins == 0, return_distances=False, return_indices=True); fill = cv2.GaussianBlur(im[i[0], i[1]], (0, 0), 1.5)
    rim = cv2.GaussianBlur((ins == 0).astype(np.float32) * low, (0, 0), 1.2)[..., None] * low[..., None]; rgb = rgb * (1 - rim) + fill * rim                              # no white halo on the collar and the shoulders
    print(f'collar at row {collar}'); return (np.dstack([rgb, al]) * 255 + .5).astype(np.uint8)


def shoulders(c, x0, x1):
    """Where the photo cuts a sleeve off, the line goes on, as steep as it was and steeper, and cloth from further in fills the gap."""
    on = c[..., 3] > 128; out = c.copy(); yy = np.arange(H)
    for side in (-1, 1):
        room = x0 if side < 0 else W - x1; at = (lambda d: x0 + 1 + d) if side < 0 else (lambda d: x1 - 2 - d)                 # d counts inward from the photo's edge
        e = [np.where(on[:, at(d)])[0] for d in (0, 45, 90)]
        if room < 40 or any(not len(v) for v in e) or e[0][0] > H - 12: continue                                                # nothing was cut off here
        y = [int(v[0]) for v in e]; s = max(.25, (y[0] - y[1]) / 45); bend = max(.004, (y[0] - 2 * y[1] + y[2]) / 45 ** 2); n = min(room - 14, (np.sqrt(s * s + 2 * bend * (H - y[0])) - s) / bend); k = max(bend / 2, (H - y[0] - s * n) / n ** 2)
        for d in range(-16, room):                                                                                               # the cloth comes from 118 px further in, and the first 16 px are a blend, so no mark repeats side by side
            a = np.clip(yy - (y[0] + s * d + k * max(d, 0) ** 2) + .5, 0, 1)
            if a.max() == 0: break
            to, fr = at(-d), at(118 - d) if d < 100 else at(18); new = a > 0; mixin = min(1, (d + 17) / 17); there = on[new, fr][:, None]
            out[new, to, :3] = np.where(there, c[new, to, :3] * (1 - mixin) + c[new, fr, :3] * mixin if d <= 0 else c[new, fr, :3], c[H - 30, at(4), :3])
            if d > -3: out[..., to, 3] = np.maximum(out[..., to, 3] if d > 0 else 0, (a * 255).astype(np.uint8))
    return out


src = cv2.imdecode(np.fromfile(o.photo, np.uint8), cv2.IMREAD_COLOR)                                                           # also turns a phone photo upright
if src is None: raise SystemExit('This file is not a picture I can read: ' + o.photo)
src = strap(src) if o.plain_strap else src; h, w = src.shape[:2]; small = cv2.resize(src, (round(w * H / h), H), interpolation=cv2.INTER_AREA) if h != H else src; f = small.astype(np.float32) / 255; bg = wall(f)
if bg.mean() < .6: print('The wall looks dark. The cut-out needs a plain light wall, so check the result.')
top, neck, mid = head(body(f, bg)); s = (NECK - TOP) / (neck - top) * o.zoom; s = max(s, (H - TOP) / (H - top))               # the photo has to reach the bottom of the page's picture
if abs(s - 1) < .004: s = 1
big = small if s == 1 and h == H else cv2.resize(src, (round(small.shape[1] * s), round(H * s)), interpolation=cv2.INTER_AREA if h > H * s else cv2.INTER_CUBIC)
x, y = round(MID - mid * s + o.right), round(TOP - top * s + o.down); print(f'head found: top {top}, neck {neck}, middle {mid:.0f} of {small.shape[1]}x{H}; scaled by {s:.3f}, moved to {x}, {y}')
l, t, r, b = max(0, x), max(0, y), min(W, x + big.shape[1]), min(H, y + big.shape[0]); part = big[t - y:b - y, l - x:r - x].astype(np.float32) / 255
c = np.zeros((H, W, 4), np.uint8); c[t:b, l:r] = cut(part, wall(part), t)
chest, half = c[min(round(neck * s) + y + 250, H - 60):H - 20, :, 3] > 128, (c[TOP + 150:NECK - 150, :, 3] > 128).sum(1).max() / 2                          # below the collar both shoulders reach further out than the head
if not chest.any(1).all() or min((MID + o.right - chest.argmax(1)).min(), (W - chest[:, ::-1].argmax(1) - MID - o.right).min()) < half * .9: print('WARNING: part of the body is missing. The clothes and the wall have almost the same colour; use a photo with a darker wall or darker clothes.')
c = shoulders(c, l, r)
g = np.clip((c[..., 2::-1] @ np.array([.2126, .7152, .0722]) - 127.5) * 1.1 + 127.5, 0, 255).round().astype(np.uint8)          # black and white, baked in so the page never has to filter a full-screen photo
im = Image.fromarray(np.dstack([g, g, g, c[..., 3]])); os.makedirs(o.out, exist_ok=True); im.save(os.path.join(o.out, 'portrait.webp'), quality=86, method=6); [im.resize(z, Image.LANCZOS).save(os.path.join(o.out, n), quality=82, method=6) for z, n in (((988, 800), 'portrait-800.webp'), ((1264, 1024), 'portrait-1264.webp'))]
if os.path.abspath(o.out) != os.path.abspath(a.get_default('out')):
    sheet = Image.new('RGB', (W * 2, H), (233, 236, 241)); sheet.paste((20, 18, 60), (W, 0, W * 2, H)); [sheet.paste(im, (k, 0), im) for k in (0, W)]; sheet.resize((W, H // 2)).save(os.path.join(o.out, 'proof.jpg'), quality=88)
print('written to', os.path.abspath(o.out))
