@echo off
cd /d "%~dp0"
node ACTUALIZAR_EFECTOS_FIN_RONDA.js
if errorlevel 1 echo ERROR: No se actualizo el juego.
pause
