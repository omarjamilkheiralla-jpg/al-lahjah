@echo off
schtasks /End /TN "UnlikelyTrueAutopilot" >nul 2>&1
schtasks /Delete /TN "UnlikelyTrueAutopilot" /F
echo Autopilot removed from startup. (If a window is still open, close it.)
pause
