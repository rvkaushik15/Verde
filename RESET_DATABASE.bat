@echo off
setlocal
cd /d "%~dp0" || exit /b 1
call "%~dp0setup.bat" --reset-database
set "RESET_STATUS=%errorlevel%"
pause
exit /b %RESET_STATUS%
