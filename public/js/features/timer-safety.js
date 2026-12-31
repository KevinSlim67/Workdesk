import { esc, uid } from '../core/dom.js';
import { fmtShort, pad, toISO, toLocalInput, todayISO } from '../core/format.js';
import { icons } from '../core/icons.js';
import { stopTimer } from '../domain/tasks.js';
import { palette } from './palette.js';
import { fmtHM } from './reminders.js';
import { followUpDays } from './waiting.js';
import { commit, projectName, runningTasks, scheduleSave, state, taskLabel } from '../store.js';
import { choiceModal, closeModal, modal, modalError, openModal } from '../ui/modal.js';
import { toast } from '../ui/toast.js';

/* Timer safety: away detection (no keyboard/mouse input while a timer runs, reported by the server), a warning on
   very long timers, and "Stop at…" to end a timer at an earlier time. */

export let activityInfo = null;
export const idleMinutes = () => state.settings.idleMinutes ?? 15;
export const longTimerHours = () => state.settings.longTimerHours ?? 4;
export const dayEndTime = () => state.settings.dayEnd || '18:00';
export const openSession = t => t.sessions.find(x => !x.end);

export function fmtSpan(ms) {
   const m = Math.round(ms / 60000);
   return m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${m % 60 ? ` ${pad(m % 60)}m` : ''}`;
}

export async function sendHeartbeat() {
   const running = runningTasks().length > 0;
   sendHeartbeat.running = running;
   try {
      const res = await fetch('/api/heartbeat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ running, idleMinutes: idleMinutes(), notify: state.settings.windowsNotifications !== false && idleMinutes() > 0 }) });
      const data = await res.json();
      if (data.activity) {
         activityInfo = data.activity;
         checkAway();
      }
   } catch {}
}

export let awayOpen = false;
export async function checkAway() {
   const a = activityInfo;
   if (!a || !idleMinutes() || awayOpen || document.hidden || modal.open || palette.open) return;
   const acked = state.settings.awayAck || 0;
   const periods = (a.away || []).filter(p => p.end > acked && p.end - p.start >= idleMinutes() * 60000);
   if (!periods.length) return;
   const p = periods[periods.length - 1];
   state.settings.awayAck = Math.max(...a.away.map(x => x.end));
   scheduleSave();
   const tasks = runningTasks().filter(t => openSession(t).start < p.start);
   if (!tasks.length) return;
   awayOpen = true;
   const choice = await choiceModal({
      title: 'You were away',
      message: `<p>No keyboard or mouse input from <strong>${esc(fmtHM(p.start))}</strong> to <strong>${esc(fmtHM(p.end))}</strong> (${esc(fmtSpan(p.end - p.start))}), while ${tasks.length === 1 ? 'this timer was' : 'these timers were'} running:</p>
         <ul class="steps" style="margin:10px 0">${tasks.map(t => `<li><strong>${esc(taskLabel(t))}</strong> · ${esc(projectName(t.projectId))}</li>`).join('')}</ul>
         <p class="muted small">Keep it if you were in a meeting or on a call.</p>`,
      choices: [
         { value: 'keep', label: 'Keep the time', cls: 'btn-outline' },
         { value: 'stop', label: `Stop at ${fmtHM(p.start)}`, cls: 'btn-outline' },
         { value: 'remove', label: 'Remove the away time', cls: 'btn-primary' }
      ]
   });
   awayOpen = false;
   if (!choice || choice === 'keep') return;
   tasks.forEach(t => {
      const x = openSession(t);
      if (!x) return;
      x.end = Math.max(x.start + 1000, p.start);
      if (choice === 'remove') t.sessions.push({ id: uid(), start: p.end, end: null });
   });
   commit();
   toast(choice === 'remove' ? `Removed ${fmtSpan(p.end - p.start)} of away time.` : `Stopped at ${fmtHM(p.start)}.`);
}

export function checkLongTimers() {
   const hours = longTimerHours();
   if (!hours) return;
   const now = Date.now();
   const limit = hours * 3600000;
   runningTasks().forEach(t => {
      const x = openSession(t);
      if (!x || now - Math.max(x.start, x.warnedAt || 0) < limit) return;
      if (document.hidden || modal.open || palette.open) {
         if (!x.notifiedAt || now - x.notifiedAt >= limit) {
            x.notifiedAt = now;
            scheduleSave();
            if (state.settings.windowsNotifications !== false) fetch('/api/notify', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Tasks-Tracker': '1' }, body: JSON.stringify({ title: 'Workdesk · long timer', body: `“${taskLabel(t)}” has been running for ${fmtSpan(now - x.start)}. Still on it?` }) }).catch(() => {});
         }
         return;
      }
      x.warnedAt = now;
      scheduleSave();
      const last = activityInfo?.lastInput && activityInfo.lastInput > x.start && now - activityInfo.lastInput > 10 * 60000 ? activityInfo.lastInput : null;
      choiceModal({
         title: 'Still on it?',
         message: `<p><strong>${esc(taskLabel(t))}</strong> · ${esc(projectName(t.projectId))} has been running for <strong>${esc(fmtSpan(now - x.start))}</strong>, since ${esc(fmtHM(x.start))}.</p>${last ? `<p class="muted small">Your last keyboard or mouse input was at ${esc(fmtHM(last))}.</p>` : ''}`,
         choices: [
            { value: 'keep', label: 'Still working', cls: 'btn-outline' },
            { value: 'at', label: 'Stop at…', cls: 'btn-outline' },
            { value: 'stop', label: 'Stop now', cls: 'btn-primary' }
         ]
      }).then(choice => {
         if (choice === 'stop') {
            stopTimer(t);
            commit();
         }
         if (choice === 'at') openStopAtModal(t);
      });
   });
}

// End a running timer at an earlier time: when you were last active, the end of your working day, or any time
export function openStopAtModal(task) {
   const list = task ? [task] : runningTasks();
   if (!list.length) return toast('No timer is running.');
   const now = Date.now();
   const start = Math.min(...list.map(t => openSession(t)?.start || now));
   const options = [];
   const lastInput = activityInfo?.lastInput;
   if (lastInput && lastInput > start && now - lastInput > 2 * 60000) options.push({ at: lastInput, label: `When you were last active · ${fmtHM(lastInput)}` });
   const awayStart = activityInfo?.awayStart;
   if (awayStart && awayStart > start && (!lastInput || Math.abs(awayStart - lastInput) > 60000)) options.push({ at: awayStart, label: `When you went away · ${fmtHM(awayStart)}` });
   const [h, m] = dayEndTime().split(':').map(Number);
   for (let d = new Date(start); d.getTime() < now; d.setDate(d.getDate() + 1)) {
      const end = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m).getTime();
      if (end > start && end < now) options.push({ at: end, label: `End of the day · ${toISO(new Date(end)) === todayISO() ? '' : `${fmtShort(toISO(new Date(end)))} `}${fmtHM(end)}` });
   }
   const label = list.length === 1 ? `“${esc(taskLabel(list[0]))}”` : `${list.length} timers`;
   openModal({
      title: 'Stop at…',
      body: `
         <p>Stop ${label} at an earlier time. Started ${esc(toISO(new Date(start)) === todayISO() ? '' : `${fmtShort(toISO(new Date(start)))} `)}${esc(fmtHM(start))}.</p>
         <div class="stop-at-options">${options.map(o => `<button type="button" class="btn btn-outline btn-sm" data-modal-action="stop-at" data-at="${o.at}">${esc(o.label)}</button>`).join('')}</div>
         <div class="inline-row stop-at-custom">
            <label class="field"><span class="field-label">Or pick a time</span><input class="input input-sm" type="text" data-datetime name="stopAt" value="${toLocalInput(Math.max(start + 60000, now - 30 * 60000))}"></label>
            <button class="btn btn-sm" type="button" data-modal-action="stop-custom">Stop then</button>
         </div>`,
      foot: '<span class="spacer"></span><button class="btn btn-outline btn-sm" type="button" data-close>Cancel</button><button class="btn btn-primary btn-sm" type="button" data-modal-action="stop-at" data-at="now">' + icons.stop + ' Stop now</button>',
      onClick: (action, el, f) => {
         let at = action === 'stop-custom' ? new Date(f.stopAt.value).getTime() : el.dataset.at === 'now' ? Date.now() : Number(el.dataset.at);
         if (!at || Number.isNaN(at)) return modalError(f, 'Enter a valid time.');
         if (at > Date.now()) return modalError(f, 'That is in the future.');
         if (at <= start) return modalError(f, `Pick a time after ${fmtHM(start)}, when the timer started.`);
         const before = list.map(t => [t, openSession(t)]);
         before.forEach(([, x]) => x && (x.end = Math.max(x.start + 1000, at)));
         closeModal();
         commit();
         toast(`Stopped at ${fmtHM(at)}.`, {
            action: {
               label: 'Undo',
               run: () => {
                  before.forEach(([, x]) => x && (x.end = null));
                  commit();
               }
            }
         });
      }
   });
}

export function timerSafetyCard() {
   const s = state.settings;
   const sel = (name, value, opts) => `<select class="select input-sm" data-setting="${name}">${opts.map(([v, l]) => `<option value="${v}"${String(v) === String(value) ? ' selected' : ''}>${l}</option>`).join('')}</select>`;
   return `
      <section class="card data-card">
         <h2 class="card-title">Timers and follow-ups</h2>
         <p class="muted">Catches timers left running while you were away from the computer, and flags work that has been waiting on someone for a while.</p>
         <div class="settings-rows">
            <label class="setting-row"><span>Ask about away time after</span>${sel('idleMinutes', idleMinutes(), [[0, 'Off'], [10, '10 min'], [15, '15 min'], [30, '30 min'], [60, '1 hour']])}</label>
            <label class="setting-row"><span>Warn when a timer runs longer than</span>${sel('longTimerHours', longTimerHours(), [[0, 'Off'], [2, '2 hours'], [3, '3 hours'], [4, '4 hours'], [6, '6 hours']])}</label>
            <label class="setting-row"><span>Your working day ends at</span><input class="input input-sm" type="time" data-setting="dayEnd" value="${esc(dayEndTime())}"></label>
            <label class="setting-row"><span>Flag waiting work for a follow-up after</span>${sel('followUpDays', followUpDays(), [[0, 'Off'], [1, '1 day'], [2, '2 days'], [3, '3 days'], [5, '5 days'], [7, '1 week']])}</label>
            <label class="setting-row"><span>Your colleagues’ email domain</span><input class="input input-sm" data-setting="ownDomain" value="${esc(s.ownDomain || 'borninteractive.com')}" spellcheck="false" title="People at this domain are not pre-selected for follow-ups"></label>
            <label class="setting-row"><span>Sign follow-ups as</span><input class="input input-sm" data-setting="signature" value="${esc(s.signature || 'Kevin')}"></label>
         </div>
         ${activityInfo && !activityInfo.supported ? '<p class="muted small">Away detection needs Windows.</p>' : ''}
      </section>`;
}

export function initTimerSafety() {
   document.addEventListener('change', e => {
      const el = e.target.closest?.('[data-setting]');
      if (!el) return;
      const numeric = ['idleMinutes', 'longTimerHours', 'followUpDays'].includes(el.dataset.setting);
      state.settings[el.dataset.setting] = numeric ? Number(el.value) : el.value.trim();
      scheduleSave();
      if (el.dataset.setting === 'idleMinutes') sendHeartbeat();
      toast('Saved.');
   });

}

