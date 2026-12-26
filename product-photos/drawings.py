"""Turn the client's black line drawings into icons for "Select your product".

    python drawings.py

Reads   source/drawings/<name>.png      (black lines on white, as sent by the client)
Writes  assets/images/products/drawings/<name>.webp

The output is a stencil: only its transparency matters, the site fills it with the text colour.
Thin lines are thickened so they stay visible at icon size, except where the drawing is
already dense (motors, gears), which would fill in.
"""

from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

HERE = Path(__file__).resolve().parent
SRC = HERE / "source" / "drawings"
OUT = HERE.parent / "assets" / "images" / "products" / "drawings"

SHOWN = 100                 # height on the page, px
BOX = (170, SHOWN)          # largest size on the page; files are twice that for sharp screens
EXTRA = 0.8                 # added line width on the page, px

# Areas to blank, in source pixels: another company's name on the pulverizer's plate.
ERASE = {"pulverizer": [(151, 141, 219, 178)]}


def disc(diameter: float) -> np.ndarray:
    r = int(diameter // 2)
    y, x = np.mgrid[-r:r + 1, -r:r + 1]
    return np.hypot(x, y) <= diameter / 2


def icon(path: Path) -> Image.Image:
    img = Image.open(path).convert("L")
    for box in ERASE.get(path.stem, []):
        img.paste(255, box)
    ink = np.clip((235 - np.asarray(img, np.float32)) / 150, 0, 1)
    ys, xs = np.nonzero(ink > 0.4)
    ink = np.pad(ink[ys.min():ys.max() + 1, xs.min():xs.max() + 1], 6)
    h, w = ink.shape
    k = min(BOX[0] / w, BOX[1] / h)

    thick = ndimage.grey_dilation(ink, footprint=disc(EXTRA / k + 1))
    density = ndimage.gaussian_filter(ink, 3.0 / k)
    dense = np.clip((density - 0.16) / 0.14, 0, 1)
    ink = thick * (1 - dense) + ink * dense

    alpha = Image.fromarray((ink * 255).astype(np.uint8)).resize((round(w * k * 2), round(h * k * 2)), Image.LANCZOS)
    out = Image.new("RGBA", alpha.size, (255, 255, 255, 0))
    out.putalpha(alpha)
    return out


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for path in sorted(SRC.glob("*.png")):
        dest = OUT / f"{path.stem}.webp"
        im = icon(path)
        im.save(dest, "WEBP", quality=80, alpha_quality=85, method=6)
        print(f"{path.stem:14s} {im.size}  {dest.stat().st_size // 1024} KB")
