@echo off
rem Started by the "WSS price scraper" scheduled task. Stays running and checks prices at each RUN_AT time.
cd /d "%~dp0.."
if not exist "..\logs" mkdir "..\logs"
rem keep one old log once the current one passes 5 MB
for %%F in ("..\logs\scraper.log") do if %%~zF GTR 5000000 move /y "..\logs\scraper.log" "..\logs\scraper.old.log" >nul
set PLAYWRIGHT_BROWSERS_PATH=%~dp0..\..\browsers
node --env-file=.env --import tsx src/main.ts %* >> "..\logs\scraper.log" 2>&1
