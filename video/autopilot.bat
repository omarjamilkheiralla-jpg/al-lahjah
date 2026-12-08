@echo off
rem Starts the autopilot and keeps it running forever (restarts it after updates or crashes).
cd /d "%~dp0"
:loop
powershell -NoProfile -ExecutionPolicy Bypass -File autopilot.ps1
if errorlevel 3 ( timeout /t 3 /nobreak >nul & goto loop )
if errorlevel 1 ( timeout /t 30 /nobreak >nul & goto loop )
