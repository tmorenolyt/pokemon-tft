@echo off
cd /d "%~dp0"
if not exist "tools\build-bundle.js" (
  echo Extrae este ZIP en la carpeta principal del juego.
  pause
  exit /b 1
)
where node >nul 2>nul
if errorlevel 1 (
  echo No se encontro Node.js. Abre tu terminal habitual del proyecto.
  pause
  exit /b 1
)
call npm run build
if errorlevel 1 (
  echo Error de compilacion. No subas los bundles hasta resolverlo.
  pause
  exit /b 1
)
echo Compilacion correcta. Ya puedes probar tu juego y subir los cambios a GitHub.
pause
