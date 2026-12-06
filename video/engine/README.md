# Unlikely True engine: one Short per day, no mistakes

## The weekly rhythm (about 1 hour of your time per week)
1. Claude writes 7 scripts with sources (`projects/<name>/script_lines.json`, `SOURCES.md`, `UPLOAD.md`). Each passes `tools/qa.py script` and `upload` before you see it.
2. You read the 7 scripts. Approve the good ones yourself: `python engine\engine.py approve <id> script`
3. Claude builds half-size stills for each (`projects/<name>/stills/`); the frames gate checks them. You look, then approve: `... approve <id> stills`
4. `python engine\engine.py render-bat` makes `render_queue.bat`. Double-click it before bed: your PC renders every approved video overnight (each project needs a `render.bat`, final goes to `projects/<name>/final.mp4`, voice to `voice.wav`, cover to `cover.png`).
5. `python engine\engine.py check` runs the video and audio gates. You watch each final once, then `... approve <id> final`.
6. `python engine\engine.py upload <id>` is a dry run (shows title and time). `--go` schedules it on YouTube for its day.

## Hard stops (cannot be bypassed from the command line)
- one video per day: the engine refuses a second video on the same date, in the queue AND on your YouTube account
- no upload without 3 human approvals and all gates PASS
- approvals only work when a person types at a keyboard and types APPROVE
- never uploads the same video twice; dates must be in the future

## One-time setup for uploading
1. `pip install google-api-python-client google-auth-oauthlib`
2. Google Cloud console: new project, enable "YouTube Data API v3", create OAuth client "Desktop app", download as `engine/secrets/client_secret.json` (never committed).
3. First `--go` opens a browser once for you to sign in.
4. IMPORTANT: videos uploaded by a new unverified API project are forced to PRIVATE by YouTube, so scheduled publishing may not go public until Google audits the project. If that happens, use the same engine up to `upload` (dry run), then drag the files into YouTube Studio and use its Schedule box with the date/time the engine printed.
5. Edit `engine/config.json` for publish time and time zone (default 17:00, +04:00).
6. The API cannot pin comments: the engine prints the pinned comment for you to paste.

## Connecting YouTube so Claude can schedule from its side
Best way: add a scheduler connector in claude.ai (Settings > Connectors): Buffer, Metricool or Windsor.ai (all list YouTube). Sign in to your YouTube channel inside it once. Those apps are already approved by Google, so their uploads avoid the "forced private" limit of a home-made API key. Claude then schedules approved videos through the connector, one per day. The engine's approvals and gates still come first.
Fallback: the Google API key route above (engine upload --go on your PC).

## Posting time
Default 16:00 US Eastern (-05:00). Sources: Buffer 1.8M-video study (Fri 4/6/7 pm), SocialPilot (Fri 4-7 pm). Replace with your own channel's best hour after 2-3 weeks of data.

## Limits (honest)
- Cloud cannot render the final video (no GPU); your PC does it.
- Each video type is built by hand so far; a reusable template (one world, new script in, video out) is the next big step to raise the number of videos per week.
- Gates catch what can be measured, not whether a story is interesting.
