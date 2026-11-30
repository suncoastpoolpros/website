"""Export the Largo hero photo (IMG_4481) for /largo-fl/.

Usage:  python3 scripts/largo-hero-images.py <path/to/IMG_4481.jpg>

Writes to public/:
  largo-hero-<w>.webp / .jpg          landscape, for tablets and desktops
  largo-hero-mobile-<w>.webp / .jpg   portrait crop shifted left (spa in frame)

Every export gets the same lift (brightness 1.06, saturation 1.22), baked in.
Widths are targets: an export never upscales, so a smaller source caps them
and the file is named by its real width. Re-running on a larger original makes
NEW filenames (the CDN caches these immutably; never overwrite one in place),
so update HERO_IMG in src/pages/LargoPage.tsx to the names this prints.
"""

import sys
from pathlib import Path

from PIL import Image, ImageEnhance, ImageOps

DESKTOP_WIDTHS = [800, 1500, 2400]
MOBILE_WIDTHS = [800, 1200]
# The portrait crop, as fractions of the source width: the spa sits in the
# left third, so the crop starts at the left edge. Full height.
MOBILE_CROP_X = (0.0, 0.44)
BRIGHTNESS = 1.06
SATURATION = 1.22

OUT = Path(__file__).resolve().parent.parent / 'public'


def lift(img: Image.Image) -> Image.Image:
    img = ImageEnhance.Brightness(img).enhance(BRIGHTNESS)
    return ImageEnhance.Color(img).enhance(SATURATION)


def export(img: Image.Image, stem: str, widths: list[int]) -> list[str]:
    made = []
    for w in sorted({min(t, img.width) for t in widths}):
        h = round(img.height * w / img.width)
        out = img if w == img.width else img.resize((w, h), Image.LANCZOS)
        out.save(OUT / f'{stem}-{w}.webp', 'WEBP', quality=80, method=6)
        out.save(OUT / f'{stem}-{w}.jpg', 'JPEG', quality=82, optimize=True, progressive=True)
        made.append(f'{stem}-{w} ({w}x{h})')
    return made


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    src = ImageOps.exif_transpose(Image.open(sys.argv[1])).convert('RGB')
    src = lift(src)
    x0, x1 = (round(f * src.width) for f in MOBILE_CROP_X)
    mobile = src.crop((x0, 0, x1, src.height))
    print('source', src.size)
    for line in export(src, 'largo-hero', DESKTOP_WIDTHS) + export(mobile, 'largo-hero-mobile', MOBILE_WIDTHS):
        print('  wrote', line)


if __name__ == '__main__':
    main()
