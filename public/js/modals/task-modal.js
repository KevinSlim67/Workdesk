import { $, $$, esc } from '../core/dom.js';
import { fmtChip, fmtDur, fmtShort, fmtTime, toISO, toLocalInput } from '../core/format.js';
import { icons } from '../core/icons.js';
import { createItem } from '../domain/items.js';
import { resolveStatus, setTaskPriority, statusSelect } from '../domain/status.js';
import { addAdjustment, deleteTask, removeAdjustment, resetTask } from '../domain/tasks.js';
import { emailBox, openEmailModal, removeEmail, wireEmailBox } from '../features/emails.js';
import { filesBox } from '../features/files.js';
import { peopleBox, refreshPeopleBox } from '../features/people.js';
import { openReminderModal } from '../features/reminders.js';
import { fillPeopleList, readWaitingFields, showWaitingFields, waitingFields } from '../features/waiting.js';
import { openTransferModal } from './transfer-modal.js';
import { commit, itemById, scheduleSave, taskItem, taskLabel, taskMs } from '../store.js';
import { itemSelect, projectOptions, tabOptions } from '../ui/components.js';
import { enhance } from '../ui/enhance.js';
import { closeModal, confirmModal, modalError, modalPane, modalTabs, openModal } from '../ui/modal.js';
import { priorityOptions } from '../ui/pickers.js';
import { render, tick } from '../ui/render.js';
import { tipify } from '../ui/tooltips.js';

/* Task modal */

export function timeSectionHtml(task, editingSessionId, historyOpen = false) {
   const now = Date.now();
   const rows = [
      ...task.sessions.map(x => ({ kind: 'session', at: x.start, x })),
      ...task.adjustments.map(a => ({ kind: 'adj', at: a.at, a }))
   ].sort((a, b) => a.at - b.at);

   const rowHtml = rows.map(r => {
      if (r.kind === 'session') {
         const x = r.x;
         if (x.id === editingSessionId) {
            return `
               <div class="log-row" style="grid-template-columns:1fr">
                  <div class="inline-row">
                     <label class="field"><span class="field-label">Start</span><input class="input input-sm" type="text" data-datetime name="sessStart" value="${toLocalInput(x.start)}"></label>
                     <label class="field"><span class="field-label">End</span><input class="input input-sm" type="text" data-datetime name="sessEnd" value="${x.end ? toLocalInput(x.end) : ''}" ${x.end ? '' : 'placeholder="Running"'}></label>
                     <button class="btn btn-primary btn-xs" type="button" data-modal-action="save-session" data-sid="${x.id}">Save</button>
                     <button class="btn btn-outline btn-xs" type="button" data-modal-action="cancel-session">Cancel</button>
                  </div>
               </div>`;
         }
         const sameDay = !x.end || toISO(new Date(x.start)) === toISO(new Date(x.end));
         return `
            <div class="log-row">
               <span>${esc(fmtShort(toISO(new Date(x.start))))} · ${fmtTime(x.start)} – ${x.end ? (sameDay ? '' : esc(fmtShort(toISO(new Date(x.end)))) + ' ') + fmtTime(x.end) : '<em>running</em>'}</span>
               <strong class="tabular">${fmtDur((x.end || now) - x.start)}</strong>
               <span>
                  <button class="icon-btn icon-btn-sm" type="button" data-modal-action="edit-session" data-sid="${x.id}" aria-label="Edit times" title="Edit start/end">${icons.edit}</button>
                  <button class="icon-btn icon-btn-sm is-danger" type="button" data-modal-action="del-session" data-sid="${x.id}" aria-label="Delete session" title="Delete">${icons.trash}</button>
               </span>
            </div>`;
      }
      const a = r.a;
      return `
         <div class="log-row">
            <span>${esc(a.note || 'Manual adjustment')} <span class="muted small">· ${esc(fmtShort(toISO(new Date(a.at))))}</span></span>
            <strong class="tabular ${a.ms > 0 ? 'is-plus' : 'is-minus'}">${a.ms > 0 ? '+' : '−'}${fmtDur(Math.abs(a.ms))}</strong>
            <span><button class="icon-btn icon-btn-sm is-danger" type="button" data-modal-action="del-adj" data-aid="${a.id}" aria-label="Remove" title="${a.transferId ? 'Undo transfer on both tasks' : 'Remove'}">${icons.trash}</button></span>
         </div>`;
   }).join('');

   return `
      <div class="time-head">
         <span class="section-label">Time</span>
         <span class="time-head-actions">
            <button class="link-btn" type="button" data-modal-action="transfer">${icons.transfer} Move time to another task</button>
            <button class="link-btn is-danger" type="button" data-modal-action="reset" ${rows.length ? '' : 'disabled'}>${icons.reset} Reset to 0</button>
         </span>
         <span class="total-badge tabular"><span>Total</span><b data-ids="${task.id}" data-format="task"></b></span>
      </div>
      <div class="time-box">
         <div class="time-quick" role="group" aria-label="Quick adjust">
            <div class="time-quick-group is-minus">${[-3600000, -1800000, -900000, -300000, -30000].map(ms => `<button class="chip is-minus" type="button" data-modal-action="adj" data-ms="${ms}">−${fmtChip(ms)}</button>`).join('')}</div>
            <div class="time-quick-group">${[30000, 300000, 900000, 1800000, 3600000].map(ms => `<button class="chip" type="button" data-modal-action="adj" data-ms="${ms}">+${fmtChip(ms)}</button>`).join('')}</div>
         </div>
         <div class="time-custom">
            <div class="time-sign" role="radiogroup" aria-label="Add or remove">
               <label><input type="radio" name="adjSign" value="1" checked><span>Add</span></label>
               <label><input type="radio" name="adjSign" value="-1"><span>Remove</span></label>
            </div>
            <div class="time-dur" aria-label="Amount">
               <input type="number" min="0" step="1" name="adjH" placeholder="0" aria-label="Hours" data-enter="adj-custom"><span>h</span>
               <input type="number" min="0" step="1" name="adjM" placeholder="0" aria-label="Minutes" data-enter="adj-custom"><span>m</span>
               <input type="number" min="0" step="1" name="adjS" placeholder="0" aria-label="Seconds" data-enter="adj-custom"><span>s</span>
            </div>
            <input class="input input-sm time-reason" name="adjNote" placeholder="Reason (optional)" title="e.g. Forgot to start the timer" aria-label="Reason" data-enter="adj-custom">
            <button class="btn btn-sm" type="button" data-modal-action="adj-custom">Apply</button>
         </div>
      </div>
      <details class="history"${historyOpen || editingSessionId ? ' open' : ''}>
         <summary>History <span class="muted">· ${rows.length ? `${rows.length} entr${rows.length === 1 ? 'y' : 'ies'}` : 'empty'}</span></summary>
         <div class="log">${rowHtml || '<div class="log-empty">No time logged yet.</div>'}</div>
      </details>`;
}

