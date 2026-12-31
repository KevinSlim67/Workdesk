import { $, $$, esc } from '../core/dom.js';
import { fmtClock, fmtDur, todayISO } from '../core/format.js';
import { icons } from '../core/icons.js';
import { syncTimerStatuses } from '../domain/status.js';
import { remindersOn } from '../features/reminders.js';
import { sendHeartbeat } from '../features/timer-safety.js';
import { PLANNER_BOARD_URL } from '../integrations/planner.js';
import { childrenOf, inProject, isRunning, msOnDay, orderedProjects, parentOf, projectById, projectColor, projectName, runningTasks, saveUi, scheduleSave, state, sumMs, taskLabel, taskMs, ui } from '../store.js';
import { mountEditors } from './editors.js';
import { enhance } from './enhance.js';
import { tipify } from './tooltips.js';
import { viewBoard } from '../views/board.js';
import { viewBrief } from '../views/brief.js';
import { viewCalendar } from '../views/calendar.js';
import { BIPM_URL, viewData } from '../views/data.js';
import { viewPlanner } from '../views/my-work.js';
import { viewProject } from '../views/project.js';
import { viewReport } from '../views/report.js';

/* Rendering */

export function render() {
   if (sendHeartbeat.running !== undefined && sendHeartbeat.running !== runningTasks().length > 0) sendHeartbeat();
   if (syncTimerStatuses()) scheduleSave();
   renderHeader();
   renderSidebar();
   renderMain();
   tick();
   tipify(document.body);
   enhance($('#main'));
   mountEditors($('#main'));
}

export const lastStart = t => Math.max(0, ...t.sessions.filter(x => !x.end).map(x => x.start));

export function renderHeader() {
   const running = runningTasks().sort((a, b) => lastStart(b) - lastStart(a));
   const el = $('#header-running');
   if (running.length < 2) ui.runningMenu = false;
   if (!running.length) {
      el.innerHTML = `<span class="header-idle">No timer running</span>`;
      return;
   }
   const [top, ...rest] = running;
   el.innerHTML = `
      <div class="running-pill">
         <span class="running-dot"></span>
         <button class="running-text" type="button" data-action="edit-task" data-id="${top.id}">${esc(taskLabel(top))} <span>· ${esc(projectName(top.projectId))}</span></button>
         <span class="running-time tabular" data-clock="${top.id}"></span>
         ${rest.length ? `<button class="running-count${ui.runningMenu ? ' is-open' : ''}" type="button" data-action="toggle-running-menu" aria-expanded="${!!ui.runningMenu}" title="Show all ${running.length} running timers">+${rest.length}</button>` : ''}
         <button class="icon-btn icon-btn-sm running-stop-at" type="button" data-action="stop-at" data-id="${top.id}" aria-label="Stop at an earlier time" title="Stop at an earlier time (forgot to stop it?)">${icons.clock}</button>
         <button class="timer-btn is-running is-small" type="button" data-action="toggle-timer" data-id="${top.id}" aria-label="Stop timer" title="Stop timer">${icons.stop}</button>
      </div>
      ${rest.length && ui.runningMenu ? `
      <div class="running-menu">
         <div class="running-menu-head">${running.length} timers running</div>
         ${running.map(t => `
            <div class="running-row">
               <span class="project-dot" style="--dot:${projectColor(t.projectId)}"></span>
               <button class="running-row-title" type="button" data-action="edit-task" data-id="${t.id}">${esc(taskLabel(t))}<span>${esc(projectName(t.projectId))}</span></button>
               <span class="running-row-time tabular" data-clock="${t.id}"></span>
               <button class="timer-btn is-running is-small" type="button" data-action="toggle-timer" data-id="${t.id}" aria-label="Stop timer" title="Stop timer">${icons.stop}</button>
            </div>`).join('')}
         <div class="running-menu-foot"><button class="btn btn-inverse btn-xs" type="button" data-action="stop-all">${icons.stop} Stop all</button></div>
      </div>` : ''}`;
}

export function navLink({ view, label, icon, meta = '', active, attrs = '', cls = '', after = '' }) {
   return `<button type="button" class="nav-link${cls ? ` ${cls}` : ''}${active ? ' is-active' : ''}" data-action="nav" data-view="${view}" ${attrs}>${icon}<span class="nav-label">${esc(label)}</span>${after}<span class="nav-meta tabular" ${meta.attrs || ''}>${meta.text || ''}</span></button>`;
}

