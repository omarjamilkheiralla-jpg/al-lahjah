"""Narration for the Jebel Jais sample (Kokoro am_liam, steady). Usage: python -I make_voice.py <model_dir>"""
import sys, os, json
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
HERE = os.path.dirname(os.path.abspath(__file__)); SR = 44100
S = json.load(open(os.path.join(HERE, "script_lines.json")))
from kokoro_onnx import Kokoro
k = Kokoro(os.path.join(sys.argv[1], "kokoro-v1.0.onnx"), os.path.join(sys.argv[1], "voices-v1.0.bin"))
GAP = [0.35, 0.3, 0.3, 0.3, 0.3, 0.45, 0.5]
cur = 0.6; parts = []; tim = []
for i, t in enumerate(S):
    a, sr = k.create(t.replace("Jebel Jais", "Jebel Jice").replace("UAE", "U A E"), voice="am_liam", speed=0.93, lang="en-us")
    nz = np.where(np.abs(a) > 0.01 * np.abs(a).max())[0]; a = a[nz[0]: nz[-1] + 1]; a = resample_poly(a, SR, sr).astype("float32")
    n = int(SR * 0.025); a[:n] *= np.linspace(0, 1, n); a[-n:] *= np.linspace(1, 0, n)
    cur += GAP[i]; parts.append((cur, a)); d = len(a) / SR
    words = t.split(); ch = [len(w) + 1 for w in words]; tot = sum(ch); acc = 0; wl = []
    for w, c in zip(words, ch): wl.append({"w": w, "t0": round(cur + d * acc / tot, 3), "t1": round(cur + d * (acc + c) / tot, 3)}); acc += c
    tim.append({"text": t, "start": round(cur, 3), "end": round(cur + d, 3), "words": wl}); cur += d
total = cur + 1.0; out = np.zeros(int(total * SR), dtype="float32")
for st, a in parts: i = int(st * SR); out[i:i + len(a)] += a
out /= max(1e-6, np.abs(out).max()) / 0.9
sf.write(os.path.join(HERE, "narration.wav"), out, SR); json.dump({"total": round(total, 3), "sentences": tim}, open(os.path.join(HERE, "timing.json"), "w"), indent=1)
for x in tim: print(x["start"], x["end"], x["text"][:50])
print("total", round(total, 2))
