"""Build the assets for the homepage "blueprint to machine" animation.

For each machine below it writes
  assets/images/hero/<slug>.webp        the machine cut out on a transparent background
  frontend/src/blueprintMachines.json   its traced outline and main edges, as SVG paths

The drawing and the cutout share one coordinate system (a SIZE x SIZE square), so the
lines land exactly on the photo when it fades in.

    python hero_blueprint.py          (needs opencv-python-headless, numpy, pillow, scipy)
"""

import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from scipy import ndimage

from standardise import PHOTOS, SRC, STRAIGHTEN, load, machine_box, smoothstep

ROOT = Path(__file__).resolve().parent
HERO = ROOT.parent / "assets" / "images" / "hero"
DATA = ROOT.parent / "frontend" / "src" / "blueprintMachines.json"

SIZE = 900             # square the machine is drawn in, px
FIT = 0.86             # machine's longest side as a share of SIZE
MAX_EDGES = 70         # longest inner edges kept per machine

# slug, model line, name line (as shown on the site)
MACHINES = [
    ("bxd-900", "ELDR-BXD-900", "Trayless Electric Dryer"),
    ("copra-cutter", "CTR-202", "Heavy Copra Cutter"),
    ("oil-press-3hp", "MCO-203", "Mini Commercial Oil Press"),
]


def cutout(slug: str) -> Image.Image:
    """The machine on a transparent SIZE x SIZE canvas, feet on a common floor line."""
    rgb = load(SRC / PHOTOS[slug], STRAIGHTEN.get(slug, 0.0))
    dist = (255 - rgb).max(axis=2)
    x0, y0, x1, y1 = machine_box(dist)

    # Solid where the photo differs from white; holes inside the machine (white panels,
    # cloth bags) are filled so they stay opaque.
    solid = ndimage.binary_closing(dist > 22, iterations=6)
    solid = ndimage.binary_fill_holes(solid)
    solid = ndimage.binary_opening(solid, iterations=2)
    labels, n = ndimage.label(solid)
    sizes = ndimage.sum(solid, labels, range(1, n + 1))
    solid = np.isin(labels, np.flatnonzero(sizes >= sizes.max() * 0.02) + 1)
    alpha = ndimage.gaussian_filter(solid.astype(np.float32), 1.2)
    alpha = np.maximum(alpha * smoothstep(dist, 4, 18), alpha * solid)

    rgba = np.dstack([rgb, alpha * 255]).clip(0, 255).astype(np.uint8)
    crop = Image.fromarray(rgba, "RGBA").crop((x0, y0, x1, y1))
    scale = SIZE * FIT / max(crop.size)
    crop = crop.resize((round(crop.width * scale), round(crop.height * scale)), Image.LANCZOS)

    canvas = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    floor = round(SIZE * (0.5 + FIT / 2))
    canvas.paste(crop, ((SIZE - crop.width) // 2, floor - crop.height))
    return canvas


def path_d(points: np.ndarray, closed: bool) -> str:
    pts = points.reshape(-1, 2)
    d = "M" + " L".join(f"{x} {y}" for x, y in pts)
    return d + (" Z" if closed else "")


def trace(img: Image.Image) -> dict:
    rgba = np.asarray(img)
    mask = (rgba[..., 3] > 128).astype(np.uint8)

    outer, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    outer = [cv2.approxPolyDP(c, 1.6, True) for c in outer if cv2.arcLength(c, True) > 120]

    # Main inner edges: strong contrast changes inside the machine, longest first.
    gray = cv2.cvtColor(rgba[..., :3], cv2.COLOR_RGB2GRAY)
    gray = cv2.bilateralFilter(gray, 7, 40, 7)
    edges = cv2.Canny(gray, 70, 170)
    edges[cv2.erode(mask, np.ones((9, 9), np.uint8)) == 0] = 0
    edges = cv2.dilate(edges, np.ones((2, 2), np.uint8))
    inner, _ = cv2.findContours(edges, cv2.RETR_LIST, cv2.CHAIN_APPROX_NONE)
    inner = sorted(inner, key=lambda c: cv2.arcLength(c, False), reverse=True)
    inner = [cv2.approxPolyDP(c, 1.8, False) for c in inner if cv2.arcLength(c, False) > 70][:MAX_EDGES]

    ys, xs = np.nonzero(mask)
    return {
        "outline": [path_d(c, True) for c in outer],
        "edges": [path_d(c, False) for c in inner],
        "box": [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())],
    }


def main():
    HERO.mkdir(parents=True, exist_ok=True)
    data = []
    for slug, model, name in MACHINES:
        img = cutout(slug)
        img.save(HERO / f"{slug}.webp", "WEBP", quality=82, method=6)
        drawing = trace(img)
        data.append({"slug": slug, "model": model, "name": name, **drawing})
        size = (HERO / f"{slug}.webp").stat().st_size // 1024
        print(f"{slug:16s} {size:4d} KB  outline {len(drawing['outline'])}  edges {len(drawing['edges'])}")
    DATA.write_text(json.dumps({"size": SIZE, "machines": data}, separators=(",", ":")), encoding="utf-8")
    print(f"{DATA.name}: {DATA.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
