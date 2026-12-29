@echo off
cd /d "%~dp0"
if not exist package.json (
  echo Extrae los archivos en la carpeta principal del juego, junto a package.json.
  pause
  exit /b 1
)
if not exist "assets\icons\movimientos\giro-fuego2.webp" (
  if not exist "icono\giro-fuego2.webp" goto error
)
git apply --check CAMBIOS_GIRO_FUEGO_HOOH.patch
if errorlevel 1 goto error
git apply CAMBIOS_GIRO_FUEGO_HOOH.patch
if errorlevel 1 goto error
if not exist "assets\icons\movimientos\giro-fuego2.webp" (
  if not exist "assets\icons\movimientos" mkdir "assets\icons\movimientos"
  copy /Y "icono\giro-fuego2.webp" "assets\icons\movimientos\giro-fuego2.webp" >nul
  if errorlevel 1 goto error
)
call npm run build
if errorlevel 1 goto error
echo Actualizacion completada. Recarga con Ctrl+F5.
pause
exit /b 0
:error
echo No se pudo aplicar o compilar. No fuerces el parche.
echo Revisa el mensaje anterior o consulta con tu IA.
pause
exit /b 1
