@echo off
setlocal
set "PROJECT_ROOT=%~dp0..\.."
cd /d "%PROJECT_ROOT%" || exit /b 1
if /i "%~1"=="--reset-database" (
    echo Stop the Django server before resetting. This removes local registrations and catalog changes.
    choice /c YN /n /m "Are you sure you want to reset the local assessment database? Y/N "
    if errorlevel 3 goto failed
    if errorlevel 2 goto cancelled
    if not errorlevel 1 goto cancelled
)

echo Checking Python...
set "ASSESSMENT_PYTHON=.venv\Scripts\python.exe"
if exist "%ASSESSMENT_PYTHON%" goto validate_venv

where py >nul 2>&1
if errorlevel 1 goto try_python
py -3 -c "import sys; sys.exit(sys.version_info < (3, 11))" >nul 2>&1
if errorlevel 1 goto try_python
echo Creating the local virtual environment...
py -3 -m venv .venv
if errorlevel 1 goto failed
goto validate_venv

:try_python
where python >nul 2>&1
if errorlevel 1 goto missing_python
python -c "import sys; sys.exit(sys.version_info < (3, 11))" >nul 2>&1
if errorlevel 1 goto missing_python
echo Creating the local virtual environment...
python -m venv .venv
if errorlevel 1 goto failed

:validate_venv
"%ASSESSMENT_PYTHON%" -c "import sys; sys.exit(sys.version_info < (3, 11))"
if errorlevel 1 (
    echo The existing .venv needs Python 3.11 or newer. Rename .venv and run start.bat again.
    exit /b 1
)
echo Python detected.

echo Installing dependencies from the bundled wheels...
"%ASSESSMENT_PYTHON%" -m pip --disable-pip-version-check install --no-index --no-cache-dir --find-links "%PROJECT_ROOT%\vendor\wheels" -r requirements.txt
if errorlevel 1 goto failed

if not exist "data\." mkdir "data"
if errorlevel 1 goto failed
if /i "%~1"=="--reset-database" (
    if exist "data\db.sqlite3-journal" goto database_busy
    if exist "data\db.sqlite3-wal" goto database_busy
    if exist "data\db.sqlite3-shm" goto database_busy
    "%ASSESSMENT_PYTHON%" -c "from pathlib import Path; Path('data/db.sqlite3').unlink(missing_ok=True)"
    if errorlevel 1 goto database_busy
)
echo Running migrations...
"%ASSESSMENT_PYTHON%" manage.py migrate --noinput
if errorlevel 1 goto failed
echo Loading sample e-commerce data...
"%ASSESSMENT_PYTHON%" manage.py seed_items
if errorlevel 1 goto failed
if /i "%~1"=="--reset-database" echo Local database reset successfully.
echo Setup completed successfully.
exit /b 0

:cancelled
echo Reset cancelled.
exit /b 0

:database_busy
echo Could not reset data\db.sqlite3. Close the server and any SQLite tools before trying again.
exit /b 1

:missing_python
echo Python 3.11 or newer is required. Install Python for Windows with the Python launcher or PATH option.
exit /b 1

:failed
echo Setup failed. See the error above.
exit /b 1
