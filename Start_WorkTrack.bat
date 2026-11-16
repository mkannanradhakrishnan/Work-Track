@echo off
title WorkTrack - Employee Attendance & Salary Management System
cls
echo ======================================================================
echo    WORKTRACK - EMPLOYEE ATTENDANCE & SALARY MANAGEMENT SYSTEM
echo ======================================================================
echo.
echo  Starting WorkTrack server on http://localhost:5000 ...
echo.

:: Automatically open browser after 2 seconds once server is ready
start "" cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:5000"

:: Start the full-stack Node.js Express server
npm start
pause
