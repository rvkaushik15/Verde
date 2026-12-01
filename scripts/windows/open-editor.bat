@echo off
setlocal
set "PROJECT_ROOT=%~dp0..\.."
cd /d "%PROJECT_ROOT%" || exit /b 1
where code >nul 2>&1
if errorlevel 1 (
    explorer .
) else (
    call code .
)
exit /b 0
