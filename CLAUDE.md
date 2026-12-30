# READ THIS FIRST (new sessions load this file automatically)
**Also read `video/MISTAKES/LOG.md` first: every mistake made before, with the rule. Add every new mistake there.**


This is the memory of a long project. The user (non-programmer, Windows PC, AMD RX 6800M 12 GB, lives in a time zone around UTC+4) runs the faceless YouTube Shorts channel **"Unlikely True"** (true stories that sound fake). Everything they told me in earlier sessions is below. Do not make them repeat it. They get angry when mistakes repeat, so follow these rules exactly.

Working branch: `claude/magical-cannon-9igec5`. Commit and push everything. No pull request unless asked.

## How to talk to the user
- Short, plain words. Point first. One command per code block. No jargon.
- Say what you did NOT verify. I render only half-size stills in the cloud (`--gl=swangle`); I cannot hear audio or watch motion.
- Never claim something works that you did not test. Never print or commit the ElevenLabs key. Voice is Kokoro `am_liam` (never ElevenLabs).
- The user wants the work done, not questions. Decide, do, then report. Ask only when truly blocked.
- Never invent facts about the user's accounts. Never approve things on the user's behalf (see engine).

## Channel and video rules (every one came from a mistake)
- Format: Remotion 4 + three.js, 1080x1920, 30 fps, vertical Short, hook in the first line (max 16 words), narration with Kokoro, subtitles on screen.
- No iris/fade/closing transitions. The camera moves through one continuous world. New view at least every ~5 s.
- Real detailed places. No empty spaces, no floating objects, no clipped or overlapping text, no objects/people appearing or vanishing, nobody walking through poles or stuck in seats/beds/trains, no heads out of windows.
- Trees must be real tree models (Quaternius CC0 in `video/public/models`), not balls or cones. Ground needs texture, houses need detail (not beige boxes). Roofs must not be flipped.
- Characters: reference style = cream/white round heads with shaded rim, thick outline, brush-stroke hair, reference eyes, simple one-line mouth, thin one-line soft limbs, tapered smirk, a full cap when they wear caps. Each character needs a different face, hair and outfit. Do NOT squish or stretch faces, do not shrink characters (CH_SCALE = 1.05). Eyebrows must not touch hair. Girls must clearly read as girls (hair, bows, skirts). "Do not make them autistic" = keep faces natural, not squished or blank.
- Nice fluid motion, not cardboard. Soft, vivid colours, lighting that looks finished (fog, bloom, grain, vignette, DOF in `PostFX`).
- Sound: soft, not harsh. Real CC0 sound effects in `video/public/japan/real_sfx`.
- Each video needs: title, description (with sources and AI disclosure), tags, pinned comment, and a vertical cover/thumbnail with NO TEXT (user: "no text are u dumb").
- Facts: only true facts with sources in `SOURCES.md`. Never state the viral myth as fact (station-one video says the myth was false at the END, not the start).
- Show the user a character/cast sheet or stills and get approval BEFORE rendering a whole video.
- Rendering the final video happens on the user's PC (GPU). Use a new output filename if the old one is open.

## Publishing rules (user, explicit)
- Maximum ONE Short per calendar day. If several are made the same day: first posts today (if the publish time is still ahead), the second is scheduled tomorrow, the third the day after, and so on. This stays the rule until the user says otherwise.
- Post at the most active time. Current default: 16:00 US Eastern (-05:00), in `video/engine/config.json`; switch to the channel's own best hour (YouTube Studio > Analytics > Audience) after 2-3 weeks.
- The user connected **Buffer** (claude.ai connectors) so Claude can schedule uploads from its side. YouTube channel is signed in inside Buffer. A connector only loads in a NEW session. First thing to do in a new session: check Buffer tools exist (ToolSearch "buffer"), confirm it sees the YouTube channel and accepts Shorts, run a DRY RUN for the Tama video, show the user, then schedule only after approval.
- Human approval WAS required for script, stills and final video. USER DECISION 2026-12-06 (their words: "ok no problem now u dont need approval"): Claude no longer has to wait for the user's approvals before rendering or scheduling. Still true: Claude must NEVER fake `engine.py approve` (it only works for a person typing; do not try to bypass it). Instead the autopilot (`video/autopilot.ps1`, `$requireApproval = $false`) renders every queued video and Claude schedules it in Buffer after the QA gates (`tools/qa.py video` / `audio` / `upload`) pass. Still tell the user plainly what was not checked (motion, audio) and what was scheduled, so they can edit or delete the Buffer post before it goes out.

## Tools already built (in `video/`)
- `tools/qa.py` quality gates: `script`, `frames`, `audio`, `video`, `upload`. Exit code 1 = FAIL = do not ship. See `tools/README.md`.
- `engine/engine.py` one-per-day queue: `add`, `status`, `approve`, `check`, `render-bat`, `move`, `upload`. Queue is `engine/queue.json`. See `engine/README.md`.
- Instagram/YouTube links: `pip install yt-dlp`, download to the scratchpad, make a frame sheet with ffmpeg (`fps=1/2,scale=270:-1,tile=6x4`), read it. Audio transcription with faster-whisper failed (av version error). The user sends reference videos to LEARN CRAFT from (hooks, pacing, lighting, character acting), NOT to copy their topics or format. They also want the Blender-style finishing steps (lighting, fog, wet ground, glow, grain) applied to OUR videos keeping our format.
- Spiral (mentioned in a reference ad) is only a writing tool, not a 3D/video tool; the "5,000+ tools" claim has no source.

