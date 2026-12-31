import { priorityOf, priorityRank } from '../core/constants.js';
import { esc } from '../core/dom.js';
import { addDays, fmtDate, fmtShort, todayISO } from '../core/format.js';
import { icons } from '../core/icons.js';
import { isClosedStatus, statusChip, statusOf } from '../domain/status.js';
import { calendarConnected, ensureMeetings, fmtFree, freeTime, meetingRow, meetingsOn } from '../features/meetings.js';
import { dueChip, openItemFilter, reminderRow, remindersOn } from '../features/reminders.js';
import { timesheetCard } from '../features/timesheet-check.js';
import { fmtDays, followUpDays, needsFollowUp, waitAge, waitingMeta } from '../features/waiting.js';
import { byDateDesc, isRunning, msOnDay, projectColor, projectName, state, taskLabel, tasksOnDay } from '../store.js';
import { taskSorter } from '../ui/components.js';
import { priorityChip } from '../ui/pickers.js';

// Tasks that are the same piece of work (same work item, project and title, e.g. yesterday's task and today's copy)
// collapse into one row: the running one if any, else the most recent. `ids` are the tasks whose time it shows.
export function mergeSameTasks(tasks, timeIds = list => list.map(t => t.id)) {
   const groups = new Map();
   tasks.forEach(t => {
      const key = `${t.itemId || ''}|${t.projectId || ''}|${(t.title || '').trim().toLowerCase()}`;
      (groups.get(key) || groups.set(key, []).get(key)).push(t);
   });
   return [...groups.values()].map(list => {
      const rep = list.find(isRunning) || [...list].sort((a, b) => b.date.localeCompare(a.date) || (b.order || 0) - (a.order || 0))[0];
      return { t: rep, ids: timeIds(list) };
   });
}

export const followUpBtn = (o, kind) => (needsFollowUp(o) ? `<button type="button" class="btn btn-outline btn-xs follow-btn" data-action="follow-up" data-kind="${kind}" data-id="${o.id}" title="Waiting ${esc(fmtDays(waitAge(o)))} without a follow-up">${icons.mail} Follow up</button>` : '');

export function briefTaskRow(t, ids, opts = {}) {
   if (t && t.t) return briefTaskRow(t.t, t.ids, opts);
   if (!Array.isArray(ids)) ids = [t.id];
   const running = isRunning(t);
   return `
      <div class="brief-row${running ? ' is-running' : ''}" style="--prio:${projectColor(t.projectId)}">
         <span class="project-dot" style="--dot:${projectColor(t.projectId)}"></span>
         <button type="button" class="brief-title" data-action="edit-task" data-id="${t.id}">${esc(taskLabel(t))}<small>${esc(projectName(t.projectId))}${t.date !== todayISO() ? ` · ${esc(fmtShort(t.date))}` : ''}</small></button>
         ${statusChip(t, 'task')}
         ${opts.waiting ? waitingMeta(t) : ''}
         ${priorityOf(t.priority) ? priorityChip(t, 'task') : ''}
         ${opts.waiting ? followUpBtn(t, 'task') : ''}
         <span class="brief-time tabular" data-ids="${ids.join(',')}"${ids.length === 1 && ids[0] === t.id ? ' data-format="task"' : ''}>${ids.length ? '' : '0s'}</span>
         <button class="timer-btn is-small${running ? ' is-running' : ''}" type="button" data-action="toggle-timer" data-id="${t.id}" aria-label="${running ? 'Stop' : 'Start'} timer">${running ? icons.stop : icons.play}</button>
      </div>`;
}

export function briefItemRow(i, opts = {}) {
   return `
      <div class="brief-row" style="--prio:${projectColor(i.projectId)}">
         <span class="brief-diamond">${icons.item}</span>
         <button type="button" class="brief-title" data-action="open-item" data-id="${i.id}">${esc(i.title)}<small>${esc(projectName(i.projectId))}</small></button>
         ${dueChip(i)}
         ${statusChip(i, 'item')}
         ${opts.waiting ? waitingMeta(i) : ''}
         ${priorityOf(i.priority) ? priorityChip(i, 'item') : ''}
         ${opts.waiting ? followUpBtn(i, 'item') : ''}
      </div>`;
}

