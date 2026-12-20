@echo off
cd /d "%~dp0"
echo Iniciando Finanzas Claras...
start "" http://localhost:3001
npm start
pause