## CHARACTER AND WORLD KIT (user complaint: other sessions made poor characters and empty worlds; ALWAYS use this)
- Characters: every character MUST be a toon look (`look.toon = true`, cream skin #f6e8d0, nose/ears/lash false, brush-stroke hair via `hairStyle`, pattern shirt, optional cap/bow/skirt/glasses) defined in `video/src/full/paint.ts` (see the V/G tables and the `LOT` block at the end). Rendered by `Char` in `video/src/eiffel/kit.tsx` with `facePerf` faces. NEVER use a plain `ref` look without `toon` (grey, flat, poor). Each person: different hair, colour, pattern.
- Worlds: never an empty box. Fill every set with real 3D stock and clutter (see `ShopDetails` in `video/src/lottery/world.tsx`: shelf goods, jars, racks, clock, posters, trim, cooler, light panels), real textures (Poly Haven `video/blender/fetch_hdri_textures.py`), real Quaternius models (`video/public/models`, `video/blender/assets`: buildings, furniture, trains, vehicles), real CC0 sounds (`video/public/japan/real_sfx`). Add lighting finish: fog, bloom, grain, vignette.
- Reference for the lottery-town style the user loves: `video/reference/style_lottery/` (cream round heads, thick outline, sweat drops, checkered floor, colourful shelves, bold captions with the current word in yellow).
- Check every new video's stills against this kit BEFORE showing the user.

- FULL GUIDE with pictures and how-to recipes (characters, worlds, lighting, camera, captions, sound, pipeline, checklist): `video/CHARACTER_AND_WORLD_BIBLE.md` and `.html`. READ IT before building any video.

- MOTION, CAMERA, SHOT ORDER, PACING, SOUND SYNC guide with charts and recipes: `video/MOTION_AND_CAMERA_GUIDE.md` and `.html`. READ IT with the Bible before building any video.

## Where things are
- `video/src/japan/*` station video (Hokkaido valley, 25 shots, real tree models, trains, characters). `video/render_station.bat` renders it and the cover.
- `video/src/full/*`, `video/src/eiffel/kit.tsx`: toon character system (paint, face, person).
- `video/projects/station-one/`: finished first Unlikely True video ("The Train Station With One Passenger"), UPLOAD.md, logo (UT monogram) and profile picture. Whether it is already uploaded on YouTube is UNKNOWN, ask the user.
- `video/projects/tama-station/`: next script (Tama the cat stationmaster, 13 lines, ~88 s, sources, passes the script gate). Queued in the engine for 2026-12-07. Not approved, no stills yet, no UPLOAD.md yet (write one, then run the `upload` gate).
- `video/blender/`: Blender 5.3 via `pip install bpy` (CPU Cycles ~45 s/frame), Quaternius assets, Poly Haven fetch scripts; `mole/` has the sad-mole film tools.
- MOLE FILM STORY ("Seeing Dad", user's idea: "a mole that gets hit every day in the mole-hammer game to get money for his baby mole's glasses, sad, emotional, cute"; user wants realistic cute 3D moles and people, real mole nose, paws and claws, "potentially award winning", built in Blender): a father mole is paid a coin for each hit at a fairground whack-a-mole game, takes more and more for his baby's glasses, and when the baby finally sees, the first thing he sees is what it cost. Cast: father (dark grey velvet fur, star nose, brown vest, bandages grow), baby (light grey fluffy, red scarf, later tiny gold glasses), owl optician. 15 shots, ~1 min 50 s; full text in `video/projects/flick-festival/mole/STORY.md` and `mole.json`. Status in `STATUS.md`.
- REMINDERS: two one-time reminders fire on 2027-01-08 16:00 UTC (7 days before the Flick deadline): one in the first session (trig_01NDHJdoBdm9MASrtzVFNsM8) and one in the session "Unlikely True: engine + Buffer (continued)". Do not create a third.
- `video/projects/flick-festival/`: Flick AI Film Festival entry ("Seeing Dad", sad 3D mole film). PAUSED: user said to focus on Unlikely True. Deadline Fri 15 Jan 2027 11:59 PM PT; a reminder was scheduled for 2027-01-08. Question still open: does a Blender-built film satisfy "AI must play a real role" (email founders@flick.art).
- `video/projects/genai-challenge/`: Global GenAI Challenge research (user is 16, UAE; real blocker was eligibility). Not pursued.
- `video/HANDOFF.md`: older technical handoff (needs a station/engine update).

## Open items, in order
1. New session: connect check for Buffer, dry run for Tama.
2. User approves the Tama script; build stills (use the station world and toon characters); user approves stills; user renders on PC; QA gates; user approves final; schedule through Buffer.
3. Add Blender-style finishing (wet shiny ground, lamp glow, haze, grain) to the station world, show before/after stills first.
4. Reusable video template (script in, video out) so many more Shorts per week are possible; keep one per day posting.
5. AMD driver: user must download the RX 6800M driver from amd.com (not an unsigned installer) so Blender sees the GPU.
6. Later: read channel analytics to pick better posting hours and topics.

## Added from the first chat log (video/reference/CHAT_LOG_session1.md, read 2026-12-06)
- COMMANDS FOR THE USER: their PowerShell opens in `C:\Users\jamil`, NOT the project. Every git/npm/render command block must start with `cd C:\Users\jamil\al-lahjah` (one command per block). They ran git in the wrong folder twice. Give the full steps, shortest way, no "run these in al-lahjah".
- Style files: `video/STYLE_GUIDE.md` (house style v2 "painted 3D world"), `video/STYLE1_INSTRUCTIONS.md` (Style 1 = short story, NOT day-by-day), Style 2 = silent doubling-escalation counter, Style 3 = "Are we DOOMed" counter what-if, Style 4 = first-person horror/choice stories (cop at the door, "Home early"). Read the one that fits before building.
- Already made/uploaded (do not repeat): Chicago hotel, Hanoi rats, Antikythera, Emu War, lottery town, bear in the saloon, Eiffel Tower twice, Boston molasses, why prices end in .99, checkout line, baby monitor, station with one passenger (uploading 2026-12-06).
- When the user gives a reference video: study it almost frame by frame (character look, lighting, caption font, effects, camera) and replicate it. Not "similar". Reference channel: Rick's Clips (@RicksClips3000): "why/how" mechanism stories, 60-70 s, ~220 words, answer/point in the first line, quick (not rushed), scene change at least every 5 s, camera interacts with props (a glass makes the camera wobble), lots of emotion, readable signs inside the world. Their jar/railroad videos are invented parables; ours must stay true. The user said: same topics are fine, they will change them a bit.
- Complaints to never repeat: flat 2D side-on look; squished/vague/circle faces; weird hair; sausage hands; blocky or curvy bodies; floating objects; low ceilings; glitching text; rusty/harsh sound effects; characters starting with closed black eyes; glitchy "You see," part; caps cut off at the bottom; characters stuck in seats or in the train's path or stuck together; text on thumbnails; thumbnails that are too cinematic (want simpler but best quality, a frame of our own video with our characters, no text, exciting/mysterious but true); saying "it wasn't real" at the START (say it at the end); asking permission when they said not to.
- Skin/faces: thicker outline, simple black mouth that is almost a line, eyes as simple as the reference (not circle-with-pupil), more emotion and facial motion.
- Behaviour: when the user is away ("don't stop", "don't ask permission") keep working and improving. They want me to see my own output before showing it (Playwright/own stills), automation with no mistakes, and the exact same rules in every new session.
- Posting: Buffer connected 2026-12-06 (channel "Unlikely True", YouTube, plan: 10 scheduled posts, 3 channels, Dubai time zone). Buffer needs a PUBLIC video URL; where to host the finished video is undecided. Shorts type untested. Nothing scheduled yet.
- Rick's Clips download: YouTube blocks the cloud server (bot check). The user downloads on their PC with `yt-dlp --js-runtimes node` (files come as .webm) and pushes them into `video/reference/`. Five reference files: jar, job in Japan, pachinko window, railroads, storm oil. Four scripts saved in `video/projects/{zhang-heng-jar,perfect-railroads,storm-oil,pachinko-window}` (not approved; sources partly unchecked). Topic of "The Job Nobody Wants in Japan" is learned from the .webm.
- AMD driver: the first Adrenalin download had NO digital signature (empty tab), so it was not run. Check with `Get-AuthenticodeSignature` before running any driver. Not urgent.

## LATER (user, 2026-12-06): fix the NECKS
- In close-ups of the toon characters the head sits on the body with an ugly neck/shoulder join (head looks stuck on top of the shirt, collar and neck do not connect, see the clerk shot of the lottery video). The user said: do NOT fix it now, but remember it. When the current videos are done, fix the neck/collar/shoulder join in `video/src/full/person.tsx` and `paint.ts` (torso texture and neck mesh), re-check in close-ups and half-body shots, and show before/after stills.

- LOTTERY VIDEO SCHEDULED 2026-12-06 in Buffer: post id 6b155be96f7991d6c548b090, YouTube Short, public, not made for kids, AI label on, category Entertainment, due 2026-12-07 16:00 US Eastern (= 2026-12-08 01:00 Dubai). Video link = GitHub release `video-lottery-clerk` (final.mp4 is NOT in git; autopilot makes it). Autopilot works on the user's PC (`video/autopilot.bat`, needs `gh auth login`). Custom cover and pinned comment NOT set by Buffer: user must set `cover.png` in YouTube Studio and paste the pinned comment from UPLOAD.md. Do NOT create a second post for the same video. Tama is queued for 2026-12-08 (no render.bat/stills yet).

- TAMA VIDEO SCHEDULED 2026-12-06 in Buffer: post id 6b156eef1c202fc1dc95630b, title "A Cat Became Station Master", public Short, not for kids, AI label on, due 2026-12-08 16:00 US Eastern (= 2026-12-09 01:00 Dubai). Video link = GitHub release `video-tama-station`. Do NOT schedule it again. Lottery post 6b155be96f7991d6c548b090 is due 2026-12-07 16:00 ET. Cover and pinned comment not set by Buffer (user does it in YouTube Studio). Autopilot lessons: rendered cover.png/thumbnail.png are gitignored (a tracked cover blocked the user's git pull); render takes about 4 minutes; GitHub upload sometimes fails on a network drop and the autopilot retries every 10 min. Next free day for a new Short: 2026-12-09.

- JAR VIDEO SCHEDULED 2026-12-06 in Buffer: post id 6b1581d2b623788d98b1c1c2, title "The Jar That Felt Earthquakes", public Short, AI label on, due 2026-12-09 16:00 US Eastern. Release `video-zhang-heng-jar`. Do NOT schedule it again. Cover is washed out (weak): user may want to pick a still from the video in YouTube Studio. 3 posts scheduled in Buffer (limit 10). Next free day: 2026-12-10. Next video in the user's list: railroads (`projects/perfect-railroads`). Texture rule from user: everything needs texture and shading (stone, walls, wood, puddles).


## USER DECISION 2026-12-07 (overrides the 2026-12-06 approval waiver)
- The jar and Tama Buffer posts were DELETED at the user's request (lottery post stays). Do NOT schedule or publish ANY new video until the user has SEEN it (stills AND final) and said OK. Show the final.mp4 link; wait.
- User's quality complaints on jar + Tama (fix both, "every single mistake", richer detail and animation, MORE CONTRAST, finetune):
  1. Green frog/toad props: plain, pale, no texture or shade variation (give them spots, belly, eyes, shading).
  2. Bronze pot: blurry, weird, no texture, shine or shading (use sharp high-res textures, metal shine, shadows; do not over-blur with DOF).
  3. People's feet are always inside the ground (feet must stand ON the floor).
  4. Chin has a gap (gap between the face and the chin/neck in close-ups).
  5. Pendulum ball morphs/clips through the rods/sticks in the cutaway.
  6. Village shot (sand/dust "idk frame") is unclear: unreadable, make it clear.
  7. People morph through pillars around 0:45 to 0:50 (keep walkers away from pillars).
  8. Floating balls with rocks at the end: blurry and low quality, only spheres. Make it rich (real rubble, dust), not plain spheres.
  9. Chunky/low-poly look: do NOT fix now, take as notes for next videos (smoother, more detailed models).
- Railroads and storm-oil are built but NOT scheduled; hold them until the user has seen them. Apply the same checklist (texture + shading on everything, feet on ground, no clipping, contrast).

## USER FEEDBACK 2026-12-07 on the re-rendered Tama video (ROOT-CAUSE RULES, apply to EVERY video, user said "this should not happen again, figure the problem and start removing it")
1. NO people popping in/out of nowhere. Characters must exist continuously in world coordinates; a cut only changes the camera. Anyone visible must have walked in from off-screen or already been there in earlier shots. No per-shot spawning.
2. NO walking in place: walk pose only while the position really changes; otherwise idle. No people walking to nowhere across empty land.
3. NO flat (billboard) people: from high/steep cameras a flat person is seen edge-on or as a slab. Keep cameras where billboards read well, or use the bird's-eye pose.
4. Terrain/world is NEVER empty or simple: scatter many real details everywhere (bushes, rocks, fences, houses, roads, crops, flowers, props) over the whole visible area, incl. aerial shots.
5. NO plain spheres as objects (flower beds of balls, fruit, etc.): use real models or shaped meshes with texture.
6. Cat/props must not look pixelated or glitchy (higher-res textures, no z-fighting, no clipping ears/tail/body). Check tail, ears and cap for glitching in every pose.
7. Never put a pole/post/wire through text or the subject: check camera lines against poles and posts.
8. Text/sign fonts must not look basic: use a bold, outlined, designed sign style (not plain Arial-like).
9. Signs on walls (e.g. "NO STAFF") must not z-fight/flicker: offset >= 0.08 from the wall.
10. More feedback is coming from the user on this video; wait for it before re-rendering.
11. (user 2026-12-07, more feedback on Tama) Grandma (obaa): legs not connected to the body, office background not detailed or rich, lighting weak, the "cup" is a weird green cone, boxes on the table are plain. FIX: connect legs to the torso, richer office (many props), better lighting.
12. NOTHING may have a single flat shade: every surface/prop needs several shades (gradient, shading, wear, highlight). Check every prop.
13. People must never collide/overlap each other or signs (crowd in the ceremony shot overlaps the banner/sign and each other). Use fixed non-overlapping slots (>=0.8 m apart), keep crowds out of banners/signs.
14. Focus: the camera/DOF focus must sit on the subject (cat out of focus; zoom-ins on nothing important). Every shot needs a clear subject and focus point on it.
15. Graph shot (+17% bars): plain, vague, no texture, red and green bars not connected: needs texture, smooth motion, better lighting, shading, more graphic motion (growing bars, glow, ticks, numbers), connected shapes.
16. The user is still sending more feedback: wait for it, then rebuild Tama (cast engine with continuous people, slots, richer world) and re-render. Do not schedule.
17. (user 2026-12-07) Horizon/background must be rich or softly blurred: add far details (hills with texture, distant trees, buildings, haze) or more depth blur; more grass everywhere (not only spots), with wind motion.
18. Trains must be detailed models (real train model or richly built: bogies, doors, windows with glass/interior, roof gear, lights, texture, dirt), never a plain prism with blue boxes.
19. Cat tail needs fur (fluffy, tapered, soft fur texture/fuzz), not connected spheres. Cat face must not be pixelated or have colliding spots; polish the mouth/smile line (no weird line).
20. People must NEVER collide with each other, poles, signs or banners: every person/object gets its own space (fixed slots >= 0.9 m apart; keep crowds clear of posts/signs). Do not cram.
21. No plain-sphere props (white/yellow balls on the ground at the funeral etc.): use real flowers/candles/offerings with shape, texture and shading.

## USER FEEDBACK 2026-12-07 on the JAR video (all rules apply to every video; user said "scrap the time when I told you to ignore small details: make everything perfect now")
22. Small details are NOT ignorable any more. Everything must be perfect, high quality. Redo, do not patch.
23. Jar: frogs looked weird (reshape: proper toad/frog with legs, belly, mouth the ball can fall into, a clear landing spot under each dragon's mouth); pot still chunky and not connected, needs proper smooth curves (lathe profile: body, neck, shoulder, lid as ONE connected surface with fine details); dragons need a real dragon shape, smooth (head, snout, jaw, whiskers, horns, scales, neck), not a bunch of shapes; ball must not morph through the dragon's mouth (jaw opens, ball drops in a clean path into the frog's mouth).
24. Pedestal must be ROUND (frogs are in a circle) not a square. Legs of people must not morph through the pedestal (keep people off it).
25. Puddles need shine/reflection. Poles, stands, props: multiple shades each (gradients, shading, wear), never one flat colour. Mustache, sweat drops, hair: several shades and detail, not one flat colour.
26. One frog was an anomaly (floating/standing apart): all props must sit in the formation.
27. Annoying continuous CLANGING noise: remove it. Add a calm ZEN CHINESE music track (soft guzheng/erhu/flute style, original, generated) as the bed for the jar video.
28. Horizon in the courtyard/village is empty: add many far details (mountains, pagodas, walls, trees, houses, haze) and make it clearer.
29. Finish the TAMA video first, then rebuild the JAR video.

## VOICE (user decision 2026-12-07): Gemini TTS voice "Sadaltager" for the jar and Tama videos
- Tool: `video/tools/gemini_tts.py <project_dir> <name> [--wps 2.9]` (model gemini-3.8-flash-tts, ONE request per video; free tier is about 10 requests/day, 3/min). It caches the raw audio in `projects/<name>/gemini_raw.wav` (do NOT spend another request unless needed; use --force only on purpose), cuts away anything spoken before the script, times every word with whisper, writes `public/<name>/narration.wav` and `src/<name>/timing.json`.
- NEVER put instruction text in the TTS prompt: the voice reads it aloud (that wasted 14 s once). Send only the script lines.
- The key is a Network secret on the environment (host generativelanguage.googleapis.com, header x-goog-api-key). It was saved by the user in the environment settings (never in chat). Do not ask for it in chat.
- Events in the jar video are tied to words with `wt(sentence, word)` in `src/jar/timeline.ts`, so they follow the voice.
- More rules from the user (2026-12-07): no porch/roof clashing with signs, no poles through text or subjects, banners hang above the station sign on poles, graph shot lives in the office, estab camera low so people never look flat, tail thin with a tip.

## USER RULE 2026-12-07 (for ALL future videos; user said "dont fix it now, but for next time")
30. NEVER zoom in or focus on random things (a man's face half-covering the frame, gaps between tables, a pedestal foot, empty space). Every shot must have ONE clear subject that matches what the narration says at that moment (the jar, the dragon, the cat, the sign being read, the crowd), framed whole and centred, with the focus (DOF) on it. Keep the camera >= 2.2 m from any character not being the subject so faces never cover the frame. Before showing a video, make a contact sheet (one frame per shot) and check each shot against its narration line.
- The two current videos (jar, Tama) are NOT being changed for this now; apply it when they are next reworked and in every new video.

- SCHEDULED 2026-12-07 (user said "schedule both"): TAMA (new Sadaltager version) post id 6b16d1c635ee36147d1b3f2e, title "A Cat Became Station Master", due 2026-12-09 16:00 US Eastern; JAR (new version) post id 6b16d200d5a2cbf2d239a2df, title "The Jar That Felt Earthquakes", due 2026-12-10 16:00 US Eastern. Do NOT create them again. Old Buffer posts for both were deleted earlier. Lottery post 6b155be96f7991d6c548b090 (12-07). Do NOT delete the GitHub releases video-tama-station / video-zhang-heng-jar while the posts are scheduled (Buffer reads the video from them) and do not trigger re-renders (RERENDER stamps) for them without telling the user. User still sets covers and pinned comments in YouTube Studio. Railroads and storm-oil are built but not scheduled; next free day 2026-12-11.

## RESOURCE PACKS ADDED 2026-12-07 (user: "research sound effects and anything that makes our videos better")
- SFX: `video/public/sfx_pack/` (177 CC0 Freesound previews, 54 categories, list in index.json/CREDITS.md; Kenney UI sounds in `kenney_ui/` and `kenney_interface/`). Helper `video/src/sfx.ts`: `staticFile(sfx('whoosh',2))`. Refresh/extend with `tools/fetch_sfx.py`. Not listened to (cannot hear): keep volume 0.1-0.3.
- Music beds (CC0, OpenGameArt): `video/public/music_cc0/` (mood unknown, not listened).
- Realistic CC0 props from Poly Haven: `video/public/ph_models/<id>/<id>_1k.gltf` (~45 models: shelves, vases, food, lamps, barrels, cabinets, books, plants). Tool `tools/fetch_ph_models.py [maxMB]`. Use these to fill empty worlds (rule 4/12). Not yet used in any video.
- Network: freesound.org, opengameart.org, polyhaven.com, api.polyhaven.com, ambientcg.com, quaternius.com reachable from the cloud (send a generic User-Agent for urllib); kenney.nl, poly.pizza, sonniss.com blocked (403).
- RESEARCH 2026-12-07: `video/RESEARCH_VIRAL_AND_ALGORITHM.md` (Shorts algorithm, niches, policy, monetization, posting, A/B ideas). Key rules: loop-back last line, check "viewed vs swiped" per video, vary every video (no near-identical template, inauthentic-content policy), Shorts ads need 1k subs + 10M views/90 days from 2027-02-01 (confirm in Studio).
- REFERENCE STUDY 2026-12-07: all 12 Rick's Clips references (in `video/reference/ricks/*.webm`, do NOT add more big files to git) studied from frame sheets: findings in `video/reference/RICKS_CLIPS_STUDY_2026-12-07.md`; checklist `video/PRE_RENDER_CHECKLIST.md` (apply to every new script; motion/audio not heard).
- SHOWCASE SCENES 2026-12-07 (user: replicate Rick's Clips detailed backgrounds + lighting, keep our toon characters with a bit thicker outline; "just scenes and images, not videos"): `video/src/showcase/` (Showcase composition, props `scene`: office, stage, graves, town, mine, armies; render a still: `npx remotion still src/index.ts Showcase out/x.png --frame=0 --gl=swangle --props='{"scene":"office"}'`). Outline thickness: `OUT.k` in `src/full/paint.ts` (Showcase sets 1.35). Poly Haven props via `src/showcase/ph.tsx` (`<Ph id=.../>`). First results in `video/reference/showcase/*.jpg`. New Rick-style character painter (experimental, user said to go back to the toon style): `video/src/rick/`.
- PLAN FOR 2026-12-08 (user): make 2 NEW videos in the rich showcase style (detailed backgrounds, window/spotlight lighting, thick-outline toon characters, scale shots, concept-object shots; checklist `video/PRE_RENDER_CHECKLIST.md`). THE USER WILL GIVE THE TOPICS (do not pick them). The first one should go out on 2026-12-08 (free day; Buffer shows Dubai time +1 day) so the user can compare its views with the earlier videos. Still true: show stills + final to the user and wait for OK before scheduling. Two unused draft scripts exist (`video/projects/gimli-glider`, `video/projects/great-stink`, not approved, facts need checking); use them only if the user asks.

## USER FEEDBACK 2026-12-08 on the SVALBARD video (first rich-style video; rules apply to EVERY video; user watched the PC render)
31. LANDSCAPES must look like real mountains: clear slopes, ridges and peaks (multi-octave ridged noise, strata/rock on steep faces, snow that FOLLOWS the slope and curves with it), far mountain ranges with haze, visible horizon, stars/sky above. Never one blobby mountain wall filling the frame. Snow is never rectangles/flat discs, never colliding with the ground or with rocks.
32. A building/house must never float in an empty background: visible ground, road, poles, fence, lights, sheds, tracks in the snow, haze/fog and depth blur, stars. Walls need real texture and shading (panels, stains, seams, frost, steel, glass with reflections/glare), not a flat colour.
33. NOTHING with one flat shade (again): thermometers, snow, windows, plants, beans/seeds, boards, tables: several shades, gradients, wear, highlights, some metal and some not.
34. Props must sit INSIDE their frames (seed boxes must stay inside the shelf windows/borders, never poke out). Hats/heads must not intersect roofs or overhangs (keep characters clear of roofs).
35. Text must never look squished or stretched: label textures must have the same aspect ratio as the plane they are on, bold clean fonts, outlines. Captions: words must never touch ("Norwegianengineers"): fixed spacing for every word.
36. EVERY scene needs a real background (workplace/room/field), never pure darkness or a flat colour. Use the rich office/lab/farm worlds behind tables, counters and maps.
37. Maps must be rich: a real globe or textured map with relief, shading, grid, labels, pins, shadows, glowing continuous routes/strings (not broken dashed red lines).
38. Seeds/beans/grain: real shaped seeds (rice, wheat with crease, kidney beans, tubers) with several colours per seed, shading, highlights; no popping/missing instances (set instance matrices in a ref callback, not a layout effect).
39. Farmland scenes: rows, fences, barn, trees, bushes, flowers, tools, haze, birds, a rich ground, sprouts with variety.
40. SOUND: wind and whooshing snow, a better music bed (loop it for the full video, it must never end early), footsteps in snow, door thunks, seed rattles, page turns, clock ticks, distant rumble for war, birdsong for the field. Mix softly.

## USER FEEDBACK 2026-12-08 (2nd, on Svalbard render; rules for every video)
41. Rock/wall faces must be FLAT layered stone (no pebble/bubble blobs). Icicles must grow out of a snow overhang, same colour, never float.
42. Cutaway/section views need the surroundings: sky with real stars/galaxy/planets (`src/svalbard/cosmos.tsx`), far snowy ridges, slab wide and deep enough that no void or gap shows.
43. Signs must never be covered by roofs: stand them above the roof or on posts. Text plates must never be overlapped by icicles, bays or props (check camera lines).
44. No z-fighting discs behind faces (clock had a swirling moire): offset >= 0.05. No loose props lying half-hidden (magnifier: lens + joined handle, lying on the desk, away from paper).
45. No random vertical dotted star columns or hanging wires through people. Houses sit IN snow (drifts, apron), never on blank ground.
46. After this video the user wants MORE downloaded realistic assets (windows, houses, tables like the office chair/desk that looked great). Do it AFTER the Svalbard video: Poly Haven/Quaternius, see `tools/fetch_ph_models.py`.

## USER FEEDBACK 2026-12-08 (3rd): Svalbard video praised ("magnificent"); quality bar for ALL future videos
47. The user LOVED: the Poly Haven armchair/desk in the office (textured, shiny, real). Rule: fill every scene with real PBR props like these (`video/ASSET_CATALOG.md`, ~130 models in `video/public/ph_models`, load with `<Ph id=.../>` from `src/showcase/ph.tsx`). Keep downloading more with `tools/fetch_ph_models.py <capMB> '<json {category: count}>' coll` (categories: buildings, structures, furniture, seating, table, appliances, electronics, lighting, decorative, bed, tools, shelves, containers, trees, rocks, plants).
48. Everything the user praised in Svalbard stays the recipe: Cosmos sky, rich cutaways with surroundings, signs above roofs, snow drifts, lit rubble, clear thermometer-style props with printed scales, new sound design. Reuse `src/svalbard/*` pieces.
49. Svalbard video: rendered 2026-12-08c, release `video-svalbard-vault`, QA gates pass, user approved the look. NOT yet scheduled in Buffer (waiting for the user to say which day).
50. (2026-12-08, user: "even more doors walls skies decor paintings ... magnifying glass boxes crates ships, as much as you can, use whenever you want") Assets now in `video/public`: `ph_models` (~244 models incl. doors, gates, frames, crates, ships, magnifying_glass_01, lamps, clocks, furniture), `ph_sky` (40 HDRI skies 1k), `ph_tex` (66 PBR textures: walls, floors, brick, wood, metal, plaster). Catalog: `video/ASSET_CATALOG.md`. Use them in every scene without asking. Paintings: Poly Haven has only frames (`fancy_picture_frame_*`, `hanging_picture_frame_*`): paint our own canvas art into the frames. Repo is now large (~900 MB): do not add more big binaries without telling the user.
- SVALBARD VIDEO SCHEDULED 2026-12-08 (user said "schedule"): Buffer post id 6b1809570b5bd3b24d65afda, "The Vault Inside a Frozen Mountain", due 2026-12-08 16:00 US Eastern (= 2026-12-09 01:00 Dubai). Release `video-svalbard-vault` must stay. Do NOT schedule again; do not re-render it (RERENDER stamp) without telling the user. Buffer org id is 6b1516db2f5b95e400b1d77f (the account id 6b1516db... d77d is NOT the org). Scheduled now: Svalbard 12-08, Tama 12-09, Jar 12-10 (ET). Next free day: 2026-12-11. User still sets cover + pinned comment in YouTube Studio.
- SCRIPT PACK 2026-12-08 (user: "make another 10 scripts i will see"): `video/projects/script-pack-2026-12-08/SCRIPTS.md` (+ per-topic `script_lines.json`): Lake Peigneur, Operation Mincemeat, Cadaver Synod, Hiroo Onoda, Pepsi navy, Wow! signal, Carrington Event, Kola borehole, Tanganyika laughter epidemic, Christmas truce. NOT approved; facts marked "To check" must be verified against full sources before rendering. User picks which to build; do not render any until they choose.

## AUTOPILOT v2 (user 2026-12-08: "this not real autopilot, every time you tell me to put a new command. Fix it")
- NEVER again tell the user to run `git pull` / `autopilot.bat` after a change. The autopilot now runs by itself in the background (a hidden launcher in the user's Startup folder (no admin needed; a scheduled task was tried first and Windows refused it: Access is denied)), polls GitHub every 45 s, updates itself and the repo, renders any video whose `RERENDER` stamp changed or that has no final.mp4, and uploads it to the GitHub release `video-<id>`. Files: `video/autopilot.ps1`, `autopilot.bat` (loop wrapper), `autopilot-hidden.vbs`, `install-autopilot.bat` (ONE-TIME, user double-clicks it), `show-autopilot-log.bat`, `uninstall-autopilot.bat`. Log: `video/autopilot.log` on the PC.
- The user must do the one-time install once (git pull, then double-click `video\install-autopilot.bat`). After that: push a RERENDER stamp and wait. Do NOT ask the user to report when a render finishes: poll the release yourself (`gh api repos/omarjamilkheiralla-jpg/al-lahjah/releases/tags/video-<id>` and compare `updated_at` of final.mp4 with the push time), then run the QA gates and give the watch link.
- OPERATION MINCEMEAT SCHEDULED 2026-12-08 (user said "schedule it for another day"): Buffer post id 6b18373f6bbfb290aee5b343, "The Dead Man Who Fooled Hitler", due 2026-12-11 16:00 US Eastern (= 2026-12-12 01:00 Dubai). Release `video-operation-mincemeat` must stay; do not re-render it (RERENDER stamp, currently "2026-12-08c") without telling the user. Scheduled now: Svalbard 12-08, Tama 12-09, Jar 12-10, Mincemeat 12-11. Next free day: 2026-12-12. User still sets cover + pinned comment in YouTube Studio. User may still send comments on the video (chain looks like a spring, water flat in stills); apply them if so.

## 2026-12-11 USER DECISIONS: next video + titles
- Title rule: titles must be SIMPLE and not too specific (no numbers, no place names, no details like "church and all"): "The [Person/Animal] Who [One Surprising Thing]". Details go in the first spoken sentence.
- User chose idea 1 first: "The Bear Who Joined the Army" (Wojtek). Saved for later (do not build unless asked): `video/IDEAS_SAVED_2026-12-11.md` (Henry Box Brown, Petrov, airport man, dancing plague, Hachiko, cat mayor Stubbs, man declared dead).
- Analytics findings (user's Studio, 2026-12-11): stayed-to-watch: cat 61.3%, station 49.1%, vault 43.6%; ~97% of views come from the Shorts feed; 99% new viewers, 11 subscribers; audience 25-44 mostly, 60% male; spread over US/UK/India/Malaysia/Philippines (no single best posting hour, "not enough data"). Lessons: character with a feeling, strongest fact in the first sentence and first frame, a follow line in the pinned comment.

## USER DECISION 2026-12-11: AI label + wording
- User asked to REMOVE the YouTube "altered or synthetic content" (AI) label on our uploads. Buffer posts now use `isAiGenerated: false` (Wojtek 6b1bebc843afa77c53385b6a and Mincemeat 6b18373f6bbfb290aee5b343 were edited; Svalbard, Tama, Jar already published with it on: user can change in YouTube Studio > Details > Altered content). The description still keeps the "AI disclosure" line. Use `isAiGenerated: false` for new posts. Our content is cartoon animation, not realistic footage.
- STUBBS video (the cat mayor of Talkeetna, `projects/stubbs-mayor`, `src/stubbs`): user said do not be so strict, say "the mayor" in the hook; the "write-in election" is told as the famous story and the short truth (no real mayor, honorary) is said at the end. Project chosen by user from the 2026-12-11 script pack (#6).

## STUBBS LESSONS 2026-12-12 (camera between places; user was furious after 5 renders)
- NEVER render two shots' content at once (old+new): it makes twin cats at one spot, people popping in, and merged characters. NEVER fly the camera through sky/void between sets. NEVER slide the camera sideways to hide a cut.
- What works: one render per shot; a change of place is ONE push: the camera dollies into the cat (speed grows) until the cat fills the lens, the next place starts with a cat filling the lens and pulls out (code: `fillOf` / `cam2` in `src/stubbs/StubbsVideo.tsx`). Chained shots with the same cat (walk, drink) glide with no cut.
- Check a transition with 8 frames around the cut BEFORE pushing. Do not push a new RERENDER stamp while a render is running (autopilot marks the newest stamp done for a video made from older code; push a new stamp afterwards).

## ELEPHANT VIDEO ("The Elephant Who Spoke", Koshik) - STATE 2026-12-17
- Built (`video/src/elephant/*`, `video/projects/elephant-koshik/`), rendered by the autopilot (release `video-elephant-koshik`, latest stamp 2026-12-17g), QA gates + motion_check pass, 7 Gemini review rounds done (findings in `video/MISTAKES/`; remaining Gemini notes are taste: 2D-vs-3D style, real Koshik audio). Uses Sculta props (`video/tools/sculta/props/*.pipe`). User said to schedule it after the review ("then schedule it").
- NOT scheduled yet: the Buffer connector refused `upload_asset` ("needs additional permissions"). The user is reconnecting Buffer with upload access; connectors load only in a NEW session. NEXT SESSION: ToolSearch "buffer", upload_asset from https://github.com/omarjamilkheiralla-jpg/al-lahjah/releases/download/video-elephant-koshik/final.mp4 (org 6b1516db2f5b95e400b1d77f, channel 6b151a5f5ead0a865d2f3537 "Unlikely True"), create_post YouTube short, title/description/tags/pinned comment from `UPLOAD.md`, `isAiGenerated:false`, public, not for kids, categoryId Entertainment, dueAt next free slot at 16:00 -05:00 (Buffer queue was EMPTY on 2026-12-17). Tell the user the day and link.
- Stubbs video (`video-stubbs-mayor`) is rendered and uploaded but NOT scheduled (user has not approved it).
- Gemini watcher: `video/tools/gemini_watch.py <file.mp4>` (model gemini-3.5-flash with fallbacks, one request per run; 503 "high demand" is common, it retries). Motion checker: `video/tools/motion_check.py`.
- Autopilot facts: if status page `autopilot-status` is stale, the PC is asleep or the autopilot stopped: user double-clicks `video\install-autopilot.bat`. Upload bug fixed 2026-12-16 (uses `gh api`).
- Character style boards (5 styles) in `video/reference/character_boards/`; user has not chosen yet.
- Saved idea: The Man Who Ate an Airplane (Lotito). Ideas file `video/IDEAS_2026-12-16.md`.

## METHOD NOTES 2026-12-17 (from a paid skill the user bought; do NOT copy its files, licence forbids sharing)
- Our own notes: `video/METHOD_ADOPTED_2026-12-17.md`. `video/tools/motion_check.py` now also flags a blocked lens (>1.2 s one tone) and a void band under the picture: RUN IT on every render before showing the user (QA step, with `qa.py video` and `qa.py audio`).
- Sculta (hard-surface prop modeler, GPL) is installed in `video/tools/sculta/` (README there). Props only, not organic things.

## NEW LOOK KIT 2026-12-24 (`video/src/poon/`): sculpted 3D toon characters + real ocean
- `body.ts` = the channel's toon look as a real 3D body (cream head, brush hair locks, ink outline, neck, hands, feet; IK poses; `paintFace` with real lids). Takes light and works from any camera angle, so it fixes the flat-people and neck complaints. `sea.ts` = ocean + sky + moods (waves shared with floating objects). `props.ts` = raft, shark, steamer, sailboat, fish, smoke, rain. `shots.ts` = 9 shots. Entry `src/poon/index.ts` (own small bundle; test with a small `--public-dir`).
- FILM: "The Sailor Who Refused to Give Up" (Poon Lim), `projects/poon-lim/`, `src/poon/Poon.tsx` (timeline LINE, wave wipe `Wash`, captions, sound), `shots.ts` + `shots2.ts` (15 shots, each `tick(t, cam, ctx)`; `ctx.at(sentence, word)` ties acting to the voice; `mood()` = word-timed faces). User said "Build the raft video" 2026-12-24. First PC render (24a) had a white shark shot; fixed, 25a rendered fine (white shark fixed) but storm raft sank under the sea, plane hid behind his head: fixed in 25b (rendered, checks pass, link sent to user 2026-12-25, waiting for their OK). NOT scheduled: the user must see the final and say OK. Main source: his own 1978 interview (Gum Saan Journal). Voice Gemini Zubenelgenubi, natural speed.
- Test stills in the cloud: bundle `src/poon/index.ts` with a small `--public-dir` (only the needed assets), `npx remotion still <bundle> PoonVideo out.png --frame=N --scale=0.4 --gl=swangle`.

## SECOND CHANNEL (user, 2026-12-30): aura reels
- The user is starting a NEW, separate channel for "aura" reels (fiction, Roblox-style block characters, tiny move = huge effect), using the aura-reel skill zip they uploaded. When they ask for a script for "these types of videos" they mean THIS, not Unlikely True. Projects: `video/projects/aura-channel/`. First script: `last-seat` (waiting for the user's yes).
- Do NOT commit the skill's files or its `aura-eyes.mp3` to git. Engine works in the cloud only for tiny test pictures (about 3 min each); real renders need the user's PC (not tested there yet).
- The `script-pack-2026-12-30` (baboon, box, dog) was a misunderstanding: Unlikely True ideas, saved, do not build unless asked.
- MO (hero of `last-seat`) built 2026-12-30, picture `video/projects/aura-channel/last-seat/mo_sheet.jpg`, waiting for the user's yes. Our own files: `video/projects/aura-channel/engine_ours/` (`mo.js`, `parts_mo.mjs`, `look_mo.js`): copy them into a fresh copy of the skill's `engine/`, run `node setup.mjs`, `node bake.mjs`, then `M=./look_mo.js node render.mjs still ...`. Cloud test copy: in `tools.mjs` use `--use-angle=swiftshader --enable-unsafe-swiftshader`, in `gl.js` lower the shadow maps (2048/768): about 30-80 s per picture. Known small faults: thin dark seam under the belt band, umbrella only exists closed (open version still to build).
- User said "Build Tank" after seeing Mo (Mo accepted). TANK built 2026-12-30: `engine_ours/tank.js`, `parts_tank.mjs`, `look_tank.js` (also shows Tank + Mo together), picture `last-seat/tank_sheet.jpg`, waiting for the user's yes. Root scale 1.35. Lessons: the big mouth plane needs `noCast:1` (else dark squares beside it) and must cover the drawn mouth line; clothes under a robe need no trim on the outer side. Next: Pip (girl with frog backpack), the Storm (giant + tiny version), open umbrella, city bus stop with rain.
- User said "Build the girl" after seeing Tank (Tank accepted). PIP built 2026-12-30: `engine_ours/pip.js`, `parts_pip.mjs`, `look_pip.js` (5.5 = all three together), picture `last-seat/pip_sheet.jpg`, waiting for the user's yes. Root scale .64. Own 3D eyebrows replace the drawn ones; `H.frog({look,lid,sad})` moves the frog's eyes. Small fault: a seam in the back of the skirt. Next: the Storm (giant + cat-sized), open umbrella, bus stop with rain, then a PC render test.
