"""More Poly Haven CC0 assets. Usage: python3 tools/fetch_ph_more.py models|skies|textures [maxPerModelMB]
models: every remaining model whose name matches KEYWORDS (doors, walls, frames, crates, ships, magnifier ...) -> public/ph_models/<id>/
skies : 1k HDRI skies -> public/ph_sky/<id>_1k.hdr   (use as background / lighting)
textures: 1k diffuse+normal+rough for walls, floors, doors, plaster, brick, metal, wood -> public/ph_tex/<id>/"""
import json, sys, pathlib, urllib.request, concurrent.futures as cf
ROOT = pathlib.Path(__file__).resolve().parent.parent / "public"
H = {"User-Agent": "video-tool/1.0"}
J = lambda u: json.load(urllib.request.urlopen(urllib.request.Request(u, headers=H), timeout=40))
def dl(u, p):
    p.parent.mkdir(parents=True, exist_ok=True)
    if p.exists() and p.stat().st_size > 500: return
    p.write_bytes(urllib.request.urlopen(urllib.request.Request(u, headers=H), timeout=90).read())
KEY = ["magnif","crate","box","ship","boat","door","gate","wall","paint","frame","picture","window","shutter","lamp","lantern","sconce","clock","globe","map","barrel","chest","wheel","anchor","telescope","book","bottle","jar","telephone","radio","typewriter","vase","statue","bust","mirror","shelf","shelves","cabinet","bench","stool","chair","table","sofa","bed","stove","trunk","suitcase","bucket","sack","rope","candle","fire","pipe","fence","bridge","lighthouse","tower","house","shed","barn","cart","wagon","bike","bicycle","car","truck","tractor","train","plane","helmet","sign","flag","tent","ladder","stairs","brick","pillar","column","arch"]
def models(cap):
    m = J("https://api.polyhaven.com/assets?t=models"); out = ROOT / "ph_models"; idx = json.loads((out/"index.json").read_text()) if (out/"index.json").exists() else {}
    n = 0
    for k, v in sorted(m.items(), key=lambda kv: -kv[1].get("download_count", 0)):
        if k in idx or (out / k).exists() or not any(w in (k + v["name"]).lower() for w in KEY): continue
        try: fl = J("https://api.polyhaven.com/files/" + k)["gltf"]["1k"]["gltf"]
        except Exception: continue
        size = (fl["size"] + sum(i["size"] for i in fl["include"].values())) / 1e6
        if size > cap: print("skip big", k, round(size, 1)); continue
        d = out / k
        try:
            dl(fl["url"], d / (k + "_1k.gltf"))
            for rel, i in fl["include"].items(): dl(i["url"], d / rel)
        except Exception as e: print("fail", k, e); continue
        idx[k] = {"name": v["name"], "cat": (v["categories"] or ["props"])[0], "by": list(v["authors"]), "src": "https://polyhaven.com/a/" + k}; n += 1; print("model", k, round(size, 1), flush=True)
    (out / "index.json").write_text(json.dumps(idx, indent=1)); print("new models", n)
def skies():
    h = J("https://api.polyhaven.com/assets?t=hdris")
    for k, v in sorted(h.items(), key=lambda kv: -kv[1].get("download_count", 0))[:40]:
        try: u = J("https://api.polyhaven.com/files/" + k)["hdri"]["1k"]["hdr"]["url"]; dl(u, ROOT / "ph_sky" / (k + "_1k.hdr")); print("sky", k, v["categories"][:3], flush=True)
        except Exception as e: print("fail", k, e)
def textures():
    t = J("https://api.polyhaven.com/assets?t=textures"); want = ("wall","plaster","brick","door","metal","floor","wood","plank","tile","concrete","marble","stone","roof","fabric","leather","carpet","wallpaper","paint")
    ks = [k for k in sorted(t, key=lambda k: -t[k].get("download_count", 0)) if any(w in k for w in want)][:70]
    def one(k):
        try:
            f = J("https://api.polyhaven.com/files/" + k)
            for m, s in (("Diffuse","diff"),("nor_gl","nor"),("Rough","rough")): dl(f[m]["1k"]["jpg"]["url"], ROOT / "ph_tex" / k / f"{k}_{s}_1k.jpg")
            return k
        except Exception as e: return "fail " + k
    with cf.ThreadPoolExecutor(6) as ex:
        for r in ex.map(one, ks): print("tex", r, flush=True)
{"models": lambda: models(float(sys.argv[2]) if len(sys.argv) > 2 else 8), "skies": skies, "textures": textures}[sys.argv[1]]()
