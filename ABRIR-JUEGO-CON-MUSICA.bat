@echo off
setlocal
set "CHROME=C:\Program Files\Google\Chrome\Application\chrome.exe"
set "CHROME86=C:\Program Files (x86)\Google\Chrome\Application\chrome.exe"
set "EDGE=C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
set "EDGE64=C:\Program Files\Microsoft\Edge\Application\msedge.exe"
if exist "%CHROME%" (
    start "" "%CHROME%" --autoplay-policy=no-user-gesture-required "%~dp0index.html"
    exit /b
)
if exist "%CHROME86%" (
    start "" "%CHROME86%" --autoplay-policy=no-user-gesture-required "%~dp0index.html"
    exit /b
)
if exist "%EDGE%" (
    start "" "%EDGE%" --autoplay-policy=no-user-gesture-required "%~dp0index.html"
    exit /b
)
if exist "%EDGE64%" (
    start "" "%EDGE64%" --autoplay-policy=no-user-gesture-required "%~dp0index.html"
    exit /b
)
start "" "%~dp0index.html"
