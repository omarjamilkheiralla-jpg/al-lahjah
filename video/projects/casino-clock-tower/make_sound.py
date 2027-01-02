"""Voice, room, and the sounds that the picture makes. python3 make_sound.py [frames dir] [out.mp4] [pictures per second]"""
import json, os, subprocess, sys, wave
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
V = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, os.path.join(V, "blender", "ut_engine", "tools"))
from mix_audio import SR, SFX, band, hit, load, put
n = 25 * SR
W = {}
for w in json.load(open(os.path.join(HERE, "words.json"))):
    W.setdefault(w["word"].lower().strip(".,?!-"), w["start"])
mix, t = np.zeros((2, n)), np.arange(n) / SR
pick = lambda d, i=0: os.path.join(SFX, d, sorted(f for f in os.listdir(os.path.join(SFX, d)) if f.endswith(".mp3"))[i])


def bed(path, gain, a, b, lo=120, hi=3500):
    x = load(path)
    x = band(np.tile(x, n // len(x) + 1)[:n], lo, hi)
    x /= np.percentile(np.abs(x), 99.5) + 1e-9
    put(mix, x * np.clip((t - a) / 0.4 + (a <= 0), 0, 1) * np.clip((b - t) / 0.4, 0, 1), 0, gain)


bed(pick("office_ambience"), 0.05, 0, 25)
# reels: a ratchet that stops three times
rng = np.random.default_rng(2)
spin = band(rng.standard_normal(n), 500, 2600)
spin /= np.abs(spin).max()
put(mix, spin * (0.4 + 0.6 * (np.sin(2 * np.pi * 24 * t) > 0.3)) * np.clip((1.3 - t) / 1.3, 0, 1) ** 0.7, 0, 0.10)
for s in (0.55, 0.90, 1.30):
    put(mix, hit(pick("impact_hit", 4))[: int(.25 * SR)], s, 0.16)
for i, f in enumerate((1046, 1318, 1568, 2093)):                # three sevens: small bright bells
    put(mix, np.sin(2 * np.pi * f * t[:SR]) * np.exp(-t[:SR] * 7), 1.38 + i * 0.07, 0.045)
put(mix, hit(pick("whoosh", 0)), 2.15, 0.10)
k = hit(pick("clock_tick", 1))
for i in range(4):                                              # her watch
    put(mix, k[: int(.12 * SR)], W["time"] - 0.55 + i * 0.5, 0.15, 0.3)
put(mix, hit(pick("whoosh", 1)), 12.5, 0.07)
for i in range(7):                                              # Otis walks off
    put(mix, hit(pick("footsteps_wood", 0))[: int(.25 * SR)], W["right"] + 0.55 + (i + .92) * 0.235, 0.07, min(1, 0.3 + i * 0.1))
slide = band(rng.standard_normal(n), 90, 900)                   # the tower opens
slide /= np.abs(slide).max()
put(mix, slide * np.exp(-((t - 18.3) / 0.22) ** 2), 0, 0.22)
put(mix, hit(pick("impact_hit", 5)), 18.58, 0.16)
with wave.open(os.path.join(HERE, "voice.wav")) as w:
    a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    a = np.interp(t, np.arange(len(a)) / w.getframerate(), a)
env = np.convolve(np.abs(a), np.ones(4800) / 4800, "same")
mix *= 1 - 0.45 * np.clip(env / 0.08, 0, 1)                    # everything steps back while he speaks
put(mix, a, 0, 0.80)
mix *= 0.89 / np.abs(mix).max()
out = os.path.join(HERE, "sound.wav")
with wave.open(out, "w") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix.T * 32767).astype("<i2").tobytes())
if len(sys.argv) > 2:
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", sys.argv[3], "-pattern_type", "glob", "-i", os.path.join(sys.argv[1], "[0-9]*.png"), "-i", out, "-vf", "scale=1080:1920:flags=lanczos,format=yuv420p", "-c:v", "libx264", "-crf", "20", "-af", "loudnorm=I=-14:TP=-1.5", "-ar", "48000", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-shortest", sys.argv[2]], check=True)
