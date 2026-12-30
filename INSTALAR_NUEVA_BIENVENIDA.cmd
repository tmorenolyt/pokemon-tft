@echo off
cd /d "%~dp0"
node tools\instalar-creador-entrenador.js
if errorlevel 1 (
  echo No se pudo aplicar la actualizacion.
  pause
  exit /b 1
)
call npm run build
if errorlevel 1 (
  echo Error al compilar. Comprueba Node.js y ejecuta npm run build de nuevo.
  pause
  exit /b 1
)
echo Actualizacion completada. Abre el juego y pulsa Ctrl+F5.
pause
