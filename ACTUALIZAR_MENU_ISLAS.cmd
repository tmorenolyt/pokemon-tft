@echo off
cd /d "%~dp0"
node INSTALAR_MENU_ISLAS.js
if errorlevel 1 (
 echo No se pudo instalar. Revisa el mensaje anterior.
 pause
 exit /b 1
)
pause
