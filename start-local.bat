@echo off
setlocal
cd /d "%~dp0"
title Moon Island - Local Preview

powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0serve-local.ps1"

if errorlevel 1 (
  echo.
  echo Moon Island could not start. Keep this window open to read the error above.
  pause
)
