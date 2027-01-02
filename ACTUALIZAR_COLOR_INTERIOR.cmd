@echo off
cd /d "%~dp0"
node ACTUALIZAR_COLOR_INTERIOR.js
if errorlevel 1 echo ERROR: No se actualizo el juego.
pause
