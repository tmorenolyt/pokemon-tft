@echo off
cd /d "%~dp0"
if not exist package.json goto error
call npm run build
if errorlevel 1 goto error
node -e "const a=require('fs').readFileSync('js/bundle.js','utf8');if(!a.includes('direccionVisualCombate') || !a.includes('orientarUnidadCombate'))process.exit(1)"
if errorlevel 1 goto error
echo Correcto: orientacion de combate actualizada.
echo Reinicia el servidor y pulsa Ctrl+F5.
pause
exit /b 0
:error
echo ERROR: comprueba la carpeta principal y los mensajes de compilacion.
pause
exit /b 1
