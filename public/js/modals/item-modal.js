import { $, $$, esc } from '../core/dom.js';
import { fmtShort } from '../core/format.js';
import { icons } from '../core/icons.js';
import { deleteItem, moveItem, startItem } from '../domain/items.js';
import { applyStatus, setItemDone, statusSelect } from '../domain/status.js';
import { emailBox, openEmailModal, removeEmail, wireEmailBox } from '../features/emails.js';
import { filesBox } from '../features/files.js';
import { branchBox, linksBox } from '../features/links.js';
import { peopleBox, refreshPeopleBox } from '../features/people.js';
import { openReminderModal } from '../features/reminders.js';
import { fillPeopleList, readWaitingFields, showWaitingFields, waitingFields } from '../features/waiting.js';
import { markNotionDirty } from '../integrations/notion.js';
import { parsePlannerCard, plannerCardUrl, updatePlannerPreview } from '../integrations/planner.js';
import { openTaskModal } from './task-modal.js';
import { byDateDesc, commit, isRunning, projectName, scheduleSave, state, taskById } from '../store.js';
import { projectOptions } from '../ui/components.js';
import { mountEditors } from '../ui/editors.js';
import { jq } from '../ui/enhance.js';
import { closeModal, confirmModal, modal, modalPane, modalTabs, openModal } from '../ui/modal.js';
import { priorityOptions } from '../ui/pickers.js';
import { render, tick } from '../ui/render.js';
import { toast } from '../ui/toast.js';

/* Work item modal */

export function itemTasksHtml(item) {
   const tasks = state.tasks.filter(t => t.itemId === item.id).sort(byDateDesc);
   if (!tasks.length) return '<div class="log-empty">No tracked tasks yet. Press Start timer, or pick this work item when you add a task.</div>';
   return `<div class="log">${tasks.map(t => `
      <button type="button" class="log-row item-task-row" data-modal-action="open-task" data-id="${t.id}">
         <span>${esc(fmtShort(t.date))} · ${esc(t.title || 'No description')}</span>
         <strong class="tabular" data-ids="${t.id}" data-format="task"></strong>
         <span>${isRunning(t) ? '<span class="running-dot"></span>' : ''}</span>
      </button>`).join('')}</div>`;
}

