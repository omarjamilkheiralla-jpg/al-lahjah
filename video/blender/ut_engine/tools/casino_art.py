"""Draws every printed or lit graphic of the casino sets: python3 tools/casino_art.py   (needs Pillow, numpy). Output: video/public/ut_art/casino/"""
import math
import os
import random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
OUT = os.path.join(HERE, "public", "ut_art", "casino")
os.makedirs(OUT, exist_ok=True)
F = lambda n, s: ImageFont.truetype(os.path.join(HERE, "public", "fonts", n + ".ttf"), int(s))
DECO, TALL, WEST, FANCY = "Limelight", "BebasNeue", "Rye-Regular", "Sancreek"
GOLD, CREAM, RED, INK, TEAL = (232, 176, 72), (250, 232, 196), (176, 26, 24), (26, 12, 10), (16, 92, 92)
rng = random.Random(5)


def save(im, name, q=90):
    im.convert("RGB").save(os.path.join(OUT, name + ".jpg"), quality=q, subsampling=0)


def grad(w, h, a, b, radial=False):
    y, x = np.mgrid[0:h, 0:w]
    k = np.clip(np.hypot((x - w / 2) / (w * 0.62), (y - h / 2) / (h * 0.62)), 0, 1) if radial else y / h
    k = k[..., None]
    return Image.fromarray((np.array(a) * (1 - k) + np.array(b) * k).astype(np.uint8))


def grain(im, amount=7, seed=1):
    a = np.asarray(im.convert("RGB")).astype(np.int16)
    n = np.random.default_rng(seed).normal(0, amount, a.shape[:2])[..., None]
    return Image.fromarray(np.clip(a + n, 0, 255).astype(np.uint8))


def text(im, xy, s, font, fill, edge=INK, w=0, shadow=None, fit=None):
    d = ImageDraw.Draw(im)
    while fit and d.textlength(s, font=font) > fit and font.size > 8:
        font = ImageFont.truetype(font.path, font.size - 2)
    if shadow:
        d.text((xy[0] + shadow, xy[1] + shadow), s, font=font, fill=(10, 4, 4), anchor="mm", stroke_width=w, stroke_fill=(10, 4, 4))
    d.text(xy, s, font=font, fill=fill, anchor="mm", stroke_width=w, stroke_fill=edge)


def rays(im, n, color, c=None, alpha=60):
    o = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(o)
    cx, cy = c or (im.width / 2, im.height / 2)
    R = im.width + im.height
    for i in range(n):
        a, b = 2 * math.pi * i / n, 2 * math.pi * (i + 0.5) / n
        d.polygon([(cx, cy), (cx + R * math.cos(a), cy + R * math.sin(a)), (cx + R * math.cos(b), cy + R * math.sin(b))], fill=(*color, alpha))
    return Image.alpha_composite(im.convert("RGBA"), o)


