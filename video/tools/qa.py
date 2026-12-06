#!/usr/bin/env python3
"""Unlikely True quality gates. Every video must pass all of them before it is called done.
Usage:
  python tools/qa.py script  projects/<name>            # script_lines.json (+ SOURCES.md): hook, length, pause-words, facts have sources
  python tools/qa.py frames  <dir of stills>            # too dark / blank / duplicate shots
  python tools/qa.py audio   <narration.wav> [video.mp4]  # clipping, too quiet, long silences, length match
  python tools/qa.py video   <video.mp4> [--shorts]     # size, fps, length, audio track, black frames, frozen frames
  python tools/qa.py upload  projects/<name>            # UPLOAD.md: title, description, tags, pinned comment, cover
Exit code 1 means at least one FAIL (do not ship). WARN means look at it with a human."""
import sys, os, re, json, subprocess, glob
import numpy as np
from PIL import Image
R = {"fail": 0, "warn": 0}
def ok(m): print("  PASS ", m)
def warn(m): R["warn"] += 1; print("  WARN ", m)
def fail(m): R["fail"] += 1; print("  FAIL ", m)
def run(a): return subprocess.run(a, capture_output=True, text=True)

# ---------------------------------------------------------------- script
def gate_script(p):
    f = os.path.join(p, "script_lines.json"); print(f"[script] {f}")
    if not os.path.exists(f): return fail("script_lines.json missing")
    L = json.load(open(f)); words = [len(x.split()) for x in L]
    if not L: return fail("empty script")
    ok(f"{len(L)} lines, {sum(words)} words, about {sum(words) / 2.6:.0f} s of narration")
    if words[0] > 16: fail(f"hook is {words[0]} words; the first line must give the point fast (16 words max)")
    else: ok(f"hook length {words[0]} words")
    if re.search(r"\b(maybe|perhaps|some say|might have)\b", L[0], re.I): warn("hook sounds unsure; state a true fact in the first line")
    for i, (t, w) in enumerate(zip(L, words), 1):
        if w > 34: warn(f"line {i} is {w} words (hard to follow); split it")
        if re.search(r"\.\.\.|…|—|--", t): fail(f"line {i} uses '...' or a dash: the voice cannot pause on command; write flowing sentences")
        if t.count('"') % 2 or t != t.strip() or "  " in t: warn(f"line {i} has odd quotes or spacing")
        if not re.search(r"[.!?]$", t.strip()): warn(f"line {i} does not end with . ! or ?")
    if not 90 <= sum(words) <= 520: warn(f"{sum(words)} words is outside the 90-520 word range for this channel")
    sf = os.path.join(p, "SOURCES.md")
    if not os.path.exists(sf): return warn("SOURCES.md missing: list every fact with a URL (needed for the description and for honesty)")
    S = open(sf).read(); urls = re.findall(r"https?://\S+", S)
    ok(f"SOURCES.md has {len(urls)} URLs") if len(urls) >= 2 else fail("SOURCES.md needs at least 2 source URLs")
    nums = set(re.findall(r"\b\d[\d,\.]*\b", " ".join(L)))
    for n in sorted(nums):
        if n.strip(".,") not in S: warn(f"number '{n}' in the script is not mentioned in SOURCES.md (add the source or remove it)")
    if re.search(r"\b(never|always|everyone|nobody|the only|the first|the biggest|the best)\b", " ".join(L), re.I): warn("absolute words (never/always/everyone/the only/the first...) need a source")

# ---------------------------------------------------------------- frames
def gate_frames(d):
    print(f"[frames] {d}"); fs = sorted(glob.glob(os.path.join(d, "*.png")) + glob.glob(os.path.join(d, "*.jpg")))
    if not fs: return fail("no stills found")
    prev = None
    for f in fs:
        try: im = Image.open(f).convert("RGB").resize((160, 90))
        except Exception: fail(f"{os.path.basename(f)}: cannot be opened (damaged picture)"); continue
        a =np.asarray(im, dtype=np.float32) / 255; lum = a.mean(); sd = a.std()
        dark = (a.max(axis=2) < 0.06).mean(); gx = np.abs(np.diff(a.mean(axis=2), axis=1)).mean(); n = os.path.basename(f)
        if lum < 0.08 or dark > 0.6: fail(f"{n}: too dark (mean {lum:.2f}, {dark:.0%} near black)")
        elif lum > 0.9: warn(f"{n}: very bright / washed out")
        if sd < 0.05 or gx < 0.004: warn(f"{n}: looks blank or flat (contrast {sd:.2f}, detail {gx:.3f})")
        if prev is not None and np.abs(a - prev).mean() < 0.015: warn(f"{n}: almost identical to the previous shot")
        prev = a
    ok(f"checked {len(fs)} stills") if not (R["fail"] or R["warn"]) else None

# ---------------------------------------------------------------- audio
def dur(path):
    r = run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path]); return float(r.stdout.strip() or 0)
def gate_audio(w, v=None):
    print(f"[audio] {w}"); r = run(["ffmpeg", "-hide_banner", "-i", w, "-af", "volumedetect", "-f", "null", "-"]); m = re.search(r"max_volume: (-?[\d\.]+) dB", r.stderr); mean = re.search(r"mean_volume: (-?[\d\.]+) dB", r.stderr)
    if m:
        mx = float(m.group(1)); (fail if mx > -0.1 else ok)(f"peak {mx} dB" + (" (clipping)" if mx > -0.1 else ""))
        if mean and float(mean.group(1)) < -32: warn(f"very quiet (mean {mean.group(1)} dB)")
    s = run(["ffmpeg", "-hide_banner", "-i", w, "-af", "silencedetect=n=-45dB:d=2.6", "-f", "null", "-"]); gaps = re.findall(r"silence_duration: ([\d\.]+)", s.stderr)
    d = dur(w)
    if len(gaps) > 3: warn(f"{len(gaps)} silent gaps over 2.6 s in the audio (dead air?)")
    else: ok(f"{len(gaps)} long silent gaps")
    if v: dv = dur(v); (ok if abs(dv - d) < 4 else warn)(f"audio {d:.1f} s vs video {dv:.1f} s")