export function openTaskModal(task, focus) {
   const taskTab = focus === 'time' ? 'time' : focus === 'people' ? 'people' : focus === 'emails' || focus === 'files' ? 'attach' : 'details';
   let editingSession = null;
   let historyOpen = false;
   const refreshTime = form => {
      $('#task-time', form).innerHTML = timeSectionHtml(task, editingSession, historyOpen);
      tick();
      tipify(form);
      enhance(form);
   };
   const form = openModal({
      wide: true,
      title: 'Edit task',
      body: `
         ${modalTabs([['details', 'Details'], ['attach', 'Attachments', '.email-row, .file-row:not(.person-row)'], ['people', 'People', '.person-row'], ['time', `Time <span class="tab-count is-time tabular" data-ids="${task.id}" data-format="task"></span>`]], taskTab)}
         ${modalPane('details', taskTab, `
         <div class="form-grid">
            <label class="field is-wide"><span class="field-label">Task</span><input class="input" name="title" value="${esc(task.title)}" placeholder="${taskItem(task) ? `Optional: what you did on “${esc(taskItem(task).title)}”` : 'What did you work on?'}" autocomplete="off" ${focus === 'time' ? '' : 'autofocus'}></label>
            <label class="field"><span class="field-label">Project</span><select class="select" name="projectId" data-search>${projectOptions(task.projectId)}</select></label>
            <label class="field"><span class="field-label">Work item</span>${itemSelect(task.projectId, task.itemId)}</label>
            <label class="field"><span class="field-label">Status</span>${statusSelect(task.status)}</label>
            <label class="field"><span class="field-label">Priority</span><select class="select" name="priority">${priorityOptions(task.priority)}</select></label>
            ${waitingFields('task', task)}
            <label class="field"><span class="field-label">Tab</span><select class="select" name="tabId">${tabOptions(task.tabId)}</select></label>
            <label class="field"><span class="field-label">Date</span><input class="input" type="text" data-date name="date" value="${task.date}" required></label>
            <label class="field is-wide"><span class="field-label">Notes</span><textarea class="textarea" name="notes" rows="2" placeholder="Optional">${esc(task.notes)}</textarea></label>
         </div>`)}
         ${modalPane('attach', taskTab, `
         <div class="field" id="task-emails"><span class="section-label">Emails</span>${emailBox(task.emails)}</div>
         <div class="field" id="task-files"><span class="section-label">Files</span>${filesBox('task', task)}</div>`)}
         ${modalPane('people', taskTab, `${peopleBox('task', task)}${taskItem(task) ? '<p class="muted small">Includes the people on the work item’s emails.</p>' : ''}`)}
         ${modalPane('time', taskTab, `<div id="task-time" style="display:flex;flex-direction:column;gap:14px">${timeSectionHtml(task, null)}</div>`)}`,
      foot: `<button class="btn btn-danger btn-sm" type="button" data-modal-action="delete">${icons.trash} Delete</button>
         <span class="spacer"></span>
         <button class="btn btn-outline btn-sm" type="button" data-modal-action="reminder">${icons.bell} Reminder</button>
         <button class="btn btn-outline btn-sm" type="button" data-close>Close</button>
         <button class="btn btn-primary btn-sm" type="submit">Save</button>`,
      onSubmit: f => {
         const title = f.title.value.trim();
         if (!f.date.value) return modalError(f, 'Pick a date.');
         let projectId = f.projectId.value || null;
         let itemId = f.itemId.value || '';
         if (itemId.startsWith('__new__')) {
            if (!projectId) return modalError(f, 'Pick a project for the new work item.');
            itemId = createItem(projectId, itemId.slice(7)).id;
         }
         const item = itemById(itemId);
         if (item) projectId = item.projectId;
         if (!title && !item) return modalError(f, 'Give the task a name or pick a work item.');
         const priority = f.priority.value || null;
         const itemChanged = (task.itemId || null) !== (item ? item.id : null);
         Object.assign(task, { title, projectId, itemId: item ? item.id : null, status: resolveStatus(f.status.value), tabId: f.tabId.value, date: f.date.value, notes: f.notes.value.trim() });
         // Only a priority actually changed here counts as the task's own; otherwise it keeps following the work item
         if (priority !== (task.priority || null) && !(itemChanged && !task.priorityOwn)) setTaskPriority(task, priority);
         readWaitingFields(f, task);
         commit();
      },
      onInput: (e, f) => {
         if (e.target.name === 'status' && e.type === 'change') showWaitingFields(f, e.target.value);
      },
      onClick: async (action, el, f) => {
         if (action === 'open-email') return openEmailModal(el.dataset.emailId, { onBack: () => openTaskModal(task, 'emails') });            if (action === 'reminder') return openReminderModal(null, { targetKind: 'task', targetId: task.id, priority: task.priority });
         if (action === 'remove-email') {
            removeEmail(task, el.dataset.emailId);
            refreshEmails();
            return render();
         }
         if (action === 'adj') {
            const ms = Number(el.dataset.ms);
            if (ms < 0 && taskMs(task) + ms < 0) return modalError(f, `This task only has ${fmtDur(taskMs(task))}.`);
            addAdjustment(task, ms, 'Quick adjustment');
         }
         if (action === 'adj-custom') {
            const amount = ((Number(f.adjH.value) || 0) * 3600 + (Number(f.adjM.value) || 0) * 60 + (Number(f.adjS.value) || 0)) * 1000;
            if (amount <= 0) return modalError(f, 'Enter hours, minutes or seconds to add or remove.');
            const signed = amount * Number(f.adjSign.value);
            if (signed < 0 && taskMs(task) + signed < 0) return modalError(f, `You can remove at most ${fmtDur(taskMs(task))} from this task.`);
            addAdjustment(task, signed, f.adjNote.value.trim() || (signed > 0 ? 'Added manually' : 'Removed manually'));
         }
         if (action === 'del-adj') removeAdjustment(task, el.dataset.aid);
         if (action === 'del-session') task.sessions = task.sessions.filter(x => x.id !== el.dataset.sid);
         if (action === 'edit-session') {
            editingSession = el.dataset.sid;
            return refreshTime(f);
         }
         if (action === 'cancel-session') {
            editingSession = null;
            return refreshTime(f);
         }
         if (action === 'save-session') {
            const x = task.sessions.find(s => s.id === el.dataset.sid);
            const start = new Date(f.sessStart.value).getTime();
            const end = f.sessEnd.value ? new Date(f.sessEnd.value).getTime() : null;
            if (!start || Number.isNaN(start)) return modalError(f, 'Enter a valid start time.');
            if (end !== null && end <= start) return modalError(f, 'The end must be after the start.');
            if (end === null && x.end) return modalError(f, 'Enter an end time.');
            if (end && end > Date.now() + 60000) return modalError(f, 'The end cannot be in the future.');
            x.start = start;
            if (end) x.end = end;
            editingSession = null;
         }
         if (action === 'reset') {
            closeModal();
            return resetTask(task);
         }
         if (action === 'transfer') {
            closeModal();
            return openTransferModal(task);
         }
         if (action === 'delete') {
            const ok = await confirmModal('Delete task?', `“${esc(taskLabel(task))}” and its ${fmtDur(taskMs(task))} will be removed.`);
            if (!ok) return openTaskModal(task);
            deleteTask(task);
            commit();
            return;
         }
         $('.modal-error', f).textContent = '';
         scheduleSave();
         render();
         refreshTime(f);
      }
   });
   form.addEventListener('toggle', e => {
      if (e.target.matches?.('.history')) historyOpen = e.target.open;
   }, true);
   const refreshEmails = wireEmailBox(form, task);
   $$('[data-people-owner]', form).forEach(refreshPeopleBox);
   fillPeopleList(form);
   if (focus === 'files') $('#task-files', form).scrollIntoView({ block: 'start' });
}

