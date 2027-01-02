@echo off
cd /d "%~dp0"
node ACTUALIZAR_ROPA_AVENTURA.js
if errorlevel 1 echo ERROR: No se actualizo el juego.
pause