def border(im, m, color=GOLD, w=6):
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((m, m, im.width - m, im.height - m), m, outline=color, width=w)
    d.rounded_rectangle((m + w * 2, m + w * 2, im.width - m - w * 2, im.height - m - w * 2), m, outline=color, width=max(1, w // 3))


# -- carpets (tile without a seam: everything is drawn with wrap-around)
def carpet(name, base, c1, c2, c3, west=False):
    n = 1536
    im = Image.new("RGB", (n, n), base)
    d = ImageDraw.Draw(im)

    def wrap(fn, x, y):
        for ox in (-n, 0, n):
            for oy in (-n, 0, n):
                fn(x + ox, y + oy)

    def star(x, y, r, k, p, fill, rot=0.0):
        d.polygon([(x + r * (1 if i % 2 == 0 else k) * math.cos(rot + math.pi * i / p), y + r * (1 if i % 2 == 0 else k) * math.sin(rot + math.pi * i / p)) for i in range(2 * p)], fill=fill)

    def medal(x, y, s=1.0):
        d.ellipse((x - 250 * s, y - 250 * s, x + 250 * s, y + 250 * s), fill=c1)
        d.ellipse((x - 228 * s, y - 228 * s, x + 228 * s, y + 228 * s), fill=base)
        star(x, y, 215 * s, 0.62, 12, c2)
        star(x, y, 170 * s, 0.60, 12, c3, 0.13)
        d.ellipse((x - 92 * s, y - 92 * s, x + 92 * s, y + 92 * s), fill=c1)
        d.ellipse((x - 78 * s, y - 78 * s, x + 78 * s, y + 78 * s), fill=base)
        star(x, y, 74 * s, 0.42, 5 if west else 4, c1, -math.pi / 2)
        for i in range(24):
            a = 2 * math.pi * i / 24
            px, py = x + 272 * s * math.cos(a), y + 272 * s * math.sin(a)
            d.ellipse((px - 9, py - 9, px + 9, py + 9), fill=c1)

    def leaf(x, y, a, L, w, fill):
        pts = []
        for i in range(25):
            t = i / 24
            pts.append((t * L, w * math.sin(math.pi * t) ** 1.3))
        pts += [(p[0], -p[1]) for p in reversed(pts)]
        d.polygon([(x + p[0] * math.cos(a) - p[1] * math.sin(a), y + p[0] * math.sin(a) + p[1] * math.cos(a)) for p in pts], fill=fill)

    def spray(x, y):
        for i in range(8):
            a = math.pi / 4 * i
            leaf(x, y, a, 250 if i % 2 == 0 else 185, 40 if i % 2 == 0 else 30, c2 if i % 2 else c3)
            leaf(x, y, a, 200 if i % 2 == 0 else 130, 15, c1)
        d.ellipse((x - 34, y - 34, x + 34, y + 34), fill=c1)
        d.ellipse((x - 20, y - 20, x + 20, y + 20), fill=base)

    for i in range(-1, 9):                                 # lattice behind
        for s in (1, -1):
            x = i * n / 4
            d.line((x, 0, x + s * n, n), fill=tuple(int(q * 0.55 + b * 0.45) for q, b in zip(c2, base)), width=10)
            d.line((x + s * n, 0, x + s * n + s * n, n), fill=tuple(int(q * 0.55 + b * 0.45) for q, b in zip(c2, base)), width=10)
    for x, y in ((0, 0), (n / 2, n / 2)):
        wrap(medal, x, y)
    for x, y in ((n / 2, 0), (0, n / 2)):
        wrap(spray, x, y)
    for x, y in ((n / 4, n / 4), (3 * n / 4, n / 4), (n / 4, 3 * n / 4), (3 * n / 4, 3 * n / 4)):
        star(x, y, 62, 0.45, 5 if west else 4, c1, -math.pi / 2)
    a = np.asarray(im).astype(np.float32)
    yy, xx = np.mgrid[0:n, 0:n]
    tuft = 0.90 + 0.10 * np.sin(xx * 2 * math.pi / 6) * np.sin(yy * 2 * math.pi / 6)
    a = a * tuft[..., None] + np.random.default_rng(2).normal(0, 7, (n, n))[..., None]
    save(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)), name, 88)


carpet("carpet_classic", (72, 12, 18), (206, 146, 58), (20, 66, 70), (134, 30, 28))
carpet("carpet_west", (78, 34, 18), (212, 158, 84), (44, 62, 60), (146, 66, 30), True)


# -- seven segment digits
SEG = {"0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcdfg", "-": "g", " ": ""}


def digits(s, h, on, name, pad=0.35, off=0.13):
    w = h * 0.48
    lay = [(c, w * 0.58 if c in ".," else w * 1.494) for c in s]
    W = int(sum(q for _, q in lay) + h * pad * 2)
    im = Image.new("RGB", (W, int(h * 1.5)), (10, 5, 5))
    glow = Image.new("RGB", im.size)
    dim = tuple(int(q * off) for q in on)
    x, y = h * pad + w * 0.1, h * 0.25
    t = h * 0.115
    for c, adv in lay:
        for g in (im, glow):
            d = ImageDraw.Draw(g)
            if c in ".,":
                d.ellipse((x, y + h - t, x + t, y + h), fill=on)
                if c == ",":
                    d.polygon([(x + t * .25, y + h - t * .3), (x + t, y + h - t * .5), (x + t * .15, y + h + t * 1.1)], fill=on)
                continue
            if c == "$":
                f = F(TALL, h * 1.2)
                d.text((x + w * 0.45, y + h * 0.5), "$", font=f, fill=on, anchor="mm")
                continue
            sl = lambda px, py: (px + (y + h - py) * 0.09, py)

            def bar(x0, y0, x1, y1, lit):
                if not lit and g is glow:
                    return
                v = x0 == x1
                k = t / 2
                p = [(x0, y0 + k * .3), (x0 + k, y0 + k * 1.3), (x0 + k, y1 - k * 1.3), (x0, y1 - k * .3), (x0 - k, y1 - k * 1.3), (x0 - k, y0 + k * 1.3)] if v else [(x0 + k * .3, y0), (x0 + k * 1.3, y0 - k), (x1 - k * 1.3, y0 - k), (x1 - k * .3, y0), (x1 - k * 1.3, y0 + k), (x0 + k * 1.3, y0 + k)]
                d.polygon([sl(*q) for q in p], fill=on if lit else dim)

            L = SEG[c]
            m = y + h / 2
            for k, q in dict(a=(x, y, x + w, y), g=(x, m, x + w, m), d=(x, y + h, x + w, y + h), f=(x, y, x, m), b=(x + w, y, x + w, m), e=(x, m, x, y + h), c=(x + w, m, x + w, y + h)).items():
                bar(*q, k in L)
        x += adv
    b = np.asarray(glow.filter(ImageFilter.GaussianBlur(h * 0.09))).astype(np.float32) * 0.9
    save(Image.fromarray(np.clip(np.asarray(im) + b, 0, 255).astype(np.uint8)), name, 92)


