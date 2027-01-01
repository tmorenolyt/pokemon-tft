@echo off
cd /d "%~dp0"
node ACTUALIZAR_VENDAVAL_V3.js
if errorlevel 1 echo ERROR: Lee el mensaje anterior.
pause
