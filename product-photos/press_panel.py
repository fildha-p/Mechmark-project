"""Put the readable control panel of the 3 HP press onto its photo on the stand.

The client's stand photo has blurred, unreadable labels. Their sharp photo of the same machine
shows the same front, so it is mapped over using seven screws/marks visible in both.

Reads   source/original/1 HP OIL MACHINE b.png (stand; the client confirmed it is the 3 HP),
        source/original/3 hp oil machine.png  (sharp panel)
Writes  source/new/oil-press-3hp-stand.png
"""

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SRC = Path(__file__).resolve().parent / "source"
K = 3       # the stand photo is small: work at three times its size

STAND = [(565.1, 599.7), (729.4, 585.7), (563, 859.4), (720.7, 835.9), (564, 731.5), (724.9, 712.3), (645, 701)]
SHARP = [(2037.5, 1244.5), (2513, 1174), (2036.4, 2009), (2479.6, 1902), (2036.4, 1634), (2495, 1543.7), (2269.7, 1525.8)]
# Part of the front that is replaced, in stand-photo pixels.
AREA = [(532, 545), (768, 526), (761, 900), (755, 926), (536, 957)]


def homography(a, b):
    """3x3 matrix taking points a to points b (least squares)."""
    rows, rhs = [], []
    for (x, y), (u, v) in zip(a, b):
        rows += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]
        rhs += [u, v]
    return np.linalg.lstsq(np.array(rows, float), np.array(rhs, float), rcond=None)[0]


def main():
    stand = Image.open(SRC / "original" / "1 HP OIL MACHINE b.png").convert("RGB")
    stand = stand.resize((stand.width * K, stand.height * K), Image.LANCZOS)
    sharp = Image.open(SRC / "original" / "3 hp oil machine.png").convert("RGB")

    big = [(x * K, y * K) for x, y in STAND]
    h = homography(big, SHARP)
    print("fit error, px:", [round(float(np.hypot((h[0]*x+h[1]*y+h[2])/(h[6]*x+h[7]*y+1)-u, (h[3]*x+h[4]*y+h[5])/(h[6]*x+h[7]*y+1)-v)), 1)
                             for (x, y), (u, v) in zip(big, SHARP)])
    front = sharp.transform(stand.size, Image.PERSPECTIVE, tuple(h), Image.BICUBIC)

    mask = Image.new("L", stand.size)
    ImageDraw.Draw(mask).polygon([(x * K, y * K) for x, y in AREA], fill=255)
    a, b = np.asarray(stand, np.float32), np.asarray(front, np.float32)
    inside = np.asarray(mask) > 0

    # Match the bare metal's brightness: a smooth plane fitted to the ratio of the two photos.
    metal = inside & (np.ptp(a, axis=2) < 22) & (np.ptp(b, axis=2) < 22) & (a.min(2) > 130) & (b.min(2) > 110)
    ys, xs = np.nonzero(metal)
    pick = np.random.default_rng(0).choice(len(ys), 40000)
    ys, xs = ys[pick], xs[pick]
    basis = lambda x, y: np.stack([np.ones_like(x), x, y, x * y], -1)
    yy, xx = np.mgrid[0:stand.height, 0:stand.width].astype(np.float32) / 1000
    for c in range(3):
        ratio = a[ys, xs, c] / b[ys, xs, c]
        coef = np.linalg.lstsq(basis(xs / 1000, ys / 1000), ratio, rcond=None)[0]
        b[..., c] *= basis(xx, yy) @ coef.astype(np.float32)

    m = np.asarray(mask.filter(ImageFilter.GaussianBlur(7)), np.float32)[..., None] / 255
    Image.fromarray((a * (1 - m) + b * m).clip(0, 255).astype(np.uint8)).save(SRC / "new" / "oil-press-3hp-stand.png")


if __name__ == "__main__":
    main()
