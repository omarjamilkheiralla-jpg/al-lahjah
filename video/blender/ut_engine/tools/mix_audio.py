"""Sound from what really happened. Reads events.json (hits, rolling, footsteps, words) and the episode's 'sound' part, writes a WAV and, with pictures, the MP4.
python3 tools/mix_audio.py episodes/<name>/episode.json <out dir> [frames dir] [video.mp4] [--fps 30]      needs numpy and ffmpeg"""
import json
import os
import subprocess
import sys
import wave
import numpy as np

SR = 48000
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SFX = os.environ.get("UT_SFX", os.path.join(os.path.dirname(os.path.dirname(HERE)), "public", "sfx_pack"))


def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def hit(path):
    """One hit: starts exactly at its attack, level 1."""
    a = load(path)
    a /= np.abs(a).max() + 1e-9
    i = max(0, int(np.argmax(np.abs(a) > 0.25)) - int(0.003 * SR))
    a = a[i:i + int(1.6 * SR)]
    a[-2400:] *= np.linspace(1, 0, min(2400, len(a)))[-len(a[-2400:]):]
    return a


def band(a, lo, hi):
    f = np.fft.rfft(a)
    w = np.fft.rfftfreq(len(a), 1 / SR)
    f *= 1 / (1 + (lo / np.maximum(w, 1)) ** 4) / (1 + (w / hi) ** 4)
    return np.fft.irfft(f, len(a))


def put(mix, a, t, gain, pan=0.0):
    i = int(t * SR)
    a = a[: max(0, mix.shape[1] - i)]
    mix[0, i:i + len(a)] += a * gain * np.sqrt((1 - pan) / 2) * 1.414
    mix[1, i:i + len(a)] += a * gain * np.sqrt((1 + pan) / 2) * 1.414


def rolling(e, n, fps):
    """A round thing on planks: soft rumble that follows the real speed, a small bump at each plank."""
    v = np.interp(np.arange(n) / SR, np.arange(len(e["speed"])) / fps, e["speed"], right=0)
    rng = np.random.default_rng(4)
    noise = band(rng.standard_normal(n), 90, 700)
    noise /= np.abs(noise).max()
    way = np.cumsum(v) / SR
    turn = 0.75 + 0.25 * np.sin(way / 0.045)             # one side of it is flatter
    bump = np.exp(-((way % 0.17) / 0.006))
    a = noise * v * turn * (0.55 + 1.3 * bump)
    end = int(e["end"] * SR)
    a[end:] = 0
    a[max(0, end - 1500):end] *= np.linspace(1, 0, min(1500, end))
    return a


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    ep, out = json.load(open(args[0])), args[1]
    folder = os.path.dirname(os.path.abspath(args[0]))
    ev = json.load(open(os.path.join(out, "events.json")))
    fps, n = ev["fps"], int(ev["length"] * SR)
    snd = ep.get("sound", {})
    mix = np.zeros((2, n))
    for b in snd.get("bed", []):
        a = load(os.path.join(SFX, b["file"]))
        a /= np.percentile(np.abs(a), 99.5) + 1e-9
        a = np.tile(a, n // len(a) + 1)[:n]
        ramp = np.minimum(1, np.minimum(np.arange(n), np.arange(n)[::-1]) / (0.06 * SR))
        put(mix, a * ramp, 0, b["gain"])
    for e in ev["events"]:
        k = e["kind"]
        if k == "roll":
            put(mix, rolling(e, n, fps), 0, snd.get("roll", {}).get("gain", 0.1))
        elif k in ("impact", "knock"):
            for f, g in snd.get("props", {}).get(e["prop"], {}).get(k, []):
                put(mix, hit(os.path.join(SFX, f)), e["t"], g * (0.25 + 0.75 * e["strength"]), 0.1)
        elif k == "footstep":
            for f, g in snd.get("footstep", [["footsteps_wood/119913.mp3", 0.12]]):
                put(mix, hit(os.path.join(SFX, f)), e["t"], g * e["strength"])
        elif k == "voice":
            a = load(os.path.join(folder, e["file"]))
            a = a[int(e["cut"] * SR): int(e["end"] * SR) if e.get("end") else None]
            put(mix, a / (np.abs(a).max() + 1e-9), e["t"], 0.7)
    peak = np.abs(mix).max()
    if peak > 0.89:
        mix *= 0.89 / peak
    wav = os.path.join(out, "sound.wav")
    with wave.open(wav, "w") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(mix, -1, 1).T * 32767).astype("<i2").tobytes())
    print("sound", wav, "peak", round(float(np.abs(mix).max()), 2))
    if len(args) > 3:
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(fps), "-i", os.path.join(args[2], "%04d.png"), "-i", wav, "-vf", "scale=1080:1920:flags=lanczos,format=yuv420p",
                        "-c:v", "libx264", "-crf", "16", "-preset", "slow", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-shortest", args[3]], check=True)
        print("video", args[3])


if __name__ == "__main__":
    main()
