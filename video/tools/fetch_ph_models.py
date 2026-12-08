"""Download CC0 Poly Haven props (gltf 1k) into public/ph_models/<id>/. Usage: python3 tools/fetch_ph_models.py [maxMB]"""
import json, sys, pathlib, subprocess, urllib.request
OUT = pathlib.Path(__file__).resolve().parent.parent / "public" / "ph_models"
WANT = {"office":6,"shelves":6,"books":3,"potted plants":6,"vases":6,"dishes":6,"food":8,"lighting":8,"containers":10,"table":6,"seating":6,"wall decoration":6,"instrument":4,"flowers":6,"decorative":10,"electronics":6,"appliances":5,"tools":6,"structures":6,"rocks":6,"plants":8,"ships":3,"bed":2}
CAP = float(sys.argv[1]) if len(sys.argv)>1 else 70
if len(sys.argv)>2: WANT=json.loads(sys.argv[2])  # e.g. '{"buildings":10}'
ALLOW_COLL = len(sys.argv)>3
def R(u): return urllib.request.Request(u, headers={"User-Agent":"video-tool/1.0"})
def J(u): return json.load(urllib.request.urlopen(R(u), timeout=40))
def dl(u,p): p.write_bytes(urllib.request.urlopen(R(u), timeout=60).read())
def main():
    OUT.mkdir(parents=True, exist_ok=True)
    allm = J("https://api.polyhaven.com/assets?t=models")
    total = sum(f.stat().st_size for f in OUT.rglob("*") if f.is_file())/1e6
    taken=set(p.name for p in OUT.iterdir() if p.is_dir()); meta={}
    for cat,n in WANT.items():
        got=0
        for k,v in sorted(allm.items(), key=lambda kv:-kv[1].get("download_count",0)):
            if got>=n: break
            if cat not in v["categories"] or (not ALLOW_COLL and any(c.startswith("collection") for c in v["categories"]) and cat not in ("rocks","plants")): continue
            if k in taken: got+=1; continue
            try: fl=J("https://api.polyhaven.com/files/"+k)["gltf"]["1k"]["gltf"]
            except Exception: continue
            size=(fl["size"]+sum(i["size"] for i in fl["include"].values()))/1e6
            if size>6 or total+size>CAP: continue
            d=OUT/k; d.mkdir(exist_ok=True)
            dl(fl["url"], d/(k+"_1k.gltf"))
            for rel,i in fl["include"].items():
                p=d/rel; p.parent.mkdir(parents=True,exist_ok=True); dl(i["url"],p)
            total+=size; taken.add(k); got+=1; meta[k]={"name":v["name"],"cat":cat,"by":list(v["authors"]),"src":"https://polyhaven.com/a/"+k}
            print(cat,k,round(size,1),"MB",flush=True)
    old=OUT/"index.json"; m=json.loads(old.read_text()) if old.exists() else {}; m.update(meta); old.write_text(json.dumps(m,indent=1))
    (OUT/"README.md").write_text("# Poly Haven props (CC0, gltf 1k). Made by tools/fetch_ph_models.py. Load with useGLTF('ph_models/<id>/<id>_1k.gltf'). Credits in index.json (no credit required).\n")
    print("total MB",round(total,1))
main()
