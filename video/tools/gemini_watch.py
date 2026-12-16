#!/usr/bin/env python3
"""Ask Gemini to WATCH the video (picture + sound) against our rules: python tools/gemini_watch.py final.mp4 [model]
Uses the network secret on the environment (key never printed). One request per run (free tier is small)."""
import sys, json, base64, subprocess, urllib.request, tempfile, os
f = sys.argv[1]; model = sys.argv[2] if len(sys.argv) > 2 else "gemini-3.5-flash"
tmp = os.path.join(tempfile.mkdtemp(), "small.mp4")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f, "-vf", "scale=360:-2,fps=15", "-c:v", "libx264", "-crf", "33", "-preset", "veryfast", "-c:a", "aac", "-b:a", "64k", tmp], check=True)
b = base64.b64encode(open(tmp, "rb").read()).decode()
prompt = """You are a very strict QA reviewer and creative director for a vertical animated YouTube Short (cartoon style, narrated). Watch the WHOLE video WITH its sound. The story: a zoo elephant (Koshik) imitated Korean words with his trunk in his mouth; scientists studied it; he does not know what the words mean.
Report EVERY problem, including tiny ones, with timestamps (mm:ss.s), most serious first, then say what would make it better:
1. CAMERA: cuts/teleports, jerks, twitches, moves that are too fast/slow, moves that do not end on a clear subject, shots where the subject is cut off, covered, too small, or out of focus.
2. POPPING/CLIPPING: anything that appears/disappears suddenly, bodies/legs/trunk/tusks through objects or the ground, floating props, text covered or clipped, two characters overlapping.
3. ANIMATION: stiff or frozen characters, walking without moving, elephant not reacting, trunk-in-mouth not readable, mouth/face problems.
4. LOOK: flat colours, empty areas, ugly textures, bad lighting, trees/ground/sky quality, speech bubbles too small or unreadable, captions problems (overlap, touching words, wrong timing).
5. SOUND: narrator clarity/speed/emotion, the deep synthetic elephant word sounds (do they match the speech bubbles at the same moment? do they sound pleasant or harsh?), music level, effects that are harsh/repeating/wrong or missing, loudness balance.
6. STORY/HOOK: does the first 2 seconds make a viewer stay? does each shot match what the narrator says at that moment? is the ending satisfying and does it loop back?
7. IMPROVEMENTS: 10 concrete ideas that would make views and retention higher.
Answer as a numbered list. Be specific and blunt. If a category is fine say 'none' for that category."""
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
