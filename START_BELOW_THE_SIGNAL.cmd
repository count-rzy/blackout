@echo off
setlocal
pushd "%~dp0" || exit /b 1
title DEAD SIGNAL II - Below the Signal
where.exe node.exe >nul 2>&1
if errorlevel 1 (
  echo Install Node.js 24 to run this local preview.
  pause
  exit /b 1
)
node.exe --input-type=module -e "import {serve} from './tests/server.mjs'; const s=await serve(); const url=s.url+'/below.html'; if(!(await fetch(url)).ok) throw Error('Missing preview'); console.log('Open in your browser: '+url+'  (Ctrl+C to stop)');"
if errorlevel 1 pause
popd
