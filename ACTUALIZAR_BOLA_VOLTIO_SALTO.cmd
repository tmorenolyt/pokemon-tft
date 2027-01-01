@echo off
cd /d "%~dp0"
node ACTUALIZAR_BOLA_VOLTIO_SALTO.js
if errorlevel 1 echo ERROR: Lee el mensaje anterior antes de continuar.
pause
