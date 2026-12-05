import json, os, urllib.request, concurrent.futures as cf
import pathlib; H=str(pathlib.Path(__file__).parent/"library"/"models")
def j(u): return json.load(urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"Mozilla/5.0"}),timeout=30))
def get(u,to):
    os.makedirs(os.path.dirname(to),exist_ok=True)
    if os.path.exists(to) and os.path.getsize(to)>500: return True
    try: open(to,"wb").write(urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"Mozilla/5.0"}),timeout=120).read()); return True
    except Exception: return False
def model(n):
    try: f=j("https://api.polyhaven.com/files/"+n); g=f["gltf"]["1k"]["gltf"]
    except Exception as e: return (n,False,"nogltf")
    ok=get(g["url"],f"{H}/{n}/{n}.gltf")
    for rel,info in g.get("include",{}).items(): ok&=get(info["url"],f"{H}/{n}/{rel}")
    return (n,ok,"")
L=["fir_sapling","fir_sapling_medium","dead_tree_trunk","dead_tree_trunk_02","boulder_01","coast_rocks_01","coast_rocks_02","grass_medium_01","grass_medium_02","grass_bermuda_01","Lantern_01","Barrel_01","Barrel_02","WoodenChair_01","WoodenTable_01","WoodenTable_02","folding_wooden_stool","modular_street_seating","modular_electricity_poles","modular_chainlink_fence","large_iron_gate","fire_hydrant","metal_trash_can","alarm_clock_01","ceramic_vase_01","brass_diya_lantern","chinese_tea_table","chinese_cabinet","hanging_industrial_lamp","mantel_clock_01","cardboard_box_01","SchoolChair_01","hand_truck","modular_wooden_pier","korean_public_payphone_01","bleach_bottle","carved_wooden_plate","flower_gazania","flower_empodium"]
with cf.ThreadPoolExecutor(6) as ex:
    for r in ex.map(model,L): print(*r,flush=True)
print("DONE")
