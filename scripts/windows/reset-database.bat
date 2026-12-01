@echo off
setlocal
set "PROJECT_ROOT=%~dp0..\.."
cd /d "%PROJECT_ROOT%" || exit /b 1
call "%~dp0setup.bat" --reset-database
set "RESET_STATUS=%errorlevel%"
pause
exit /b %RESET_STATUS%
