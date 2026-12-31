@echo off
cd /d "%~dp0"
rem Restarts the Workdesk server (so code updates are picked up) and opens the app.
rem The server normally runs in the background from Windows sign-in (workdesk-server.vbs); its output is in data\server.log.
rem Port 4877, not 4321: 4321 is the SharePoint dev server's port (heft start / gulp serve)
set PORT=4877

where node >nul 2>nul
if errorlevel 1 (
   echo Node.js was not found. Install it from https://nodejs.org and try again.
   pause
   exit /b 1
)

rem Old visible server windows from earlier versions
taskkill /fi "WINDOWTITLE eq Workdesk server*" /f >nul 2>nul
taskkill /fi "WINDOWTITLE eq Tasks Tracker server*" /f >nul 2>nul
rem Only ever stop our own server ("node server.js") on our ports, never another app's dev server
powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort %PORT%,4321 -State Listen -ErrorAction SilentlyContinue | ForEach-Object { $p = Get-CimInstance Win32_Process -Filter ('ProcessId=' + $_.OwningProcess); if ($p.CommandLine -match '^node\s+server\.js\s*$') { Stop-Process -Id $p.ProcessId -Force } }" >nul 2>nul
for /l %%i in (1,1,10) do (
   netstat -ano | findstr /r /c:":%PORT% .*LISTENING" >nul || goto start
   timeout /t 1 /nobreak >nul
)

:start
wscript "%~dp0workdesk-server.vbs" /open
for /l %%i in (1,1,20) do (
   timeout /t 1 /nobreak >nul
   netstat -ano | findstr /r /c:":%PORT% .*LISTENING" >nul && exit /b 0
)
echo The server did not start. See data\server.log for why.
pause
exit /b 1
