"""Place the cut-out machines in one shared factory room.

    python room.py [slug ...]

Reads   source/room/plate.png  (the client's factory room, emptied) and the photos listed in standardise.py
Writes  assets/images/products/room/<slug>.webp

The machine's own pixels are kept. Its floor shadow comes from the original photo, with a soft
extra shadow and a faint reflection so it sits on the floor.
"""

import sys

import numpy as np
from PIL import Image
from scipy import ndimage

from cutout import cutout
from standardise import OUT, PHOTOS, SRC, STRAIGHTEN, load

ROOM = OUT.parent / "room"
W = H = 1600
FEET = 1455            # y of the lowest foot
MAX_H, MAX_W = 1150, 1240
CENTRE = {"copra-cutter": 0.42, "pulverizer-1-head": 0.46}     # position across the photo (default: middle)
SIZE = {"oil-press-3hp": 0.80, "dehydrator-5-tray": 0.86, "storage-tank-2-taps": 0.92,
        "pulverizer-1-head": 0.88, "copra-cutter-steel": 0.88,
        "oil-press-1hp": 0.80, "oil-press-2hp": 0.90}      # smaller machines are shown smaller
CUT_OFF = {"oil-press-1hp", "oil-press-2hp", "oil-press-3hp-stand"}         # photos end above the feet: the stand runs out of the picture
# Dryers are sized against each other. (cabinet height in cm, length of its front corner edge in
# the photo as a fraction of the photo's height). Heights are the client's figures; 5S, 10, 16DC, 24DC
# and 28DC are worked out from models with the same trays.
CABINET = {
    "eldr-3-4430-30": (54, .3625), "eldr-4-4430-40": (64, .3625), "eldr-5s-4430-50": (74, .405),
    "eldr-5-6044-80": (74, .350), "eldr-8-6044-120": (104, .450), "eldr-10-6044-160": (126, .485),
    "eldr-12-6044-190": (148, .5075), "eldr-16-6044-250": (108, .340), "eldr-16dc-6044-250": (108, .370),
    "eldr-24-6044-380": (149, .4225), "eldr-24dc-6044-380": (149, .4875), "eldr-28dc-6044-450": (170, .425),
    "eldr-16-9160-500": (120, .325), "eldr-22-9160-750": (150, .450), "eldr-30-9160-1000": (200, .5475),
    "eldr-30-12265-1500": (200, .4925), "eldr-45-12260-2000": (200, .489)}
SIZE |= {"eldr-bxd-900": 0.84, "eldr-bxd-1500": 0.97, "eldr-30-9160-1000": 0.96, "eldr-45-12260-2000": 1.10, "eldr-24dc-6044-380": 1.08}
TONE = np.array([0.95, 0.955, 0.915], np.float32)       # colour match to the client's picture


def room() -> np.ndarray:
    im = Image.open(SRC / "room" / "plate.png").convert("RGB").resize((W, H), Image.LANCZOS)
    a = np.asarray(im, np.float32)
    # Camera focus is on the machine: far wall soft, floor near the feet sharp.
    soft = np.dstack([ndimage.gaussian_filter(a[..., c], 2.4) for c in range(3)])
    y = np.arange(H, dtype=np.float32)[:, None, None]
    near = np.clip((y - 0.55 * H) / (0.25 * H), 0, 1)
    out = soft * (1 - near) + a * near
    return out * (TONE + (1 - TONE) * (out / 255) ** 5)      # windows stay white


def place(slug: str) -> Image.Image:
    rgb = load(SRC / PHOTOS[slug], STRAIGHTEN.get(slug, 0.0))
    cut = cutout(rgb, slug)
    alpha = cut[..., 3] / 255
    ys, xs = np.nonzero(alpha > 0.5)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    k = min(MAX_H / (y1 - y0), MAX_W / (x1 - x0))
    if slug in CABINET:         # true order of sizes, evened out so the smallest is still easy to see
        cm, edge = CABINET[slug]
        k = 950 * (cm / 200) ** 0.6 / (edge * rgb.shape[0])
    k *= SIZE.get(slug, 1.0)
    feet = FEET
    if slug in CUT_OFF:
        k, feet = SIZE.get(slug, 1.0) * 1330 / (y1 - y0), H + 4
    ox, oy = W * CENTRE.get(slug, 0.5) - k * (x0 + x1) / 2, feet - k * y1

    def warp(ch, fill):
        im = Image.fromarray(ch.astype(np.float32))
        size = (round(im.width * k), round(im.height * k))
        big = Image.new("F", (W, H), fill)
        big.paste(im.resize(size, Image.LANCZOS), (round(ox), round(oy)))
        return np.asarray(big)

    a = warp(alpha, 0).clip(0, 1)
    pre = np.dstack([warp(cut[..., c] * alpha, 0) for c in range(3)])

    if slug in CUT_OFF:
        img = room()
        img = img * (1 - a[..., None]) + pre
        return Image.fromarray(img.clip(0, 255).astype(np.uint8))

    # Shadow from the photo: how much darker than white the floor is, near the base only.
    lum = np.where(alpha > 0.02, 255, rgb.min(axis=2))
    weight = (alpha <= 0.02).astype(np.float32)
    lum = ndimage.gaussian_filter(lum * weight, 5) / np.maximum(ndimage.gaussian_filter(weight, 5), 1e-3)
    own = warp(np.where(ndimage.gaussian_filter(weight, 5) > 0.02, lum, 255), 255) / 250
    yy = np.arange(H, dtype=np.float32)[:, None]
    base = np.clip((yy - (FEET - 0.35 * k * (y1 - y0))) / 60, 0, 1)
    own = 1 - (1 - own.clip(0.35, 1)) * base

    # Wide soft shadow: the machine's lower part, flattened onto the floor.
    low = a * np.clip((yy - (FEET - 0.30 * k * (y1 - y0))) / 40, 0, 1)
    wide = ndimage.shift(ndimage.gaussian_filter(low, (22, 42)), (10, -14), order=1)
    tight = ndimage.shift(ndimage.gaussian_filter(low, (6, 9)), (5, 0), order=1)
    shade = own * (1 - 0.50 * wide) * (1 - 0.45 * tight)

    # Faint, blurred reflection below the feet.
    img = room()
    flip = np.zeros_like(pre); fa = np.zeros_like(a)
    n = H - FEET
    flip[FEET:], fa[FEET:] = pre[FEET - n:FEET][::-1], a[FEET - n:FEET][::-1]
    fade = np.clip(1 - (yy - FEET) / n, 0, 1)
    fr = np.dstack([ndimage.gaussian_filter(flip[..., c], (7, 3)) for c in range(3)])
    fm = ndimage.gaussian_filter(fa, (7, 3))
    s = 0.16 * fade
    img = img * (1 - (fm * s)[..., None]) + fr * s[..., None]

    img = img * shade[..., None]
    img = img * (1 - a[..., None]) + pre
    return Image.fromarray(img.clip(0, 255).astype(np.uint8))


def main(only=()):
    ROOM.mkdir(parents=True, exist_ok=True)
    for slug in PHOTOS:
        if only and slug not in only:
            continue
        dest = ROOM / f"{slug}.webp"
        place(slug).save(dest, "WEBP", quality=86, method=6)
        print(f"{slug:22s} {dest.stat().st_size // 1024:5d} KB")


if __name__ == "__main__":
    main(sys.argv[1:])
