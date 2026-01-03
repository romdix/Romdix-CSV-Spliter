@echo off
title Romdix CSV Splitter
echo Starting Romdix CSV Splitter...
echo Please wait while the server initializes...

cd server
start /B node server.js
timeout /t 2 >nul
start http://localhost:3000

echo.
echo Application is running!
echo Close this window to stop the application.
echo.
pause
taskkill /IM node.exe /F