# ---------------------------------------------------------------- video
def gate_video(f, shorts=False):
    print(f"[video] {f}"); j = json.loads(run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", f]).stdout or "{}")
    vs = [s for s in j.get("streams", []) if s["codec_type"] == "video"]; au = [s for s in j.get("streams", []) if s["codec_type"] == "audio"]
    if not vs: return fail("no video stream")
    v = vs[0]; w, h = int(v["width"]), int(v["height"]); fr = eval(v["avg_frame_rate"]) if "/" in v["avg_frame_rate"] else float(v["avg_frame_rate"]); d = float(j["format"]["duration"]); size = os.path.getsize(f) / 1e6
    ok(f"{w}x{h}, {fr:.0f} fps, {d:.1f} s, {size:.0f} MB, codec {v['codec_name']}")
    if shorts:
        (ok if h > w else fail)("vertical" if h > w else "Shorts must be vertical (taller than wide)")
        (ok if h >= 1280 else warn)("resolution OK" if h >= 1280 else f"only {h}p tall; render 1080x1920")
        (ok if d <= 180 else fail)(f"length {d:.0f} s" + ("" if d <= 180 else " is over the 3 minute Shorts limit"))
    if fr < 24: warn(f"low frame rate {fr:.0f}")
    if not au: fail("no audio track")
    else: ok(f"audio {au[0]['codec_name']}")
    if size > 250: warn("file is over 250 MB; upload will be slow")
    b = run(["ffmpeg", "-hide_banner", "-i", f, "-vf", "blackdetect=d=0.6:pix_th=0.04", "-an", "-f", "null", "-"]); bl = [(float(a), float(b_)) for a, b_ in re.findall(r"black_start:([\d\.]+) black_end:([\d\.]+)", b.stderr)]
    mid = [x for x in bl if x[0] > 1.0 and x[1] < d - 1.0]
    (fail if mid else ok)(f"black frames in the middle at {mid}" if mid else "no black frames in the middle")
    z = run(["ffmpeg", "-hide_banner", "-i", f, "-vf", "freezedetect=n=-55dB:d=2.5", "-an", "-f", "null", "-"]); fz = re.findall(r"freeze_start: ([\d\.]+)", z.stderr)
    (warn if len(fz) > 1 else ok)(f"frozen picture for 2.5 s+ at {fz[:6]}" if len(fz) > 1 else "no long frozen sections")

# ---------------------------------------------------------------- upload text
def gate_upload(p):
    f = os.path.join(p, "UPLOAD.md"); print(f"[upload] {f}")
    if not os.path.exists(f): return fail("UPLOAD.md missing")
    t = open(f).read(); sec = lambda name: (re.search(r"##\s*" + name + r"[^\n]*\n(.*?)(?=\n##|\Z)", t, re.S | re.I) or [None, ""])[1].strip()
    titles = [re.sub(r"^\s*\d+[\.\)]\s*", "", x).split("<-")[0].strip() for x in sec("Title").splitlines() if x.strip()]
    ok(f"{len(titles)} title options") if titles else fail("no titles")
    for x in titles:
        if len(x) > 100: fail(f"title over 100 characters: {x[:40]}...")
        if x.isupper(): warn(f"title is all caps: {x[:40]}")
    d = sec("Description"); (ok if len(d) > 200 else fail)(f"description {len(d)} characters")
    if not re.search(r"animated|synthetic|ai voice|narrat", d, re.I): warn("description should say the video is animated / uses a synthetic voice")
    if not re.search(r"source|facts", d, re.I): warn("description does not mention sources")
    tags = sec("Tags"); (ok if 0 < len(tags) <= 500 else fail)(f"tags {len(tags)} characters (max 500)")
    pin = sec("Pinned comment"); (ok if pin else fail)("pinned comment present" if pin else "pinned comment missing")
    th = glob.glob(os.path.join(p, "thumbnail*")); (ok if th else warn)("cover file found" if th else "no thumbnail file in the project folder")
    for m in th[:1]:
        try:
            w, h = Image.open(m).size; (ok if (w, h) == (1080, 1920) or h > w else warn)(f"cover {w}x{h}")
        except Exception as e: warn(f"cannot read cover: {e}")

def main():
    a = sys.argv[1:]
    if len(a) < 2: print(__doc__); sys.exit(2)
    g, rest = a[0], a[1:]
    {"script": lambda: gate_script(rest[0]), "frames": lambda: gate_frames(rest[0]), "audio": lambda: gate_audio(rest[0], rest[1] if len(rest) > 1 and not rest[1].startswith("--") else None),
     "video": lambda: gate_video(rest[0], "--shorts" in rest), "upload": lambda: gate_upload(rest[0])}[g]()
    print(f"RESULT: {R['fail']} fail, {R['warn']} warn" + ("  -> DO NOT SHIP" if R["fail"] else "  -> OK to continue (review warnings)")); sys.exit(1 if R["fail"] else 0)
main()
