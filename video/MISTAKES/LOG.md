# Mistake log (newest at the bottom of each section). Rule = what to do instead.

## Camera and cuts
- 2026-12-12 Camera "zooms, wiggles, then teleports to another scene" (shake + roll + fov wobble, 3 cuts per sentence). RULE: no shake/roll/fov wobble; one camera move per beat, "move, land, hold"; as few cuts as possible.
- 2026-12-12 Slid the camera sideways so the cat left the frame, then slid the next place in. User: "you are removing everything". RULE: never hide a change of place with a slide.
- 2026-12-12 Drew the old place and the new place at the same time and flew the camera between them: twin cats at one spot, people popping in, merged characters. RULE: ONE render per shot, never two shots' content at once.
- 2026-12-12 Flew the camera up into empty sky between places ("twitchy, going up to the sky for a second then down"). RULE: never fly through sky/void between sets.
- WHAT WORKS: a change of place is one push into the cat until fur fills the lens, then the next place starts with a cat filling the lens and pulls out (`fillOf`/`cam2` in `src/stubbs/StubbsVideo.tsx`). Chained shots with the same cat (walk, drink) glide with no cut.

## Characters and objects
- People/cats popping in or out, or standing in a different place a second later (rule 1 of CLAUDE.md, broken again in Stubbs). RULE: nobody appears or vanishes in view; if a shot needs a different layout, the change happens while the lens is covered or the subject is off camera.
- Two cats merged/overlapping in one scene. RULE: never the same two cats in one frame; each place has its own cat clone; one render per shot.
- Cat legs through the ground, cat head through cardboard, held kitten floating, ballots/sign passing through a box, cat not reaching the glass when drinking. RULE: test the exact contact (feet on floor, nose at glass, props resting on surfaces) in a still before rendering.
- House roofs upside down (user: "you always do this"). RULE: check every roof from outside in a still; ridge up, eaves down.
- Doors that blend into the wall, flat yellow window light. RULE: contrasting door colour and frame; windows with glass texture, curtains, glare.
- Fryer not recognisable. RULE: props must be unmistakable at a glance (stainless vat, oil, basket, knobs, tag).

## Render and autopilot
- 2026-12-12 Pushed new RERENDER stamps while a render was running: autopilot marked the newest stamp "done" for a video made from older code. RULE: never push a new stamp while a render runs; wait for the file, check it, then push the next stamp.
- 2026-12-12 Old `final.mp4` was open in a video player, could not be deleted, autopilot skipped the render and re-uploaded the OLD file. RULE: ask the user to close the player; autopilot now logs "CANNOT DELETE..." and retries. After any render, CHECK the file is new (size/time differs, frames show the new code) before saying "finished".
- 2026-12-12 Told the user "it is rendering" without checking which version was in the file. RULE: answer in one line first; verify with real frames from the downloaded file.
- Cloud stills silently failing: empty SFX category (`crowd_gasp_applause`) crashes. RULE: use only categories with files; `--timeout=900000`.

## Voice and sound
- Narration sped up (1.15x) so emotion was lost. RULE: natural speed (<= 1.03x), keep expression tags (`<laugh>`, `<sigh>`, `<chuckle>`); say honestly the tags were not heard.
- Voice quiet (-17.8 LUFS earlier). RULE: measure loudness, aim near -14 LUFS.

## Talking to the user
- Long answers when asked "is it finished?". RULE: first line = yes/no + the fact. Never make the user wait minutes for a status.
- Said things work without testing. RULE: say what was NOT verified (motion, audio) every time.
- Asked the user to run commands after changes. RULE: autopilot does it; never ask.

## Checklist before pushing a RERENDER stamp
1. Contact sheet: one frame per shot AND 8 frames around every change of place.
2. Look for: second cat in frame, someone new in frame, floating/sunk objects, flipped roofs, text covered, subject off centre.
3. Run `tools/qa.py video` and `audio` on the finished file; run `tools/motion_check.py`.
4. Run `tools/gemini_watch.py` (picture + sound review), write every finding into this log, fix, re-render, repeat until the review has no real problems.
5. Never push a stamp while a render is running.

## Models and world (added 2026-12-16, elephant video)
- Trees looked dark red/brown ("dead") because `Tree` in `src/tama/world.tsx` paints a whole baked part with ONE material (the first kind = bark). RULE: use `Tree` from `src/elephant/world.tsx` (material array, bark + leaves) for real green trees; keep tints muted (neon otherwise).
- Elephant stood half-buried: the model origin is not at the feet. RULE: after loading any new model, render it next to a ground plane in a side view before using it (`LIFT` in `src/elephant/realelephant.tsx`).
- A test composition without `delayRender` renders blank: a test artefact, not a code error. RULE: add `useDelayRender` to every test composition that loads assets.
- People stood between the camera and the subject (face filling the frame). RULE: put bystanders behind the visitor rail or beside the subject, outside the camera cone (rule 30).
- The autopilot used `gh release view --json`, which failed silently, so an existing release never got its final.mp4 (Stubbs). RULE: use `gh api repos/.../releases/tags/<tag>` and check the asset list.

