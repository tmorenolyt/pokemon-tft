@echo off
cd /d "%~dp0"
if not exist "package.json" (
    echo ERROR: copia este archivo a la carpeta principal del juego, junto a package.json.
    pause
    exit /b 1
)
if not exist "tools\build-bundle.js" (
    echo ERROR: no se encuentra tools\build-bundle.js.
    pause
    exit /b 1
)
where node >nul 2>nul
if errorlevel 1 (
    echo ERROR: Node.js no esta instalado o no esta disponible en PATH.
    pause
    exit /b 1
)
node tools\build-bundle.js
if errorlevel 1 (
    echo ERROR: no se pudo regenerar el juego.
    pause
    exit /b 1
)
echo.
echo Bundle regenerado. Reinicia el servidor y recarga el navegador con Ctrl+F5.
pause
