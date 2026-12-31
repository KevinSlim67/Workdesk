import { PRIORITIES, priorityOf } from '../core/constants.js';
import { $, esc } from '../core/dom.js';
import { icons } from '../core/icons.js';
import { fitItem } from '../domain/items.js';
import { setTaskPriority } from '../domain/status.js';
import { commit, projectName, state, taskTitle } from '../store.js';
import { projectOptions } from './components.js';
import { enhance, jq } from './enhance.js';
import { toast } from './toast.js';

/* Quick project switch */

export function closeProjectPicker() {
   const open = $('.project-picker');
   if (!open) return;
   const select = $('select', open);
   if (select && jq(select).data('select2')) jq(select).select2('destroy');
   open.remove();
}

export function openProjectPicker(task, anchor) {
   closeProjectPicker();
   const wrap = document.createElement('div');
   wrap.className = 'project-picker';
   wrap.innerHTML = `<select class="select input-sm" aria-label="Change project" data-search>${projectOptions(task.projectId)}</select>`;
   const r = anchor.getBoundingClientRect();
   wrap.style.top = `${r.bottom + window.scrollY + 6}px`;
   wrap.style.left = `${Math.min(r.left, innerWidth - 300) + window.scrollX}px`;
   document.body.append(wrap);
   enhance(wrap);
   const select = $('select', wrap);
   select.addEventListener('change', () => {
      const pid = select.value || null;
      if (pid === task.projectId) return;
      task.projectId = pid;
      fitItem(task);
      commit();
      toast(`Moved “${taskTitle(task)}” to ${projectName(pid)}.`);
   });
   jq(select)
      .on('select2:close', () => setTimeout(closeProjectPicker))
      .select2('open');
}

/* Priority */

export function priorityOptions(selected) {
   return '<option value="">No priority</option>' + PRIORITIES.map(p => `<option value="${p.key}" data-color="${p.color}"${selected === p.key ? ' selected' : ''}>${p.label}</option>`).join('');
}

export function priorityChip(obj, kind) {
   const p = priorityOf(obj.priority);
   return `<button type="button" class="prio-chip${p ? '' : ' is-none'}" data-action="set-priority" data-kind="${kind}" data-id="${obj.id}" style="--prio:${p ? p.color : '#949b9e'}" title="${p ? `${p.label} priority · click to change` : 'Set a priority'}">${icons.flag}${p ? esc(p.label) : ''}</button>`;
}

export function openChoicePicker(anchor, selectHtml, onValue) {
   closeProjectPicker();
   const wrap = document.createElement('div');
   wrap.className = 'project-picker';
   wrap.innerHTML = selectHtml;
   const r = anchor.getBoundingClientRect();
   wrap.style.top = `${r.bottom + window.scrollY + 6}px`;
   wrap.style.left = `${Math.min(r.left, innerWidth - 300) + window.scrollX}px`;
   document.body.append(wrap);
   enhance(wrap);
   const select = $('select', wrap);
   select.addEventListener('change', () => onValue(select.value));
   jq(select)
      .on('select2:close', () => setTimeout(closeProjectPicker))
      .select2('open');
}

export function openPriorityPicker(target, anchor, onDone) {
   openChoicePicker(anchor, `<select class="select input-sm" aria-label="Priority">${priorityOptions(target.priority)}</select>`, value => {
      if (state.tasks.includes(target)) setTaskPriority(target, value);
      else target.priority = value || null;
      target.updatedAt = Date.now();
      onDone();
   });
}

