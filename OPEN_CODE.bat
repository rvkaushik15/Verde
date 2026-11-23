@echo off
setlocal
cd /d "%~dp0" || exit /b 1
where code >nul 2>&1
if errorlevel 1 (
    explorer .
) else (
    call code .
)
exit /b 0
