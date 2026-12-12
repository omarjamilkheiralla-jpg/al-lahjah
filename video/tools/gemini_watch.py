#!/usr/bin/env python3
"""Ask Gemini to WATCH the video (picture + sound) against our rules: python tools/gemini_watch.py final.mp4 [model]
Uses the network secret on the environment (key never printed). One request per run (free tier is small)."""
import sys, json, base64, subprocess, urllib.request, tempfile, os
f = sys.argv[1]; model = sys.argv[2] if len(sys.argv) > 2 else "gemini-2.5-flash"
tmp = os.path.join(tempfile.mkdtemp(), "small.mp4")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f, "-vf", "scale=360:-2,fps=15", "-c:v", "libx264", "-crf", "33", "-preset", "veryfast", "-c:a", "aac", "-b:a", "64k", tmp], check=True)
b = base64.b64encode(open(tmp, "rb").read()).decode()
prompt = """You are a strict QA reviewer for a vertical cartoon Short about a cat mayor. Watch the whole video WITH its sound and report, with timestamps (mm:ss):
1. CAMERA: every cut or teleport; every moment the camera jerks, twitches, goes up/down or sideways for no reason; every move that is too fast or too slow; moves that do not end on the subject.
2. POPPING: any person, cat or object that appears or disappears suddenly, or stands in a different place than a second before.
3. TWINS/MERGES: two cats (or two people) overlapping, merged, or in the same frame when they should be one.
4. CLIPPING: feet inside the ground, heads or bodies through objects, props floating, text covered by objects.
5. SOUND: is the narrator's voice clear, natural, too fast or flat? Are there laughs/sighs? Any harsh, clipping, repeating or wrong sound effects? Music too loud?
6. Does each shot match what the narrator says at that moment?
Answer as a numbered list of concrete problems with timestamps, most serious first. If a category has no problems say 'none'. Do not praise. Be specific."""
body = {"contents": [{"parts": [{"inline_data": {"mime_type": "video/mp4", "data": b}}, {"text": prompt}]}]}
req = urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent", data=json.dumps(body).encode(), headers={"Content-Type": "application/json", "x-goog-api-key": "proxy"})
r = json.load(urllib.request.urlopen(req, timeout=600))
print(r["candidates"][0]["content"]["parts"][0]["text"])
