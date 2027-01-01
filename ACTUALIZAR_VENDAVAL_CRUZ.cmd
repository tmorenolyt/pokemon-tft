@echo off
cd /d "%~dp0"
node ACTUALIZAR_VENDAVAL_CRUZ.js
if errorlevel 1 echo ERROR: No se actualizo el juego.
pause
