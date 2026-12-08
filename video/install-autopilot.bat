@echo off
rem ONE-TIME setup: makes the autopilot start by itself (hidden) every time you log in to Windows, and starts it now.
cd /d "%~dp0"
rem stop any old autopilot window first
powershell -NoProfile -Command "Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*autopilot.ps1*' -and $_.ProcessId -ne $PID } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }"
schtasks /Delete /TN "UnlikelyTrueAutopilot" /F >nul 2>&1
schtasks /Create /TN "UnlikelyTrueAutopilot" /TR "wscript.exe %~dp0autopilot-hidden.vbs" /SC ONLOGON /F
schtasks /Run /TN "UnlikelyTrueAutopilot"
echo.
echo Done. The autopilot now runs by itself in the background and starts at every login.
echo You never have to start it again. To watch what it does, double-click show-autopilot-log.bat
pause
