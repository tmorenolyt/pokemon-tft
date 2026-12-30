@echo off
cd /d "%~dp0"
if not exist package.json (
 echo Extrae el ZIP en la carpeta principal del juego, junto a package.json.
 pause
 exit /b 1
)
for %%B in (Zidra Zanama Lichi) do (
 if not exist "assets\icons\objetos\Baya_%%B_EP.webp" (
  echo Falta assets/icons/objetos/Baya_%%B_EP.webp
  echo No se ha modificado ningun archivo.
  pause
  exit /b 1
 )
)
for %%P in (CAMBIOS_BAYAS_SOLO.patch CAMBIOS_BAYAS_CON_ESCUDOS.patch CAMBIOS_BAYAS_COMPLETO.patch) do (
 git apply --check "%%P" >nul 2>&1
 if not errorlevel 1 (
  set "PARCHE=%%P"
  goto aplicar
 )
)
git apply --reverse --check CAMBIOS_BAYAS_SOLO.patch >nul 2>&1
if not errorlevel 1 (
 echo La actualizacion ya parece aplicada. Compilando de nuevo...
 goto compilar
)
echo No se ha encontrado una version compatible. No se modifico ningun archivo.
pause
exit /b 1
:aplicar
echo Aplicando %PARCHE%...
git apply "%PARCHE%"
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
