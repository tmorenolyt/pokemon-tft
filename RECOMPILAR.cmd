@echo off
cd /d "%~dp0"
if not exist package.json goto error
if not exist js\ui\dragDrop.js goto error
call npm run build
if errorlevel 1 goto error
node -e "const fs=require('fs');const a=fs.readFileSync('js/bundle.js','utf8');const b=fs.readFileSync('css/bundle.css','utf8');if(!a.includes('v30 - perimetro suave') || !a.includes('diagnosticoArrastre') || !b.includes('.colocacion-suelo') || !b.includes('.alcance-perimetro-canvas') || !b.includes('.drag-ghost.drag-sprite-libre'))process.exit(1)"
if errorlevel 1 goto error
echo.
echo Correcto: arrastre V30 incluido en los bundles.
echo Reinicia el servidor y pulsa Ctrl+F5 en el navegador.
pause
exit /b 0
:error
echo.
echo ERROR: no se pudo verificar la compilacion V30.
echo Comprueba que has extraido el ZIP en la carpeta principal del proyecto.
pause
exit /b 1
