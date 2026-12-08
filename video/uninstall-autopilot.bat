@echo off
powershell -NoProfile -Command "Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*autopilot.ps1*' -and $_.ProcessId -ne $PID } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }" 2>nul
del "%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\UnlikelyTrueAutopilot.vbs" 2>nul
schtasks /Delete /TN "UnlikelyTrueAutopilot" /F >nul 2>&1
echo Autopilot stopped and removed from startup.
pause
