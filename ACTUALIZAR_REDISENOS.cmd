@echo off
cd /d "%~dp0"
if not exist package.json (
 echo Extrae este ZIP en la carpeta principal del juego, junto a package.json.
 pause
 exit /b 1
)
if not exist tools\build-bundle.js (
 echo Falta tools\build-bundle.js. Usa la carpeta completa del repositorio.
 pause
 exit /b 1
)
git apply --check CAMBIOS_REDISENOS.patch
if errorlevel 1 (
 echo No se ha modificado ningun archivo. Comprueba el mensaje de Git y conserva tus cambios locales.
 echo Si ya se aplico el parche, ejecuta npm run build manualmente.
 pause
 exit /b 1
)
git apply CAMBIOS_REDISENOS.patch
if errorlevel 1 goto error
call npm run build
if errorlevel 1 (
 echo Cambios de codigo aplicados, pero la compilacion fallo. Revisa el error y vuelve a ejecutar npm run build.
 pause
 exit /b 1
)
echo Actualizacion completada. Abre el juego como antes y recarga con Ctrl+F5.
pause
exit /b 0
:error
echo Error al aplicar el parche. Revisa los mensajes anteriores.
pause
exit /b 1
