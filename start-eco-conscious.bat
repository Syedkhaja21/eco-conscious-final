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

REM ---------- 2. Backend: settings file ----------
if not exist "backend\.env" (
  copy "backend\.env.example" "backend\.env" >nul
  echo [i] Created backend\.env - add your AI keys there, e.g. GEMINI_API_KEY=...
  echo.
)

REM ---------- 3. Backend: find Python ----------
set "PY="
py -3 --version >nul 2>nul
if not errorlevel 1 set "PY=py -3"
if defined PY goto have_python
python --version >nul 2>nul
if not errorlevel 1 set "PY=python"
if defined PY goto have_python
echo [!] Python not found - skipping the backend.
echo     The website will still open, but live data, news, community
echo     posts and the AI assistant need the backend.
echo.
goto frontend

:have_python
REM (re)install Python packages on the first run or when requirements.txt changed
fc /b "backend\requirements.txt" "backend\.venv\installed-requirements.txt" >nul 2>nul
if not errorlevel 1 goto start_backend
echo [1/3] Setting up the backend packages - please wait...
if not exist "backend\.venv\Scripts\python.exe" %PY% -m venv "backend\.venv"
"backend\.venv\Scripts\python.exe" -m pip install --upgrade pip >nul
"backend\.venv\Scripts\python.exe" -m pip install -r "backend\requirements.txt"
if errorlevel 1 goto backend_failed
copy /y "backend\requirements.txt" "backend\.venv\installed-requirements.txt" >nul

:start_backend
echo [2/3] Starting the backend on http://127.0.0.1:8000 in a new window...
start "Eco Conscious - Backend" /D "%~dp0backend" cmd /k ".venv\Scripts\python.exe -m uvicorn app.main:app --reload"
goto frontend

:backend_failed
echo [!] Backend setup failed - continuing with the website only.
echo.

REM ---------- 4. Frontend ----------
:frontend
cd /d "%~dp0frontend"
REM (re)install website packages on the first run or when package-lock.json changed
fc /b "package-lock.json" "node_modules\.eco-package-lock.json" >nul 2>nul
if not errorlevel 1 goto run_frontend
echo [3/3] Installing website packages - please wait...
call npm install
if errorlevel 1 goto npm_failed
copy /y "package-lock.json" "node_modules\.eco-package-lock.json" >nul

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
