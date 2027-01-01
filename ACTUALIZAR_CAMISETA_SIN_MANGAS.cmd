@echo off
cd /d "%~dp0"
node ACTUALIZAR_CAMISETA_SIN_MANGAS.js
if errorlevel 1 echo ERROR: Lee el mensaje anterior.
pause
