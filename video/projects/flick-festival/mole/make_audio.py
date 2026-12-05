"""Narration (Kokoro, soft slow male voice) + original sad piano score (numpy). Usage: python -I make_audio.py <kokoro_model_dir> <out_dir>"""
import sys, os, json
import numpy as np, soundfile as sf
from scipy.signal import resample_poly, fftconvolve
D = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "mole.json"))); SR = 44100; OUT = sys.argv[2]; os.makedirs(OUT, exist_ok=True)
from kokoro_onnx import Kokoro
k = Kokoro(os.path.join(sys.argv[1], "kokoro-v1.0.onnx"), os.path.join(sys.argv[1], "voices-v1.0.bin"))
cur = 1.5; parts = []; tim = []
for s in D["shots"]:
    a, sr = k.create(s["line"], voice="am_liam", speed=0.84, lang="en-us")
    nz = np.where(np.abs(a) > 0.01 * np.abs(a).max())[0]; a = resample_poly(a[nz[0]: nz[-1] + 1], SR, sr).astype("float32")
    n = int(SR * 0.04); a[:n] *= np.linspace(0, 1, n); a[-n:] *= np.linspace(1, 0, n)
    parts.append((cur, a)); d = len(a) / SR; tim.append({"text": s["line"], "start": round(cur, 3), "end": round(cur + d, 3)}); cur += d + 1.6
total = cur + 3.0; N = int(total * SR); v = np.zeros(N, dtype="float32")
for st, a in parts: i = int(st * SR); v[i:i + len(a)] += a
v *= 0.9 / np.abs(v).max()
# --- piano score: Am - F - C - G, slow arpeggios, soft, with long reverb
def mf(m): return 440 * 2 ** ((m - 69) / 12)
def note(m, d, vel=0.5):
    n = int(d * SR); t = np.arange(n) / SR; f = mf(m)
    y = (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 2.5) + 0.15 * np.sin(2 * np.pi * 3 * f * t) * np.exp(-t * 4)) * np.exp(-t * 1.6) * np.clip(t / 0.006, 0, 1)
    return (y * vel).astype("float32")
music = np.zeros(N, dtype="float32"); bpm = 58; beat = 60 / bpm
chords = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]
bar = 0; t0 = 0.0
while t0 < total - 2:
    ch = chords[bar % 4]
    for j, m in enumerate([ch[0] - 12, ch[1], ch[2], ch[1] + 12, ch[2], ch[1]]):
        i = int((t0 + j * beat * 0.66) * SR); nt = note(m, 3.5, 0.55 if j == 0 else 0.3)
        e = min(len(nt), N - i)
        if e > 0: music[i:i + e] += nt[:e]
    t0 += 4 * beat; bar += 1
ir = (np.random.default_rng(1).standard_normal(int(SR * 2.8)) * np.exp(-np.arange(int(SR * 2.8)) / (SR * 0.9))).astype("float32")
wet = fftconvolve(music, ir)[:N] * 0.035; music = music * 0.6 + wet
music *= 0.55 / np.abs(music).max(); music[: int(3 * SR)] *= np.linspace(0, 1, int(3 * SR)); music[-int(4 * SR):] *= np.linspace(1, 0, int(4 * SR))
# duck music under the voice
env = np.ones(N, dtype="float32")
for st, a in parts: i0 = max(0, int((st - 0.3) * SR)); i1 = min(N, int((st + len(a) / SR + 0.4) * SR)); env[i0:i1] = 0.45
env = np.convolve(env, np.ones(int(SR * 0.25)) / int(SR * 0.25), mode="same").astype("float32")
mix = v + music * env * 0.8; mix *= 0.92 / np.abs(mix).max()
sf.write(f"{OUT}/voice.wav", v, SR); sf.write(f"{OUT}/mix.wav", mix, SR); json.dump({"total": round(total, 2), "lines": tim}, open(f"{OUT}/timing.json", "w"), indent=1)
print("total", round(total, 1)); [print(x["start"], x["text"][:50]) for x in tim]
