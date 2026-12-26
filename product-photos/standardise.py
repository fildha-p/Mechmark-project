"""Turn the client's machine photos into one matching set for the website.

Every machine ends up on the same square white canvas, scaled to the same size,
standing on the same floor line, with the same soft shadow. Pixels of the machine
itself are not altered: only the near-white background around it is cleaned up.

Usage (from the project root):
    python product-photos/standardise.py

Reads   product-photos/source/{gemini,original}/...   (kept locally, gitignored)
Writes  assets/images/products/web/<slug>.webp
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "source"
OUT = ROOT.parent / "assets" / "images" / "products" / "web"

# slug -> source photo. All face front-left.
PHOTOS = {
    "bxd-900": "gemini/bxd-900.png",
    "dehydrator-5-tray": "gemini/dehydrator-5-tray.png",
    "dehydrator-8": "gemini/dehydrator-8.png",
    "dehydrator-11-twin": "gemini/dehydrator-11-twin.png",
    "dehydrator-12-tray": "gemini/dehydrator-12-tray.png",
    "oil-press-2hp": "gemini/oil-press-2hp.png",
    "roaster": "gemini/roaster.png",
    "oil-press-3hp": "original/3 hp oil machine.png",
    "copra-cutter": "original/COPRA CUTTER.png",
    "filter-press": "original/FILTER.png",
    "pulverizer-1-head": "original/PULVERIZER 1 HEAD.png",
    "pulverizer-2-head": "gemini/pulverizer-2-head.jpg",
    "pulverizer-3-head": "new/pulverizer-3-head.png",
    "pulverizer-4-head": "new/pulverizer-4-head.png",
    "oil-press-1hp": "new/oil-press-1hp.png",
    "oil-press-3hp-stand": "new/oil-press-3hp-stand.png",
    "storage-tank-2-taps": "new/storage-tank-2-taps.png",
    "copra-cutter-steel": "new/copra-cutter-steel.jpg",
    "roaster-electric": "new/roaster-electric.jpg",
    "roaster-gas": "new/roaster-gas.jpg",
    "roaster-firewood": "original/FIREWOOD ROASTER.jpg",
    # The client's dryer range, named by model code.
    "eldr-bxd-900": "dryers/eldr-bxd-900.jpg",
    "eldr-bxd-1500": "dryers/eldr-bxd-1500.jpg",
    "eldr-3-4430-30": "dryers/eldr-3-4430-30.jpg",
    "eldr-4-4430-40": "dryers/eldr-4-4430-40.jpg",
    "eldr-5s-4430-50": "dryers/eldr-5s-4430-50.jpg",
    "eldr-5-6044-80": "dryers/eldr-5-6044-80.jpg",
    "eldr-8-6044-120": "dryers/eldr-8-6044-120.jpg",
    "eldr-10-6044-160": "dryers/eldr-10-6044-160.jpg",
    "eldr-12-6044-190": "dryers/eldr-12-6044-190.jpg",
    "eldr-16-6044-250": "dryers/eldr-16-6044-250.jpg",
    "eldr-16dc-6044-250": "dryers/eldr-16dc-6044-250.jpg",
    "eldr-24-6044-380": "dryers/eldr-24-6044-380.jpg",
    "eldr-24dc-6044-380": "dryers/eldr-24dc-6044-380.jpg",
    "eldr-28dc-6044-450": "dryers/eldr-28dc-6044-450.jpg",
    "eldr-16-9160-500": "dryers/eldr-16-9160-500.jpg",
    "eldr-22-9160-750": "dryers/eldr-22-9160-750.jpg",
    "eldr-30-9160-1000": "dryers/eldr-30-9160-1000.jpg",
    "eldr-30-12265-1500": "dryers/eldr-30-12265-1500.jpg",
    "eldr-45-12260-2000": "dryers/eldr-45-12260-2000.jpg",
}

# Photos shot slightly crooked: degrees to turn them, clockwise. Measured from the machine's
# vertical frame edges, which should be upright.
STRAIGHTEN = {
    "copra-cutter": 2.0,
}

CANVAS = 1600          # square output, px
BOX = 1300             # machine fits inside a BOX x BOX square
FLOOR = 1450           # y of the machine's feet on the canvas
WORK = 2400            # sources are downscaled to this long side before processing
QUALITY = 84           # WebP quality


def load(path: Path, turn: float = 0.0) -> np.ndarray:
    im = Image.open(path)
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA")
        bg = Image.new("RGBA", im.size, (255, 255, 255, 255))
        bg.alpha_composite(im)
        im = bg
    im = im.convert("RGB")
    if turn:
        im = im.rotate(-turn, Image.BICUBIC, expand=True, fillcolor="white")
    im.thumbnail((WORK, WORK), Image.LANCZOS)
    return np.asarray(im).astype(np.float32)


def machine_box(dist: np.ndarray) -> tuple[int, int, int, int]:
    """Bounding box of the machine: the largest solid non-white blob and anything touching it."""
    solid = dist > 45
    solid = ndimage.binary_opening(solid, iterations=2)
    solid = ndimage.binary_closing(solid, iterations=12)
    labels, n = ndimage.label(solid)
    if n == 0:
        raise ValueError("no machine found")
    sizes = ndimage.sum(solid, labels, range(1, n + 1))
    keep = sizes >= sizes.max() * 0.02          # drop specks, keep real parts (feet, cables)
    mask = np.isin(labels, np.flatnonzero(keep) + 1)
    ys, xs = np.nonzero(mask)
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


def smoothstep(x, lo, hi):
    t = np.clip((x - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def process(src: Path, turn: float = 0.0) -> Image.Image:
    rgb = load(src, turn)
    dist = (255 - rgb).max(axis=2)              # 0 = pure white, higher = further from white
    x0, y0, x1, y1 = machine_box(dist)

    # Fade the background to pure white: faint gradients and old shadows go, the machine stays.
    keep = smoothstep(dist, 8, 24)
    region = np.zeros(dist.shape, np.float32)
    pad = int(0.02 * max(x1 - x0, y1 - y0))
    region[max(0, y0 - pad):y1 + pad, max(0, x0 - pad):x1 + pad] = 1
    region = ndimage.gaussian_filter(region, pad / 2 + 1)
    alpha = keep * region

    # If the photo cuts the machine off at the bottom (e.g. stand legs), there are no feet to
    # stand on: fade the cut-off part out softly and skip the floor shadow.
    cut_off = (dist[-4:, x0:x1] > 45).mean() > 0.01
    if cut_off:
        y1 = dist.shape[0]
        fade = int(0.14 * (y1 - y0))
        ramp = np.ones(dist.shape[0], np.float32)
        ramp[y1 - fade:y1] = 1 - smoothstep(np.arange(fade, dtype=np.float32), 0, fade - 1)
        alpha = alpha * ramp[:, None]

    alpha = alpha[..., None]
    clean = rgb * alpha + 255 * (1 - alpha)

    crop = Image.fromarray(clean.clip(0, 255).astype(np.uint8)).crop((x0, y0, x1, y1))
    scale = BOX / max(crop.width, crop.height)
    crop = crop.resize((round(crop.width * scale), round(crop.height * scale)), Image.LANCZOS)

    canvas = Image.new("RGB", (CANVAS, CANVAS), "white")
    left = (CANVAS - crop.width) // 2
    top = FLOOR - crop.height
    canvas.paste(crop, (left, top))
    if cut_off:
        return canvas

    # One consistent soft floor shadow, multiplied in so it only darkens the white floor.
    shadow = Image.new("L", (CANVAS, CANVAS), 255)
    sw, sh = int(crop.width * 0.92), max(36, int(crop.width * 0.07))
    sx, sy = (CANVAS - sw) // 2, FLOOR - sh // 2
    ellipse = Image.new("L", (sw, sh), 0)
    ImageDraw.Draw(ellipse).ellipse((0, 0, sw - 1, sh - 1), fill=255)
    shadow.paste(Image.new("L", (sw, sh), 205), (sx, sy), ellipse)
    shadow = shadow.filter(ImageFilter.GaussianBlur(sh * 0.45))
    s = np.asarray(shadow, np.float32)[..., None] / 255
    out = np.asarray(canvas, np.float32) * s
    return Image.fromarray(out.clip(0, 255).astype(np.uint8))


def main(only=()):
    OUT.mkdir(parents=True, exist_ok=True)
    for slug, rel in PHOTOS.items():
        if only and slug not in only:
            continue
        img = process(SRC / rel, STRAIGHTEN.get(slug, 0.0))
        dest = OUT / f"{slug}.webp"
        img.save(dest, "WEBP", quality=QUALITY, method=6)
        print(f"{slug:22s} {dest.stat().st_size // 1024:5d} KB")


if __name__ == "__main__":
    main(sys.argv[1:])  # optional: slugs to rebuild, e.g. `python standardise.py copra-cutter`
