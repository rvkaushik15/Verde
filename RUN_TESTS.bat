@echo off
setlocal
cd /d "%~dp0" || exit /b 1
call "%~dp0setup.bat"
if errorlevel 1 (
    pause
    exit /b 1
)
".venv\Scripts\python.exe" manage.py test
set "TEST_STATUS=%errorlevel%"
if "%TEST_STATUS%"=="0" (
    echo Assessment tests passed.
) else (
    echo Assessment tests failed.
)
pause
exit /b %TEST_STATUS%
