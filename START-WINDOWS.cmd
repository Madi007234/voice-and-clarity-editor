@echo off
cd /d "%~dp0"
node --version >nul 2>&1
if errorlevel 1 (
  echo Install Node.js 22 or later and run this file again.
  pause
  exit /b 1
)
echo Open http://127.0.0.1:3093
node src/server.js
pause
