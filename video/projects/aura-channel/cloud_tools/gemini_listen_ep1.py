#!/usr/bin/env python3
"""Ask Gemini to WATCH the video (picture + sound) against our rules: python tools/gemini_watch.py final.mp4 [model]
Uses the network secret on the environment (key never printed). One request per run (free tier is small)."""
import sys, json, base64, subprocess, urllib.request, tempfile, os
f = sys.argv[1]; model = sys.argv[2] if len(sys.argv) > 2 else "gemini-3.5-flash"
tmp = os.path.join(tempfile.mkdtemp(), "small.mp4")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f, "-vf", "scale=360:-2,fps=15", "-c:v", "libx264", "-crf", "33", "-preset", "veryfast", "-c:a", "aac", "-b:a", "64k", tmp], check=True)
b = base64.b64encode(open(tmp, "rb").read()).decode()
prompt = """Watch this vertical animated short WITH its sound and judge the SOUND strictly. An original synthetic instrumental track sits under voices, rain and effects. Two big musical drops should land exactly at 0:17.0 (bully is hit) and 0:32.0 (umbrella opens). Answer briefly, with timestamps:
1. Describe the music you hear and its mood. Is it pleasant, or amateurish / harsh / out of tune / clashing? Quality 0-10.
2. Do both drops land on the picture? Are they strong enough?
3. Is every spoken line easy to understand over the music? List any that are not.
4. Any clicks, distortion, ugly or annoying sounds, sudden holes, volume jumps?
5. Does the ending (from 0:36) fit, and does it loop into the start?
6. The 5 most important concrete changes to the music (what, when, louder/softer, which instrument).
7. Is there any known, recognisable song in it?"""
body = {"contents": [{"parts": [{"inline_data": {"mime_type": "video/mp4", "data": b}}, {"text": prompt}]}]}
import time, urllib.error
models = [model] + [m for m in ("gemini-3.5-flash", "gemini-3.6-flash", "gemini-3.7-flash", "gemini-flash-latest", "gemini-3.8-flash") if m != model]
data = json.dumps(body).encode(); last = None
for attempt in range(8):
    m = models[attempt % len(models)]
    req = urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent", data=data, headers={"Content-Type": "application/json", "x-goog-api-key": "proxy"})
    try:
        r = json.load(urllib.request.urlopen(req, timeout=600)); print(f"[model {m}]"); print(r["candidates"][0]["content"]["parts"][0]["text"]); sys.exit(0)
    except urllib.error.HTTPError as e:
        last = f"{m}: HTTP {e.code} {e.read()[:200]}"; print("retry:", last, file=sys.stderr); time.sleep(20 + attempt * 15)
    except Exception as e:
        last = f"{m}: {e}"; print("retry:", last, file=sys.stderr); time.sleep(20)
print("GEMINI FAILED", last); sys.exit(1)
