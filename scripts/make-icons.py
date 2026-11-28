#!/usr/bin/env python3
"""Generate the Password Validator favicons, same family as CertRx and
CyberPsyon: a #070c14 square, faint frame, teal corner brackets in the
upper-left and lower-right (whole pixels at every size, identical to the
other two), and a teal padlock in place of letters.

Ported from certrx/scripts/make-icons.py. Needs Pillow 10+. Run by hand:

    python3 scripts/make-icons.py

Writes public/favicon.ico (16, 32, 48), public/icon-192.png and
public/apple-touch-icon.png (180).
"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
BG = (7, 12, 20, 255)
FRAME = (28, 43, 53, 255)
TEAL = (37, 194, 160, 255)

# size -> (bracket thickness px, bracket arm px, frame inset px or None)
# Must match certrx/scripts/make-icons.py so the three icons line up.
GEOMETRY = {
    16: (1, 5, None),
    32: (2, 10, 1),
    48: (3, 14, 1),
    180: (9, 52, 5),
    192: (10, 55, 5),
}


def padlock(size):
    """The lock, drawn 4x on a transparent layer and downscaled."""
    ss = 4
    s = size * ss
    layer = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    small = size <= 16
    w = s * (0.56 if small else 0.46)  # body width
    h = w * 0.74  # body height
    cx = s / 2
    body_top = s * (0.47 if small else 0.48)
    x0, x1 = cx - w / 2, cx + w / 2
    r = w * 0.16
    d.rounded_rectangle([x0, body_top, x1, body_top + h], radius=r, fill=TEAL)
    # Shackle: a thick arc over the body.
    t = w * (0.2 if small else 0.16)
    sw = w * 0.64
    sx0, sx1 = cx - sw / 2, cx + sw / 2
    arc_top = body_top - sw * 0.82
    d.arc([sx0, arc_top, sx1, arc_top + sw], start=180, end=360, fill=TEAL, width=round(t))
    leg_top = arc_top + sw / 2
    d.rectangle([sx0, leg_top, sx0 + t, body_top + 1], fill=TEAL)
    d.rectangle([sx1 - t, leg_top, sx1, body_top + 1], fill=TEAL)
    # Keyhole (skipped at 16px, where it would only blur).
    if not small:
        kr = w * 0.11
        ky = body_top + h * 0.42
        d.ellipse([cx - kr, ky - kr, cx + kr, ky + kr], fill=BG)
        d.rounded_rectangle([cx - kr * 0.45, ky, cx + kr * 0.45, ky + h * 0.3], radius=kr * 0.4, fill=BG)
    # Nudge the whole glyph so it sits optically centred.
    bbox = layer.getbbox()
    dy = (s - (bbox[3] - bbox[1])) / 2 - bbox[1]
    shifted = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    shifted.paste(layer, (0, round(dy)))
    return shifted.resize((size, size), Image.LANCZOS)


def icon(size):
    t, arm, inset = GEOMETRY[size]
    img = Image.new("RGBA", (size, size), BG)
    d = ImageDraw.Draw(img)
    if inset is not None:
        d.rectangle([inset, inset, size - 1 - inset, size - 1 - inset], outline=FRAME, width=1 if size < 100 else 2)
    last = size - 1
    d.rectangle([0, 0, arm - 1, t - 1], fill=TEAL)
    d.rectangle([0, 0, t - 1, arm - 1], fill=TEAL)
    d.rectangle([last - arm + 1, last - t + 1, last, last], fill=TEAL)
    d.rectangle([last - t + 1, last - arm + 1, last, last], fill=TEAL)
    img.alpha_composite(padlock(size))
    return img


def main():
    out = ROOT / "public"
    icon(192).save(out / "icon-192.png", optimize=True)
    icon(180).save(out / "apple-touch-icon.png", optimize=True)
    icon(48).save(out / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)],
                  append_images=[icon(16), icon(32)])
    print("wrote favicon.ico, icon-192.png, apple-touch-icon.png")


if __name__ == "__main__":
    main()
