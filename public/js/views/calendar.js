import { priorityOf } from '../core/constants.js';
import { esc } from '../core/dom.js';
import { addDays, fmtDate, fmtDur, fmtMin, fmtShort, isoWeekday, parseISO, toISO, todayISO, weekStartOf } from '../core/format.js';
import { icons } from '../core/icons.js';
import { statusChip } from '../domain/status.js';
import { calendarConnected, ensureMeetings, fmtFree, freeTime, meetingEntries, meetingRow, meetingsOn } from '../features/meetings.js';
import { dayOf, fmtHM, openReminderModal, reminderRow, remindersOn } from '../features/reminders.js';
import { openItemModal } from '../modals/item-modal.js';
import { openTaskModal } from '../modals/task-modal.js';
import { byOrder, commit, itemById, msOnDay, projectById, projectColor, projectName, rootOf, state, taskById, taskLabel, taskMs, tasksOnDay, ui } from '../store.js';
import { openModal } from '../ui/modal.js';
import { tick } from '../ui/render.js';

export function openDayModal(iso) {
   const rems = remindersOn(iso);
   const due = state.items.filter(i => !i.archived && i.due === iso);
   const now = Date.now();
   const tasks = tasksOnDay(iso, now).sort(byOrder);
   const dayMs = t => msOnDay(t, iso, now);
   openModal({
      wide: true,
      title: `${icons.calendar} ${esc(fmtDate(iso, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}`,
      body: `
         ${calendarConnected() ? `
         <div class="section-label">Meetings${meetingsOn(iso).length ? ` · free ${esc(fmtFree(freeTime(iso)) || 'none')}` : ''}</div>
         ${meetingsOn(iso).length ? `<div class="brief-list">${meetingsOn(iso).map(e => meetingRow(e)).join('')}</div>` : '<p class="muted small">No meetings.</p>'}` : ''}
         <div class="section-label">Reminders</div>
         ${rems.length ? `<div class="brief-list">${rems.map(r => reminderRow(r, { inModal: true })).join('')}</div>` : '<p class="muted small">No reminders.</p>'}
         <div class="section-label">Work items due</div>
         ${due.length ? `<div class="brief-list">${due.map(i => `<div class="brief-row"><span class="brief-diamond">${icons.item}</span><button type="button" class="brief-title" data-modal-action="open-item" data-id="${i.id}">${esc(i.title)}<small>${esc(projectName(i.projectId))}</small></button>${statusChip(i, 'item').replace('data-action="set-status"', 'disabled')}</div>`).join('')}</div>` : '<p class="muted small">Nothing due.</p>'}
         <div class="section-label">Tracked this day · ${fmtDur(tasks.reduce((s, t) => s + dayMs(t), 0))}</div>
         ${tasks.length ? `<div class="brief-list">${tasks.map(t => {
            const other = taskMs(t, now) - dayMs(t);
            const note = t.date !== iso ? `task dated ${fmtShort(t.date)}` : other > 0 ? `${fmtDur(other)} on other days` : '';
            return `<div class="brief-row"><span class="project-dot" style="--dot:${projectColor(t.projectId)}"></span><button type="button" class="brief-title" data-modal-action="open-task" data-id="${t.id}">${esc(taskLabel(t))}<small>${esc(projectName(t.projectId))}${note ? ` · ${esc(note)}` : ''}</small></button><span class="brief-time tabular">${esc(fmtDur(dayMs(t)))}</span></div>`;
         }).join('')}</div>` : '<p class="muted small">No tasks.</p>'}`,
      foot: `<button class="btn btn-outline btn-sm" type="button" data-close>Close</button><button class="btn btn-primary btn-sm" type="button" data-modal-action="add-reminder">${icons.bell} Add reminder</button>`,
      onClick: (action, el) => {
         if (action === 'add-reminder') return openReminderModal(null, { at: new Date(`${iso}T09:00`).getTime() });
         if (action === 'edit-reminder') return openReminderModal(state.reminders.find(r => r.id === el.dataset.id));
         if (action === 'open-item') return openItemModal(itemById(el.dataset.id));
         if (action === 'open-task') return openTaskModal(taskById(el.dataset.id));
         if (action === 'toggle-reminder') {
            const r = state.reminders.find(x => x.id === el.dataset.id);
            if (r) r.done = !r.done;
            commit();
            openDayModal(iso);
         }
      }
   });
   tick();
}

