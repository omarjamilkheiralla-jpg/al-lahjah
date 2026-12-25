@echo off
rem Called by autopilot.ps1. Makes final.mp4, cover.png and voice.wav in this folder.
cd /d "%~dp0..\.."
call npx remotion render src/poon/index.ts PoonVideo projects\poon-lim\final.mp4 --gl=angle --concurrency=2 --crf=21 --image-format=jpeg --jpeg-quality=94 --timeout=300000
call npx remotion still src/poon/index.ts PoonThumb projects\poon-lim\cover.png --gl=angle --timeout=300000
copy /y public\poon\narration.wav projects\poon-lim\voice.wav
