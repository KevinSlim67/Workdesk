import { STATUSES, STATUS_GROUPS } from '../core/constants.js';
import { esc, uid } from '../core/dom.js';
import { markNotionDirty } from '../integrations/notion.js';
import { childrenOf, isRunning, state, ui } from '../store.js';

/* Status */

export const allStatuses = () => [...STATUSES, ...(state.settings.customStatuses || []).map(s => ({ ...s, group: s.group || 'custom' }))];
export const statusOf = key => (key ? allStatuses().find(s => s.key === key) || null : null);
export const statusColor = s => s.color || STATUS_GROUPS.find(g => g.key === s.group)?.color || '#8e979d';
export const isClosedStatus = key => statusOf(key)?.group === 'closed';

export function statusOptions(selected) {
   const list = allStatuses();
   // In the dropdown, Closed (Completed first) comes right after Active so it is near the top
   const order = ['todo', 'active', 'closed', 'waiting', 'paused', 'custom'];
   const groups = [...STATUS_GROUPS].sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
   return '<option value="">No status</option>' + groups.map(g => {
      const inGroup = list.filter(s => s.group === g.key).sort((a, b) => (b.key === 'completed') - (a.key === 'completed'));
      if (!inGroup.length) return '';
      return `<optgroup label="${esc(g.label)}">${inGroup.map(s => `<option value="${s.key}" data-color="${statusColor(s)}"${selected === s.key ? ' selected' : ''}>${esc(s.label)}</option>`).join('')}</optgroup>`;
   }).join('');
}

export function statusSelect(selected, extra = '') {
   return `<select class="select" name="status" aria-label="Status" data-item-picker data-new-label="status" ${extra}>${statusOptions(selected)}</select>`;
}

export function resolveStatus(value) {
   if (!value) return null;
   if (!value.startsWith('__new__')) return value;
   const label = value.slice(7).trim();
   const existing = allStatuses().find(s => s.label.toLowerCase() === label.toLowerCase());
   if (existing) return existing.key;
   const s = { key: `custom_${uid().slice(0, 8)}`, label, group: /^(pending|waiting|blocked|awaiting)/i.test(label) ? 'waiting' : 'custom' };
   state.settings.customStatuses = [...(state.settings.customStatuses || []), s];
   return s.key;
}

export function applyStatus(target, value, kind) {
   target.status = resolveStatus(value);
   target.updatedAt = Date.now();
   if (kind === 'item') {
      const closed = isClosedStatus(target.status);
      if (!!target.done !== closed) {
         target.done = closed;
         markNotionDirty(target.projectId);
      }
   }
}

export function syncTimerStatuses() {
   let changed = false;
   const runningItems = new Set(state.tasks.filter(isRunning).map(t => t.itemId).filter(Boolean));
   const sync = (obj, running, kind) => {
      if (running && !obj.autoStatus) {
         obj.autoStatus = { prev: obj.status || null };
         if (obj.status !== 'in_progress') applyStatus(obj, 'in_progress', kind);
         changed = true;
      } else if (!running && obj.autoStatus) {
         const prev = obj.autoStatus.prev;
         delete obj.autoStatus;
         if (obj.status === 'in_progress' && prev !== 'in_progress') applyStatus(obj, prev, kind);
         changed = true;
      }
   };
   state.tasks.forEach(t => sync(t, isRunning(t), 'task'));
   state.items.forEach(i => sync(i, runningItems.has(i.id), 'item'));
   return changed;
}

export function setItemDone(item, done) {
   item.done = done;
   if (done && !isClosedStatus(item.status)) item.status = 'completed';
   if (!done && isClosedStatus(item.status)) item.status = null;
   item.updatedAt = Date.now();
   markNotionDirty(item.projectId);
}

