@echo off
cd /d "%~dp0"
node ACTUALIZAR_ROPA_AVATAR.js
if errorlevel 1 echo ERROR: Lee el mensaje anterior.
pause
