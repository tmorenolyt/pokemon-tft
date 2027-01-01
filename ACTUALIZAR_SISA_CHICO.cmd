@echo off
cd /d "%~dp0"
node ACTUALIZAR_SISA_CHICO.js
if errorlevel 1 echo ERROR: Lee el mensaje anterior.
pause
