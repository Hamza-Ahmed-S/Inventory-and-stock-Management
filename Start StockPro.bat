@echo off
title StockPro - Dev Server
color 0A

echo.
echo  ==========================================
echo    StockPro - Trading Management System
echo  ==========================================
echo.

:: Check if node_modules exists, install if not
if not exist "node_modules\" (
    echo  [*] First time setup - Installing dependencies...
    echo      This may take a few minutes, please wait.
    echo.
    call npm install
    if errorlevel 1 (
        echo.
        echo  [ERROR] Failed to install dependencies.
        echo  Make sure Node.js is installed: https://nodejs.org
        pause
        exit /b 1
    )
    echo.
    echo  [OK] Dependencies installed successfully!
    echo.
)

echo  [*] Starting StockPro dev server...
echo  [*] Opening in your browser at http://localhost:3000
echo.
echo  To stop the server, close this window.
echo.

set BROWSER=none
start "" cmd /c "timeout /t 5 >nul && start http://localhost:3000"
npm start
