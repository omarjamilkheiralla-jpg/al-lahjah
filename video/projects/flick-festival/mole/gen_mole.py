"""Make the 15 start frames with Pollinations (free, no login). Usage: python gen_mole.py <out_dir>"""
import json, os, sys, time, urllib.parse, subprocess
D = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "mole.json"))); OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
for i, s in enumerate(D["shots"], 1):
    fn = f"{OUT}/shot{i}.jpg"
    if os.path.exists(fn) and os.path.getsize(fn) > 20000: continue
    prompt = s["p"].replace("FATHER", D["father"]).replace("SON", D["son"]) + ", " + D["style"]
    for a in range(6):
        r = subprocess.run(["curl", "-s", "-m", "150", "-o", fn, "-w", "%{http_code} %{content_type}", f"https://image.pollinations.ai/prompt/{urllib.parse.quote(prompt)}?width=1280&height=768&model=flux&seed={11 + i * 5}&nologo=true"], capture_output=True, text=True).stdout
        ok = r.startswith("200") and "image" in r and os.path.getsize(fn) > 20000; print(i, a, r, flush=True)
        if ok: break
        time.sleep(8)
    time.sleep(2)
print("DONE", flush=True)
