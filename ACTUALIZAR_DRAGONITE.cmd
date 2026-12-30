@echo off
cd /d "%~dp0"
if not exist package.json (
 echo Extrae este ZIP en la carpeta principal del juego, junto a package.json.
 pause
 exit /b 1
)
git apply --check CAMBIOS_DRAGONITE.patch
if errorlevel 1 (
 git apply --reverse --check CAMBIOS_DRAGONITE.patch >nul 2>&1
 if not errorlevel 1 goto compilar
 echo No se ha modificado ningun archivo. Comprueba que tienes instalada la actualizacion de Hoopa y escudos.
 pause
 exit /b 1
)
git apply CAMBIOS_DRAGONITE.patch
if errorlevel 1 goto error
:compilar
call npm run build
if errorlevel 1 goto error
echo Actualizacion completada. Recarga con Ctrl+F5.
pause
exit /b 0
:error
echo Error al aplicar o compilar. Comprueba el mensaje anterior.
pause
exit /b 1
