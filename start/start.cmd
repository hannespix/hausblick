@echo off
rem Hausblick: richtet sich beim ersten Mal ein und startet danach.
setlocal
title Hausblick
set "ZIEL=%USERPROFILE%\Hausblick"
set "NODE=node"
node -e "require('node:sqlite')" >nul 2>nul
if not errorlevel 1 goto programm
set "NODE=%ZIEL%\node\node.exe"
if exist "%NODE%" goto programm
set "ART=x64"
set "SUMME=b1ace379282a421fdd144e7b4b6870bec23daba268f8919e3405b307d7c5500e"
if /i "%PROCESSOR_ARCHITECTURE%"=="ARM64" set "ART=arm64"
if /i "%PROCESSOR_ARCHITECTURE%"=="ARM64" set "SUMME=149eaec8839d431e279706dd85edb1d3405571a1f70b40cea217ee6500929ba4"
echo Node.js wird einmalig geladen, das dauert einen Moment ...
if not exist "%ZIEL%\node" mkdir "%ZIEL%\node"
curl -f# -L "https://nodejs.org/dist/v26.15.1/win-%ART%/node.exe" -o "%NODE%.neu"
if errorlevel 1 goto fehler
certutil -hashfile "%NODE%.neu" SHA256 | find /i "%SUMME%" >nul
if errorlevel 1 goto fehler
move /y "%NODE%.neu" "%NODE%" >nul
:programm
if exist "%~dp0programm\mcp\bruecke.mjs" goto start
if not exist "%ZIEL%" mkdir "%ZIEL%"
curl -fsSL "https://hannespix.github.io/hausblick/hausblick.mjs" -o "%ZIEL%\einrichten.mjs"
if errorlevel 1 goto fehler
"%NODE%" "%ZIEL%\einrichten.mjs"
if errorlevel 1 pause
goto :eof
:start
"%NODE%" --disable-warning=ExperimentalWarning "%~dp0programm\mcp\bruecke.mjs"
if errorlevel 1 pause
goto :eof
:fehler
echo.
echo Das hat nicht geklappt. Bitte Internetverbindung pruefen und noch einmal starten.
pause
