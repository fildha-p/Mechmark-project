"""Prepare the client's wide scene pictures (one per product family, the office, the blog article).

    python scenes.py

Reads   source/family/<name>.jpg
Writes  assets/images/scenes/<name>.webp

The picture maker garbled a few brand names; the real lettering from the client's own photos of the
same machines is mapped back over them.
"""

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

from press_panel import homography

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "source"
OUT = ROOT.parent / "assets" / "images" / "scenes"
NAMES = ["dryers", "copra-cutter", "oil-press", "filter-press", "pulverizer", "roaster", "office", "article"]

PRESS = "new/oil-press-3hp-stand.png"
CUTTER = "original/COPRA CUTTER 2HP.tif"
# scene: [(photo with the real lettering, points in the scene, same points in that photo, area to replace)]
PATCHES = {
    "article": [
        (PRESS, [(2169, 1204), (2337, 1183), (2335, 1455), (2169, 1482), (2255.6, 1222.5), (2257, 1426), (2254, 1463), (2254.6, 1313.6)],
                [(1535, 1599), (2344, 1544), (2289, 2779), (1533, 2905), (1949, 1666), (1939, 2628), (1926, 2817), (1934, 2101)],
                [(2173, 1209), (2332, 1190), (2330, 1452), (2173, 1478)]),
        (PRESS, [(2009.5, 1075), (2202.7, 1069), (2201, 1116), (2011, 1125)],
                [(789.5, 968), (1705, 937), (1705, 1151), (804, 1202)],
                [(2070, 1084), (2150, 1082), (2150, 1110), (2070, 1113)]),
        (CUTTER, [(479, 1568), (480, 1603), (551.7, 1601.7), (513, 1795), (596.7, 1825), (435, 1803)],
                 [(697, 929), (707, 1098), (1019, 1095), (859, 2044), (1275, 2198), (458, 2061)],
                 [(434, 1555), (522, 1558), (522, 1580), (434, 1577)]),
        (CUTTER, [(479, 1568), (480, 1603), (551.7, 1601.7), (513, 1795), (596.7, 1825), (435, 1803)],
                 [(697, 929), (707, 1098), (1019, 1095), (859, 2044), (1275, 2198), (458, 2061)],
                 [(450, 1776), (576, 1794), (576, 1814), (450, 1797)]),
    ],
    "filter-press": [
        (PRESS, [(1793, 959), (1893, 965), (1893, 987), (1793, 981)],
                [(1781, 1634), (2117, 1620), (2117, 1683), (1781, 1714)],
                [(1788, 956), (1898, 962), (1898, 990), (1788, 984)]),
    ],
}
# Small print that cannot be read: plain metal instead (left, top, right, bottom).
BLANK = {"filter-press": [(1780, 952, 1906, 1022)]}


def blank(scene, box):
    a, (l, t, r, b) = np.asarray(scene, np.float32).copy(), box
    x = np.linspace(0, 1, r - l)[None, :, None]
    a[t:b, l:r] = a[t:b, l - 14:l].mean(1, keepdims=True) * (1 - x) + a[t:b, r:r + 14].mean(1, keepdims=True) * x
    return Image.fromarray(a.clip(0, 255).astype(np.uint8))


def patch(scene, photo, there, here, area):
    src = Image.open(SRC / photo).convert("RGB")
    # Shrink the photo first so the lettering stays clean at the scene's small scale.
    f = max(1, int(np.ptp([p[1] for p in here]) / np.ptp([p[1] for p in there])))
    src = src.reduce(f)
    h = homography(there, [(x / f, y / f) for x, y in here])
    top = np.asarray(src.transform(scene.size, Image.PERSPECTIVE, tuple(h), Image.BICUBIC), np.float32)
    mask = Image.new("L", scene.size)
    ImageDraw.Draw(mask).polygon(area, fill=255)
    inside, base = np.asarray(mask) > 0, np.asarray(scene, np.float32)
    # Match brightness and tint on the bare metal: just around a small label, inside a large panel.
    if inside.sum() < 8000:
        inside = (np.asarray(mask.filter(ImageFilter.MaxFilter(9))) > 0) & ~inside
    for c in range(3):
        top[..., c] *= np.median(base[..., c][inside]) / np.median(top[..., c][inside])
    m = np.asarray(mask.filter(ImageFilter.GaussianBlur(2)), np.float32)[..., None] / 255
    return Image.fromarray((base * (1 - m) + top * m).clip(0, 255).astype(np.uint8))


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for name in NAMES:
        im = Image.open(SRC / "family" / f"{name}.jpg").convert("RGB")
        for box in BLANK.get(name, []):
            im = blank(im, box)
        for p in PATCHES.get(name, []):
            im = patch(im, *p)
        im.save(SRC / "new" / f"scene-{name}.png")
        im.thumbnail((1800, 1800), Image.LANCZOS)
        dest = OUT / f"{name}.webp"
        im.save(dest, "WEBP", quality=84, method=6)
        print(f"{name:14s} {im.size} {dest.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
