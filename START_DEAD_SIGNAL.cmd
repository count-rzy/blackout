@echo off
setlocal
title DEAD SIGNAL - Relay 07
pushd "%~dp0" || exit /b 1
echo.
echo   DEAD SIGNAL   /   RELAY 07
echo.
where.exe node.exe >nul 2>&1
if errorlevel 1 (
  echo Node.js was not found. Install Node.js 24 and reopen this file.
  goto failed
)
node.exe tests\launch.mjs
if errorlevel 1 goto failed
popd
exit /b 0

:failed
echo.
echo Press any key to close.
pause >nul
popd
exit /b 1
