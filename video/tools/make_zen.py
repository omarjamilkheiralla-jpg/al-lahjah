#!/usr/bin/env python3
"""Generate a calm Chinese-style music bed (guzheng plucks, erhu-like bowed line, bamboo flute, soft drone) + a soft bronze gong.
Usage: python3 tools/make_zen.py <out_bed.wav> <seconds> [seed]   (also writes sfx_gong.wav next to it)"""
import sys, numpy as np, soundfile as sf
from scipy.signal import fftconvolve, butter, lfilter
SR = 44100
out = sys.argv[1]; dur = float(sys.argv[2]); seed = int(sys.argv[3]) if len(sys.argv) > 3 else 7
rng = np.random.default_rng(seed)
N = int(SR * dur); L = np.zeros(N); R = np.zeros(N)
D = 146.83  # D3
PENTA = [0, 2, 4, 7, 9]  # D major pentatonic semitone steps
def hz(step, octave=0): return D * 2 ** ((step + 12 * octave) / 12)
def add(buf, x, t0, pan=0.0):
    i = int(t0 * SR); x = x[: max(0, N - i)]
    if len(x) <= 0 or i >= N: return
    buf[0][i:i + len(x)] += x * (1 - max(0, pan)); buf[1][i:i + len(x)] += x * (1 + min(0, pan))
def pluck(f, d=2.8, amp=0.5):
    n = int(SR * d); P = int(SR / f); buf = rng.uniform(-1, 1, P) * np.hanning(P) ** 0.3; out = np.zeros(n)
    for i in range(n):
        out[i] = buf[i % P]; buf[i % P] = 0.5 * (buf[i % P] + buf[(i + 1) % P]) * 0.9965
    env = np.exp(-np.arange(n) / (SR * d * 0.55)); return out * env * amp
def bow(f, d, amp=0.25):
    t = np.arange(int(SR * d)) / SR; vib = 1 + 0.004 * np.sin(2 * np.pi * 5.2 * t) * np.clip(t / 0.5, 0, 1)
    ph = 2 * np.pi * np.cumsum(f * vib) / SR; x = sum(np.sin(h * ph) / h ** 1.15 for h in range(1, 9))
    b, a = butter(2, [900 / (SR / 2), 3200 / (SR / 2)], "band"); n = lfilter(b, a, rng.standard_normal(len(t))) * 0.02
    env = np.clip(t / 0.6, 0, 1) * np.clip((d - t) / 0.9, 0, 1); return (x + n) * env * amp
def flute(f, d, amp=0.18):
    t = np.arange(int(SR * d)) / SR; vib = 1 + 0.003 * np.sin(2 * np.pi * 4.6 * t)
    ph = 2 * np.pi * np.cumsum(f * vib) / SR; x = np.sin(ph) + 0.25 * np.sin(2 * ph) + 0.08 * np.sin(3 * ph)
    b, a = butter(2, [2000 / (SR / 2), 6000 / (SR / 2)], "band"); n = lfilter(b, a, rng.standard_normal(len(t))) * 0.05
    env = np.clip(t / 0.25, 0, 1) * np.clip((d - t) / 0.5, 0, 1); return (x + n) * env * amp
buf = (L, R)
# slow drone
t = np.arange(N) / SR
drone = (np.sin(2 * np.pi * hz(0, -1) * t) + 0.5 * np.sin(2 * np.pi * hz(7, -1) * t)) * 0.05 * (0.7 + 0.3 * np.sin(2 * np.pi * t / 11))
L += drone; R += drone
# guzheng phrases: slow arpeggios, wandering through the pentatonic scale
step = 60 / 58; tt = 0.5; k = 3
while tt < dur - 3:
    ph = rng.integers(4, 8)
    for j in range(ph):
        k = int(np.clip(k + rng.choice([-2, -1, 1, 2, 1, -1, 3]), 0, 9)); st = PENTA[k % 5]; octv = k // 5
        add(buf, pluck(hz(st, octv), 3.2, 0.42 + 0.1 * rng.random()), tt + j * step * 0.5, pan=rng.uniform(-0.3, 0.3))
        if rng.random() < 0.22: add(buf, pluck(hz(st, octv + 1), 2.6, 0.2), tt + j * step * 0.5 + 0.04, pan=0.3)
    tt += ph * step * 0.5 + step * rng.choice([1, 1.5, 2])
# erhu: long sparse notes
tt = 4.0
while tt < dur - 5:
    s = rng.choice([0, 2, 4, 7, 9, 7, 4]); add(buf, bow(hz(s, 1), rng.uniform(3.5, 5.5), 0.2), tt, pan=-0.15); tt += rng.uniform(7, 10)
# bamboo flute answers
tt = 9.0
while tt < dur - 4:
    s = rng.choice([4, 7, 9, 12]); add(buf, flute(hz(s, 1), rng.uniform(1.4, 2.6)), tt, pan=0.2); tt += rng.uniform(8, 13)
# big soft reverb
ir = np.exp(-np.arange(int(SR * 2.8)) / (SR * 0.7)) * rng.standard_normal(int(SR * 2.8)) * 0.25
for ch in (0, 1):
    wet = fftconvolve(buf[ch], ir)[:N] * 0.35; buf[ch][:] = buf[ch] + wet
stereo = np.stack([L, R], 1); stereo /= np.max(np.abs(stereo)) + 1e-9; stereo *= 0.5
fade = np.clip(np.minimum(t / 2.0, (dur - t) / 3.0), 0, 1)[:, None]; stereo *= fade
sf.write(out, stereo, SR)
# soft bronze gong (no harsh attack)
gt = np.arange(int(SR * 2.4)) / SR; g = sum(a * np.sin(2 * np.pi * f * gt) * np.exp(-gt / d) for f, a, d in [(196, 1, 1.1), (294, 0.5, 0.8), (398, 0.35, 0.6), (551, 0.2, 0.4)])
g *= np.clip(gt / 0.04, 0, 1); g /= np.max(np.abs(g)); sf.write(out.replace("bed.wav", "sfx_gong.wav"), g * 0.5, SR)
print("ok", out)
