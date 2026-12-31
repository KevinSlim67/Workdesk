import { esc, uid } from '../core/dom.js';
import { fmtShort, todayISO } from '../core/format.js';
import { commit, isRunning, nextOrder, state, tabById, taskLabel, weekdayTabForDate } from '../store.js';
import { choiceModal } from '../ui/modal.js';
import { toast } from '../ui/toast.js';

/* Domain */

export function createTask({ title, projectId, tabId, date, notes = '', itemId = null }) {
   const task = { id: uid(), title: (title || '').trim(), projectId: projectId || null, itemId: itemId || null, tabId, date, notes, order: nextOrder(), createdAt: Date.now(), sessions: [], adjustments: [] };
   state.tasks.push(task);
   return task;
}

export function stopTimer(task, now = Date.now()) {
   task.sessions.forEach(x => {
      if (!x.end) x.end = now;
   });
}

export function stopAll(now = Date.now()) {
   state.tasks.forEach(t => stopTimer(t, now));
}

export function startTimer(task) {
   if (isRunning(task)) return;
   task.sessions.push({ id: uid(), start: Date.now(), end: null });
}

export function addAdjustment(task, ms, note, transferId) {
   task.adjustments.push({ id: uid(), ms, note: note || '', at: Date.now(), transferId: transferId || null });
}

export async function toggleTimer(task) {
   if (isRunning(task)) {
      stopTimer(task);
      commit();
      return;
   }
   const today = todayISO();
   if (task.date !== today) {
      const choice = await choiceModal({
         title: 'This task is not dated today',
         message: `<p>“${esc(taskLabel(task))}” is dated <strong>${esc(fmtShort(task.date))}</strong>. Time counts towards the task's date in reports.</p>`,
         choices: [
            { value: 'copy', label: 'Copy to today & start', cls: 'btn-primary' },
            { value: 'same', label: 'Track on original', cls: 'btn-outline' }
         ]
      });
      if (!choice) return;
      if (choice === 'copy') {
         const tab = weekdayTabForDate(today) || tabById(task.tabId);
         task = createTask({ title: task.title, projectId: task.projectId, itemId: task.itemId, tabId: tab?.id || task.tabId, date: today, notes: task.notes });
         toast(`Copied to ${tab ? tab.name : 'today'}.`);
      }
   }
   startTimer(task);
   commit();
}

export function resetTask(task) {
   const before = { sessions: task.sessions, adjustments: task.adjustments };
   const wasRunning = isRunning(task);
   task.sessions = wasRunning ? [{ id: uid(), start: Date.now(), end: null }] : [];
   task.adjustments = [];
   commit();
   toast(`“${taskLabel(task)}” reset to 0${wasRunning ? ' (timer still running)' : ''}.`, {
      action: {
         label: 'Undo',
         run: () => {
            Object.assign(task, before);
            commit();
         }
      }
   });
}

export function deleteTask(task) {
   const partners = task.adjustments.filter(a => a.transferId).map(a => a.transferId);
   state.tasks = state.tasks.filter(t => t !== task);
   if (partners.length) toast('Time moved to or from other tasks by transfers is kept on those tasks.');
}

export function removeAdjustment(task, adjId) {
   const adj = task.adjustments.find(a => a.id === adjId);
   if (!adj) return;
   if (adj.transferId) {
      state.tasks.forEach(t => (t.adjustments = t.adjustments.filter(a => a.transferId !== adj.transferId)));
      toast('Transfer undone on both tasks.');
   } else {
      task.adjustments = task.adjustments.filter(a => a.id !== adjId);
   }
}

