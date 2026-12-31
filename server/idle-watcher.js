'use strict';

// Away detection for running timers (Windows). While the page reports a running timer, a small PowerShell loop prints
// the milliseconds since the last keyboard/mouse input every 20 s. Stretches of no input of 5+ minutes are kept as away
// periods, so the page can offer to keep or remove that time. The loop stops when no timer runs or the page goes quiet.

const { spawn } = require('child_process');
const { showToast } = require('./lib/notify');

const AWAY_MIN = 5 * 60000;
const QUIET_MS = 3 * 60000; // no heartbeat for this long: the page is closed, stop watching

const IDLE_SCRIPT = `Add-Type @'
using System;
using System.Runtime.InteropServices;
public static class WdIdle {
   [StructLayout(LayoutKind.Sequential)] struct LII { public uint cbSize; public uint dwTime; }
   [DllImport("user32.dll")] static extern bool GetLastInputInfo(ref LII p);
   public static uint Ms() { var l = new LII(); l.cbSize = (uint)Marshal.SizeOf(l); GetLastInputInfo(ref l); return unchecked((uint)Environment.TickCount - l.dwTime); }
}
'@
while ($true) { [Console]::Out.WriteLine([WdIdle]::Ms()); [Console]::Out.Flush(); Start-Sleep -Seconds 20 }`;

const hhmm = d => new Date(d).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

class IdleWatcher {
   constructor() {
      this.proc = null;
      this.idleMs = null;
      this.sampledAt = 0;
      this.awayStart = null;
      this.away = []; // last 20 away periods { start, end }
      this.running = false; // a timer is running (as last reported by the page)
      this.notify = true;
      this.notifyMs = 15 * 60000;
      this.beatAt = 0;
      this.supported = process.platform === 'win32' && !process.env.TT_NO_IDLE;
      setInterval(() => {
         if (this.proc && Date.now() - this.beatAt > QUIET_MS) this.stop();
      }, 60000).unref();
      process.on('exit', () => this.stop());
   }

   // The page's heartbeat: { running, idleMinutes, notify }
   heartbeat(beat = {}) {
      this.beatAt = Date.now();
      this.running = !!beat.running;
      if (Number(beat.idleMinutes) > 0) this.notifyMs = Number(beat.idleMinutes) * 60000;
      this.notify = beat.notify !== false;
      if (this.running) this.start();
      else this.stop();
   }

   start() {
      if (this.proc || !this.supported) return;
      const encoded = Buffer.from(IDLE_SCRIPT, 'utf16le').toString('base64');
      const child = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', encoded], { windowsHide: true });
      this.proc = child;
      let buf = '';
      child.stdout.on('data', d => {
         buf += d;
         const lines = buf.split(/\r?\n/);
         buf = lines.pop();
         lines.forEach(l => /^\d+$/.test(l.trim()) && this.sample(Number(l.trim())));
      });
      child.on('error', () => {});
      child.on('exit', () => {
         if (this.proc === child) this.proc = null;
      });
   }

   stop() {
      if (!this.proc) return;
      this.proc.kill();
      this.proc = null;
      // An away stretch that is still open is closed now, so it is not lost
      if (this.awayStart !== null) this.endAway(Date.now());
   }

   sample(ms) {
      const now = Date.now();
      this.idleMs = ms;
      this.sampledAt = now;
      if (ms >= AWAY_MIN && this.awayStart === null) this.awayStart = now - ms;
      if (ms < AWAY_MIN && this.awayStart !== null) {
         const period = this.endAway(now - ms);
         if (this.running && this.notify && period.end - period.start >= this.notifyMs) {
            showToast('Workdesk · timer kept running', `You were away ${hhmm(period.start)}–${hhmm(period.end)} with a timer running. Open Workdesk to keep or remove that time.`);
         }
      }
   }

   endAway(end) {
      const period = { start: this.awayStart, end };
      this.awayStart = null;
      this.away = [...this.away, period].slice(-20);
      return period;
   }

   // What the page gets back: current idle time and the away periods
   snapshot() {
      const fresh = this.proc && Date.now() - this.sampledAt < 60000;
      const idleMs = fresh ? this.idleMs + (Date.now() - this.sampledAt) : null;
      return { supported: this.supported, watching: !!this.proc, idleMs, lastInput: idleMs === null ? null : Date.now() - idleMs, awayStart: this.awayStart, away: this.away };
   }
}

module.exports = { IdleWatcher };
