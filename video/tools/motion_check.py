#!/usr/bin/env python3
"""Motion checker: python tools/motion_check.py final.mp4
Samples 15 fps, measures how much the picture changes between samples and reports
(1) hard cuts (a big one-frame jump), (2) twitchy camera (speed that flips up/down fast),
(3) long frozen stretches. Prints a table of every cut so you can compare with the script."""
import subprocess, sys, numpy as np
f = sys.argv[1]; R = 15; W, H = 108, 192
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-vf", f"fps={R},scale={W}:{H},format=gray", "-f", "rawvideo", "-"], capture_output=True).stdout
n = len(raw) // (W * H); a = np.frombuffer(raw[: n * W * H], np.uint8).reshape(n, H, W).astype(np.float32)
d = np.abs(a[1:] - a[:-1]).mean(axis=(1, 2)); med = np.median(d) + 1e-3
cuts = [i for i in range(len(d)) if d[i] > max(14, med * 6) and d[i] > 1.8 * max(d[max(0, i - 2)], d[min(len(d) - 1, i + 1)])]
print(f"{n/R:.1f} s, median change {med:.2f}, hard cuts: {len(cuts)}")
for i in cuts: print(f"  cut at {i/R:5.1f} s  (jump {d[i]:.1f})")
# twitch: speed sign flips of a smoothed change curve with big amplitude
s = np.convolve(d, np.ones(3) / 3, "same"); acc = np.diff(s); tw = 0
bad = []
for i in range(2, len(acc) - 2):
    if acc[i] * acc[i + 1] < 0 and abs(acc[i]) > 2.5 and abs(acc[i + 1]) > 2.5 and (i not in cuts):
        bad.append(i)
for i in bad[:12]: print(f"  twitch near {i/R:5.1f} s")
print(f"twitch spots: {len(bad)}")
fro = [i for i in range(len(d) - R * 2) if d[i:i + R * 2].max() < 0.15]
print("frozen 2 s stretches:", len(fro))
print("RESULT:", "FAIL" if len(bad) > 25 else "OK (review the cuts above)")
