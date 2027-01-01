@echo off
cd /d "%~dp0"
node ACTUALIZAR_TRAGAMISIL_V10.js
if errorlevel 1 echo ERROR: Lee el mensaje anterior.
pause
