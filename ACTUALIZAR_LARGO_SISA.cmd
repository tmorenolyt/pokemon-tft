@echo off
cd /d "%~dp0"
node ACTUALIZAR_LARGO_SISA.js
if errorlevel 1 echo ERROR: Lee el mensaje anterior.
pause
