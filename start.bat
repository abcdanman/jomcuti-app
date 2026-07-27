@echo off
title JomCuti App
echo Starting JomCuti App...
echo.
echo App: http://localhost:3000
echo.
if not exist "%~dp0node_modules" call npm.cmd install --prefix "%~dp0"
start "JomCuti" /D "%~dp0" cmd /k npm.cmd run dev
timeout /t 4 /nobreak >nul
start "" "http://localhost:3000"
