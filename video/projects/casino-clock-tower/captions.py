"""Puts headline and captions on the pictures and adds the sound. Checks that no caption comes nearer than 60 px to a face, the watch or the clock.
python3 captions.py <frames dir> <tracking.json> <out name without .mp4> [--fps 30]     writes <out>.mp4 (captions) and <out>_clean.mp4; --check = only the check, --still N = one picture"""
import glob, json, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(HERE, "..", "..", "public", "fonts", "Montserrat-ExtraBold.ttf")
YELLOW, WHITE, NAVY = (255, 212, 71), (255, 255, 255), (10, 16, 44)
# start, end, text (*word* = yellow), centre height
CAP = [(0.30, 2.10, "There are numbers", 1525), (2.10, 2.87, "*EVERYWHERE*", 1525), (2.87, 3.70, "in a casino.", 1525), (3.70, 4.20, "But try", 1490), (4.20, 5.30, "finding a *CLOCK.*", 1490),
       (5.70, 6.28, "For years,", 1530), (6.28, 6.72, "casinos", 1530), (6.72, 7.71, "*avoided* them.", 1530), (8.25, 9.24, "Seeing the *time*", 560), (9.44, 10.10, "might remind you", 560), (10.10, 10.57, "to *LEAVE.*", 560),
       (11.06, 11.73, "So why did", 1500), (11.73, 12.31, "this casino", 1500), (12.31, 13.45, "in Atlantic City", 1500), (13.45, 14.19, "build a", 1530), (14.19, 14.91, "*30-FOOT*", 1530), (14.91, 15.57, "clock tower", 1530),
       (15.57, 16.47, "right above", 205), (16.47, 18.01, "*14* SLOT MACHINES?", 205), (18.34, 18.97, "Well\u2026", 205), (18.97, 19.64, "underneath all", 205), (19.64, 20.85, "that decoration", 205),
       (20.85, 21.18, "was a", 205), (21.18, 22.19, "*BRICK PILLAR*", 205), (22.19, 23.37, "they wanted to disguise.", 205)]
CX, FPS = 510, 30


def draw(text, size, stroke, color=WHITE, width=800, tilt=0):
    parts, on = [], False
    for i, p in enumerate(text.split("*")):
        if p:
            parts.append((p, YELLOW if i % 2 else color))
    while True:
        f = ImageFont.truetype(FONT, size)
        w = sum(f.getlength(p) for p, _ in parts)
        if w <= width or size <= 54:
            break
        size -= 2
    W, H = int(w + 120), int(size * 2.2)
    im, sh = Image.new("RGBA", (W, H)), Image.new("RGBA", (W, H))
    for layer, dy in ((sh, int(size * .10)), (im, 0)):
        d, x = ImageDraw.Draw(layer), 60
        for p, c in parts:                                # outline of the whole line first, so no letter is cut by its neighbour
            d.text((x, H / 2 + dy), p, font=f, fill=NAVY, stroke_width=stroke, stroke_fill=NAVY, anchor="lm")
            x += f.getlength(p)
        if layer is im:
            x = 60
            for p, c in parts:
                d.text((x, H / 2), p, font=f, fill=c, anchor="lm")
                x += f.getlength(p)
    sh = sh.filter(ImageFilter.GaussianBlur(7))
    sh.putalpha(sh.getchannel("A").point(lambda a: int(a * .6)))
    sh.alpha_composite(im)
    return sh.rotate(tilt, expand=True, resample=Image.BICUBIC) if tilt else sh


HEAD = draw("FIND THE CLOCK.", 104, 12, YELLOW, 930, 3)
PICS = [draw(c[2], 76, 9) for c in CAP]


def overlay(im, f):
    t = f / FPS
    out = []
    if t < 2.70:
        out.append((HEAD, 540, 700, 1.0))
    for c, p in zip(CAP, PICS):
        if c[0] <= t < c[1]:
            k = min(1.0, 0.96 + 0.04 * (f - round(c[0] * FPS)) / 3)
            out.append((p, CX, c[3], k))
    for p, x, y, k in out:
        q = p if k >= 1 else p.resize((round(p.width * k), round(p.height * k)), Image.LANCZOS)
        im.alpha_composite(q, (round(x - q.width / 2), round(y - q.height / 2)))
    return im


def check(track):
    """Real letter bounds against real face bounds, every picture."""
    bad = []
    for c, p in zip(CAP, PICS):
        a = np.asarray(p.getchannel("A")) > 200
        h, w = np.where(a.any(1))[0], np.where(a.any(0))[0]
        x0, x1, y0, y1 = CX - p.width / 2 + w[0], CX - p.width / 2 + w[-1], c[3] - p.height / 2 + h[0], c[3] - p.height / 2 + h[-1]
        for f in range(round(c[0] * FPS), round(c[1] * FPS)):
            for n, b in track["frames"][f]["keep_clear"].items():
                if (n == "clock" and f < 13.3 * FPS) or (n == "otis" and f < 11 * FPS) or (n == "clock" and f > 18 * FPS and False):
                    continue                              # behind the wall of the first room
                if x0 < b[2] + 60 and x1 > b[0] - 60 and y0 < b[3] + 60 and y1 > b[1] - 60:
                    bad.append((c[2], n, f + 1))
                    break
        if x1 > 1080 - 150 or x0 < 50 or y1 > 1920 - 340:
            bad.append((c[2], "edge of the safe area", round(x0), round(x1), round(y1)))
    return bad


if __name__ == "__main__":
    a = [q for q in sys.argv[1:] if not q.startswith("--")]
    bad = check(json.load(open(a[1])))
    print("captions near faces, watch, clock or outside the safe area:", bad or "none")
    if "--check" in sys.argv:
        sys.exit(1 if bad else 0)
    files = sorted(glob.glob(os.path.join(a[0], "[0-9]*.png")))
    fit = lambda p: Image.open(p).convert("RGBA").resize((1080, 1920), Image.LANCZOS)
    if "--still" in sys.argv:
        n = int(a[3])
        overlay(fit(os.path.join(a[0], f"{n:04d}.png")), n - 1).convert("RGB").save(a[2], quality=94)
        sys.exit()
    for name, cap in ((a[2] + ".mp4", True), (a[2] + "_clean.mp4", False)):
        p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "1080x1920", "-r", str(FPS), "-i", "-", "-i", os.path.join(HERE, "sound.wav"), "-c:v", "libx264", "-crf", "19", "-preset", "medium", "-pix_fmt", "yuv420p",
                              "-af", "loudnorm=I=-14:TP=-1.5:LRA=9", "-ar", "48000", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-t", "25", name], stdin=subprocess.PIPE)
        have = {int(os.path.basename(q)[:-4]): q for q in files}
        last = None
        for f in range(750):                              # a missing picture shows the one before it
            if f + 1 in have:
                last = fit(have[f + 1])
            im = last.copy()
            p.stdin.write((overlay(im, f) if cap else im).convert("RGB").tobytes())
        p.stdin.close()
        p.wait()
        print(name)
