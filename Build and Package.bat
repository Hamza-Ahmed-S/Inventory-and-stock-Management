@echo off
title StockPro - Build & Package
color 0B

echo.
echo  ==========================================
echo    StockPro - Build and Package for Client
echo  ==========================================
echo.

:: Check Node.js
where node >nul 2>&1
if errorlevel 1 (
    echo  [ERROR] Node.js is not installed.
    echo  Download from: https://nodejs.org
    pause
    exit /b 1
)

:: Install dependencies if needed
if not exist "node_modules\" (
    echo  [*] Installing dependencies...
    call npm install
    if errorlevel 1 (
        echo  [ERROR] npm install failed.
        pause
        exit /b 1
    )
)

:: Build the app
echo  [*] Building StockPro...
echo      Please wait, this takes about 30 seconds...
echo.
call npm run build
if errorlevel 1 (
    echo.
    echo  [ERROR] Build failed. Check errors above.
    pause
    exit /b 1
)

echo.
echo  [OK] Build successful!
echo.

:: Copy the client launcher into build folder
echo  [*] Adding launcher to build folder...
copy /Y "client-launcher.bat" "build\Start StockPro.bat" >nul
echo  [OK] Launcher added!
echo.

:: Delete old zip if exists
if exist "StockPro.zip" del "StockPro.zip"

:: Create zip using PowerShell
echo  [*] Creating StockPro.zip...
powershell -Command "Compress-Archive -Path 'build\*' -DestinationPath 'StockPro.zip'"

echo.
echo  ==========================================
echo   DONE! StockPro.zip is ready to send!
echo  ==========================================
echo.
echo  Location: %CD%\StockPro.zip
echo.
pause