## Gemini review of the elephant video, pass 1 (2026-12-16) - what was valid and what I changed
- Hook: first 3.5 s was an extreme close-up of the head, trunk-in-mouth unreadable. FIX: hook opens on a medium profile shot (head, trunk, front legs), then pushes to the head. RULE: show the key act whole and in profile first.
- Bubbles cut off at the screen edge ("ELLO") and stacked. FIX: smaller, closer to the head, two short rows. RULE: check bubble positions for every camera pose (frame edges).
- Sky blown out / washed horizon. FIX: bluer horizon, weaker sun glow.
- Elephant looked frozen. FIX: sway/breathing on the root (Idle animation is subtle).
- Ending did not loop. FIX: last pose of the end shot = first pose of the hook.
- Sound: synthetic elephant words judged harsh; ambient too quiet. FIX: words softer (0.42), birds louder. NOT fixed: real Koshik recordings (rights unknown).
- Not acted on (Gemini hallucinated or taste): "T-pose frozen" legs (it is the Idle clip), "2D characters inside 3D" (this is our house style), bubble font "Arial" (it is Lilita One).

## Gemini review of the elephant video, pass 2 (2026-12-17) - valid findings and fixes
- REAL BUG: in the Sound Lab the camera left the room (walls/floor ended, white void at the bottom of the frame). FIX: room is now 60 x 40. RULE: every interior must be bigger than any camera orbit; check the lowest and widest pose.
- REAL: end bubbles overlapped. FIX: one column, alternating, smaller. RULE: lay bubbles out on a grid before placing.
- REAL: "Koshik," shot had no clear subject (elephant out of frame). FIX: elephant moved to the fence, camera shows sign + elephant. RULE 30 again: name the subject for every shot.
- Sound: music a bit faint in the lab, end word-sounds cluttered. FIX: music 0.09/0.045, end words 0.34.
- Not acted on: "trunk clips through tusk" (it curls under the tusk, intended), "stiff elephant", "2D vs 3D mismatch" (house style), real Koshik recordings (rights).

## Gemini review of the elephant video, pass 3 (2026-12-17)
- REAL: at 0:52-0:54 the camera sat behind the elephant's flank and grey polygons blocked the lens for ~2 s; at 0:20 the camera drifted to empty dirt. CAUSE: the automatic "zoom variants" (rot) swing the camera to the other side of the animal. FIX: `exact: true` with 3 hand-placed profile poses for the lonely and bond shots. RULE: for any shot with a large animal as subject, hand-place the poses (profile/3-quarter only), never use the automatic swing variants.
- Repeated taste notes (not acted on): mixed 2D/3D styles, real Koshik audio, Hangul text, X-ray diagram, ear flapping (the model has no ear bones).

## Gemini review pass 4-5 and Sculta props (2026-12-17)
- Sculta `text3d` lettering looked pixelated (real). FIX: Sculta builds the board/frame/posts; the lettering is our designed canvas texture on a plane in front. RULE: use Sculta for hard-surface shapes only, never for text.
- Camera sat on the back of a sign; elephant tiny behind a fence in the "Koshik," shot (real). FIX: sign in front with elephant closer, both visible, two hand-placed poses.
- Keeper's face filled the frame in the bond shot and the elephant walked out of frame (real). FIX: keeper stands in front of the elephant's face (>=3 m from the tusk), camera frames both with three exact poses. RULE: put the story's two actors in the SAME frame when the line is about their relationship.
- New: `tools/motion_check.py` flags blocked lens and void bands; it passed the fixed render.

## Raft film look test (2026-12-24, `src/poon/`)
- Drew the ship sinking at NIGHT because it looks good; Guinness says the torpedoes hit at 11:45 a.m. RULE: check time of day, weather and place of every shot against a source BEFORE building it.
- Small stills hid real faults (loose outline caps, planks through the hull, water inside the boat, goggle eyes). RULE: look at every shot at full 1080x1920 and zoom on faces before showing it.
- Lofted boat hull closed itself with a flat lid, flickering against the inner hull. RULE: open hulls use `loft(..., open = true)`.
- A held object floated between the hands. RULE: place the object at the hand, not the hand near the object, and check in a still.
- Black frames in the cloud: this software GPU cannot do 4x multisampled HalfFloat buffers, and stills were captured before the first draw. FIX in `src/poon/Poon.tsx` (samples 0 on SwiftShader, capture held until the first real draw).
- Raft film: captions sat on his face in the water shots. RULE: captions live at about 78% of the height; keep faces above 70%.
- Raft film: the lifebuoy named the ship that had already sunk in the "back to sea" ending. RULE: check every written word in the world against the story time.
- Raft film: "counted full moons" had no real source and was cut. RULE: look for the person's own interview first; it had better lines than any retelling.
- 2026-12-25 The SHARK shot was a plain WHITE screen for 1.5 s in the first PC render (cloud stills looked fine). Cause: `pow()` of a slightly negative number at the edges of the light rays (real GPUs smooth edges, the cloud one does not) = a broken pixel (NaN), and the glow spread it over the whole picture. My safety filter did not work: Windows drops `isnan()`, and its blend mode mixed the bad pixel back in. RULES: `max(x, 1e-4)` inside every `pow()`; the filter tests raw bits and uses `BlendFunction.SRC` (`Clean` in `src/poon/Poon.tsx`); test the filter by injecting a NaN on purpose; look at EVERY shot in the PC render, `qa.py video` did not catch this (`motion_check.py` did: "lens blocked").
- 2026-12-25 Raft film: foam round the raft was a solid white sheet like cut paper. RULE: foam = torn lace with gaps, checked close up on the raft shots.
- 2026-12-25 Raft film: line "he walked ashore by himself" showed him SITTING in a boat. RULE: compare each shot with its own sentence, verb by verb, before rendering.
- 2026-12-25 Raft film: a downloaded food prop had Russian writing on it (British raft, 1942). RULE: read all lettering on downloaded props at full size.
- 2026-12-25 A 374 MB file took 10 minutes to upload and the first try died. RULE: `--crf=21` for grainy scenes.
- 2026-12-25 A finished render can sit in a hidden DRAFT release (upload cut off). RULE: list `releases?per_page=30`, the tag address does not show drafts.