// Work item → its tasks. Runs before every save, so it covers every way an item can change (chips, item window,
// ticking it done, Notion sync).
// - Status: when an item becomes closed (e.g. Completed), its open tasks get the same status. Only on the change,
//   so reopening a task afterwards sticks.
// - Priority: tasks follow their item's priority unless the task's own priority was set by hand (priorityOwn).
export function applyItemRules() {
   const byItem = new Map();
   state.tasks.forEach(t => t.itemId && (byItem.get(t.itemId) || byItem.set(t.itemId, []).get(t.itemId)).push(t));
   state.items.forEach(item => {
      const tasks = byItem.get(item.id) || [];
      const closed = isClosedStatus(item.status);
      if (item.rulesSeen === undefined) {
         // First time: remember the current state and keep any task priority that differs as its own choice
         tasks.forEach(t => {
            if (t.priority && t.priority !== item.priority) t.priorityOwn = true;
         });
      } else if (closed && item.rulesSeen !== item.status) {
         tasks.forEach(t => {
            if (isClosedStatus(t.status)) return;
            if (isRunning(t)) t.autoStatus = { prev: item.status }; // takes the status when its timer stops
            else {
               delete t.autoStatus;
               t.status = item.status;
            }
            t.updatedAt = Date.now();
         });
      }
      item.rulesSeen = closed ? item.status : null;
      tasks.forEach(t => {
         if (!t.priorityOwn && (t.priority || null) !== (item.priority || null)) t.priority = item.priority || null;
      });
   });
   // A project whose status changed gets synced, which updates the Status on its Notion page
   state.projects.forEach(p => {
      const st = p.notion?.pageId ? projectStatus(p) : null;
      if (st && st !== p.notion.pushedStatus && !p.notion.dirty) markNotionDirty(p.id);
   });
}

// Project status: worked out from its work items (and subprojects'), or from its tasks when it has no work items.
// In progress wins over Pending, which wins over Completed. Can be set by hand instead (project.statusMode).
export const PROJECT_STATUSES = {
   in_progress: { label: 'In progress', color: '#0055b8' },
   pending: { label: 'Pending', color: '#d48806' },
   completed: { label: 'Completed', color: '#0b6b36' }
};

export function autoProjectStatus(p) {
   const ids = new Set([p.id, ...childrenOf(p.id).map(c => c.id)]);
   let list = state.items.filter(i => !i.archived && ids.has(i.projectId));
   if (!list.length) list = state.tasks.filter(t => ids.has(t.projectId));
   if (!list.length) return null;
   const group = o => statusOf(o.status)?.group || (o.done ? 'closed' : null);
   if (list.some(o => group(o) === 'active' || (o.sessions && isRunning(o)))) return 'in_progress';
   if (list.some(o => group(o) !== 'closed')) return 'pending';
   return 'completed';
}

export const projectStatus = p => (p && PROJECT_STATUSES[p.statusMode] ? p.statusMode : p ? autoProjectStatus(p) : null);

export function projectStatusChip(p) {
   const key = projectStatus(p);
   const st = PROJECT_STATUSES[key];
   const manual = !!PROJECT_STATUSES[p.statusMode];
   return `<button type="button" class="status-chip project-status${st ? '' : ' is-none'}" data-action="set-project-status" data-id="${p.id}" style="--st:${st ? st.color : '#949b9e'}" title="${st ? `${esc(st.label)} · ${manual ? 'set by hand' : 'from its work items'}. Click to change.` : 'No status yet · click to set one'}">${st ? esc(st.label) : 'Status'}${manual ? ' ✎' : ''}</button>`;
}

// A task's priority set by hand stays its own; clearing it makes the task follow its work item again
export function setTaskPriority(task, value) {
   task.priority = value || null;
   task.priorityOwn = !!value && !!task.itemId;
}

export function statusChip(obj, kind) {
   const s = statusOf(obj.status);
   return `<button type="button" class="status-chip${s ? '' : ' is-none'}" data-action="set-status" data-kind="${kind}" data-id="${obj.id}" style="--st:${s ? statusColor(s) : '#949b9e'}" title="${s ? `Status: ${esc(s.label)} · click to change` : 'Set a status'}">${s ? esc(s.label) : 'Status'}</button>`;
}

export function statusFilterMatch(obj) {
   const f = ui.statusFilter || 'all';
   if (f === 'all') return true;
   const s = statusOf(obj.status);
   if (f === 'open') return !s || s.group !== 'closed';
   if (f === 'waiting') return s?.group === 'waiting';
   if (f === 'active') return s?.group === 'active';
   if (f === 'closed') return s?.group === 'closed';
   if (f === 'none') return !s;
   return obj.status === f;
}

export function statusFilter() {
   const f = ui.statusFilter || 'all';
   const opt = (v, l) => `<option value="${v}"${f === v ? ' selected' : ''}>${esc(l)}</option>`;
   return `<div class="status-filter"><select class="select input-sm" data-status-filter aria-label="Filter by status">
      <optgroup label="Show">${opt('all', 'All statuses')}${opt('open', 'Open (not closed)')}${opt('active', 'Active')}${opt('waiting', 'Waiting on someone')}${opt('closed', 'Closed')}${opt('none', 'No status')}</optgroup>
      <optgroup label="One status">${allStatuses().map(s => opt(s.key, s.label)).join('')}</optgroup>
   </select></div>`;
}

