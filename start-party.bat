@echo off
cd /d "%~dp0"
title POP! PARTY Server
echo ========================================
echo   POP! PARTY Building & Starting...
echo   PC Browser: http://localhost:3001
echo ========================================
call npm run build
if errorlevel 1 (
  echo Build failed!
  pause
  exit /b 1
)
start "" http://localhost:3001
call npm start
pause