export function renderSidebar() {
   const today = todayISO();
   const todayTasks = state.tasks.filter(t => t.date === today);
   const collapsed = ui.collapsed || {};
   const projects = orderedProjects().filter(p => {
      const parent = parentOf(p);
      return !parent || !collapsed[parent.id] || (ui.view === 'project' && ui.projectId === p.id);
   }).map(p => {
      const tasks = state.tasks.filter(t => inProject(t, p.id));
      const subCount = parentOf(p) ? 0 : childrenOf(p.id).length;
      const isClosed = !!collapsed[p.id];
      return navLink({
         view: 'project',
         label: p.name,
         after: subCount ? `<span class="nav-caret${isClosed ? ' is-closed' : ''}" role="button" tabindex="0" data-action="toggle-collapse" data-id="${p.id}" aria-expanded="${!isClosed}" title="${isClosed ? `Show ${subCount} subproject${subCount === 1 ? '' : 's'}` : 'Hide subprojects'}">${isClosed ? `<span class="nav-caret-count">${subCount}</span>` : ''}${icons.right}</span>` : '',
         cls: parentOf(p) ? 'is-sub' : '',
         icon: `<span class="project-dot" style="--dot:${p.color}"></span>`,
         meta: { text: fmtDur(sumMs(tasks)), attrs: `data-ids="${tasks.map(t => t.id).join(',')}"` },
         active: ui.view === 'project' && ui.projectId === p.id,
         attrs: `data-project-id="${p.id}" data-drop-project="${p.id}" data-drag-project="${p.id}" draggable="true" title="${esc(projectName(p.id))}"`
      });
   }).join('');
   const noneTasks = state.tasks.filter(t => !t.projectId);

   $('#sidebar').innerHTML = `
      <div class="sidebar-scroll">
      <div class="sidebar-section">
         <div class="sidebar-heading">Workspace</div>
         ${navLink({ view: 'brief', label: 'Daily brief', icon: `<span class="nav-icon">${icons.sun}</span>`, meta: { text: (() => { const n = remindersOn(todayISO()).filter(r => !r.done && r.at >= Date.now()).length; return n ? `${n} reminder${n === 1 ? '' : 's'}` : ''; })() }, active: ui.view === 'brief' })}
         ${navLink({ view: 'calendar', label: 'Calendar', icon: `<span class="nav-icon">${icons.calendar}</span>`, active: ui.view === 'calendar' })}
         ${navLink({ view: 'board', label: 'Board', icon: `<span class="nav-icon">${icons.board}</span>`, meta: { text: fmtDur(sumMs(todayTasks)), attrs: `data-ids="${todayTasks.map(t => t.id).join(',')}" title="Logged today"` }, active: ui.view === 'board' })}
         ${navLink({ view: 'planner', label: 'My work', icon: `<span class="nav-icon">${icons.flag}</span>`, meta: { text: (() => { const n = state.items.filter(i => !i.done && !i.archived).length; return n ? `${n} open` : ''; })() }, active: ui.view === 'planner' })}
         ${navLink({ view: 'report', label: 'Reports', icon: `<span class="nav-icon">${icons.report}</span>`, active: ui.view === 'report' })}
         ${navLink({ view: 'data', label: 'Data & export', icon: `<span class="nav-icon">${icons.data}</span>`, active: ui.view === 'data' })}
      </div>
      <div class="sidebar-section">
         <div class="sidebar-heading">Projects <button class="icon-btn icon-btn-sm" type="button" data-action="new-project" aria-label="New project" title="New project">${icons.plus}</button></div>
         ${projects}
         ${navLink({
            view: 'project',
            label: 'No project',
            icon: `<span class="project-dot is-none"></span>`,
            meta: { text: fmtDur(sumMs(noneTasks)), attrs: `data-ids="${noneTasks.map(t => t.id).join(',')}"` },
            active: ui.view === 'project' && ui.projectId === 'none',
            attrs: `data-project-id="none" data-drop-project="none"`
         })}
      </div>
      </div>
      <div class="sidebar-foot">
         <a class="nav-link" href="${BIPM_URL}" target="_blank" rel="noopener" title="Open My Timesheet on BIPM in a new tab"><span class="nav-icon">${icons.external}</span><span class="nav-label">BIPM timesheet</span><span class="nav-meta"></span></a>
         <a class="nav-link" href="${PLANNER_BOARD_URL}" target="_blank" rel="noopener" title="Open the team Planner board in a new tab"><span class="nav-icon">${icons.external}</span><span class="nav-label">Planner board</span><span class="nav-meta"></span></a>
      </div>`;
}

export function renderMain() {
   const main = $('#main');
   const keep = $$('[data-preserve]', main).map(el => ({ key: el.dataset.preserve, value: el.value, focused: document.activeElement === el }));
   if (ui.view === 'project' && ui.projectId !== 'none' && !projectById(ui.projectId)) ui.view = 'board';
   $$('body > .datepicker-dropdown').forEach(el => el.remove());
   main.innerHTML = ui.view === 'report' ? viewReport() : ui.view === 'data' ? viewData() : ui.view === 'project' ? viewProject() : ui.view === 'brief' ? viewBrief() : ui.view === 'calendar' ? viewCalendar() : ui.view === 'planner' ? viewPlanner() : viewBoard();
   keep.forEach(k => {
      const el = $(`[data-preserve="${k.key}"]`, main);
      if (!el) return;
      if (el.tagName !== 'SELECT' || [...el.options].some(o => o.value === k.value)) el.value = k.value;
      if (k.focused) el.focus();
   });
   saveUi();
}

export function setTime(el, text) {
   if (el.dataset.time === text) return;
   el.dataset.time = text;
   el.textContent = text;
}

export function tick() {
   const now = Date.now();
   const running = runningTasks();
   const runningIds = new Set(running.map(t => t.id));
   const tasksById = new Map(state.tasks.map(t => [t.id, t]));
   $$('[data-ids]').forEach(el => {
      const ids = el.dataset.ids ? el.dataset.ids.split(',') : [];
      if (el.dataset.rendered && !ids.some(id => runningIds.has(id))) return;
      if (el.dataset.format === 'task') {
         const t = tasksById.get(ids[0]);
         if (t) setTime(el, isRunning(t) ? fmtClock(taskMs(t, now)) : fmtDur(taskMs(t, now)));
      } else {
         const day = el.dataset.onDay;
         setTime(el, fmtDur(ids.reduce((s, id) => s + (tasksById.has(id) ? (day ? msOnDay(tasksById.get(id), day, now) : taskMs(tasksById.get(id), now)) : 0), 0)));
      }
      el.dataset.rendered = '1';
   });
   $$('[data-clock]').forEach(el => {
      const t = tasksById.get(el.dataset.clock);
      if (t) setTime(el, fmtClock(taskMs(t, now)));
   });
   const first = running[0];
   document.title = first ? `● ${fmtClock(taskMs(first, now))} · ${taskLabel(first)}${running.length > 1 ? ` (+${running.length - 1})` : ''}` : 'Workdesk';
}