export function openItemModal(item, focus) {
   if (!item) return;
   const tasks = state.tasks.filter(t => t.itemId === item.id);
   // A dot on the Notes tab when there is something written there
   const hasNotes = (item.notes || []).some(b => b.type !== 'anchor' && (b.text || b.type === 'divider'));
   const itemTab = focus || 'details';
   const form = openModal({
      wide: true,
      title: `${icons.item} Work item`,
      body: `
         <div class="item-head">
            <button type="button" class="item-check is-big${item.done ? ' is-checked' : ''}" data-modal-action="toggle-done" title="Mark as done" aria-pressed="${!!item.done}"></button>
            <input class="item-title-input" name="title" value="${esc(item.title)}" placeholder="Work item name" autocomplete="off" aria-label="Work item name">
         </div>
         ${modalTabs([['details', 'Details'], ['notes', `Notes${hasNotes ? '<span class="tab-dot" title="Has notes"></span>' : ''}`], ['attach', 'Attachments', '.email-row, .file-row:not(.person-row)'], ['links', 'Links', '.link-row'], ['people', 'People', '.person-row'], ['tasks', `Tasks${tasks.length ? `<span class="tab-count">${tasks.length}</span>` : ''}`]], itemTab)}
         ${modalPane('details', itemTab, `
         <div class="item-facts">
            <label class="field"><span class="field-label">Project</span><select class="select input-sm" name="projectId" data-search>${projectOptions(item.projectId, { includeNone: false })}</select></label>
            <label class="field"><span class="field-label">Status</span>${statusSelect(item.status).replace('class="select"', 'class="select input-sm"')}</label>
            <label class="field"><span class="field-label">Priority</span><select class="select input-sm" name="priority">${priorityOptions(item.priority)}</select></label>
            <label class="field"><span class="field-label">Due date</span><input class="input input-sm" type="text" data-date name="due" value="${item.due || ''}" placeholder="No due date"></label>
            <div class="item-fact"><span>Total time</span><strong class="tabular" data-ids="${tasks.map(t => t.id).join(',')}"></strong></div>
            <div class="item-fact"><span>Tracked tasks</span><strong class="tabular">${tasks.length}</strong></div>
         </div>
         ${waitingFields('item', item)}
         <div class="section-label">Planner</div>
         <div class="planner-box${item.planner?.on ? ' is-on' : ''}">
            <label class="planner-switch"><input type="checkbox" name="plannerOn"${item.planner?.on ? ' checked' : ''}> <span>Keep a card for this on Planner</span></label>
            <div class="planner-fields">
               <label class="field"><span class="field-label">Estimate (hours)</span><input class="input input-sm" type="number" step="0.25" min="0" name="estimate" value="${item.estimate ?? ''}" placeholder="e.g. 4"></label>
               <label class="field"><span class="field-label">Existing card (optional)</span><input class="input input-sm" name="plannerCard" value="${esc(item.planner?.cardId ? plannerCardUrl(item.planner.cardId) : '')}" placeholder="Paste “Copy link to task” here to use a card you already have" autocomplete="off"></label>
               <label class="field is-wide"><span class="field-label">Planner note</span><textarea class="textarea" name="plannerNote" rows="2" placeholder="Short text shown on the card, e.g. Pending for client to send content">${esc(item.plannerNote || '')}</textarea></label>
               <p class="muted small is-wide" id="planner-preview"></p>
            </div>
         </div>`)}
         ${modalPane('notes', itemTab, `<div class="editor-card"><div class="editor" data-editor="item:${item.id}"></div></div>`)}
         ${modalPane('attach', itemTab, `
         <div class="section-label" id="item-emails">Emails</div>
         ${emailBox(item.emails)}
         <div class="section-label" id="item-files">Files</div>
         ${filesBox('item', item)}`)}
         ${modalPane('links', itemTab, `
         <div class="section-label">Links</div>
         ${linksBox('item', item)}
         <div class="section-label">Branch</div>
         ${branchBox('item', item)}`)}
         ${modalPane('people', itemTab, `${peopleBox('item', item)}${tasks.length ? '<p class="muted small">Includes the people on its tasks’ emails.</p>' : ''}`)}
         ${modalPane('tasks', itemTab, `<div id="item-tasks">${itemTasksHtml(item)}</div>`)}`,
      foot: `<button class="btn btn-danger btn-sm" type="button" data-modal-action="delete">${icons.trash} Delete</button>
         <span class="spacer"></span>
         <button class="btn btn-outline btn-sm" type="button" data-modal-action="reminder">${icons.bell} Reminder</button>
         <button class="btn btn-outline btn-sm" type="button" data-modal-action="start">${icons.play} Start timer</button>
         <button class="btn btn-primary btn-sm" type="button" data-close>Done</button>`,
      onInput: (e, f) => {
         if (e.target.name === 'title' && e.type === 'input') {
            item.title = e.target.value;
            item.updatedAt = Date.now();
            scheduleSave();
            markNotionDirty(item.projectId);
         }
         if (e.target.name === 'plannerOn' && e.type === 'change') {
            item.planner = { ...(item.planner || {}), on: e.target.checked };
            $('.planner-box', f).classList.toggle('is-on', e.target.checked);
            scheduleSave();
         }
         if (e.target.name === 'estimate' && e.type === 'input') {
            const v = parseFloat(e.target.value);
            item.estimate = Number.isFinite(v) && v > 0 ? Math.round(v * 4) / 4 : null;
            scheduleSave();
         }
         if (e.target.name === 'plannerNote' && e.type === 'input') {
            item.plannerNote = e.target.value;
            scheduleSave();
         }
         if (e.target.name === 'plannerCard' && e.type === 'change') {
            const id = parsePlannerCard(e.target.value);
            if (e.target.value.trim() && !id) toast('That doesn’t look like a Planner task link. In Planner: open the card, ⋯ → Copy link to task.');
            item.planner = { ...(item.planner || {}), cardId: id || null, ...(id ? { on: true } : {}) };
            if (id) {
               f.plannerOn.checked = true;
               $('.planner-box', f).classList.add('is-on');
            }
            scheduleSave();
         }
         if (['estimate', 'plannerNote'].includes(e.target.name)) updatePlannerPreview(f, item);
         if (['waitingOn', 'waitingSince'].includes(e.target.name) && e.type === 'change') {
            readWaitingFields(f, item);
            scheduleSave();
         }
         if (e.target.name === 'status' && e.type === 'change') {
            applyStatus(item, e.target.value, 'item');
            showWaitingFields(f, item.status);
            readWaitingFields(f, item);
            const check = $('.item-check.is-big', f);
            check.classList.toggle('is-checked', !!item.done);
            check.setAttribute('aria-pressed', !!item.done);
            scheduleSave();
         }
         if (e.target.name === 'due' && e.type === 'change') {
            item.due = e.target.value || null;
            item.updatedAt = Date.now();
            scheduleSave();
         }
         if (e.target.name === 'priority' && e.type === 'change') {
            item.priority = e.target.value || null;
            item.updatedAt = Date.now();
            scheduleSave();
         }
         if (e.target.name === 'projectId' && e.type === 'change' && e.target.value && e.target.value !== item.projectId) {
            moveItem(item, e.target.value);
            scheduleSave();
            toast(`Moved to ${projectName(item.projectId)}.`);
         }
      },
      onClick: async (action, el, f) => {
         if (action === 'open-email') return openEmailModal(el.dataset.emailId, { onBack: () => openItemModal(item, 'attach') });
         if (action === 'reminder') return openReminderModal(null, { targetKind: 'item', targetId: item.id, priority: item.priority });
         if (action === 'remove-email') {
            removeEmail(item, el.dataset.emailId);
            return refreshItemEmails();
         }
         if (action === 'toggle-done') {
            setItemDone(item, !item.done);
            el.classList.toggle('is-checked', item.done);
            el.setAttribute('aria-pressed', item.done);
            const sel = f.status;
            if (sel) {
               sel.value = item.status || '';
               jq(sel).trigger('change.select2');
            }
            scheduleSave();
         }
         if (action === 'start') {
            closeModal();
            startItem(item);
         }
         if (action === 'open-task') {
            closeModal();
            openTaskModal(taskById(el.dataset.id));
         }
         if (action === 'delete') {
            const count = state.tasks.filter(t => t.itemId === item.id).length;
            const ok = await confirmModal('Delete work item?', `“${esc(item.title)}” and its notes will be removed${item.notionId ? ', in Notion too' : ''}.${count ? ` Its ${count} tracked task${count === 1 ? '' : 's'} and their time are kept.` : ''}`);
            if (!ok) return openItemModal(item);
            deleteItem(item);
            commit();
         }
      }
   });
   mountEditors(form);
   updatePlannerPreview(form, item);
   const refreshItemEmails = wireEmailBox(form, item);
   $$('[data-people-owner]', form).forEach(refreshPeopleBox);
   fillPeopleList(form);
   tick();
   modal.addEventListener('close', () => {
      if (!item.title.trim()) item.title = 'Untitled';
      render();
   }, { once: true });
}

