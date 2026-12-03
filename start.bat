@echo off
setlocal
cd /d "%~dp0"

where py >nul 2>nul
if errorlevel 1 goto no_python_launcher

where node >nul 2>nul
if errorlevel 1 goto no_node

start "Little Corner - API" /D "%~dp0backend" cmd /k run-backend.bat
start "Little Corner - Web" /D "%~dp0frontend" cmd /k run-frontend.bat

echo.
echo Little Corner is starting in two terminal windows.
echo When Vite is ready, open http://localhost:5173
goto finished

:no_python_launcher
echo Python Launcher was not found.
echo Install Python 3.12 and enable the Python Launcher during setup.
echo https://www.python.org/downloads/release/python-31210/
pause
exit /b 1

:no_node
echo Node.js was not found.
echo Install the LTS version from https://nodejs.org/
pause
exit /b 1

:finished
pause
exit /b 0
