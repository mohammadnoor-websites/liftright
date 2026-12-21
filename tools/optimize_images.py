#!/usr/bin/env python3
"""
Build the optimized, responsive images in images/ from the originals in source-images/.

    pip install pillow
    python3 tools/optimize_images.py

For each photo it writes AVIF + WebP files at several widths (used with <picture>/srcset),
for the social preview it writes one small progressive JPEG, and it shrinks the app icon.
Re-run it whenever you add or replace an original in source-images/.
"""
import io
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'source-images'
OUT = ROOT / 'images'

AVIF_QUALITY = 50   # visually clean on photos; ~65% smaller than WebP at the same look
WEBP_QUALITY = 72

# source file -> widths to generate (never upscaled past the original)
PHOTOS = {
    'liftright-home.png':  [480, 640, 800, 1248],
    'door-traditional.png': [300, 400, 600, 800],
    'door-carriage.png':    [300, 400, 600, 800],
    'door-modern.png':      [300, 400, 600, 800],
}
OG = ('og-image.jpeg', 'og-image.jpg', (1200, 630), 80)  # facebook/x/linkedin/whatsapp size


def kb(path):
    return f'{path.stat().st_size / 1024:6.1f} KB'


def save_photo(im, stem, width):
    h = round(im.height * width / im.width)
    r = im.resize((width, h), Image.LANCZOS) if width != im.width else im
    for ext, kw in (('avif', dict(quality=AVIF_QUALITY, speed=0)),
                    ('webp', dict(quality=WEBP_QUALITY, method=6))):
        p = OUT / f'{stem}-{width}.{ext}'
        r.save(p, ext.upper(), **kw)
        print(f'  {p.name:34} {r.width}x{r.height}  {kb(p)}')


def main():
    if not SRC.is_dir():
        sys.exit(f'Missing {SRC} - put the original images there.')
    OUT.mkdir(exist_ok=True)

    for name, widths in PHOTOS.items():
        src = SRC / name
        if not src.exists():
            print(f'skip {name} (not in source-images/)')
            continue
        im = Image.open(src).convert('RGB')
        print(f'{name}  {im.width}x{im.height}  {src.stat().st_size / 1024:.0f} KB original')
        for w in sorted({min(w, im.width) for w in widths}):
            save_photo(im, src.stem, w)

    s, d, size, q = OG
    if (SRC / s).exists():
        im = Image.open(SRC / s).convert('RGB').resize(size, Image.LANCZOS)
        im.save(OUT / d, 'JPEG', quality=q, optimize=True, progressive=True, subsampling='4:2:0')
        print(f'{d}  {size[0]}x{size[1]}  {kb(OUT / d)}')

    icon = SRC / 'apple-icon.png'
    if icon.exists():
        im = Image.open(icon)
        im.save(OUT / 'apple-icon.png', optimize=True)
        print(f'apple-icon.png  {kb(OUT / "apple-icon.png")}')
    svg = SRC / 'icon.svg'
    if svg.exists():
        (OUT / 'icon.svg').write_text(' '.join(svg.read_text().split()))
        print('icon.svg copied')


if __name__ == '__main__':
    main()
