'use strict';

const { spawn } = require('child_process');

const POWERSHELL_APP_ID = '{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\\WindowsPowerShell\\v1.0\\powershell.exe';
const quote = s => `'${String(s || '').replace(/'/g, "''")}'`;

function showToast(title, body) {
   return new Promise(resolve => {
      if (process.env.TT_LOG_TOASTS) {
         console.log(`TOAST ${title} | ${body}`);
         return resolve(true);
      }
      if (process.platform !== 'win32') return resolve(false);
      const script = [
         '[Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] > $null',
         '$xml = [Windows.UI.Notifications.ToastNotificationManager]::GetTemplateContent([Windows.UI.Notifications.ToastTemplateType]::ToastText02)',
         '$t = $xml.GetElementsByTagName("text")',
         `$t.Item(0).AppendChild($xml.CreateTextNode(${quote(title)})) > $null`,
         `$t.Item(1).AppendChild($xml.CreateTextNode(${quote(body)})) > $null`,
         '$audio = $xml.CreateElement("audio"); $audio.SetAttribute("src", "ms-winsoundevent:Notification.Reminder"); $xml.DocumentElement.AppendChild($audio) > $null',
         '$toast = [Windows.UI.Notifications.ToastNotification]::new($xml)',
         `[Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier(${quote(POWERSHELL_APP_ID)}).Show($toast)`
      ].join('; ');
      const child = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script], { windowsHide: true });
      let err = '';
      child.stderr.on('data', d => (err += d));
      child.on('error', () => resolve(false));
      child.on('exit', code => {
         if (code !== 0) console.error('Windows notification failed:', err.trim());
         resolve(code === 0);
      });
   });
}

module.exports = { showToast };
