# times per frame at four qualities on this machine; run by run.py --probe
import time
from ut import config
sc = bpy.context.scene
os.makedirs(os.path.join(out, "bench"), exist_ok=True)
n = 0
which = [int(x) for x in os.environ.get("UT_BENCH_FRAMES", "300,452,600").split(",")]
for q in os.environ.get("UT_BENCH", "motion,preview,hd,final").split(","):
    render.setup(ctx, q, "GPU" if a.gpu else "CPU")
    t = []
    for f in which[:1] + which:                          # the first one only warms up
        sc.frame_set(f)
        n += 1
        sc.render.filepath = os.path.join(out, "bench", f"{n:04d}.png")
        t1 = time.time()
        bpy.ops.render.render(write_still=True)
        t.append(round(time.time() - t1, 1))
    print("[UT] BENCH", q, sc.render.resolution_x, "x", sc.render.resolution_y, config.QUALITY[q]["samples"], "samples: warm-up", t[0], "then", t[1:], "s", flush=True)
print("[UT] EEVEE or Cycles ran on:", render.card() if os.environ.get("UT_ENGINE") == "eevee" else "see GPU line", flush=True)
