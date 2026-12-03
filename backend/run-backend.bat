@echo off
setlocal
cd /d "%~dp0"

where py >nul 2>nul
if errorlevel 1 goto no_python_launcher

py -3.12 --version >nul 2>nul
if errorlevel 1 goto no_python312

if exist ".venv\Scripts\python.exe" goto check_existing_venv
goto create_venv

:check_existing_venv
.venv\Scripts\python.exe -c "import sys; raise SystemExit(0 if sys.version_info[:2] == (3, 12) else 1)"
if not errorlevel 1 goto install_dependencies
echo Existing virtual environment is not Python 3.12. Recreating it safely...
rmdir /s /q .venv

:create_venv
echo Creating the Python 3.12 environment...
py -3.12 -m venv .venv
if errorlevel 1 goto error

:install_dependencies
call .venv\Scripts\activate.bat
echo Installing or checking backend packages...
python -m pip install --upgrade pip
if errorlevel 1 goto error
python -m pip install -r requirements.txt
if errorlevel 1 goto error

echo.
echo Little Corner API starting at http://127.0.0.1:8000
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
exit /b 0

:no_python_launcher
echo Python Launcher was not found. Install Python 3.12 from:
echo https://www.python.org/downloads/release/python-31210/
pause
exit /b 1

:no_python312
echo Python 3.12 is required for this project. Install it alongside other Python versions.
echo https://www.python.org/downloads/release/python-31210/
pause
exit /b 1

:error
echo.
echo Something went wrong while preparing the backend. Check the message above.
pause
exit /b 1
