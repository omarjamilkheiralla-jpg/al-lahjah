# THE LAST SEAT: everything a new chat must know (written 2026-12-31)
This channel now has its OWN chat. The old chat ("Unlikely True") keeps Unlikely True only. Read this file, `CHANNEL.md`, `last-seat/SCRIPT.md`, `moon/SCRIPT.md`, `/CLAUDE.md` (from "SECOND CHANNEL" to the end, plus "How to talk to the user") and `video/MISTAKES/LOG.md` (from 2026-12-30) before doing anything.

## How this user wants you to be
- They do not program. Short plain words, answer first, one command per code block, commands start with `cd C:\Users\jamil\al-lahjah`. They type fast with many typos: read for the meaning.
- They want work done, not questions. Decide, do, report. No swarm of agents ("no just one agent").
- Always say what was NOT checked (you see still pictures, not motion; you cannot hear).
- Look at your own pictures and fix faults before showing them.
- Never render on their laptop unless they say so. Never post before they have seen it and said OK.
- Never commit the paid engine, its zip, other paid skills or `aura-eyes.mp3`: the repository is public. No keys or personal details in files.

## The idea
Animated 3D shorts, Roblox-like block characters, one neon bus stop at night. Someone new takes the last seat (yellow, right). Mo says ONE word and does one tiny move with a huge effect. The loser becomes tiny and cute and joins the bench, so the bench fills up. The bus never comes. Every episode hides a frog. The last line ("And that's why...") runs into the first line. Later secret: Pip is stronger than Mo.
User feedback that made this: first film was "nice" but "too much effort", "some lags and colliding here and there", and "it doesn't feel original". They want comments and retention: the frog question was their idea.
Other enemies offered: Time, Gravity, Monday, Mo's own shadow. Other directions offered: aura for small daily problems; the villain's side.

## Characters (all approved by the user one by one) -> `engine_ours/`
- **Mo** `mo.js`, `parts_mo.mjs`: sleepy, big yellow raincoat, hood, broken black umbrella (galaxy inside when open), cracker in his mouth, green boots.
- **Pip** `pip.js`: small brave girl, red skirt, dotted boots, green frog backpack (its eyes move).
- **Tank** `tank.js`: giant boxing champion, purple robe, gold belt (episode 1).
- **The Storm** `storm.js`: `storm()` giant cloud face; `miniStorm()` = the baby cloud on the bench. In `miniStorm.expr` a NEGATIVE smile is a smile.
- **The Moon** `moon.js`, `parts_moon.mjs`: tired face, knitted nightcap with patch, knitted slippers, craters, tiny flag. In `moon.expr` a POSITIVE smile is a smile.
- **Bus stop** `street.js`: neon street, mirror in the wet ground, rain with a clock, sky moods; `skyMoon.value=0` hides the moon painted in the sky.
- Films: `film_seat.js` (episode 1), `film_moon.js` (episode 2). `look_*.js` = close looks at one character.

## State
- **Episode 1 "He took the wrong seat"**: finished, 40.75 s. Clean film on release `video-aura-last-seat` (`final.mp4`, no song, no frog text). The version to post has the frog texts and our own music: Buffer asset 6b3601dd2a84d7a27120f070, public file https://buffer-media-uploads.s3.amazonaws.com/6b1516db2f5b95e400b1d77f/6b3601dd2a84d7a27120f070 . The user approved it ("Schedule for 1 AM" = 2027-01-01 01:00 Dubai) and said "i will do it": they upload it themselves in YouTube Studio. UNKNOWN whether they managed (their download window was a problem; a PowerShell curl command to the Desktop was given).
- **Episode 2 "The Moon took his seat"**: built, 26 s, 13 shots, sound finished (`moon/sound_final.m4a`), Moon and baby cloud reworked with much more detail on request. NOT rendered. User: "build but dont render unless i say so". Last question from them: "can you check if i render will it crash or what". Pictures: `moon/moon_sheet.jpg`, `moon/babies_sheet.jpg`.
- **Render episode 2 only after their yes**: add `{"id":"aura-moon","project":"projects/aura-channel/moon","date":"2027-03-02","status":"queued","approved":{},"youtube_id":null}` to `video/engine/queue.json`, push; the laptop's autopilot renders it and uploads release `video-aura-moon`. Put `ep2-test` in `moon/RERENDER` first for a 3.5 s test (14.75-16.75 and 20.75-22.25), then `ep2-1` for the whole film. Progress: `progress.txt` on release `autopilot-status`. Afterwards check every shot, `check.mjs` (jumps), `video/tools/qa.py audio`, then send the link.
- Title, pinned comment and frog answer for episode 2: `moon/SCRIPT.md`. Texts FIND THE SECRET FROG and WHO GUARDS THE SKY NOW? are already in the film.
- Channel: name, handle ideas, bio, texts in `CHANNEL.md`; profile picture `last-seat/profile.jpg` (Mo on purple, the user asked for "simpler, more clear, higher quality").

