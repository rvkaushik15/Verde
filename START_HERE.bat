@echo off
setlocal
cd /d "%~dp0" || exit /b 1
echo ========================================
echo Django Backend Candidate Assessment
echo ========================================
echo.
call "%~dp0setup.bat"
if errorlevel 1 (
    pause
    exit /b 1
)
echo Opening the project in VS Code or Windows Explorer...
call "%~dp0OPEN_CODE.bat"
echo.
echo In Postman Desktop, import:
echo   project\postman\Django_Backend_Assessment.postman_collection.json
echo   project\postman\Local.postman_environment.json
echo Select the Local environment. See CANDIDATE_INSTRUCTIONS.txt beside the outer START_HERE.bat.
echo.
echo Starting Django server...
echo Server: http://127.0.0.1:8000
echo Leave this window open. Press Ctrl+C to stop the server.
echo.
call "%~dp0RUN_SERVER.bat" started
exit /b %errorlevel%