## 2026-12-25 raft film, second PC render
- Storm: the raft floated on `t * 0.75` while the sea ran on `t`, so the waves climbed over the deck and only a white foam square was left. RULE: anything that floats uses exactly the sea's own time. Check a floating shot at its END, not only its first second.
- Plane "left too" while hidden behind his head. RULE: the thing the voice names must stay in clear sky for the whole line; check 6+ frames per shot.
- "He even caught a shark" showed a free shark. RULE: the picture must show the verb (caught = line in its mouth), not just the noun.

## 2026-12-30 aura film (The Last Seat), draft check
- Cloth (Tank's robe) whipped through his belly after a fast landing and looked like a hole: only a MOVING draft showed it. RULE: every character with cloth needs body capsules at belly and chest (`caps`), and every fast-motion shot is checked with 6 frames per second, not one still.
- The hero entered the first shot only after 1.3 s. RULE: check frame 0 of the film itself: the hero must already be visible.
- A wait script counted GitHub's "404 Not Found" text as "ready". RULE: accept only a number as an asset id.

## 2026-12-31: the PC render went silent for 19 hours and nobody knew why
- The full film of The Last Seat crashed once (encoder, out of memory is likely), then the PC sent nothing for 19 hours. Silence was read as "it is rendering", which hid a stuck or sleeping PC.
- RULE: long PC renders must report progress and stop themselves when stuck. `last-seat/guard.mjs` sends `progress.txt` to the `autopilot-status` release every 3 minutes and kills a render that writes nothing for 30 minutes.

## 2026-12-31: first full render of The Last Seat (three faults only seen in the whole film)
- The camera started a shot inside the shelter: the bench blocked the top of the picture for 0.6 s. RULE: check the FIRST frame of every shot, not only its middle.
- The edge of the clearing sky was so bright that it became a white patch at 34 s and 40 s. RULE: test the middle of every slow change (sky, light), not only start and end.
- Neon signs glowed so much that BUS STOP could not be read. RULE: judge glow on a sharp full-size render.

## 2026-12-31: the user's laptop crashed during the full-load render
- Two browsers at 100% graphics load with only 2.7 GB memory free. RULE: aura renders use ONE browser and a 0.3 s rest after each picture (`make.mjs`: AURA_N 1, COOL 300). Finished pieces are kept after a crash.

## 2026-12-31: promised to post through Buffer before testing the posting step
- Upload worked, so I said I could post; Buffer's free plan then refused automatic YouTube posts. RULE: "connected" and "upload works" do not prove posting works. Say what is untested before promising.

## 2026-12-31 UT engine (Blender)
- A voice request contained an instruction word and the voice read it aloud ("Confident,"). RULE (old, repeated): send only the script lines to the voice, never a style word.
- Built the character first; then the user wanted only the environment, and later not a video but one file (`environment.py`). RULE: when a brief has many parts, show the first part early and ask nothing, but let them steer before the long work.
- Glass from the Poly Haven packs loads as a solid pane (dark clock faces). RULE: `ut/assets.py` swaps it for clear glass; look at every clock and cabinet.
- Things on shelves cut into the shelf sides. RULE: run `ut/qa.py`; it finds this, eyes on small pictures do not.
## 2026-12-31: episode 2 (The Moon), first/last picture of every shot checked
- A street wire crossed the Moon's face and Mo's finger covered his eyes in the pinch, the best moment. RULE: in the main moment nothing may cross a face: check wires, fingers and props at 4 pictures per second, not one still.

## 2027-01-02 casino sets
- Brick texture lay on its side and looked like wood. RULE: on tall pieces check which way bricks and boards run.
- A lamp hung in front of a sign, and window glass was one flat white tone. RULE: look along the camera line to every sign; lit glass needs uneven tone.
- Table stools and machine arms touched their neighbours; only the checker saw it. RULE: run the checks before the pretty pictures.
