@echo off
cd /d "%~dp0"
rem Port 4877, not 4321: 4321 is the SharePoint dev server's port (heft start / gulp serve)
set PORT=4877
set URL=http://localhost:%PORT%

rem Always restart the server so code updates are picked up; data lives in data\db.json, not in the process.
taskkill /fi "WINDOWTITLE eq Workdesk server*" /f >nul 2>nul
taskkill /fi "WINDOWTITLE eq Tasks Tracker server*" /f >nul 2>nul
rem Only ever stop our own server ("node server.js") on our ports, never another app's dev server
powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort %PORT%,4321 -State Listen -ErrorAction SilentlyContinue | ForEach-Object { $p = Get-CimInstance Win32_Process -Filter ('ProcessId=' + $_.OwningProcess); if ($p.CommandLine -match '^node\s+server\.js\s*$') { Stop-Process -Id $p.ProcessId -Force } }" >nul 2>nul
for /l %%i in (1,1,10) do (
   netstat -ano | findstr /r /c:":%PORT% .*LISTENING" >nul || goto start
   timeout /t 1 /nobreak >nul
)

:start
where node >nul 2>nul
if errorlevel 1 (
   echo Node.js was not found. Install it from https://nodejs.org and try again.
   pause
   exit /b 1
)

start "Workdesk server (close this window to stop the app)" /min cmd /k "set PORT=%PORT%&& node server.js"

for /l %%i in (1,1,20) do (
   timeout /t 1 /nobreak >nul
   netstat -ano | findstr /r /c:":%PORT% .*LISTENING" >nul && goto open
)
echo The server did not start. Open the minimised "Workdesk server" window to see why.
pause
exit /b 1

:open
start "" "%URL%"
