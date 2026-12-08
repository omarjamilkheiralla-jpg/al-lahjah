@echo off
rem ONE-TIME setup (no admin rights needed): the autopilot starts hidden at every Windows login, and starts now.
cd /d "%~dp0"
set "STARTUP=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup"
set "LAUNCHER=%STARTUP%\UnlikelyTrueAutopilot.vbs"
echo Stopping any old autopilot...
powershell -NoProfile -Command "Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*autopilot.ps1*' -and $_.ProcessId -ne $PID } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }" 2>nul
schtasks /Delete /TN "UnlikelyTrueAutopilot" /F >nul 2>&1
echo Creating the startup launcher...
> "%LAUNCHER%" echo Set sh = CreateObject("WScript.Shell")
>> "%LAUNCHER%" echo sh.Run "wscript.exe ""%~dp0autopilot-hidden.vbs""", 0, False
if not exist "%LAUNCHER%" (
  echo.
  echo FAILED: could not create %LAUNCHER%
  echo Tell Claude exactly what you see above.
  pause
  exit /b 1
)
echo Starting the autopilot now...
del autopilot.started >nul 2>&1
wscript.exe "%~dp0autopilot-hidden.vbs"
timeout /t 12 /nobreak >nul
findstr /C:"autopilot started" autopilot.log >nul 2>&1
if errorlevel 1 (
  echo.
  echo NOT CONFIRMED: the autopilot did not write to autopilot.log yet.
  echo Wait one minute, then double-click show-autopilot-log.bat. If it stays empty, tell Claude.
) else (
  echo.
  echo CONFIRMED: the autopilot is running in the background and will start by itself at every login.
  echo You never have to start it again. To watch it, double-click show-autopilot-log.bat
)
pause