for i, (s, c) in enumerate([("12,480.75", (255, 60, 20)), ("7,777.77", (255, 150, 30)), ("98,316.42", (255, 60, 20)), ("1,024.50", (255, 190, 60)), ("45,209.18", (255, 90, 20)), ("3,650.25", (255, 60, 20))]):
    digits(s, 160, c, f"meter_{i}")
digits("2,481,906", 200, (255, 120, 24), "meter_big")
digits("250 03 777", 120, (255, 50, 20), "credits_0")
digits("085 02 121", 120, (255, 50, 20), "credits_1")
digits("400 05 888", 120, (255, 50, 20), "credits_2")


# -- reels: a tall strip of symbols, one image for three reels side by side
def symbol(d, im, s, x, y, k):
    if s == "7":
        text(im, (x, y), "7", F(DECO, 210 * k), (206, 20, 20), (255, 206, 90), 7, 5)
    elif s in ("BAR", "49er"):
        d.rounded_rectangle((x - 112 * k, y - 52 * k, x + 112 * k, y + 52 * k), 12, fill=(20, 20, 34), outline=(210, 160, 70), width=6)
        text(im, (x, y + 3), s.upper(), F(TALL, 92 * k), CREAM, (120, 20, 20), 2)
    elif s == "cherry":
        for dx in (-44, 40):
            d.line((x + dx * k, y + 30 * k, x + 14 * k, y - 76 * k), fill=(40, 98, 34), width=8)
            d.ellipse((x + (dx - 46) * k, y - 4 * k, x + (dx + 46) * k, y + 84 * k), fill=(186, 14, 26), outline=(90, 4, 12), width=5)
            d.ellipse((x + (dx - 26) * k, y + 12 * k, x + (dx - 6) * k, y + 34 * k), fill=(255, 186, 170))
        d.polygon([(x + 14 * k, y - 76 * k), (x + 86 * k, y - 92 * k), (x + 60 * k, y - 50 * k)], fill=(56, 130, 46))
    elif s == "star":
        for r, c in ((104, (120, 70, 14)), (94, (242, 186, 62)), (58, (252, 222, 130))):
            d.polygon([(x + r * k * (1 if i % 2 == 0 else 0.46) * math.cos(-math.pi / 2 + math.pi * i / 5), y + r * k * (1 if i % 2 == 0 else 0.46) * math.sin(-math.pi / 2 + math.pi * i / 5)) for i in range(10)], fill=c)
    elif s == "shoe":
        d.arc((x - 78 * k, y - 84 * k, x + 78 * k, y + 78 * k), 130, 50, fill=(96, 62, 30), width=int(44 * k))
        d.arc((x - 72 * k, y - 78 * k, x + 72 * k, y + 72 * k), 130, 50, fill=(208, 154, 74), width=int(30 * k))
        for a in range(150, 400, 40):
            px, py = x + 57 * k * math.cos(math.radians(a)), y - 3 * k + 57 * k * math.sin(math.radians(a))
            d.ellipse((px - 6, py - 6, px + 6, py + 6), fill=(60, 34, 16))


