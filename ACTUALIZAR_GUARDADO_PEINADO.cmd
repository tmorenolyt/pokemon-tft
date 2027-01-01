@echo off
cd /d "%~dp0"
node ACTUALIZAR_GUARDADO_PEINADO.js
if errorlevel 1 echo ERROR: Lee el mensaje anterior.
pause
