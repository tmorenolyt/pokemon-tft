@echo off
cd /d "%~dp0"
node ACTUALIZAR_BOTONES_MENU.js
if errorlevel 1 (
 echo Revisa el mensaje anterior.
 pause
 exit /b 1
)
pause
