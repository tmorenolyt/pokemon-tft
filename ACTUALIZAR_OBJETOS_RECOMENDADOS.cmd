@echo off
cd /d "%~dp0"
if not exist package.json (
  echo Extrae los archivos en la carpeta principal del juego, junto a package.json.
  pause
  exit /b 1
)
for %%P in (DESDE_V2.patch DESDE_V1.patch DESDE_ORIGINAL.patch) do (
    git apply --check %%P 2>nul
    if not errorlevel 1 (
        git apply %%P
        if errorlevel 1 goto error
        goto build
    )
)
goto error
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
