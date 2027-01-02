"""Narration for the casino clock tower. One request to Gemini TTS, kept as voice_raw.wav; then cut into lines and placed on the timeline at natural speed.
python3 make_voice.py      (--new asks for a fresh recording: about 10 a day are free)"""
import base64, json, os, subprocess, sys, wave
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, "voice_raw.wav")
# only words that may be heard: the voice reads instructions aloud
LINES = [("There are numbers... everywhere, in a casino!", 0.35), ("But, try finding a clock.", 3.1), ("For years, casinos avoided them.", 5.1), ("Seeing the time... might remind you to leave!", 7.2),
         ("So, why did this casino in Atlantic City, build a thirty-foot clock tower...", 11.0), ("right above fourteen slot machines?!", 15.4), ("Well... underneath all that decoration,", 18.0), ("was a brick pillar. They wanted to disguise.", 20.9)]
LINES[7] = ("was a brick pillar they wanted to disguise!", 20.9)
if not os.path.exists(RAW) or "--new" in sys.argv:
    body = {"contents": [{"parts": [{"text": " ".join(l for l, _ in LINES)}]}], "generationConfig": {"responseModalities": ["AUDIO"], "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": "Zubenelgenubi"}}}}}
    r = subprocess.run(["curl", "-s", "-m", "90", "-X", "POST", "-H", "Content-Type: application/json", "-d", json.dumps(body), "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash-tts:generateContent"], capture_output=True, text=True)
    p = json.loads(r.stdout)
    try:
        d = base64.b64decode(p["candidates"][0]["content"]["parts"][0]["inlineData"]["data"])
    except KeyError:
        sys.exit(r.stdout[:400])
    if d[:4] == b"RIFF":
        open(RAW, "wb").write(d)
    else:
        with wave.open(RAW, "w") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes(d)
with wave.open(RAW) as w:
    sr = w.getframerate()
    a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
from faster_whisper import WhisperModel
m = WhisperModel("base.en", compute_type="int8")
n = int(len(a) * 16000 / sr)
seg, _ = m.transcribe(np.interp(np.arange(n) / 16000, np.arange(len(a)) / sr, a).astype(np.float32), word_timestamps=True)
W = [(x.word.strip(), x.start, x.end) for s in seg for x in s.words]
print(round(len(a) / sr, 2), "s", [(w, round(s, 2), round(e, 2)) for w, s, e in W])
json.dump(W, open("/tmp/words.json", "w"))
# cut in the silences and put each part where the picture needs it
PARTS = [(0.0, 3.25, 0.30), (3.25, 10.75, 3.35), (10.75, 18.25, 10.72), (18.25, len(a) / sr, 18.05)]
out = np.zeros(int(25 * sr), np.float32)
words = []
for s, e, at in PARTS:
    c = a[int(s * sr):int(e * sr)].copy()
    k = int(0.01 * sr)
    c[:k] *= np.linspace(0, 1, k); c[-k:] *= np.linspace(1, 0, k)
    i = int(at * sr)
    out[i:i + len(c)] += c[: len(out) - i]
    words += [dict(word=w, start=round(float(x - s + at), 2), end=round(float(y - s + at), 2)) for w, x, y in W if s <= x < e]
out *= 0.89 / np.abs(out).max()
with wave.open(os.path.join(HERE, "voice.wav"), "w") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((out * 32767).astype("<i2").tobytes())
json.dump(words, open(os.path.join(HERE, "words.json"), "w"), indent=0)
print("last word ends", words[-1]["end"])
