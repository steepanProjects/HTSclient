@echo off
echo Building HTS-Client...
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
echo Make sure Inno Setup is installed and in your PATH
echo If not installed, download from: https://jrsoftware.org/isdl.php
echo.

"C:\Program Files (x86)\Inno Setup 6\ISCC.exe" setup.iss
if %errorlevel% neq 0 (
    echo Failed to create installer. Make sure Inno Setup is installed.
    echo Download from: https://jrsoftware.org/isdl.php
    pause
    exit /b %errorlevel%
)

echo.
echo Build complete! Installer is in the 'installer' folder.
pause
