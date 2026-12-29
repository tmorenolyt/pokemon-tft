@echo off
cd /d "%~dp0"
if not exist package.json (
  echo Extrae los archivos en la carpeta principal del juego, junto a package.json.
  pause
  exit /b 1
)
git apply --check DESDE_V1.patch 2>nul
if errorlevel 1 goto original
git apply DESDE_V1.patch
if errorlevel 1 goto error
goto build
:original
git apply --check DESDE_ORIGINAL.patch
if errorlevel 1 goto error
git apply DESDE_ORIGINAL.patch
if errorlevel 1 goto error
:build
call npm run build
if errorlevel 1 goto error
echo Actualizacion completada. Recarga con Ctrl+F5.
pause
exit /b 0
:error
echo No se pudo aplicar o compilar. No fuerces el parche.
pause
exit /b 1
