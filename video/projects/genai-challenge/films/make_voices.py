"""AI voice-over (Kokoro am_liam) for every film. Usage: python -I make_voices.py <model_dir> <out_dir>"""
import sys, os, json
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
from kokoro_onnx import Kokoro
D = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "films.json"))); SR = 44100
k = Kokoro(os.path.join(sys.argv[1], "kokoro-v1.0.onnx"), os.path.join(sys.argv[1], "voices-v1.0.bin")); OUT = sys.argv[2]
for fid, f in D["films"].items():
    cur = 0.7; parts = []; tim = []
    for t in f["lines"]:
        a, sr = k.create(t.replace("Jebel Jais", "Jebel Jice").replace("UAE", "U A E").replace("UNESCO", "You-nesco").replace("falaj", "fa-laj"), voice="am_liam", speed=0.93, lang="en-us")
        nz = np.where(np.abs(a) > 0.01 * np.abs(a).max())[0]; a = resample_poly(a[nz[0]: nz[-1] + 1], SR, sr).astype("float32")
        n = int(SR * 0.025); a[:n] *= np.linspace(0, 1, n); a[-n:] *= np.linspace(1, 0, n)
        cur += 0.35; parts.append((cur, a)); d = len(a) / SR; tim.append({"text": t, "start": round(cur, 3), "end": round(cur + d, 3)}); cur += d
    total = cur + 1.2; out = np.zeros(int(total * SR), dtype="float32")
    for st, a in parts: i = int(st * SR); out[i:i + len(a)] += a
    out /= max(1e-6, np.abs(out).max()) / 0.9
    os.makedirs(f"{OUT}/{fid}", exist_ok=True); sf.write(f"{OUT}/{fid}/voice.wav", out, SR); json.dump({"total": round(total, 3), "lines": tim}, open(f"{OUT}/{fid}/timing.json", "w"), indent=1)
    print(fid, round(total, 1), flush=True)
print("VOICES DONE", flush=True)
