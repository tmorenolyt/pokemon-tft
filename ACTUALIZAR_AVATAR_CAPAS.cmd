@echo off
cd /d "%~dp0"
node tools\activar-avatar-capas.js
if errorlevel 1 echo ERROR: No se ha completado la actualizacion.
pause
