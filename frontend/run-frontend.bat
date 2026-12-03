@echo off
setlocal
cd /d "%~dp0"
if not exist node_modules (
  echo Installing frontend packages for the first time...
  npm install
  if errorlevel 1 goto error
  rem Newer npm versions may block esbuild install scripts until explicitly approved.
  npm install-scripts approve esbuild
  if errorlevel 1 goto error
  npm rebuild esbuild
  if errorlevel 1 goto error
)
echo.
echo Website starting at http://localhost:5173
npm run dev
exit /b 0
:error
echo.
echo Something went wrong while preparing the frontend. Check the message above.
pause
exit /b 1
