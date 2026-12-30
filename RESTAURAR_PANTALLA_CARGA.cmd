@echo off
cd /d "%~dp0"
node tools\pantalla-carga-opcional.js --restaurar
if errorlevel 1 (
  echo No se pudo aplicar el cambio.
  pause
  exit /b 1
)
call npm run build
if errorlevel 1 (
  echo Error al compilar. Comprueba Node.js y ejecuta npm run build de nuevo.
  pause
  exit /b 1
)
echo Abre el juego y pulsa Ctrl+F5.
pause