export function viewCalendar() {
   const today = todayISO();
   const month = ui.calMonth || today.slice(0, 7);
   const first = parseISO(`${month}-01`);
   const last = new Date(first.getFullYear(), first.getMonth() + 1, 0);
   const start = weekStartOf(toISO(first));
   const end = addDays(weekStartOf(toISO(last)), 6);
   const days = [];
   for (let d = start; d <= end; d = addDays(d, 1)) days.push(d);
   ensureMeetings(start, end);
   const cell = iso => {
      const rems = remindersOn(iso);
      const due = state.items.filter(i => !i.archived && i.due === iso);
      const now = Date.now();
      const tasks = tasksOnDay(iso, now);
      const entries = [
         ...meetingEntries(iso),
         ...rems.map(r => `<span class="cal-entry is-reminder${r.done ? ' is-done' : ''}" style="--prio:${priorityOf(r.priority)?.color || 'var(--color-primary)'}"><b>${esc(fmtHM(r.at))}</b> ${esc(r.title)}</span>`),
         ...due.map(i => `<span class="cal-entry is-due${i.done ? ' is-done' : iso < today ? ' is-overdue' : ''}">${icons.item}${esc(i.title)}</span>`)
      ];
      const shown = entries.slice(0, 3);
      const more = entries.length - shown.length;
      const total = tasks.reduce((s, t) => s + msOnDay(t, iso, now), 0);
      // Tracked time as a bar split by project colour, full width = an 8h day
      const byProject = new Map();
      tasks.forEach(t => {
         const own = projectById(t.projectId);
         const key = own ? rootOf(own).id : 'none';
         byProject.set(key, (byProject.get(key) || 0) + msOnDay(t, iso, now));
      });
      const bar = total ? [...byProject.entries()].filter(([, ms]) => ms > 0).sort((a, b) => b[1] - a[1]).map(([id, ms]) => {
         const p = projectById(id);
         return `<i style="flex:${ms};--seg:${p ? p.color : projectColor(null)}" title="${esc(p ? p.name : 'No project')}: ${esc(fmtMin(ms))}"></i>`;
      }).join('') : '';
      const fill = Math.min(1, total / (8 * 3600000));
      const other = iso.slice(0, 7) !== month;
      return `
         <button type="button" class="cal-cell${other ? ' is-other' : ''}${iso === today ? ' is-today' : ''}${iso < today ? ' is-past' : ''}${isoWeekday(iso) > 5 ? ' is-weekend' : ''}" data-action="open-day" data-day="${iso}">
            <span class="cal-top">
               <span class="cal-date">${parseISO(iso).getDate()}</span>
               ${iso === today ? '<span class="cal-today-label">Today</span>' : ''}
            </span>
            <span class="cal-entries">${shown.join('')}${more > 0 ? `<span class="cal-more">+${more} more</span>` : ''}</span>
            ${tasks.length ? `
               <span class="cal-tasks">
                  <span class="cal-tasks-text"><span>${tasks.length} task${tasks.length === 1 ? '' : 's'}</span><strong class="tabular">${esc(fmtMin(total))}</strong></span>
                  <span class="cal-bar"><span class="cal-bar-fill" style="width:${(fill * 100).toFixed(1)}%">${bar}</span></span>
               </span>` : ''}
         </button>`;
   };
   const inMonth = iso => iso.slice(0, 7) === month;
   const monthMs = days.filter(inMonth).reduce((s, iso) => s + state.tasks.reduce((x, t) => x + msOnDay(t, iso), 0), 0);
   const monthReminders = state.reminders.filter(r => inMonth(dayOf(r.at)));
   const monthDue = state.items.filter(i => !i.archived && i.due && inMonth(i.due));
   const monthMeetings = calendarConnected() ? days.filter(inMonth).reduce((s, iso) => s + meetingsOn(iso).filter(e => !e.allDay).length, 0) : 0;
   const summary = [
      `${fmtMin(monthMs)} tracked`,
      ...(calendarConnected() ? [`${monthMeetings} meeting${monthMeetings === 1 ? '' : 's'}`] : []),
      `${monthReminders.length} reminder${monthReminders.length === 1 ? '' : 's'}`,
      `${monthDue.length} due date${monthDue.length === 1 ? '' : 's'}`
   ];
   return `
      <div class="page-head">
         <div>
            <div class="eyebrow">Calendar</div>
            <h1 class="page-title">${esc(first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }))}</h1>
            <p class="page-sub">${summary.map(esc).join(' · ')}. Click a day for details.</p>
         </div>
         <div class="toolbar">
            <div class="stepper">
               <button class="icon-btn" type="button" data-action="cal-shift" data-dir="-1" aria-label="Previous month">${icons.left}</button>
               <span class="stepper-label">${esc(first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }))}</span>
               <button class="icon-btn" type="button" data-action="cal-shift" data-dir="1" aria-label="Next month">${icons.right}</button>
            </div>
            <button class="btn btn-outline btn-sm${month === today.slice(0, 7) ? ' is-placeholder' : ''}" type="button" data-action="cal-today">This month</button>
            <button class="btn btn-primary btn-sm" type="button" data-action="new-reminder">${icons.plus} Reminder</button>
         </div>
      </div>
      <div class="cal">
         ${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, i) => `<div class="cal-head${i > 4 ? ' is-weekend' : ''}">${d}</div>`).join('')}
         ${days.map(cell).join('')}
      </div>`;
}

