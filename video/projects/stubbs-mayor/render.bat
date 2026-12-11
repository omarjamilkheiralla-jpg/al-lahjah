@echo off
rem Called by autopilot.ps1. Makes final.mp4, cover.png and voice.wav in this folder.
cd /d "%~dp0..\.."
call npx remotion render src/index.ts StubbsVideo projects\stubbs-mayor\final.mp4 --gl=angle --concurrency=2 --crf=18 --image-format=jpeg --jpeg-quality=92 --timeout=300000
call npx remotion still src/index.ts StubbsThumb projects\stubbs-mayor\cover.png
copy /y public\stubbs\narration.wav projects\stubbs-mayor\voice.wav
