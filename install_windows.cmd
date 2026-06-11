@echo off
setlocal
cd /d "%~dp0"
echo Instalando acceso directo de RevoPhotoCleaner Web Pro...
set "SHORTCUT=%USERPROFILE%\Desktop\RevoPhotoCleaner Web Pro.lnk"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$W=New-Object -ComObject WScript.Shell; $S=$W.CreateShortcut('%SHORTCUT%'); $S.TargetPath='%~dp0index.html'; $S.WorkingDirectory='%~dp0'; $S.IconLocation='%~dp0assets\app-icon.svg'; $S.Save()"
echo.
echo Listo. Se creo el acceso directo en el escritorio.
pause
