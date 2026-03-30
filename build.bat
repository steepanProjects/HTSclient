@echo off
echo Building HTS-Client Installer...
echo.

echo Step 1: Installing dependencies...
call npm install
if %errorlevel% neq 0 (
    echo Failed to install dependencies
    pause
    exit /b %errorlevel%
)

echo.
echo Step 2: Packaging Electron app...
call npm run package
if %errorlevel% neq 0 (
    echo Failed to package application
    pause
    exit /b %errorlevel%
)

echo.
echo Step 3: Creating installer with Inno Setup...

if not exist "C:\Program Files (x86)\Inno Setup 6\ISCC.exe" (
    echo ERROR: Inno Setup not found!
    echo Please install Inno Setup from: https://jrsoftware.org/isdl.php
    pause
    exit /b 1
)

"C:\Program Files (x86)\Inno Setup 6\ISCC.exe" setup.iss
if %errorlevel% neq 0 (
    echo Failed to create installer
    pause
    exit /b %errorlevel%
)

echo.
echo ========================================
echo BUILD COMPLETE!
echo ========================================
echo Installer created: installer\HTS-Client-Setup.exe
echo.
pause
