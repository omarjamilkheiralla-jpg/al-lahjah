#!/usr/bin/env python3
"""Narration with Gemini TTS (voice Sadaltager), ONE request per video (free tier is ~10 requests/day).
Writes public/<name>/narration.wav and src/<name>/timing.json in the same format as make_voice.py.
Usage: python3 -I tools/gemini_tts.py <project_dir> <name> [--wps 2.6] [--voice Sadaltager] [--force] [--say "Zhang Heng=Jahng Hung"]
Needs the Gemini key as a network secret (header x-goog-api-key) for generativelanguage.googleapis.com."""
import sys, os, json, re, base64, subprocess, difflib, argparse, wave
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
ap = argparse.ArgumentParser(); ap.add_argument("proj"); ap.add_argument("name"); ap.add_argument("--wps", type=float, default=2.6); ap.add_argument("--voice", default="Sadaltager")
ap.add_argument("--force", action="store_true"); ap.add_argument("--say", action="append", default=[]); ap.add_argument("--model", default="gemini-3.8-flash-tts"); a = ap.parse_args()
V = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
lines = json.load(open(os.path.join(a.proj, "script_lines.json")))
raw = os.path.join(a.proj, "gemini_raw.wav")
tp = os.path.join(a.proj, "script_tagged.json")
spoken = json.load(open(tp)) if os.path.exists(tp) else [l for l in lines]  # tagged lines carry <laugh> style tags; captions/alignment use the clean lines
for pair in a.say:
    k, v = pair.split("="); spoken = [s.replace(k, v) for s in spoken]
if a.force or not os.path.exists(raw):
    prompt = "\n".join(spoken)  # NO instruction text: the model reads it aloud
    body = {"contents": [{"parts": [{"text": prompt}]}], "generationConfig": {"responseModalities": ["AUDIO"], "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": a.voice}}}}}
    open("/tmp/gem_req.json", "w").write(json.dumps(body))
    r = subprocess.run(["curl", "-s", "-m", "300", "-X", "POST", "-H", "Content-Type: application/json", "-d", "@/tmp/gem_req.json", "-o", "/tmp/gem_resp.json", "-w", "%{http_code}",
                        f"https://generativelanguage.googleapis.com/v1beta/models/{a.model}:generateContent"], capture_output=True, text=True)
    d = json.load(open("/tmp/gem_resp.json"))
    try: open(raw, "wb").write(base64.b64decode(d["candidates"][0]["content"]["parts"][0]["inlineData"]["data"]))
    except Exception: print("TTS FAILED", r.stdout, json.dumps(d)[:600]); sys.exit(1)
    print("saved", raw)
else: print("using cached", raw)
x, sr = sf.read(raw); x = x if x.ndim == 1 else x.mean(1)
SR = 44100; x = resample_poly(x, SR, sr)
nz = np.where(np.abs(x) > 0.012 * np.abs(x).max())[0]; x = x[nz[0]: nz[-1] + 1]
from faster_whisper import WhisperModel
wh = WhisperModel("small.en", device="cpu", compute_type="int8")
norm = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())
script = [(si, w) for si, l in enumerate(lines) for w in l.split()]
A = [norm(w) for _, w in script]
def transcribe(y):
    segs, _ = wh.transcribe(resample_poly(y, 160, 441).astype("float32"), language="en", word_timestamps=True)
    return [(w.word.strip(), w.start, w.end) for s in segs for w in s.words]
def align(ww):
    B = [norm(w) for w, _, _ in ww]; sm = difflib.SequenceMatcher(None, A, B, autojunk=False); t0 = [None] * len(A); t1 = [None] * len(A)
    for bl in sm.get_matching_blocks():
        for k in range(bl.size): t0[bl.a + k] = ww[bl.b + k][1]; t1[bl.a + k] = ww[bl.b + k][2]
    known = [i for i, v in enumerate(t0) if v is not None]
    if not known: print("alignment failed"); sys.exit(1)
    for i in range(len(A)):
        if t0[i] is None:
            p = max([k for k in known if k < i], default=None); n = min([k for k in known if k > i], default=None)
            if p is None: t0[i] = max(0, t0[n] - 0.25 * (n - i)); t1[i] = t0[i] + 0.22
            elif n is None: t0[i] = t1[p] + 0.25 * (i - p - 1) + 0.03; t1[i] = t0[i] + 0.22
            else: t0[i] = t1[p] + (t0[n] - t1[p]) * (i - p - 1) / (n - p); t1[i] = t0[i] + max(0.1, (t0[n] - t1[p]) / (n - p) * 0.9)
    return t0, t1
# 1) find the script inside the raw audio (anything spoken before it, e.g. an instruction read aloud, is cut away)
ww = transcribe(x); t0, t1 = align(ww); cut0 = max(0, t0[0] - 0.12); cut1 = min(len(x) / SR, t1[-1] + 0.35)
x = x[int(cut0 * SR): int(cut1 * SR)]
nwords = len(A); wps0 = nwords / (len(x) / SR); tempo = float(np.clip(a.wps / wps0, 0.9, 1.4))
print(f"words {nwords}, spoken {len(x)/SR:.1f}s ({wps0:.2f} w/s) -> tempo x{tempo:.2f}")
if abs(tempo - 1) > 0.03:
    sf.write("/tmp/gem_in.wav", x, SR); subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", "/tmp/gem_in.wav", "-af", f"atempo={tempo:.4f}", "/tmp/gem_out.wav"], check=True); x, _ = sf.read("/tmp/gem_out.wav")
ww = transcribe(x); t0, t1 = align(ww)
t_first = t0[0]; x = x[int(max(0, t_first - 0.1) * SR):]; t0 = [v - max(0, t_first - 0.1) for v in t0]; t1 = [v - max(0, t_first - 0.1) for v in t1]
LEAD = 0.8; sentences = []; k = 0
for si, l in enumerate(lines):
    n = len(l.split()); idx = range(k, k + n); k += n
    words = [{"w": script[i][1], "t0": round(LEAD + t0[i], 3), "t1": round(LEAD + t1[i], 3)} for i in idx]
    sentences.append({"text": l, "start": words[0]["t0"], "end": words[-1]["t1"], "words": words, "see": None})
TOTAL = sentences[-1]["end"] + 2.6; N = int(SR * TOTAL); out = np.zeros(N); i0 = int(LEAD * SR); seg = x[: N - i0]; out[i0:i0 + len(seg)] = seg / np.abs(seg).max() * 0.8
sf.write(os.path.join(V, "public", a.name, "narration.wav"), out, SR)
json.dump({"total": round(TOTAL, 3), "sentences": sentences, "estimate": False, "voice": f"Gemini {a.voice}"}, open(os.path.join(V, "src", a.name, "timing.json"), "w"), indent=1)
for s in sentences: print(round(s["start"], 1), "->", round(s["end"], 1), s["text"][:60])
print("HEARD:", " ".join(w for w, _, _ in ww)); print("total", round(TOTAL, 2))
