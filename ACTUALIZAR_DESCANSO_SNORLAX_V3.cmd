@echo off
cd /d "%~dp0"
if not exist package.json (
  echo Extrae los archivos en la carpeta principal del juego, junto a package.json.
  pause
  exit /b 1
)
git apply --check CAMBIOS_DESCANSO_SNORLAX_V3.patch
if errorlevel 1 goto error
git apply CAMBIOS_DESCANSO_SNORLAX_V3.patch
if errorlevel 1 goto error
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
