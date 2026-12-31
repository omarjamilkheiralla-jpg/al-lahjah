# UT Engine: technical architecture
A reusable animation engine for Unlikely True. Pure Blender Python, target **Blender 4.3.2**, no add-ons. One JSON file describes an episode; the engine builds the world, the actors, the motion, the physics, the camera, checks its own work, and renders.

**Status 2026-12-31.** The user asked for the **environment only**. World, props, materials, light, physics, camera, checks, render and sound are finished and tested in Blender 4.3.2. The actor modules (rig, face, gait, performance, lip sync) were started before that: they load and make first pictures, but they are not finished, not checked and not used by the demo. An episode without a `cast` never loads them.

```
episode.json ──► run.py ──► 1 WORLD      sets/*.py + ut/world.py, assets.py, materials.py
                            2 CAST       (optional, unfinished) character.py, charmesh, rig, face
                            3 PERFORM    (optional, unfinished) gait.py, performance.py, lipsync.py
                            4 PHYSICS    ut/physics.py  (Bullet: rolling, hits, falls, baked to keys)
                            5 CAMERA     ut/camera.py   (dolly path, tracking, focus)
                            6 CHECK      ut/qa.py ──► qa_report.json   (a FAIL stops the final render)
                            7 RENDER     ut/render.py ──► numbered PNG frames, can continue after a stop
                                 └─────► events.json (footsteps, impacts, words) ──► tools/mix_audio.py ──► MP4
```

## Which old fault is removed by which design decision
| Fault before | Cause | Decision here |
|---|---|---|
| Floating characters | body moved, feet followed | **Feet first.** The gait planner puts footprints on the floor; the pelvis is solved from the feet (`gait.py`) |
| Foot sliding | walk cycle speed did not match travel | No cycle. In stance the foot control is a constant world matrix, rolling only round heel or ball |
| Unnatural walk | symmetric loops | heel strike, roll, toe-off, pelvis drop and turn, chest against pelvis, arms driven by the opposite foot |
| Same face all the time | texture swaps | 2D features are meshes on the head with 25 shape keys, mixed by mood tracks, blinks, eye darts and visemes |
| Flat background | pictures | one modelled room, Poly Haven PBR assets, one continuous render |
| Wrong perspective | 2D layers scaled by hand | everything has real metres; actors stand in the same space as the furniture |
| Clipping, overlap | nobody measured | BVH mesh tests on evaluated geometry, every frame |
| Poor physics | animated by eye | Bullet simulation with 60 steps per frame, true centre of mass, baked to keys |
| Artificial camera | shake, zoom | physical camera on a dolly path, damped aim, no shake, no fov change; focus distance measured to the subject |

## 2D characters in 3D space: how (planned, unfinished)
The body is a real, thin 3D volume (shadows, contact, any camera angle). The *drawing* is 2D: ink outline (inverted hull), stepped toon light, flat drawn eyes, brows and mouth that lie on the curved head as separate layers. So it reads as a drawing, but it stands on the floor.

## Rig (planned, unfinished)
`root > pelvis > spine > chest > neck > head > hair.1 > hair.2`, two arms (shoulder, upper, fore, hand, 4 fingers x 2, thumb x 2), two legs (thigh, shin, foot, toe). Native Blender IK constraints with pole targets on arms and legs. Control bones: `ctl_foot.L/R`, `ctl_knee.L/R`, `ctl_hand.L/R`, `ctl_elbow.L/R`. The engine keys only controls and the spine, so an animator can open the .blend and correct a pose by hand.

## Modules and their contracts
| File | Gives | Must never |
|---|---|---|
| `ut/config.py` | units, paths, quality presets, palette | contain episode data |
| `ut/mathx.py` | easing, springs, ellipsoid mapping | import bpy |
| `ut/materials.py` | PBR loader, toon, ink, glass, emitters | place objects |
| `ut/assets.py` | `prop()` loads glTF once, rests it on what is below, registers it for QA | move after registering |
| `ut/world.py` | rooms, windows, trim, lights | know the story |
| `ut/charmesh.py`, `rig.py`, `face.py`, `character.py` | one actor from a `look` dictionary | animate |
| `ut/gait.py` | footprints, foot, toe and pelvis paths | read the camera |
| `ut/performance.py` | reads the actor's score (walk, reach, look, mood, say) and keys the rig | touch meshes |
| `ut/lipsync.py` | words with times + audio loudness to viseme weights | need the network |
| `ut/physics.py` | colliders, simulation, bake, impact events | change animated actors |
| `ut/camera.py` | dolly, aim, focus | shake |
| `ut/qa.py` | report with PASS or FAIL per rule | fix silently |
| `ut/render.py` | engine settings, frames, resume | change the scene |
| `sets/<name>.py` | `build(ctx)` one location | contain actors |

New episode = new JSON. New place = one file in `sets/`. New person = one `look` in the JSON. New ability = one function registered in `performance.py`.

## Automatic checks (`ut/qa.py`), measured on the real scene
1. nothing floats: rays from the lowest points of every standing prop, limit 6 mm
2. nothing cuts into anything: mesh against mesh, limit 4 mm
3. simulated things stay outside solids, every frame, limit 8 mm; no sudden jumps; something really fell
4. camera: distance to things, subject inside the picture, nothing in front of the subject, smooth speed, real travel
5. rich scene: at least 40 props

Not checked yet: anything about actors (foot slip, joints, actor against world). That comes with the actors.

## Working with ChatGPT
See `COLLABORATION.md`: who owns which files, and the JSON format both sides read.
