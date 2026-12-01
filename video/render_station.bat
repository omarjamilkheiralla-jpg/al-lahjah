cd /d "%~dp0"
npx remotion render src/index.ts StationVideo out\station_v1.mp4 --gl=angle --concurrency=2 --crf=16 --image-format=jpeg --jpeg-quality=95 --timeout=300000
npx remotion still src/index.ts StationThumb out\station_thumb.png
