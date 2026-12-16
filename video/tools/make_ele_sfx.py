#!/usr/bin/env python3
"""Original sound for the elephant video: deep formant-voice words (annyong, anja, aniya, nuo, choah), a trumpet and a rumble. Nothing recorded, all synthesised."""
import numpy as np, soundfile as sf, os
from scipy.signal import lfilter, butter, sosfilt
SR = 44100; out = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public", "elephant")
rng = np.random.default_rng(3)
def bp(x, f, bw):
    lo, hi = max(40, f - bw / 2), min(SR / 2 - 100, f + bw / 2); return sosfilt(butter(2, [lo, hi], "band", fs=SR, output="sos"), x)
def seg(dur, f0a, f0b, forms, amp=1.0, nasal=False, noise=0.0):
    n = int(dur * SR); t = np.arange(n) / SR; f0 = np.linspace(f0a, f0b, n); ph = np.cumsum(f0) / SR
    src = np.zeros(n)
    for h in range(1, 40): src += np.sin(2 * np.pi * h * ph) / h ** 1.15
    src += noise * rng.standard_normal(n) * 0.3
    y = sum(bp(src, f, f * 0.22 + 60) * g for f, g in forms)
    env = np.minimum(1, np.minimum(t / 0.03, (dur - t) / 0.04)); return y * env * amp * (0.55 if nasal else 1)
V = {"a": [(780, 1.0), (1250, 0.6), (2500, 0.2)], "o": [(480, 1.0), (850, 0.7), (2400, 0.15)], "i": [(300, 1.0), (2250, 0.5), (3000, 0.2)], "u": [(320, 1.0), (800, 0.4), (2400, 0.1)], "n": [(250, 1.0), (1300, 0.25)], "e": [(520, 1.0), (1900, 0.5), (2600, 0.2)], "ng": [(250, 1.0), (1000, 0.25)], "ch": [(2800, 0.8), (4200, 0.5)]}
def word(parts, f0=88):
    ys = []; fp = f0
    for ph, d in parts:
        if ph == "ch": ys.append(seg(d, f0, f0, V[ph], 0.5, noise=2.5)); continue
        ys.append(seg(d, fp, fp * 0.93, V[ph], 1.0, nasal=ph in ("n", "ng"))); fp *= 0.96
    y = ys[0]
    for s in ys[1:]:
        k = int(0.03 * SR); y = np.concatenate([y[:-k], y[-k:] * np.linspace(1, 0, k) + s[:k] * np.linspace(0, 1, k), s[k:]])
    y = y / (np.abs(y).max() + 1e-9) * 0.7; return y
W = {"annyong": [("a", .14), ("n", .1), ("i", .08), ("o", .22), ("ng", .16)], "anja": [("a", .14), ("n", .1), ("i", .06), ("a", .26)], "aniya": [("a", .14), ("n", .09), ("i", .1), ("a", .26)], "nuo": [("n", .1), ("u", .2), ("o", .24)], "choah": [("ch", .09), ("o", .2), ("a", .26)]}
for k, parts in W.items(): sf.write(os.path.join(out, f"word_{k}.wav"), word(parts), SR)
# trumpet: rising noisy harmonic sweep
n = int(1.6 * SR); t = np.arange(n) / SR; f0 = 380 + 520 * np.clip(t / 0.5, 0, 1) - 180 * np.clip((t - 0.9) / 0.7, 0, 1); ph = np.cumsum(f0) / SR
y = sum(np.sin(2 * np.pi * h * ph) / h ** 0.9 for h in range(1, 14)) + 0.4 * rng.standard_normal(n); y = bp(y, 1400, 2400) * np.minimum(1, t / 0.08) * np.exp(-np.clip(t - 1.0, 0, 9) * 3.2)
sf.write(os.path.join(out, "trumpet.wav"), y / np.abs(y).max() * 0.6, SR)
# rumble: low band noise with slow wobble
n = int(3.0 * SR); t = np.arange(n) / SR; y = rng.standard_normal(n); y = sosfilt(butter(4, [18, 70], "band", fs=SR, output="sos"), y) * (0.6 + 0.4 * np.sin(2 * np.pi * 7 * t)) * np.minimum(1, t / 0.5) * np.minimum(1, (3 - t) / 0.5)
sf.write(os.path.join(out, "rumble.wav"), y / np.abs(y).max() * 0.7, SR)
print("ok")
