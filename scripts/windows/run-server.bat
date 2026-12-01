@echo off
setlocal
set "PROJECT_ROOT=%~dp0..\.."
cd /d "%PROJECT_ROOT%" || exit /b 1
if /i "%~1"=="started" goto serve
call "%~dp0setup.bat"
if errorlevel 1 (
    pause
    exit /b 1
)
:serve
".venv\Scripts\python.exe" manage.py runserver 127.0.0.1:8000
set "RUN_STATUS=%errorlevel%"
if not "%RUN_STATUS%"=="0" pause
exit /b %RUN_STATUS%
