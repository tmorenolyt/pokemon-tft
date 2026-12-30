@echo off
cd /d "%~dp0"
if not exist tools\build-bundle.js (
 echo Extrae el ZIP en la carpeta principal pokemon-tft junto a index.html.
 pause
 exit /b 1
)
call npm run build
if errorlevel 1 (
 echo No se pudo compilar. Comprueba que tienes Node.js y npm.
 pause
 exit /b 1
)
echo Actualizacion compilada. Recarga con Ctrl+F5.
pause
