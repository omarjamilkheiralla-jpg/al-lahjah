"""Assemble each film (AI pictures + AI voice) into a 9:16 MP4 with camera moves, captions and wind. Usage: python -I build_films.py <work_dir> <out_dir> [film_id ...]"""
import json, os, sys, subprocess, textwrap, shutil
HERE = os.path.dirname(os.path.abspath(__file__)); D = json.load(open(HERE + "/films.json")); W = sys.argv[1]; OUT = sys.argv[2]; ONLY = sys.argv[3:] or list(D["films"])
FONT = os.path.abspath(HERE + "/../../../public/fonts/LilitaOne-Regular.ttf"); WIND = os.path.abspath(HERE + "/../../../public/japan/real_sfx/wind_forest_459981.mp3")
os.makedirs(OUT, exist_ok=True); FPS = 30; XF = 0.6
def run(a): r = subprocess.run(a, capture_output=True, text=True); (r.returncode and print(r.stderr[-1500:])); return r.returncode
for fid in ONLY:
    f = D["films"][fid]; T = json.load(open(f"{W}/{fid}/timing.json")); total = T["total"]; n = len(f["shots"]); per = (total + XF * (n - 1)) / n
    tmp = f"{W}/{fid}/clips"; os.makedirs(tmp, exist_ok=True); clips = []
    for i in range(1, n + 1):
        src = f"{W}/{fid}/shot{i}.jpg"; frames = int(per * FPS) + 2
        moves = [f"z='min(1.0+0.0007*on,1.3)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'", f"z='1.3-0.0007*on':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'",
                 f"z='1.22':x='(iw-iw/zoom)*on/{frames}':y='ih/2-(ih/zoom/2)'", f"z='1.22':x='(iw-iw/zoom)*(1-on/{frames})':y='ih/2-(ih/zoom/2)'",
                 f"z='min(1.0+0.0006*on,1.25)':x='iw/2-(iw/zoom/2)':y='(ih-ih/zoom)*(1-on/{frames})'"]
        out = f"{tmp}/c{i}.mp4"
        run(["ffmpeg", "-y", "-loglevel", "error", "-i", src, "-vf", f"crop=540:960:18:0,scale=1080:1920:flags=lanczos,zoompan={moves[(i - 1) % 5]}:d={frames}:s=540x960:fps={FPS},format=yuv420p", "-frames:v", str(frames), "-c:v", "libx264", "-crf", "17", "-preset", "fast", out]); clips.append(out)
    # chain xfade
    inp = []; [inp.extend(["-i", c]) for c in clips]; fc = ""; last = "[0:v]"; off = 0
    for i in range(1, n):
        off += per - XF; fc += f"{last}[{i}:v]xfade=transition=fade:duration={XF}:offset={off:.3f}[v{i}];"; last = f"[v{i}]"
    # captions
    dt = []
    for L in T["lines"]:
        txt = textwrap.fill(L["text"], 24).replace("\\", "\\\\").replace("'", "’").replace(":", "\\:").replace("%", "\\%")
        dt.append(f"drawtext=fontfile='{FONT}':text='{txt}':fontsize=38:fontcolor=white:borderw=3:bordercolor=black@0.85:line_spacing=4:x=(w-text_w)/2:y=h-text_h-120:enable='between(t,{L['start'] - 0.05:.2f},{L['end'] + 0.25:.2f})'")
    fc += f"{last}{','.join(dt)},fade=t=in:st=0:d=0.6,fade=t=out:st={total - 0.8:.2f}:d=0.8[vout]"
    af = f"[{n}:a]volume=1.0[va];[{n + 1}:a]atrim=0:{total:.2f},afade=t=in:d=1.5,afade=t=out:st={total - 1.5:.2f}:d=1.5,volume=0.18[wa];[va][wa]amix=inputs=2:duration=first:normalize=0[aout]"
    outp = f"{OUT}/{fid}.mp4"
    rc = run(["ffmpeg", "-y", "-loglevel", "error", *inp, "-i", f"{W}/{fid}/voice.wav", "-stream_loop", "-1", "-i", WIND, "-filter_complex", fc + ";" + af, "-map", "[vout]", "-map", "[aout]", "-t", f"{total:.2f}", "-c:v", "libx264", "-crf", "20", "-preset", "medium", "-c:a", "aac", "-b:a", "160k", "-pix_fmt", "yuv420p", outp])
    print(fid, "rc", rc, round(os.path.getsize(outp) / 1e6, 1) if os.path.exists(outp) else "-", "MB", flush=True)
