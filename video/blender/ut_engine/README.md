# UT Engine
Reusable 3D environment engine for Unlikely True. Blender Python, **Blender 4.3.2**, no add-ons. Design: `ARCHITECTURE.md`. Sharing work with ChatGPT: `COLLABORATION.md`.

Needs, from this repository: `video/public/ph_models`, `ph_tex`, `ph_sky` (CC0, Poly Haven) and `sfx_pack` (CC0, Freesound). Elsewhere? Set `UT_MODELS`, `UT_TEXTURES`, `UT_SKIES`, `UT_SFX`.

Run in this folder:
```
blender -b --factory-startup -P run.py -- episodes/antique_shop_five_seconds/episode.json --quality draft --every 15
```
| Option | Does |
|---|---|
| `--quality` | `layout`, `draft`, `review`, `preview` (576x1024), `hd` (720x1280), `final` (1080x1920) |
| `--frames 1,40` `--range 1-50` `--every 10` | only these pictures; nothing = all. Finished pictures are kept, so a stopped render continues |
| `--save` | also writes a .blend with everything keyed, to open and edit by hand |
| `--gpu` | uses the graphics card (not tested yet) |
| `--no-render`, `--no-qa`, `--force`, `--out DIR` | as they say |

Out come `frames_<quality>/0001.png ...`, `events.json`, `qa_report.json`. Then sound and video (python3 with numpy, ffmpeg):
```
python3 tools/mix_audio.py episodes/antique_shop_five_seconds/episode.json OUT OUT/frames_final OUT/video.mp4
```
New place: copy `sets/antique_shop.py`. New shot: copy the episode folder and change the numbers.

## environment.py
The antique shop and everything it needs in **one file**: open it in Blender's Scripting tab and press Run Script. It downloads its models once (about 90 MB) if they are not next to it. Made by `python3 tools/make_single_file.py > environment.py`; after a change in `ut/` or `sets/`, make it again.

## casino_clock_tower.py and episodes/casino_clock_tower
Two connected casino rooms and a clock tower in one file, 25 s. Made by `python3 tools/make_single_file.py casino_clock_tower > casino_clock_tower.py`. Its printed graphics come from `tools/casino_art.py` (pictures in `video/public/ut_art/casino`). `run.py` also writes `tracking.json`: camera, lens, focus and the pixel position of every place for a person (feet and a 1.7 m head), frame by frame.

New in the engine: `camera.shots` (cuts, clean of motion blur), `camera.switch` (show or hide collections exactly on a frame, for a match cut), `ut/build.py` (modelling kit and `cutaway()`, which slices a corner out of a closed model), and rules a set brings along (`ctx.checks`).
