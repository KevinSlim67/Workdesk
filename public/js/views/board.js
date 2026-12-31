import { esc } from '../core/dom.js';
import { addDays, fmtDate, rangeLabel, todayISO, weekStartOf } from '../core/format.js';
import { icons } from '../core/icons.js';
import { statusFilter, statusFilterMatch } from '../domain/status.js';
import { dateForTab, inRange, isRunning, projectById, state, tabById, ui, weekdayTabForDate } from '../store.js';
import { itemSelect, projectOptions, sortToggle, taskCard, taskSorter } from '../ui/components.js';

export function weekTitle(weekStart) {
   const current = weekStartOf(todayISO());
   if (weekStart === current) return 'This week';
   if (weekStart === addDays(current, -7)) return 'Last week';
   if (weekStart === addDays(current, 7)) return 'Next week';
   return `Week of ${fmtDate(weekStart, { day: 'numeric', month: 'short' })}`;
}

export function viewBoard() {
   const weekMode = ui.weekMode === 'week';
   const from = weekMode ? ui.weekStart : null;
   const to = weekMode ? addDays(ui.weekStart, 6) : null;
   const today = todayISO();

   if (!tabById(ui.tabId)) {
      const todayTab = weekMode && today >= from && today <= to ? weekdayTabForDate(today) : null;
      ui.tabId = (todayTab || state.tabs[0])?.id || null;
   }

   const head = `
      <div class="page-head">
         <div>
            <div class="eyebrow">Board</div>
            <h1 class="page-title">${weekMode ? weekTitle(ui.weekStart) : 'All time'}</h1>
            <p class="page-sub">${weekMode ? esc(rangeLabel(from, to)) : 'Every task in each tab, whatever its date'}</p>
         </div>
         <div class="toolbar">
            ${weekMode ? `
            <div class="stepper">
               <button class="icon-btn" type="button" data-action="week-shift" data-dir="-1" aria-label="Previous week">${icons.left}</button>
               <span class="stepper-label">${esc(rangeLabel(from, to))}</span>
               <button class="icon-btn" type="button" data-action="week-shift" data-dir="1" aria-label="Next week">${icons.right}</button>
            </div>
            <button class="btn btn-outline btn-sm${ui.weekStart === weekStartOf(today) ? ' is-placeholder' : ''}" type="button" data-action="week-today"${ui.weekStart === weekStartOf(today) ? ' tabindex="-1" aria-hidden="true"' : ''}>This week</button>` : ''}
            <div class="segmented" role="group" aria-label="Board range">
               <button type="button" class="${weekMode ? 'is-active' : ''}" data-action="week-mode" data-mode="week">Week</button>
               <button type="button" class="${!weekMode ? 'is-active' : ''}" data-action="week-mode" data-mode="all">All time</button>
            </div>
         </div>
      </div>`;

   if (!state.tabs.length) {
      return head + `
         <div class="empty">
            <strong>No tabs yet</strong>
            <span>Tabs hold your tasks: one per weekday, or anything else (Backlog, Meetings…).</span>
            <div class="btn-group">
               <button class="btn btn-primary" type="button" data-action="seed-week">${icons.plus} Add Monday to Friday</button>
               <button class="btn btn-outline" type="button" data-action="new-tab">New tab</button>
            </div>
         </div>`;
   }

   const tabsHtml = state.tabs.map(tab => {
      const tasks = state.tasks.filter(t => t.tabId === tab.id && inRange(t, from, to));
      const date = weekMode ? dateForTab(tab, ui.weekStart) : null;
      const meta = [date ? fmtDate(date, { day: 'numeric', month: 'short' }) : '', `<span data-ids="${tasks.map(t => t.id).join(',')}"></span>`].filter(Boolean).join(' · ');
      return `
         <button type="button" class="tab${tab.id === ui.tabId ? ' is-active' : ''}${tasks.some(isRunning) ? ' has-running' : ''}" data-action="select-tab" data-tab-id="${tab.id}" data-drop-tab="${tab.id}" title="Double-click to edit">
            <span class="tab-name">${esc(tab.name)}${date === today ? '<span class="tab-today" title="Today"></span>' : ''}</span>
            <span class="tab-meta tabular">${meta}</span>
         </button>`;
   }).join('');

   const tab = tabById(ui.tabId);
   const allInTab = state.tasks.filter(t => t.tabId === tab.id && inRange(t, from, to));
   const tasks = allInTab.filter(statusFilterMatch).sort(taskSorter());
   const hiddenByFilter = allInTab.length - tasks.length;
   const tabDate = weekMode ? dateForTab(tab, ui.weekStart) : null;
   const showDate = !tabDate;
   const defaultDate = tabDate || (tab.weekday ? addDays(weekStartOf(today), tab.weekday - 1) : weekMode && !(today >= from && today <= to) ? from : today);

   return head + `
      <div class="tabs-bar" role="tablist">
         ${tabsHtml}
         <button type="button" class="tab tab-add" data-action="new-tab">${icons.plus} New tab</button>
      </div>
      <div class="panel-head">
         <h2 class="panel-title">${esc(tab.name)} ${tabDate ? `<small>${esc(fmtDate(tabDate, { day: 'numeric', month: 'long', year: 'numeric' }))}</small>` : ''}
            <button class="icon-btn icon-btn-sm" type="button" data-action="edit-tab" data-id="${tab.id}" aria-label="Edit tab" title="Edit tab">${icons.edit}</button>
         </h2>
         <div class="panel-tools">
            ${statusFilter()}
            ${sortToggle()}
            <span class="total-badge tabular"><span>Total</span><b data-ids="${tasks.map(t => t.id).join(',')}"></b></span>
         </div>
      </div>
      <form class="add-task has-project" data-form="add-task" data-tab-id="${tab.id}">
         <input class="input add-task-title" name="title" placeholder="What are you working on?" autocomplete="off" data-preserve="add-title">
         <select class="select" name="projectId" aria-label="Project" data-preserve="add-project" data-search>${projectOptions(ui.lastProjectId)}</select>
         ${itemSelect(projectById(ui.lastProjectId) ? ui.lastProjectId : '', '', 'data-preserve="add-item"')}
         <input class="input" type="text" data-date name="date" value="${defaultDate}" aria-label="Date" data-preserve="add-date-${tab.id}-${ui.weekStart}-${ui.weekMode}">
         <div class="btn-group">
            <button class="btn" type="submit" name="mode" value="add">${icons.plus} Add</button>
            <button class="btn btn-primary" type="submit" name="mode" value="start" title="Add and start the timer">${icons.play} Start</button>
         </div>
      </form>
      ${tasks.length ? `<div class="task-list" data-list>${tasks.map(t => taskCard(t, { showDate })).join('')}</div>
      <div class="list-total"><span class="list-total-count">${tasks.length} task${tasks.length === 1 ? '' : 's'}</span><span class="total-badge tabular"><span>Total</span><b data-ids="${tasks.map(t => t.id).join(',')}"></b></span></div>` : `
         <div class="empty">
            <strong>${hiddenByFilter ? `${hiddenByFilter} task${hiddenByFilter === 1 ? '' : 's'} hidden by the status filter` : `Nothing in ${esc(tab.name)}${weekMode ? ' this week' : ''}`}</strong>
            <span>${hiddenByFilter ? 'Change the filter above to see them.' : 'Add a task above. Drag tasks onto another tab to move them, or onto a project in the sidebar to assign it.'}</span>
         </div>`}`;
}

