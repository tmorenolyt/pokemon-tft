@echo off
cd /d "%~dp0"
node ACTUALIZAR_FOCO_RONDA1.js
if errorlevel 1 echo ERROR: No se actualizo el juego.
pause
