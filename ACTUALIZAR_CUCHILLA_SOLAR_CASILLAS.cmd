@echo off
setlocal
cd /d "%~dp0"
if not exist package.json goto carpeta
if not exist tools\build-bundle.js goto carpeta
if not exist js\ui\vfxFamilias.js goto carpeta
where git >nul 2>&1
if errorlevel 1 goto requisitos
where node >nul 2>&1
if errorlevel 1 goto requisitos
git apply --check CAMBIOS_CUCHILLA_SOLAR_CASILLAS.patch
if errorlevel 1 (
 git apply --reverse --check CAMBIOS_CUCHILLA_SOLAR_CASILLAS.patch >nul 2>&1
 if not errorlevel 1 goto compilar
 echo No se ha modificado ningun archivo. El parche no coincide con esta version.
 pause
 exit /b 1
)
git apply CAMBIOS_CUCHILLA_SOLAR_CASILLAS.patch
if errorlevel 1 goto error
:compilar
node tools\build-bundle.js
if errorlevel 1 goto error
echo Actualizacion completada. Recarga el juego con Ctrl+F5.
pause
exit /b 0
:carpeta
echo Extrae el ZIP en la carpeta principal del juego, junto a package.json.
pause
exit /b 1
:requisitos
echo Se necesita Git y Node.js para aplicar el parche y regenerar el bundle.
pause
exit /b 1
:error
echo No se pudo aplicar o compilar. Revisa el mensaje anterior.
echo Si el parche ya se aplico, vuelve a ejecutar este instalador para compilar.
pause
exit /b 1
