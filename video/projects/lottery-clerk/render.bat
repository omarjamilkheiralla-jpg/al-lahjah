@echo off
rem Called by autopilot.ps1 / render_queue.bat. Makes final.mp4, cover.png and voice.wav in this folder.
cd /d "%~dp0..\.."
call npx remotion render src/index.ts LotteryVideo projects\lottery-clerk\final.mp4 --gl=angle --concurrency=2 --crf=16 --image-format=jpeg --jpeg-quality=95 --timeout=300000
call npx remotion still src/index.ts LotteryThumb projects\lottery-clerk\cover.png
copy /y public\lottery\narration.wav projects\lottery-clerk\voice.wav
