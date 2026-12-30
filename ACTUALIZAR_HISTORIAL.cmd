@echo off
cd /d "%~dp0"
if not exist "tools\build-bundle.js" (
  echo Extrae primero el ZIP en la carpeta raiz del juego.
  pause
  exit /b 1
)
call npm run build
if errorlevel 1 (
  echo Error al compilar. Comprueba que Node.js esta instalado.
  pause
  exit /b 1
)
echo Actualizacion compilada. Abre el juego y pulsa Ctrl+F5.
pause
