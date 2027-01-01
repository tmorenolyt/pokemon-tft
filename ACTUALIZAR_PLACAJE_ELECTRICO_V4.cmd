@echo off
cd /d "%~dp0"
node ACTUALIZAR_PLACAJE_ELECTRICO_V4.js
if errorlevel 1 echo ERROR: Lee el mensaje anterior.
pause
