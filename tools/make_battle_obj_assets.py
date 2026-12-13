"""v6.94b — 무기고·군량고·함정·기름통 도트 프롭 후처리 (images CLI 원본 → assets/battle/*.webp).

images CLI 가 만든 1254×1254 원본을 tools/../tmp 에 두고 이 스크립트를 돌린다.

1) 마젠타(#FF00FF) 크로마키 + 디스필
2) 내용물 경계로 자르기
3) 조조전 톤(채도 0.60 · 밝기 0.95 · 따뜻한 회색 8%) — v6.94 재채색과 같은 값
4) 접지 그림자(건물·기름통)
5) 목표 크기로 리사이즈 후 webp 저장
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFilter

WARM = (138, 129, 114, 0)
SAT, VAL, MIX = 0.60, 0.95, 0.08


def key_magenta(im):
    im = im.convert('RGBA')
    px = im.load()
    w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            m = min(r, b) - g
            if m >= 60:
                px[x, y] = (0, 0, 0, 0)
            elif m > 8:
                keep = 1.0 - (m - 8) / 52.0
                px[x, y] = (int(r * 0.55 + g * 0.45), g, int(b * 0.55 + g * 0.45), int(a * keep))
    return im


def trim(im, pad=2):
    bb = im.split()[3].point(lambda v: 255 if v > 8 else 0).getbbox()
    if not bb:
        return im
    x0, y0, x1, y1 = bb
    x0 = max(0, x0 - pad); y0 = max(0, y0 - pad)
    x1 = min(im.width, x1 + pad); y1 = min(im.height, y1 + pad)
    return im.crop((x0, y0, x1, y1))


def tone(im):
    im = im.convert('RGBA')
    r, g, b, a = im.split()
    hsv = Image.merge('RGB', (r, g, b)).convert('HSV')
    h, s, v = hsv.split()
    s = s.point(lambda x: int(min(255, x * SAT)))
    v = v.point(lambda x: int(min(255, x * VAL)))
    rgb = Image.merge('HSV', (h, s, v)).convert('RGB')
    r, g, b = rgb.split()
    r = r.point(lambda x: int(x * (1 - MIX) + WARM[0] * MIX))
    g = g.point(lambda x: int(x * (1 - MIX) + WARM[1] * MIX))
    b = b.point(lambda x: int(x * (1 - MIX) + WARM[2] * MIX))
    return Image.merge('RGBA', (r, g, b, a))


def contact_shadow(im, w_frac=0.80, h_frac=0.13, alpha=120, pad=0.10):
    """바닥 그림자 — 내용물 아래쪽 가운데에 넓고 옅은 타원."""
    w, h = im.size
    pad_px = int(h * pad)
    cv = Image.new('RGBA', (w, h + pad_px), (0, 0, 0, 0))
    cv.alpha_composite(im, (0, 0))
    sh = Image.new('RGBA', (w, h + pad_px), (0, 0, 0, 0))
    d = ImageDraw.Draw(sh)
    sw, shh = w * w_frac, max(6, h * h_frac)
    cx = w / 2
    cy = h + pad_px * 0.35
    d.ellipse((cx - sw / 2, cy - shh / 2, cx + sw / 2, cy + shh / 2), fill=(36, 30, 20, alpha))
    sh = sh.filter(ImageFilter.GaussianBlur(max(1.2, h * 0.018)))
    out = Image.new('RGBA', (w, h + pad_px), (0, 0, 0, 0))
    out.alpha_composite(sh)
    out.alpha_composite(cv)
    return out


def fit(im, height):
    w = max(1, round(im.width * height / im.height))
    return im.resize((w, height), Image.LANCZOS)


def main():
    src = os.path.dirname(os.path.abspath(__file__))
    dst = os.path.join(src, '..', 'assets', 'battle')
    jobs = [
        ('granary_raw.png', 'granary', 180, True),
        ('armory_raw.png', 'armory', 180, True),
        ('trap_raw3.png', 'trap', 104, False),
        ('oil_raw.png', 'oil', 116, True),
    ]
    for raw, name, height, shadow in jobs:
        im = Image.open(os.path.join(src, raw))
        im = trim(key_magenta(im))
        im = tone(im)
        if shadow:
            im = contact_shadow(im)
        im = fit(im, height)
        im.save(os.path.join(dst, name + '.webp'), 'WEBP', quality=94, method=6)
        im.save(os.path.join(src, name + '_preview.png'))
        print('%-8s %s -> %s' % (name, Image.open(os.path.join(src, raw)).size, im.size))


if __name__ == '__main__':
    main()
