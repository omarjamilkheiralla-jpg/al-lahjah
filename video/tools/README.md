# Unlikely True – automatic checks (tools/qa.py)

Run before anything is shown or uploaded. Exit code 1 = FAIL = do not ship.

1. `python3 tools/qa.py script projects/<video>`   – hook length, no "..." or dashes, every number is in SOURCES.md
2. `python3 tools/qa.py frames <stills folder>`    – too dark, flat, damaged or duplicate shots
3. `python3 tools/qa.py audio <voice.wav> <video.mp4>` – clipping, quiet, silent gaps, length match
4. `python3 tools/qa.py video <video.mp4> --shorts` – size, fps, length, black or frozen sections
5. `python3 tools/qa.py upload projects/<video>`    – title, description, tags, pinned comment, cover

Human approval stays: the user approves (a) the script, (b) the stills, (c) the final watch.
The checks cannot hear or watch motion; they only catch measurable mistakes.
