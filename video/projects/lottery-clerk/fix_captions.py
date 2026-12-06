"""Re-labels the whisper words with the real script words (whisper writes '$29 .99', 'sent apart'...), keeping the timing by character position."""
import json, os
H = os.path.dirname(os.path.abspath(__file__)); L = json.load(open(os.path.join(H, "script_lines.json"))); p = os.path.join(H, "..", "..", "src", "lottery", "timing.json")
D = json.load(open(p))
for s, line in zip(D["sentences"], L):
    ws = s["words"]; toks = line.split(); t0, t1 = ws[0]["t0"], ws[-1]["t1"]
    lens = [len(t) + 1 for t in toks]; tot = sum(lens); acc = 0; out = []
    for t, n in zip(toks, lens):
        a = t0 + (t1 - t0) * acc / tot; acc += n; b = t0 + (t1 - t0) * acc / tot; out.append({"w": t, "t0": round(a, 3), "t1": round(b, 3)})
    s["words"] = out; s["text"] = line
json.dump(D, open(p, "w"), indent=1); print("ok", D["total"])
