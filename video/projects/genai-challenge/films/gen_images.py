"""Generate the AI pictures with Pollinations (free, no login). Usage: python gen_images.py <out_dir> [film_id ...]"""
import json, sys, os, time, urllib.parse, subprocess
D = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "films.json"))); OUT = sys.argv[1]; ONLY = sys.argv[2:] or list(D["films"])
for fid in ONLY:
    os.makedirs(f"{OUT}/{fid}", exist_ok=True)
    for i, shot in enumerate(D["films"][fid]["shots"], 1):
        fn = f"{OUT}/{fid}/shot{i}.jpg"
        if os.path.exists(fn) and os.path.getsize(fn) > 20000: continue
        p = urllib.parse.quote(shot + ", " + D["style"])
        for attempt in range(5):
            r = subprocess.run(["curl", "-s", "-m", "150", "-o", fn, "-w", "%{http_code} %{content_type}", f"https://image.pollinations.ai/prompt/{p}?width=576&height=1024&model=flux&seed={i * 7 + 3}&nologo=true"], capture_output=True, text=True).stdout
            ok = r.startswith("200") and "image" in r and os.path.getsize(fn) > 20000
            print(fid, i, attempt, r, flush=True)
            if ok: break
            time.sleep(8)
        time.sleep(2)
print("DONE", flush=True)
