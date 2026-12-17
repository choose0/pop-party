@echo off
cd /d "%~dp0"
title POP! PARTY Server
echo ========================================
echo   POP! PARTY Server Starting...
echo   PC Browser: http://localhost:3001
echo ========================================
start "" http://localhost:3001
call npm start
pause
