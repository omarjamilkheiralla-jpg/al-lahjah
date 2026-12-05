import json, os, urllib.request, concurrent.futures as cf
import pathlib; H=str(pathlib.Path(__file__).parent/"library")
os.makedirs(H+"/hdri",exist_ok=True); os.makedirs(H+"/textures",exist_ok=True); os.makedirs(H+"/models",exist_ok=True)
def get(u,to,timeout=90):
    try:
        if os.path.exists(to) and os.path.getsize(to)>1000: return True
        req=urllib.request.Request(u,headers={"User-Agent":"Mozilla/5.0"}); d=urllib.request.urlopen(req,timeout=timeout).read(); open(to,"wb").write(d); return True
    except Exception as e: return False
def j(u):
    return json.load(urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"Mozilla/5.0"}),timeout=30))
log=[]
def hdri(n):
    try: f=j("https://api.polyhaven.com/files/"+n); u=f["hdri"]["2k"]["hdr"]["url"]
    except Exception: return (n,"hdri",False)
    return (n,"hdri",get(u,f"{H}/hdri/{n}_2k.hdr"))
def tex(n):
    try: f=j("https://api.polyhaven.com/files/"+n); r=f; ok=True
    except Exception: return (n,"tex",False)
    for m,k in (("Diffuse","diff"),("nor_gl","nor"),("Rough","rough"),("Displacement","disp")):
        try: u=r[m]["1k"]["jpg"]["url"]; ok&=get(u,f"{H}/textures/{n}_{k}_1k.jpg")
        except Exception: pass
    return (n,"tex",ok)
HD=["kloofendal_48d_partly_cloudy_puresky","spruit_sunrise","kiara_1_dawn","belfast_sunset_puresky","autumn_field_puresky","overcast_soil_puresky","citrus_orchard_road_puresky","industrial_sunset_puresky","meadow_2","autumn_park","rooitou_park","venice_sunset","golden_gate_hills","wide_street_01","je_gray_park","lilienstein","moonless_golf","canary_wharf","rural_asphalt_road","sunflowers"]
tj=json.load(urllib.request.urlopen(urllib.request.Request("https://api.polyhaven.com/assets?t=textures",headers={"User-Agent":"Mozilla/5.0"}),timeout=30))
want=("rock","ground","grass","gravel","wood","plank","concrete","asphalt","brick","roof","tile","bark","leaf","snow","mud","sand","fabric","metal","rust","cobble","moss","plaster","wall","road","dirt","forest")
TX=[k for k in tj if any(w in k for w in want)][:70]
with cf.ThreadPoolExecutor(8) as ex:
    futs=[ex.submit(hdri,n) for n in HD]+[ex.submit(tex,n) for n in TX]
    for f in cf.as_completed(futs):
        r=f.result(); log.append(r); print(*r,flush=True)
print("DONE",sum(1 for r in log if r[2]),"/",len(log),flush=True)
