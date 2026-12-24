"""CC0 Freesound previews for the raft video -> public/poon/sfx/<name>.mp3 (+ CREDITS.md)"""
import re, html, pathlib, urllib.parse, subprocess
from concurrent.futures import ThreadPoolExecutor
R = pathlib.Path(__file__).resolve().parent.parent / "public" / "poon" / "sfx"
W = {"gulls": ("seagull", 2, 60), "plane": ("propeller plane flyby", 5, 30), "splash": ("water splash", 0.5, 8), "splash2": ("splash", 0.4, 8), "under": ("underwater", 4, 90), "creak": ("wood creak", 1, 25), "groan": ("metal creak", 1, 20), "lap": ("water lapping boat", 6, 60), "wave": ("waves crashing", 2, 60), "dishes": ("dishes cutlery", 1, 10), "engine": ("boat engine", 4, 90)}
OLD = {l.split('`')[1][:-4]: l for l in (R / 'CREDITS.md').read_text().splitlines() if '`' in l} if (R / 'CREDITS.md').exists() else {}
get = lambda u: subprocess.run(["curl", "-s", "-m", "40", u], capture_output=True).stdout
def one(k):
    if (R / f'{k}.mp3').exists(): return OLD.get(k, f'- `{k}.mp3`')
    import time; time.sleep(1.5); q, lo, hi = W[k]; b = get("https://freesound.org/search/?q=%s&f=%s&s=downloads+desc" % (urllib.parse.quote(q), urllib.parse.quote('license:"Creative Commons 0"'))).decode("utf8", "ignore").split('class="bw-player"')[1:]
    for x in b:
        g = lambda a: (re.search(a + r'="([^"]*)"', x) or [None, ""])[1]; d = float(g("data-duration") or 0)
        if g("data-mp3") and lo <= d <= hi:
            f = R / f"{k}.mp3"; f.write_bytes(get(g("data-mp3")))
            if f.stat().st_size > 2000: return f"- `{k}.mp3`: {html.unescape(g('data-title'))} by {g('data-username')} (CC0, {d:.0f}s) https://freesound.org/s/{g('data-sound-id')}/"
    return f"- {k}: NOT FOUND"
r = list(ThreadPoolExecutor(1).map(one, W)); (R / "CREDITS.md").write_text("\n".join(r) + "\n"); print("\n".join(r))
