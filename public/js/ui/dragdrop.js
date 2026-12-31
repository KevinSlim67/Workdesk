import { $$ } from '../core/dom.js';
import { addDays, fmtShort, weekStartOf } from '../core/format.js';
import { fitItem } from '../domain/items.js';
import { attachEmails, hasFiles, uploadEmails } from '../features/emails.js';
import { addToFilesBox, attachFiles, droppedFiles } from '../features/files.js';
import { commit, itemById, nextOrder, projectById, projectName, state, tabById, taskById, taskLabel } from '../store.js';
import { toast } from './toast.js';

/* Drag and drop */

export let dragId = null;

export const clearDrop = () => $$('.is-drop-target, .is-drop-before, .is-drop-after, .nav-link.is-dragging').forEach(el => el.classList.remove('is-drop-target', 'is-drop-before', 'is-drop-after', 'is-dragging'));

export let dragProjectId = null;

export const projectDropTarget = e => {
   const link = e.target.closest?.('[data-drag-project]');
   if (!link || link.dataset.dragProject === dragProjectId) return null;
   const r = link.getBoundingClientRect();
   return { link, after: e.clientY > r.top + r.height / 2 };
};

/* Dropping files on tasks and work items (emails go to Emails, anything else to Files), and on a files box */

export const fileTarget = e => (e.target.closest?.('[data-email-drop]') ? null : e.target.closest?.('[data-files-owner], .task[data-task-id], .item-row[data-item-id]'));
export const clearFileOver = keep => $$('.is-file-over').forEach(el => el !== keep && el.classList.remove('is-file-over'));
export const isEmailFile = f => /\.(eml|msg)$/i.test(f.name) || f.type === 'message/rfc822';

export function initDragdrop() {
   document.addEventListener('dragstart', e => {
      const card = e.target.closest?.('.task[data-task-id]');
      if (!card) return;
      dragId = card.dataset.taskId;
      card.classList.add('is-dragging');
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', dragId);
   });

   document.addEventListener('dragend', () => {
      dragId = null;
      $$('.is-dragging').forEach(el => el.classList.remove('is-dragging'));
      clearDrop();
   });

   document.addEventListener('dragover', e => {
      if (!dragId) return;
      const target = e.target.closest('[data-drop-tab], [data-drop-project], .task[data-task-id]');
      clearDrop();
      if (!target || target.dataset.taskId === dragId) return;
      e.preventDefault();
      target.classList.add(target.classList.contains('task') ? 'is-drop-before' : 'is-drop-target');
   });

   document.addEventListener('drop', e => {
      if (!dragId) return;
      const target = e.target.closest('[data-drop-tab], [data-drop-project], .task[data-task-id]');
      const task = taskById(dragId);
      clearDrop();
      if (!target || !task) return;
      e.preventDefault();

      if (target.dataset.dropTab) {
         const tab = tabById(target.dataset.dropTab);
         if (tab.id === task.tabId) return;
         task.tabId = tab.id;
         if (tab.weekday) task.date = addDays(weekStartOf(task.date), tab.weekday - 1);
         task.order = nextOrder();
         commit();
         toast(`Moved to ${tab.name}${tab.weekday ? ` (${fmtShort(task.date)})` : ''}.`);
      } else if (target.dataset.dropProject) {
         const pid = target.dataset.dropProject === 'none' ? null : target.dataset.dropProject;
         if (task.projectId === pid) return;
         task.projectId = pid;
         fitItem(task);
         commit();
         toast(`Assigned to ${projectName(pid)}.`);
      } else {
         const list = target.closest('[data-list]');
         const ids = $$('.task[data-task-id]', list).map(el => el.dataset.taskId);
         if (!ids.includes(dragId)) return;
         const orders = ids.map(id => taskById(id).order || 0).sort((a, b) => a - b);
         ids.splice(ids.indexOf(dragId), 1);
         ids.splice(ids.indexOf(target.dataset.taskId), 0, dragId);
         ids.forEach((id, i) => (taskById(id).order = orders[i]));
         commit();
      }
   });

   document.addEventListener('dragstart', e => {
      const link = e.target.closest?.('[data-drag-project]');
      if (!link || dragId) return;
      dragProjectId = link.dataset.dragProject;
      link.classList.add('is-dragging');
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', dragProjectId);
   });

   document.addEventListener('dragend', () => {
      dragProjectId = null;
      clearDrop();
   });

   document.addEventListener('dragover', e => {
      if (!dragProjectId) return;
      const hit = projectDropTarget(e);
      clearDrop();
      if (!hit) return;
      e.preventDefault();
      hit.link.classList.add(hit.after ? 'is-drop-after' : 'is-drop-before');
   });

   document.addEventListener('drop', e => {
      if (!dragProjectId) return;
      const hit = projectDropTarget(e);
      const moving = projectById(dragProjectId);
      clearDrop();
      if (!hit || !moving) return;
      e.preventDefault();
      state.projects = state.projects.filter(p => p !== moving);
      const index = state.projects.findIndex(p => p.id === hit.link.dataset.dragProject);
      state.projects.splice(index + (hit.after ? 1 : 0), 0, moving);
      commit();
   });

   document.addEventListener('dragover', e => {
      if (!hasFiles(e) || dragId || dragProjectId || e.target.closest?.('[data-email-drop]')) return;
      e.preventDefault();
      const target = fileTarget(e);
      clearFileOver(target);
      if (target) {
         target.classList.add('is-file-over');
         e.dataTransfer.dropEffect = 'copy';
      } else e.dataTransfer.dropEffect = 'none';
   });

   document.addEventListener('dragleave', e => {
      if (hasFiles(e) && !e.relatedTarget) clearFileOver(null);
   });

   document.addEventListener('drop', async e => {
      if (!hasFiles(e) || e.target.closest?.('[data-email-drop]')) return;
      e.preventDefault();
      const target = fileTarget(e);
      clearFileOver(null);
      if (!target) return;
      const dropped = await droppedFiles(e.dataTransfer);
      if (target.matches('[data-files-owner]')) return addToFilesBox(target, dropped);
      const kind = target.dataset.taskId ? 'task' : 'item';
      const owner = kind === 'task' ? taskById(target.dataset.taskId) : itemById(target.dataset.itemId);
      if (!owner) return;
      const name = kind === 'task' ? taskLabel(owner) : owner.title;
      const emails = dropped.filter(x => !x.path.includes('/') && isEmailFile(x.file)).map(x => x.file);
      const others = dropped.filter(x => x.path.includes('/') || !isEmailFile(x.file));
      const mailCount = emails.length ? attachEmails(owner, await uploadEmails(emails)) : 0;
      const fileCount = others.length ? await attachFiles(kind, owner, others) : 0;
      if (!mailCount && !fileCount) return;
      commit();
      toast(`Attached ${[mailCount && `${mailCount} email${mailCount === 1 ? '' : 's'}`, fileCount && `${fileCount} file${fileCount === 1 ? '' : 's'}`].filter(Boolean).join(' and ')} to “${name}”.`);
   });

}