export function viewBrief() {
   const today = todayISO();
   ensureMeetings(today, addDays(today, 1));
   const tomorrow = addDays(today, 1);
   const now = Date.now();
   const hour = new Date().getHours();
   const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
   const remToday = remindersOn(today);
   const upcoming = remToday.filter(r => !r.done && r.at >= now - 5 * 60000);
   const earlier = remToday.filter(r => r.done || r.at < now - 5 * 60000);
   const hot = p => p === 'urgent' || p === 'high';
   const urgentItems = state.items.filter(i => openItemFilter(i) && hot(i.priority)).sort((a, b) => priorityRank(a) - priorityRank(b) || (a.due || '9').localeCompare(b.due || '9'));
   const dueItems = state.items.filter(i => openItemFilter(i) && i.due && i.due <= today && !hot(i.priority)).sort((a, b) => a.due.localeCompare(b.due));
   const waitingItems = state.items.filter(i => openItemFilter(i) && statusOf(i.status)?.group === 'waiting');
   // A task whose work item is already listed in the brief is not listed again on its own
   const listedItems = new Set([...urgentItems, ...dueItems, ...waitingItems].map(i => i.id));
   const urgentTasks = mergeSameTasks(state.tasks.filter(t => !isClosedStatus(t.status) && hot(t.priority) && t.date <= today && !listedItems.has(t.itemId)))
      .sort((a, b) => priorityRank(a.t) - priorityRank(b.t) || byDateDesc(a.t, b.t));
   // Today's tasks: anything with time today (or dated today), with today's time only
   const todayAll = tasksOnDay(today, now);
   const todayIds = new Set(todayAll.filter(t => msOnDay(t, today, now) > 0).map(t => t.id));
   const todayTasks = mergeSameTasks(todayAll, list => list.filter(t => todayIds.has(t.id)).map(t => t.id)).sort((a, b) => taskSorter()(a.t, b.t));
   const waitingTasks = mergeSameTasks(state.tasks.filter(t => statusOf(t.status)?.group === 'waiting' && t.date >= addDays(today, -30) && !listedItems.has(t.itemId)));
   const followUpCount = [...waitingItems, ...waitingTasks.map(x => x.t)].filter(o => needsFollowUp(o, now)).length;
   const tomorrowRem = remindersOn(tomorrow).filter(r => !r.done);
   const tomorrowDue = state.items.filter(i => openItemFilter(i) && i.due === tomorrow);
   const tomorrowTasks = state.tasks.filter(t => t.date === tomorrow);
   const overdueCount = state.items.filter(i => openItemFilter(i) && i.due && i.due < today).length;
   const notifyOn = state.settings.windowsNotifications !== false;
   const section = (title, count, body, empty) => `
      <section class="card brief-card">
         <div class="brief-card-head"><h2 class="card-title">${title}</h2>${count ? `<span class="brief-count">${count}</span>` : ''}</div>
         ${body || `<p class="muted small">${empty}</p>`}
      </section>`;
   return `
      <div class="page-head">
         <div>
            <div class="eyebrow">Daily brief</div>
            <h1 class="page-title">${greet}</h1>
            <p class="page-sub">${esc(fmtDate(today, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</p>
         </div>
         <div class="toolbar">
            <button class="btn btn-outline btn-sm" type="button" data-action="toggle-win-notify" title="Windows notifications for reminders">${icons.bell} Notifications ${notifyOn ? 'on' : 'off'}</button>
            ${notifyOn ? `<button class="btn btn-outline btn-sm" type="button" data-action="test-notify">Test</button>` : ''}
            <button class="btn btn-outline btn-sm" type="button" data-action="standup" title="Yesterday / Today / Blockers, ready to paste">${icons.copy} Standup</button>
            <button class="btn btn-primary btn-sm" type="button" data-action="new-reminder">${icons.plus} Reminder</button>
         </div>
      </div>
      <div class="tiles">
         <div class="tile"><strong class="tabular">${upcoming.length}</strong><span>Reminders left today</span></div>
         <div class="tile"><strong class="tabular">${urgentTasks.length + urgentItems.length}</strong><span>Urgent &amp; high priority</span></div>
         <div class="tile${overdueCount ? ' is-alert' : ''}"><strong class="tabular">${dueItems.length + urgentItems.filter(i => i.due && i.due <= today).length}</strong><span>Due today${overdueCount ? ` · ${overdueCount} overdue` : ''}</span></div>
         <div class="tile"><strong class="tabular" data-ids="${[...todayIds].join(',')}">${todayIds.size ? '' : '0s'}</strong><span>Tracked today</span></div>
      </div>
      <div class="brief-grid">
         <div class="brief-main">
            ${section(`${icons.bell} Reminders today`, upcoming.length, upcoming.length || earlier.length ? `${upcoming.map(r => reminderRow(r)).join('')}${earlier.length ? `<details class="brief-earlier"><summary>Earlier today · ${earlier.length}</summary>${earlier.map(r => reminderRow(r)).join('')}</details>` : ''}` : '', 'No reminders today. Add one with + Reminder.')}
            ${section(`${icons.flag} Urgent &amp; high priority`, urgentTasks.length + urgentItems.length, [...urgentItems.map(briefItemRow), ...urgentTasks.map(briefTaskRow)].join(''), 'Nothing urgent. Set a priority on tasks or work items to see them here.')}
            ${section(`${icons.calendar} Due today &amp; overdue`, dueItems.length, dueItems.map(briefItemRow).join(''), 'No other work items due. Give work items a due date to see them here.')}
            ${section(`${icons.clock} Today's tasks`, todayTasks.length, todayTasks.map(briefTaskRow).join(''), "No tasks dated today yet. They'll appear as you add them on the board.")}
         </div>
         <aside class="brief-side">
            ${calendarConnected() ? (() => {
               const list = meetingsOn(today);
               const free = fmtFree(freeTime(today));
               return `
               <section class="card brief-card brief-meetings">
                  <div class="brief-card-head"><h2 class="card-title">${icons.calendar} Meetings today</h2>${list.length ? `<span class="brief-count">${list.length}</span>` : ''}</div>
                  ${list.length ? `<div class="brief-list">${list.map(e => meetingRow(e)).join('')}</div>` : '<p class="muted small">No meetings today.</p>'}
                  <p class="muted small meeting-free">${free ? `Free: ${esc(free)}` : 'No free time left in your working day.'}</p>
               </section>`;
            })() : ''}
            ${timesheetCard()}
            <section class="card brief-card brief-tomorrow">
               <div class="brief-card-head"><h2 class="card-title">Tomorrow</h2><span class="muted small">${esc(fmtShort(tomorrow))}</span></div>
               ${tomorrowRem.length || tomorrowDue.length || tomorrowTasks.length ? `
                  ${tomorrowRem.map(r => reminderRow(r)).join('')}
                  ${tomorrowDue.map(briefItemRow).join('')}
                  ${tomorrowTasks.length ? `<p class="brief-note">${tomorrowTasks.length} task${tomorrowTasks.length === 1 ? '' : 's'} planned: ${esc(tomorrowTasks.slice(0, 4).map(taskLabel).join(', '))}${tomorrowTasks.length > 4 ? '…' : ''}</p>` : ''}` : '<p class="muted small">Nothing planned for tomorrow yet.</p>'}
            </section>
            ${section(`Waiting on others`, waitingItems.length + waitingTasks.length, [...waitingItems.map(i => briefItemRow(i, { waiting: true })), ...waitingTasks.map(x => briefTaskRow(x, null, { waiting: true }))].join('') + (followUpCount ? `<p class="brief-note follow-note">${followUpCount} waiting ${followUpDays()}+ day${followUpDays() === 1 ? '' : 's'} without a follow-up.</p>` : ''), 'Nothing is waiting on someone else.')}
         </aside>
      </div>`;
}

