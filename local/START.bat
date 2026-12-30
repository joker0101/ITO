@echo off
chcp 866 >nul
title Север - не закрывайте это окно
cd /d "%~dp0"
if not exist "%~dp0launcher.js" goto not_extracted
if not exist "%~dp0app\server.js" goto not_extracted
set "NODE_EXE=%~dp0runtime\node.exe"
if not exist "%NODE_EXE%" set "NODE_EXE=node"
"%NODE_EXE%" "%~dp0launcher.js"
if errorlevel 1 pause
exit /b

:not_extracted
echo.
echo   Сначала распакуйте архив: правый клик по ZIP-файлу - "Извлечь всё".
echo   Затем запустите START.bat из распакованной папки.
echo.
pause
