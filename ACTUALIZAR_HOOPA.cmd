@echo off
cd /d "%~dp0"
if not exist package.json (
  echo Extrae estos archivos en la carpeta principal del juego, junto a package.json.
  pause
  exit /b 1
)
git apply --check CAMBIOS_HOOPA_SOLO.patch >nul 2>&1
if not errorlevel 1 (
  set "PARCHE=CAMBIOS_HOOPA_SOLO.patch"
  goto aplicar
)
git apply --check CAMBIOS_HOOPA_Y_ESCUDOS.patch >nul 2>&1
if not errorlevel 1 (
  set "PARCHE=CAMBIOS_HOOPA_Y_ESCUDOS.patch"
  goto aplicar
)
echo No se pudo encontrar una version compatible. No se modifico ningun archivo.
echo Si ya aplicaste la actualizacion, no la repitas.
pause
exit /b 1
:aplicar
echo Aplicando %PARCHE%...
git apply "%PARCHE%"
if errorlevel 1 goto error
call npm run build
if errorlevel 1 goto error
echo Actualizacion completada. Recarga con Ctrl+F5.
pause
exit /b 0
:error
echo No se pudo aplicar o compilar. Comprueba el mensaje anterior.
pause
exit /b 1
