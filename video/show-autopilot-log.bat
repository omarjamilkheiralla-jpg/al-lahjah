@echo off
cd /d "%~dp0"
powershell -NoProfile -Command "Get-Content autopilot.log -Tail 40 -Wait"
