@echo off
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
 echo No se encuentra Node.js. No se ha modificado ningun archivo.
 pause
 exit /b 1
)
node ORGANIZAR_CARPETA.js %*
pause
