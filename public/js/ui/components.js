import { priorityRank } from '../core/constants.js';
import { esc } from '../core/dom.js';
import { fmtShort, textOn } from '../core/format.js';
import { icons } from '../core/icons.js';
import { isClosedStatus, statusChip, statusColor, statusOf } from '../domain/status.js';
import { alphabeticalProjects, byName, byOrder, childrenOf, isRunning, itemById, parentOf, projectById, projectColor, projectItems, projectName, state, subAttrs, tabById, taskItem, taskTitle, ui } from '../store.js';
import { jq } from './enhance.js';
import { priorityChip } from './pickers.js';

export function taskCard(t, { showDate = false, showTab = false } = {}) {
   const running = isRunning(t);
   const project = projectById(t.projectId);
   const item = taskItem(t);
   const mails = (t.emails || []).length;
   const meta = [
      project ?`<button type="button" class="tag tag-btn" data-action="change-project" data-id="${t.id}" title="Change project" style="--tag-bg:${project.color};--tag-color:${textOn(project.color)}">${esc(projectName(project.id))}</button>` : `<button type="button" class="tag tag-outline tag-btn" data-action="change-project" data-id="${t.id}" title="Change project">No project</button>`,
      item ? (() => {
         const st = item.status && item.status !== t.status ? statusOf(item.status) : null; // same as the task's own status → shown once, by the task chip
         return `<button type="button" class="item-chip${st ? ' has-status' : ''}" data-action="open-item" data-id="${item.id}" title="${st ? `Work item status: ${esc(st.label)} · click to open` : 'Open work item'}">${icons.item}<span class="item-chip-name">${esc(t.title ? item.title : 'Work item')}</span>${st ? `<span class="item-chip-status" style="--st:${statusColor(st)}">${esc(st.label)}</span>` : ''}</button>`;
      })() : '',
      statusChip(t, 'task'),
      priorityChip(t, 'task'),
      mails ?`<button type="button" class="mail-chip" data-action="edit-task" data-id="${t.id}" data-focus="emails" title="${mails} attached email${mails === 1 ? '' : 's'}">${icons.mail}${mails}</button>` : '',
      (t.files || []).length ? `<button type="button" class="mail-chip" data-action="edit-task" data-id="${t.id}" data-focus="files" title="${t.files.length} attached file${t.files.length === 1 ? '' : 's'}">${icons.paperclip}${t.files.length}</button>` : '',
      showTab && tabById(t.tabId) ? `<span>${esc(tabById(t.tabId).name)}</span>` : '',
      showDate ? `<span>${esc(fmtShort(t.date))}</span>` : '',
      t.notes ? `<span class="task-notes" title="${esc(t.notes)}">${esc(t.notes)}</span>` : ''
   ].filter(Boolean).join('');

   return `
      <article class="task${running ? ' is-running' : ''}${isClosedStatus(t.status) ? ' is-closed' : ''}" draggable="true" data-task-id="${t.id}" style="--project-color:${projectColor(t.projectId)}">
         <span class="task-handle">${icons.grip}</span>
         <div class="task-main">
            <button class="task-title" type="button" data-action="edit-task" data-id="${t.id}" title="${esc(taskTitle(t))}">${esc(taskTitle(t))}</button>
            <div class="task-meta">${meta}</div>
         </div>
         <div class="task-time tabular" data-ids="${t.id}" data-format="task"></div>
         <button class="timer-btn${running ? ' is-running' : ''}" type="button" data-action="toggle-timer" data-id="${t.id}" aria-label="${running ? 'Stop' : 'Start'} timer" title="${running ? 'Stop' : 'Start'} timer">${running ? icons.stop : icons.play}</button>
         <div class="task-actions">
            <button class="icon-btn" type="button" data-action="edit-task" data-id="${t.id}" data-focus="time" aria-label="Adjust time" title="Adjust time">${icons.clock}</button>
            <button class="icon-btn" type="button" data-action="open-transfer" data-id="${t.id}" aria-label="Transfer time" title="Transfer time to another task">${icons.transfer}</button>
            <button class="icon-btn" type="button" data-action="reset-task" data-id="${t.id}" aria-label="Reset time" title="Reset time to 0">${icons.reset}</button>
            <button class="icon-btn" type="button" data-action="duplicate-task" data-id="${t.id}" aria-label="Duplicate" title="Duplicate">${icons.copy}</button>
            <button class="icon-btn is-danger" type="button" data-action="delete-task" data-id="${t.id}" aria-label="Delete" title="Delete">${icons.trash}</button>
         </div>
      </article>`;
}

export function projectOptions(selected, { includeNone = true } = {}) {
   return (includeNone ? `<option value="">No project</option>` : '') + alphabeticalProjects().map(p => `<option value="${p.id}"${subAttrs(p)}${p.id === selected ? ' selected' : ''}>${esc(projectName(p.id))}</option>`).join('');
}

export function itemOptions(projectId, selected) {
   const p = projectById(projectId);
   if (!p) return '<option value="">Pick a project first</option>';
   const opt = it => `<option value="${it.id}"${it.id === selected ? ' selected' : ''}>${esc(it.title)}${it.done ? ' ✓' : ''}</option>`;
   const sorted = list => [...list.filter(i => !i.done), ...list.filter(i => i.done)];
   let html = '<option value="">No work item</option>' + sorted(projectItems(p.id)).map(opt).join('');
   if (!parentOf(p)) {
      childrenOf(p.id).sort(byName).forEach(s => {
         const list = projectItems(s.id);
         if (list.length) html += `<optgroup label="${esc(s.name)}">${sorted(list).map(opt).join('')}</optgroup>`;
      });
   }
   const current = itemById(selected);
   if (current && current.archived) html += opt(current);
   return html;
}

export function itemSelect(projectId, selected, extra = '') {
   return `<select class="select" name="itemId" aria-label="Work item" data-item-picker${projectId ? '' : ' disabled'} ${extra}>${itemOptions(projectId, selected)}</select>`;
}

export function refillItemSelect(select, projectId) {
   const current = select.value;
   select.innerHTML = itemOptions(projectId, current);
   select.disabled = !projectId;
   if (jq && jq(select).data('select2')) jq(select).trigger('change.select2');
}

export function tabOptions(selected) {
   return state.tabs.map(t => `<option value="${t.id}"${t.id === selected ? ' selected' : ''}>${esc(t.name)}</option>`).join('');
}

export function taskSorter() {
   return ui.taskSort === 'priority' ? (a, b) => priorityRank(a) - priorityRank(b) || byOrder(a, b) : byOrder;
}

export function sortToggle() {
   const byPrio = ui.taskSort === 'priority';
   return `<div class="segmented is-sm" role="group" aria-label="Order tasks">
      <button type="button" class="${byPrio ? '' : 'is-active'}" data-action="task-sort" data-sort="manual" title="Your own order (drag to reorder)">Manual</button>
      <button type="button" class="${byPrio ? 'is-active' : ''}" data-action="task-sort" data-sort="priority" title="Urgent first">${icons.flag} Priority</button>
   </div>`;
}