def reels(name, rows):
    w, h = 900, 240 * len(rows[0])
    im = Image.new("RGB", (w, h), (250, 240, 218))
    d = ImageDraw.Draw(im)
    for c, col in enumerate(rows):
        d.rectangle((c * 300, 0, c * 300 + 3, h), fill=(150, 130, 100))
        for r, s in enumerate(col):
            symbol(d, im, s, c * 300 + 150, r * 240 + 120, 1.0)
    save(grain(im, 4), name, 92)


reels("reels_777", [["BAR", "7", "cherry"], ["cherry", "7", "BAR"], ["BAR", "7", "star"]])
reels("reel_drum", [["BAR", "cherry", "star", "BAR", "7", "cherry", "BAR", "star", "cherry"], ["star", "BAR", "cherry", "cherry", "7", "BAR", "star", "cherry", "BAR"], ["cherry", "star", "BAR", "BAR", "7", "star", "cherry", "BAR", "star"]])
reels("reels_mix", [["7", "BAR", "star"], ["BAR", "cherry", "7"], ["star", "7", "BAR"]])
reels("reels_west", [["49er", "star", "shoe"], ["shoe", "star", "7"], ["7", "star", "49er"]])
reels("reels_west2", [["shoe", "7", "star"], ["star", "49er", "7"], ["7", "shoe", "49er"]])


# -- machine glass: top box (w 2 : h 1.25) and belly (w 1.1 : h 1)
def glass(name, big, small, a, b, west, ring=None):
    W, H = 960, 640
    im = rays(grad(W, H, a, b, True), 28, CREAM if not west else (255, 190, 110), (W / 2, H * 0.52), 46)
    border(im, 16, GOLD, 8)
    d = ImageDraw.Draw(im)
    if ring:
        d.ellipse((W / 2 - 215, H * .5 - 215, W / 2 + 215, H * .5 + 215), fill=(*ring, 255), outline=GOLD, width=10)
    f = WEST if west else DECO
    text(im, (W / 2, H * 0.47), big, F(f, 330), (255, 214, 96), (110, 12, 10), 14, 9, W * 0.86)
    text(im, (W / 2, H * 0.83), small, F(f, 84), CREAM, (60, 8, 8), 5, 4, W * 0.84)
    save(grain(im, 5), name)
    im = rays(grad(820, 740, b, a, True), 20, (255, 214, 130), None, 40)
    border(im, 16, GOLD, 8)
    for i, t in enumerate(pay[name]):
        d = ImageDraw.Draw(im)
        y = 130 + i * 118
        d.rounded_rectangle((70, y - 46, 750, y + 46), 14, fill=(28, 10, 10, 255), outline=GOLD, width=4)
        text(im, (250, y + 2), t[0], F(f, 56), CREAM, INK, 1, None, 330)
        text(im, (600, y + 4), t[1], F(TALL, 92), (255, 206, 84), (90, 10, 8), 3)
    save(grain(im, 5), name + "_pay")


pay = {"g_777": [("7 7 7", "1000"), ("BAR x 3", "150"), ("STAR x 3", "80"), ("BAR x 2", "25"), ("CHERRY", "5")], "g_21": [("2 1 2 1", "2100"), ("21 x 3", "210"), ("7 x 3", "77"), ("BAR x 3", "40"), ("ANY 2", "4")],
       "g_88": [("8 8 8", "8888"), ("88 x 2", "800"), ("STAR x 3", "88"), ("BAR x 3", "28"), ("CHERRY", "8")], "g_13": [("13 x 3", "1300"), ("13 x 2", "130"), ("7 x 3", "70"), ("BAR x 3", "30"), ("CHERRY", "3")],
       "w_49": [("49 x 3", "4900"), ("STAR x 3", "490"), ("7 x 3", "149"), ("SHOE x 3", "49"), ("ANY 2", "4")], "w_6": [("6 6 6 6", "6000"), ("STAR x 3", "600"), ("7 x 3", "160"), ("SHOE x 3", "60"), ("ANY 2", "6")],
       "w_1849": [("1849", "1849"), ("STAR x 3", "500"), ("7 x 3", "184"), ("SHOE x 3", "49"), ("ANY 2", "5")]}
