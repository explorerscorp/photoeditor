@echo off
setlocal
echo Eliminando acceso directo de RevoPhotoCleaner Web Pro...
if exist "%USERPROFILE%\Desktop\RevoPhotoCleaner Web Pro.lnk" del "%USERPROFILE%\Desktop\RevoPhotoCleaner Web Pro.lnk"
echo Listo. Para desinstalar completamente, elimina esta carpeta.
pause
