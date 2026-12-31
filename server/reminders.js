'use strict';

// Reminder notifications, run by the server so they fire even when the browser is closed:
// 30, 15 and 5 minutes before (urgent/high/moderate), or 15 and 5 minutes before.

const config = require('./config');
const { JsonFile } = require('./lib/json-file');
const { showToast } = require('./lib/notify');
const { projectPath } = require('./lib/time');

const offsetsFor = r => (['urgent', 'high', 'moderate'].includes(r.priority) ? [30, 15, 5] : [15, 5]);

function targetLabel(state, r) {
   if (r.targetKind === 'project') return projectPath(state, r.targetId);
   if (r.targetKind === 'item') {
      const it = (state.items || []).find(i => i.id === r.targetId);
      return it ? [projectPath(state, it.projectId), it.title].filter(Boolean).join(' › ') : '';
   }
   if (r.targetKind === 'task') {
      const t = state.tasks.find(x => x.id === r.targetId);
      return t ? [projectPath(state, t.projectId), t.title].filter(Boolean).join(' › ') : '';
   }
   return '';
}

class ReminderNotifier {
   constructor(store, { firedFile = config.FIRED_FILE } = {}) {
      this.store = store;
      this.fired = new JsonFile(firedFile, { indent: 0 }); // which notifications already went out
      this.checking = false;
   }

   async check() {
      if (this.checking) return;
      this.checking = true;
      try {
         const state = this.store.read();
         if (state.settings?.windowsNotifications === false) return;
         const fired = this.fired.read({});
         const now = Date.now();
         let changed = false;
         for (const r of state.reminders || []) {
            if (r.done || !r.at) continue;
            const offsets = offsetsFor(r);
            const due = offsets.filter(o => now >= r.at - o * 60000 && now < r.at);
            if (!due.length) continue;
            const o = Math.min(...due);
            if (fired[`${r.id}:${r.rev || 0}:${o}`]) continue;
            offsets.filter(x => x >= o).forEach(x => (fired[`${r.id}:${r.rev || 0}:${x}`] = now));
            changed = true;
            const time = new Date(r.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
            await showToast(`In ${o} min (${time}): ${r.title}`, [targetLabel(state, r), r.notes].filter(Boolean).join(' · ') || 'Reminder from Workdesk');
         }
         const cutoff = now - 3 * 86400000;
         Object.keys(fired).forEach(k => {
            if (fired[k] < cutoff) {
               delete fired[k];
               changed = true;
            }
         });
         if (changed) this.fired.write(fired);
      } catch (err) {
         console.error('Reminder check failed:', err.message);
      } finally {
         this.checking = false;
      }
   }

   schedule() {
      setInterval(() => this.check(), 20000).unref();
      setTimeout(() => this.check(), 3000);
   }
}

module.exports = { ReminderNotifier };
