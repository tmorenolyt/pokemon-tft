@echo off
cd /d "%~dp0"
if not exist package.json (
  echo Extrae el ZIP en la carpeta principal del juego.
  pause
  exit /b 1
)
call npm run build
if errorlevel 1 (
  echo Error al compilar. Comprueba Node.js y las dependencias.
  pause
  exit /b 1
)
echo Actualizacion compilada. Recarga con Ctrl+F5.
pause
