@echo off
setlocal
set "PROJECT_ROOT=%~dp0..\.."
cd /d "%PROJECT_ROOT%" || exit /b 1
echo ========================================
echo Verde - Django Product Catalog
echo ========================================
echo.
call "%~dp0setup.bat"
if errorlevel 1 (
    pause
    exit /b 1
)
echo Opening the project in VS Code or Windows Explorer...
call "%~dp0open-editor.bat"
echo.
echo In Postman Desktop, import:
echo   docs\postman\verde.postman_collection.json
echo   docs\postman\local.postman_environment.json
echo Select the Local environment.
echo.
echo Starting Django server...
echo Server: http://127.0.0.1:8000
echo Leave this window open. Press Ctrl+C to stop the server.
echo.
call "%~dp0run-server.bat" started
exit /b %errorlevel%
