@echo off
setlocal
title Eco Conscious
cd /d "%~dp0"

echo ==================================================
echo              Starting Eco Conscious
echo ==================================================
echo.

REM ---------- 1. Check Node.js ----------
where node >nul 2>nul
if errorlevel 1 goto no_node

REM ---------- 2. Backend: find Python ----------
set "PY="
py -3 --version >nul 2>nul
if not errorlevel 1 set "PY=py -3"
if defined PY goto have_python
python --version >nul 2>nul
if not errorlevel 1 set "PY=python"
if defined PY goto have_python
echo [!] Python not found - skipping the backend.
echo     The website will still open, but news, community posts
echo     and the live AQI check need the backend.
echo.
goto frontend

:have_python
if exist "backend\.venv\installed.ok" goto start_backend
echo [1/3] Setting up the backend - first run only, please wait...
if not exist "backend\.venv\Scripts\python.exe" %PY% -m venv "backend\.venv"
"backend\.venv\Scripts\python.exe" -m pip install --upgrade pip >nul
"backend\.venv\Scripts\python.exe" -m pip install -r "backend\requirements.txt"
if errorlevel 1 goto backend_failed
echo ok> "backend\.venv\installed.ok"

:start_backend
echo [2/3] Starting the backend on http://127.0.0.1:8000 in a new window...
start "Eco Conscious - Backend" /D "%~dp0backend" cmd /k ".venv\Scripts\python.exe -m uvicorn app.main:app --reload"
goto frontend

:backend_failed
echo [!] Backend setup failed - continuing with the website only.
echo.

REM ---------- 3. Frontend ----------
:frontend
cd /d "%~dp0frontend"
if exist "node_modules\" goto run_frontend
echo [3/3] Installing website packages - first run only, please wait...
call npm install
if errorlevel 1 goto npm_failed

:run_frontend
echo.
echo Website: http://localhost:8080
echo Keep this window open. Press Ctrl+C to stop.
echo.
REM open the browser after the dev server has had a few seconds to start
start "" /min cmd /c "timeout /t 8 /nobreak >nul & start http://localhost:8080"
call npm run dev
goto end

:no_node
echo [X] Node.js is not installed.
echo     Download it from https://nodejs.org - LTS version, then run this file again.
pause
exit /b 1

:npm_failed
echo [X] npm install failed. Check your internet connection and try again.
pause
exit /b 1

:end
pause
