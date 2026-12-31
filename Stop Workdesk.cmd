@echo off
rem Stops the background Workdesk server (only our own "node server.js", never another app's).
powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort 4877 -State Listen -ErrorAction SilentlyContinue | ForEach-Object { $p = Get-CimInstance Win32_Process -Filter ('ProcessId=' + $_.OwningProcess); if ($p.CommandLine -match '^node\s+server\.js\s*$') { Stop-Process -Id $p.ProcessId -Force; 'Workdesk stopped.' } }"
timeout /t 2 /nobreak >nul
