@echo off
title JomCuti App
echo Starting JomCuti App...
echo.
echo App: http://localhost:3000
echo.
start "JomCuti" cmd /k "cd /d "%~dp0" && npm run dev"
timeout /t 4 /nobreak >nul
start "" "http://localhost:3000"
