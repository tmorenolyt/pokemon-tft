@echo off
cd /d "%~dp0"
node ACTUALIZAR_ACOMPANANTES.js
if errorlevel 1 (
 echo Revisa el mensaje anterior.
 pause
 exit /b 1
)
pause
