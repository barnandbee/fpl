@echo off
rem Weekly update. Fetches the latest gameweek, rebuilds the site data and checks it. Does not push.
cd /d "%~dp0"
where git >nul 2>nul || (echo Git is not installed. Get it from https://git-scm.com/download/win and open a new window. & exit /b 1)
py -3 --version >nul 2>nul && (py -3 -X utf8 scripts\update.py %* & exit /b)
python -c "import sys; sys.exit(sys.version_info[0] != 3)" >nul 2>nul && (python -X utf8 scripts\update.py %* & exit /b)
echo Python 3 is not installed. Run this, then open a new window and try again:
echo.
echo   winget install Python.Python.3.13
echo.
exit /b 1
