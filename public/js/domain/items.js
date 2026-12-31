import { uid } from '../core/dom.js';
import { todayISO } from '../core/format.js';
import { createTask, startTimer, stopTimer } from './tasks.js';
import { addTomb, markNotionDirty } from '../integrations/notion.js';
import { commit, isRunning, projectById, state, tabById, taskItem, ui, weekdayTabForDate } from '../store.js';
import { toast } from '../ui/toast.js';

/* Work items */

export function createItem(projectId, title) {
   const order = state.items.filter(i => i.projectId === projectId).reduce((m, i) => Math.max(m, i.order ?? 0), -1) + 1;
   // New work items get a Planner card by default; untick it on the item to opt out
   const item = { id: uid(), projectId, title: title.trim(), done: false, notes: [], order, planner: { on: true }, createdAt: Date.now(), updatedAt: Date.now() };
   state.items.push(item);
   markNotionDirty(projectId);
   return item;
}

export function fitItem(task) {
   const it = taskItem(task);
   if (it && it.projectId !== task.projectId) {
      if (!task.title) task.title = it.title;
      task.itemId = null;
   }
}

export function stripNotionIds(blocks) {
   return (blocks || []).filter(b => b.type !== 'unsupported' && b.type !== 'anchor').map(b => {
      const copy = { ...b };
      delete copy.notionId;
      delete copy.base;
      return copy;
   });
}

export function moveItem(item, projectId) {
   if (!projectId || projectId === item.projectId) return;
   const from = projectById(item.projectId);
   if (item.notionId) addTomb(from, { notionId: item.notionId, base: item.base });
   item.notionId = null;
   item.base = null;
   item.notes = stripNotionIds(item.notes);
   markNotionDirty(item.projectId);
   item.projectId = projectId;
   item.order = state.items.filter(i => i.projectId === projectId && i !== item).reduce((m, i) => Math.max(m, i.order ?? 0), -1) + 1;
   item.updatedAt = Date.now();
   state.tasks.forEach(t => {
      if (t.itemId === item.id) t.projectId = projectId;
   });
   markNotionDirty(projectId);
}

export function deleteItem(item) {
   state.tasks.forEach(t => {
      if (t.itemId !== item.id) return;
      if (!t.title) t.title = item.title;
      t.itemId = null;
   });
   if (item.notionId) addTomb(projectById(item.projectId), { notionId: item.notionId, base: item.base });
   state.items = state.items.filter(i => i !== item);
   markNotionDirty(item.projectId);
}

export function startItem(item) {
   const running = state.tasks.filter(t => t.itemId === item.id && isRunning(t));
   if (running.length) {
      running.forEach(t => stopTimer(t));
      commit();
      return;
   }
   const today = todayISO();
   const tab = weekdayTabForDate(today) || tabById(ui.tabId) || state.tabs[0];
   if (!tab) {
      toast('Create a tab on the Board first.');
      return;
   }
   const task = createTask({ title: '', projectId: item.projectId, itemId: item.id, tabId: tab.id, date: today });
   startTimer(task);
   commit();
   toast(`Timer started on “${item.title}” in ${tab.name}. Click the task to name what you're doing.`);
}

