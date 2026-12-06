#!/usr/bin/env python3
"""Study reference videos: frame sheets, cut count, loudness.

Usage: python3 video/tools/study_refs.py [folder]   (default video/reference)
Output goes to <folder>/study/<name>_sheet.jpg and <folder>/study/report.txt
"""
import subprocess, sys, re
from pathlib import Path

folder = Path(sys.argv[1] if len(sys.argv) > 1 else "video/reference")
out = folder / "study"
out.mkdir(parents=True, exist_ok=True)
report = []


def run(cmd):
    return subprocess.run(cmd, capture_output=True, text=True)


for mp4 in sorted(folder.glob("*.mp4")):
    name = mp4.stem[:40].replace(" ", "_")
    dur = float(run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                     "-of", "csv=p=0", str(mp4)]).stdout.strip() or 0)
    # frame sheet: one frame per second, 10 columns
    rows = max(1, int(dur) // 10 + 1)
    run(["ffmpeg", "-v", "error", "-y", "-i", str(mp4), "-vf",
         f"fps=1,scale=144:-1,tile=10x{rows}", "-frames:v", "1",
         str(out / f"{name}_sheet.jpg")])
    # scene cuts
    r = run(["ffmpeg", "-i", str(mp4), "-vf", "select='gt(scene,0.25)',showinfo",
             "-f", "null", "-"])
    cuts = [float(m) for m in re.findall(r"pts_time:([\d.]+)", r.stderr)]
    gaps = [b - a for a, b in zip(cuts, cuts[1:])]
    avg = sum(gaps) / len(gaps) if gaps else 0
    # loudness
    r = run(["ffmpeg", "-i", str(mp4), "-af", "ebur128", "-f", "null", "-"])
    lufs = re.findall(r"I:\s+(-?[\d.]+) LUFS", r.stderr)
    report.append(f"{mp4.name}: {dur:.1f}s, {len(cuts)} cuts, "
                  f"avg {avg:.1f}s per shot, loudness {lufs[-1] if lufs else '?'} LUFS")

(out / "report.txt").write_text("\n".join(report) + "\n")
print("\n".join(report))
