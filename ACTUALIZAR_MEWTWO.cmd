@echo off
cd /d "%~dp0"
if not exist package.json (
  echo Extrae estos archivos en la carpeta principal del juego, junto a package.json.
  pause
  exit /b 1
)
git apply --check DESDE_V1.patch
if not errorlevel 1 (
  git apply DESDE_V1.patch
  if errorlevel 1 goto error
  goto build
)
git apply --check DESDE_LABORATORIO.patch
if errorlevel 1 goto error
git apply DESDE_LABORATORIO.patch
if errorlevel 1 goto error
:build
call npm run build
if errorlevel 1 goto error
echo Actualizacion completada. Recarga con Ctrl+F5.
pause
exit /b 0
:error
echo No se pudo aplicar o compilar la actualizacion. No fuerces el parche.
echo Revisa el mensaje anterior o consulta con tu IA.
pause
exit /b 1