glass("g_777", "777", "TRIPLE SEVENS", (196, 30, 24), (64, 6, 12), False)
glass("g_21", "21", "TWENTY ONE GOLD", (14, 104, 100), (6, 34, 44), False, (120, 14, 18))
glass("g_88", "88", "DOUBLE EIGHTS", (226, 120, 24), (112, 24, 10), False)
glass("g_13", "13", "LUCKY THIRTEEN", (92, 26, 96), (30, 8, 40), False, (20, 66, 74))
glass("w_49", "49", "GOLD CLAIM", (214, 124, 40), (92, 34, 12), True)
glass("w_6", "6", "SIX SHOT", (150, 36, 22), (52, 12, 8), True, (40, 66, 66))
glass("w_1849", "1849", "STRIKE IT RICH", (36, 96, 96), (16, 38, 42), True)


# -- keno board
W, H = 1600, 1040
im = grad(W, H, (34, 16, 12), (14, 6, 6))
border(im, 14, GOLD, 8)
d = ImageDraw.Draw(im)
text(im, (W / 2, 86), "KENO   GAME 417", F(DECO, 92), (255, 206, 90), (100, 12, 10), 4)
lit = set(rng.sample(range(1, 81), 20)) | {7, 21, 77}
for i in range(80):
    x, y = 60 + (i % 10) * 149, 165 + (i // 10) * 104
    on = i + 1 in lit
    d.rounded_rectangle((x, y, x + 139, y + 94), 12, fill=(255, 170, 46) if on else (58, 24, 18), outline=(150, 96, 40), width=3)
    text(im, (x + 70, y + 50), str(i + 1), F(TALL, 86), (70, 6, 4) if on else (232, 150, 80), INK, 0)
save(im, "keno")

# -- roulette layout (numbers in order), felt, wheel
REDS = {1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36}
W, H = 1800, 900
im = grain(grad(W, H, (12, 92, 62), (6, 58, 40), True), 8)
d = ImageDraw.Draw(im)
for i in range(36):
    x, y = 260 + (i // 3) * 112, 110 + (2 - i % 3) * 160
    d.rectangle((x, y, x + 112, y + 160), outline=CREAM, width=5)
    d.ellipse((x + 10, y + 26, x + 102, y + 134), fill=(178, 22, 24) if i + 1 in REDS else (18, 14, 16))
    text(im, (x + 56, y + 84), str(i + 1), F(DECO, 66), CREAM)
for k, s in enumerate(("0", "00")):
    d.rectangle((130, 110 + k * 240, 260, 350 + k * 240), outline=CREAM, width=5)
    text(im, (195, 230 + k * 240), s, F(DECO, 80), CREAM)
for k, s in enumerate(("1st 12", "2nd 12", "3rd 12")):
    d.rectangle((260 + k * 448, 590, 708 + k * 448, 690), outline=CREAM, width=5)
    text(im, (484 + k * 448, 642), s, F(DECO, 62), CREAM)
for k, s in enumerate(("1-18", "EVEN", "RED", "BLACK", "ODD", "19-36")):
    d.rectangle((260 + k * 224, 690, 484 + k * 224, 790), outline=CREAM, width=5)
    text(im, (372 + k * 224, 742), s, F(DECO, 52), (255, 90, 70) if s == "RED" else CREAM)
save(im, "roulette_felt")
n = 1024
im = Image.new("RGB", (n, n), (44, 20, 10))
d = ImageDraw.Draw(im)
order = "0 28 9 26 30 11 7 20 32 17 5 22 34 15 3 24 36 13 1 00 27 10 25 29 12 8 19 31 18 6 21 33 16 4 23 35 14 2".split()
for i, s in enumerate(order):
    a0 = 360 / 38 * i
    c = (12, 110, 54) if s in ("0", "00") else (176, 20, 22) if int(s) in REDS else (16, 14, 16)
    d.pieslice((12, 12, n - 12, n - 12), a0, a0 + 360 / 38, fill=c, outline=(222, 176, 96), width=3)
for i, s in enumerate(order):
    a = math.radians(360 / 38 * (i + 0.5))
    t = Image.new("RGBA", (120, 120))
    text(t, (60, 60), s, F(DECO, 50), CREAM)
    t = t.rotate(-math.degrees(a) - 90, resample=Image.BICUBIC)
    im.paste(t, (int(n / 2 + 455 * math.cos(a) - 60), int(n / 2 + 455 * math.sin(a) - 60)), t)
d.ellipse((120, 120, n - 120, n - 120), fill=(86, 42, 18), outline=(222, 176, 96), width=8)
for r in range(390, 60, -6):
    k = r / 390
    d.ellipse((n / 2 - r, n / 2 - r, n / 2 + r, n / 2 + r), fill=(int(70 + 60 * (1 - k)), int(32 + 34 * (1 - k)), int(14 + 18 * (1 - k))))
for i in range(8):
    a = 2 * math.pi * i / 8
    d.line((n / 2, n / 2, n / 2 + 385 * math.cos(a), n / 2 + 385 * math.sin(a)), fill=(206, 158, 84), width=5)
save(im, "roulette_wheel")
W, H = 1600, 900                                            # blackjack felt
im = grain(grad(W, H, (124, 18, 22), (70, 8, 14), True), 8)
d = ImageDraw.Draw(im)
text(im, (W / 2, 250), "BLACKJACK PAYS 3 TO 2", F(DECO, 84), (246, 200, 104))
text(im, (W / 2, 350), "21   21   21", F(DECO, 74), CREAM)
for i in range(7):
    x = 150 + i * 217
    y = 620 - 90 * abs(i - 3) ** 1.5 / 5
    d.ellipse((x - 82, y - 82, x + 82, y + 82), outline=(246, 200, 104), width=7)
    text(im, (x, y + 4), str(i + 1), F(DECO, 96), (246, 200, 104))
save(im, "blackjack_felt")
for i, (v, s) in enumerate([("A", 21), ("10", 21), ("7", 0), ("8", 0), ("K", 0), ("9", 0)]):      # cards
    im = Image.new("RGB", (250, 350), (250, 246, 236))
    c = (190, 20, 24) if i % 2 == 0 else (20, 18, 22)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((4, 4, 246, 346), 20, outline=(170, 160, 150), width=3)
    text(im, (46, 54), v, F(TALL, 84), c)
    d.polygon([(125, 110), (182, 190), (125, 270), (68, 190)], fill=c)
    text(im, (204, 300), v, F(TALL, 84), c)
    save(im, f"card_{i}")


# -- signs
def sign(name, w, h, lines, a, b, font, fill=(255, 214, 100), edge=(110, 12, 10), bulbs=True):
    im = grad(w, h, a, b, True)
    border(im, 14, GOLD, 8)
    y = h * (0.5 - 0.5 * sum(l[1] for l in lines)) + 4
    for s, k in lines:
        y += h * k / 2
        text(im, (w / 2, y), s, F(font, h * k * 0.95), fill, edge, max(2, int(h * k * 0.035)), max(2, int(h * k * 0.03)), w * 0.86)
        y += h * k / 2
    save(grain(im, 5), name)


for i, s in enumerate(("7", "21", "36", "88")):
    sign(f"bank_{i}", 700, 560, [("ROW", 0.24), (s, 0.60)], (150, 22, 20), (52, 6, 10), DECO)
for i, (lo, hi) in enumerate(((5, 500), (10, 1000), (25, 5000))):
    sign(f"limit_{i}", 420, 560, [("MIN", 0.17), (f"${lo}", 0.30), ("MAX", 0.15), (f"${hi}", 0.24)], (26, 26, 30), (10, 8, 10), TALL, (255, 226, 160), (60, 20, 10))
sign("jackpot", 1400, 300, [("PROGRESSIVE JACKPOT", 0.62)], (176, 28, 22), (70, 8, 10), DECO)
for i, s in enumerate(("1", "2", "5", "25", "100", "500")):
    sign(f"denom_{i}", 420, 420, [(f"${s}", 0.66)], [(20, 96, 92), (160, 26, 22), (206, 120, 26), (40, 40, 46), (86, 26, 92), (150, 96, 26)][i], (20, 8, 10), DECO)
sign("west_arch", 2400, 420, [("WILD WILD WEST", 0.74)], (126, 52, 20), (48, 16, 8), WEST)
sign("tower_sign", 1400, 300, [("WILD WILD WEST", 0.62)], (108, 30, 20), (44, 12, 8), WEST)
for s in ("SALOON", "BANK", "HOTEL", "ASSAY OFFICE", "GENERAL STORE", "LIVERY"):
    bg = [(150, 46, 26), (40, 80, 72), (108, 66, 28), (70, 44, 60), (52, 78, 92), (120, 84, 30)][len(s) % 6]
    sign("front_" + s.split()[0].lower(), 1500, 340, [(s, 0.66)], bg, tuple(q // 3 for q in bg), WEST, CREAM, (40, 14, 8))
sign("mine", 1000, 340, [("MINE  No. 49", 0.6)], (134, 96, 56), (74, 46, 24), WEST, (48, 22, 10), (200, 158, 100))

# -- clock face
n = 1536
im = grad(n, n, (255, 246, 218), (232, 204, 150), True)
d = ImageDraw.Draw(im)
c = n / 2
for r, col, w in ((752, (52, 26, 14), 34), (700, (196, 142, 62), 10), (500, (52, 26, 14), 7), (484, (196, 142, 62), 5)):
    d.ellipse((c - r, c - r, c + r, c + r), outline=col, width=w)
for i in range(60):
    a = 2 * math.pi * i / 60
    r0, w = (640, 15) if i % 5 == 0 else (664, 6)
    d.line((c + r0 * math.sin(a), c - r0 * math.cos(a), c + 694 * math.sin(a), c - 694 * math.cos(a)), fill=(40, 18, 12), width=w)
for i, s in enumerate("XII I II III IIII V VI VII VIII IX X XI".split()):
    t = Image.new("RGBA", (420, 260))
    text(t, (210, 130), s, F("PlayfairDisplay-Variable", 156), (36, 16, 12), (36, 16, 12), 6)
    t = t.rotate(-30 * i, expand=True, resample=Image.BICUBIC)
    a = 2 * math.pi * i / 12
    im.paste(t, (int(c + 572 * math.sin(a) - t.width / 2), int(c - 572 * math.cos(a) - t.height / 2)), t)
for i in range(12):                                         # filigree in the middle
    a = 2 * math.pi * i / 12
    for r, R in ((300, 120), (170, 70)):
        x, y = c + r * math.cos(a), c + r * math.sin(a)
        d.ellipse((x - R, y - R, x + R, y + R), outline=(206, 160, 92), width=6)
d.ellipse((c - 60, c - 60, c + 60, c + 60), fill=(160, 104, 40), outline=(60, 30, 14), width=8)
save(grain(im, 4), "clock_face", 92)

# -- painted dusk sky for the ceiling of the western room
n = 2048
r = np.random.default_rng(9)
f = np.zeros((n, n), np.float32)
for o in range(3, 9):
    k = 2 ** o
    g = np.asarray(Image.fromarray(r.random((k, k)).astype(np.float32)).resize((n, n), Image.BICUBIC))
    f += g / 2 ** (o - 3)
f = (f - f.min()) / np.ptp(f)
y = np.linspace(0, 1, n)[:, None]
base = np.array([22, 34, 78]) * (1 - y[..., None]) + np.array([64, 62, 112]) * y[..., None]
cl = np.clip((f - 0.50) * 3.2, 0, 1)[..., None]
lit_ = np.clip((f - np.roll(f, 26, 0)) * 9 + 0.5, 0, 1)[..., None]
cloud = np.array([96, 62, 104]) * (1 - lit_) + np.array([246, 148, 96]) * lit_
a = base * (1 - cl) + cloud * cl
im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
d = ImageDraw.Draw(im)
for _ in range(420):
    x, yy = rng.randrange(n), rng.randrange(n)
    if f[yy, x] < 0.5:
        q = rng.choice((1, 1, 2, 3))
        d.ellipse((x - q, yy - q, x + q, yy + q), fill=(255, 240, 210))
save(im, "sky_dusk")

# -- wanted poster
for k, (who, sum_) in enumerate((("SLIM ODDS", "$500"), ("LUCKY LOU", "$1,849"))):
    im = grain(grad(600, 840, (226, 194, 138), (176, 134, 82), True), 9)
    border(im, 18, (80, 48, 26), 6)
    text(im, (300, 120), "WANTED", F(WEST, 128), (60, 30, 18), INK, 0, None, 500)
    d = ImageDraw.Draw(im)
    d.rectangle((140, 200, 460, 560), fill=(150, 112, 70), outline=(70, 40, 22), width=6)
    d.ellipse((220, 320, 380, 500), fill=(206, 168, 116))
    d.ellipse((150, 308, 450, 368), fill=(58, 32, 20))
    d.rounded_rectangle((220, 232, 380, 340), 24, fill=(58, 32, 20))
    d.polygon([(215, 452), (385, 452), (300, 545)], fill=(126, 36, 26))
    text(im, (300, 630), who, F(WEST, 60), (60, 30, 18), INK, 0, None, 500)
    text(im, (300, 740), sum_, F(WEST, 120), (126, 30, 20), INK, 0, None, 500)
    save(im, f"wanted_{k}")
print(len(os.listdir(OUT)), "pictures in", OUT)