## Posting
- Buffer: org 6b1516db2f5b95e400b1d77f, YouTube channel "The Last Seat" id 6b35ff6bff36e1dda2544319. Uploading files works, but automatic YouTube posts were REFUSED (free plan) on 2026-12-31. So the user posts in YouTube Studio (free scheduling). Try `create_post` again before promising anything.
- Our own music is used, not Aura Eyes (owned by BRUTAL and MOG).
- Do not set the AI label unless the user asks; the description says "Made with AI tools".

## The laptop
- RX 6800M, 15 GB memory, Dubai time. It crashed or switched off during the full-load renders on 2026-12-30/31, and once at 12:16 on 2026-12-31 while idle. It rendered fine with the gentle settings (1 browser, 0.3 s rest per picture). User says it is cold and charging. Cause unknown; asked for this list and never got it: `Get-WinEvent` ids 41, 42, 86, 109, 1001, 1074, 6008.
- Their Downloads folder is broken; the engine zip is on the Desktop.

## Working in the cloud
- The engine is NOT in the repository. To make test pictures a new chat needs the user's `aura-reel-skill.zip` attached once. Then `cloud_tools/setup_engine.sh <zip> <scratch dir>` and `cloud_tools/stills.sh`. Building, writing and sound mixing scripts work without it only partly (`sound.mjs` is in the engine).
- Voices: `cloud_tools/tts.py` (Gemini, network secret already on the environment, about 10 requests a day). Voices used: narrator Zubenelgenubi, Mo Enceladus, Pip Leda, Tank Fenrir, Storm and Moon Algenib, baby cloud Puck.
- Music: `music/make_theme.py` (episode 1), `music/make_moon.py` (episode 2), 128 BPM; `music/mix.py` lays music under the voices.
- Two chats share one repository and one branch (`claude/magical-cannon-9igec5`, the laptop only listens to this one). Fetch and merge before every push. This chat touches only `video/projects/aura-channel/`, its own queue entries, and its own lines in CLAUDE.md and the mistakes log.

## Lessons (details in the mistakes log)
Check frame 0 and the first and last frame of every shot, the middle of every slow light change, and 6 pictures per second in fast moves. Light from straight ahead hides detail: put it high and to the side. Keep captions off mouths. Test glow at full size. Silence from the laptop does not mean it is rendering.

## What the user said, in order (their words)
"this is a new channel for these types of videos make a new script" / "Build Mo" / "Build Tank" / "Build the girl" / "Build the Storm" / "Build the bus stop" / "just make the video whats the problem" / "it is nice... but too much effort to get it done and some lags and colliding here and there but its alright now my concern is that it doesnt feel original i want you give me ideas to make this unique or special" / "i want something for viewers to comment i want retention this episode is nice just add comment if you found the secret frog and give me info to start channel" / "give me a pf picture" / "how about a simpler more clear and higher quality picture" / "cant you upload by yourself?" / "why cant you put the song" / "i cant open my phone now can you find a way" / "Schedule for 1 AM" / "i will do it" / "write new script" / "build but dont render unless i say so" / "just make the baby cloud and moon more detailed" / "can you check if i render will it crash or what" / "make everything related to the last seat in a new branch of this chat, separate it from unlikely true, all previous info there with nothing missing"
