@echo off
setlocal
title Eco Conscious - Create share zip
cd /d "%~dp0"

REM Project folder name (e.g. EarthAware2) and the folder that contains it (e.g. Desktop)
for %%I in ("%~dp0.") do set "PROJ=%%~nxI"
for %%I in ("%~dp0..") do set "PARENT=%%~fI"

REM Timestamp like 2026-12-03_1105 so every zip gets a unique name
for /f %%T in ('powershell -NoProfile -Command "Get-Date -Format yyyy-MM-dd_HHmm"') do set "STAMP=%%T"

set "NAME=%PROJ%_share_%STAMP%"
set "STAGE=%TEMP%\%NAME%"
set "OUT=%PARENT%\%NAME%.zip"

echo ==================================================
echo        Creating a shareable zip of %PROJ%
echo ==================================================
echo.
echo [1/3] Copying project - skipping node_modules, virtual envs,
echo       build output, caches and .env secret files...

if exist "%STAGE%" rmdir /s /q "%STAGE%"
robocopy "%~dp0." "%STAGE%\%PROJ%" /E ^
  /XD node_modules .venv venv .output .wrangler .tanstack .nitro __pycache__ .pytest_cache .git ^
  /XF .env *.pyc installed.ok ^
  /NFL /NDL /NJH /NJS /NP >nul
if errorlevel 8 goto copy_failed

echo [2/3] Zipping...
if exist "%OUT%" del /q "%OUT%"
tar -a -c -f "%OUT%" -C "%STAGE%" "%PROJ%" >nul 2>nul
if not exist "%OUT%" powershell -NoProfile -Command "Compress-Archive -Path '%STAGE%\%PROJ%' -DestinationPath '%OUT%' -Force"
if not exist "%OUT%" goto zip_failed

echo [3/3] Cleaning up the temporary copy...
rmdir /s /q "%STAGE%"

echo.
echo Done! Your zip is ready:
echo   %OUT%
echo.
echo The person you share it with can unzip it and double-click
echo start-eco-conscious.bat - it reinstalls node_modules automatically.
echo.
explorer /select,"%OUT%"
pause
exit /b 0

:copy_failed
echo [X] Copying the project failed.
pause
exit /b 1

:zip_failed
echo [X] Creating the zip failed.
if exist "%STAGE%" rmdir /s /q "%STAGE%"
pause
exit /b 1
