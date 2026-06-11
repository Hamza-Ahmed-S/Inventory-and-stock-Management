@echo off
title StockPro
color 0A

echo.
echo  ==========================================
echo    StockPro - Trading Management System
echo  ==========================================
echo.

where node >nul 2>&1
if errorlevel 1 (
    echo  [ERROR] Node.js is not installed on this computer.
    echo.
    echo  Please download and install Node.js from:
    echo  https://nodejs.org  (download the LTS version)
    echo.
    echo  After installing, double-click this file again.
    pause
    exit /b 1
)

echo  [*] Installing server (first time only)...
call npm install -g serve >nul 2>&1

echo  [*] Starting StockPro, please wait...
echo.
echo  Your browser will open automatically.
echo  To stop the app, close this window.
echo.

start "" cmd /c "timeout /t 3 >nul && start http://localhost:3000"
serve -s . -l 3000
