@echo off
cd /d "%~dp0"
node ACTUALIZAR_CHARM_ATAQUES.js
if errorlevel 1 echo ERROR: No se actualizo el juego.
pause
