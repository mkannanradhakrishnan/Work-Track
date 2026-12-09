@echo off
setlocal enabledelayedexpansion
title WorkTrack - Employee Attendance & Salary Management System

:: Ensure working directory is always this project folder
cd /d "%~dp0"
cls

echo ======================================================================
echo    WORKTRACK - EMPLOYEE ATTENDANCE & SALARY MANAGEMENT SYSTEM
echo ======================================================================
echo.

:: 1. Verify Node.js is installed and available in PATH
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not found in your system PATH!
    echo Please install Node.js from https://nodejs.org/ and re-run this script.
    echo.
    pause
    exit /b 1
)

:: 2. Check if server dependencies (including mysql2) exist
if not exist "server\node_modules\mysql2\" (
    echo [SETUP] Installing backend dependencies (MySQL + Express)...
    call npm --prefix server install
    if %errorlevel% neq 0 (
        echo [ERROR] Failed to install server dependencies.
        pause
        exit /b 1
    )
)

:: 3. Free port 5000 if occupied by any stale background process
for /f "tokens=5" %%a in ('netstat -aon 2^>nul ^| findstr /r ":5000 .*LISTENING"') do (
    echo [PORT 5000] Detected existing process (PID %%a). Freeing port 5000...
    taskkill /F /PID %%a >nul 2>&1
    timeout /t 1 /nobreak >nul
)

:: 4. Verify client production build exists
if not exist "client\dist\index.html" (
    echo [BUILD] Building client production bundle...
    call npm --prefix client run build
)

echo.
echo  Starting WorkTrack server on http://localhost:5000 ...
echo  Press Ctrl+C in this window anytime to stop the server.
echo ======================================================================
echo.

:: 5. Automatically launch browser after 2 seconds
start "" cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:5000"

:: 6. Launch server with CALL so CMD prompt remains open even on exit
call npm start

:: 7. If server exits, pause so window never closes without showing logs
echo.
echo ======================================================================
echo  WorkTrack server has stopped.
echo ======================================================================
echo.
pause
