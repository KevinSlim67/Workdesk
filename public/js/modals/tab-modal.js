import { WEEKDAYS } from '../core/constants.js';
import { esc, uid } from '../core/dom.js';
import { fmtDur } from '../core/format.js';
import { icons } from '../core/icons.js';
import { commit, state, sumMs, ui } from '../store.js';
import { modalError, openModal } from '../ui/modal.js';

/* Tab modal */

export function openTabModal(tab) {
   const takenDays = new Set(state.tabs.filter(t => t !== tab && t.weekday).map(t => t.weekday));
   openModal({
      title: tab ? 'Edit tab' : 'New tab',
      body: `
         <label class="field"><span class="field-label">Name</span><input class="input" name="name" value="${esc(tab?.name)}" placeholder="e.g. Monday, Backlog, Meetings" autocomplete="off" autofocus required></label>
         <label class="field"><span class="field-label">Linked weekday</span>
            <select class="select" name="weekday">
               <option value="">None: a general tab</option>
               ${WEEKDAYS.map((d, i) => `<option value="${i + 1}"${tab?.weekday === i + 1 ? ' selected' : ''}${takenDays.has(i + 1) ? ' disabled' : ''}>${d}${takenDays.has(i + 1) ? ' (used by another tab)' : ''}</option>`).join('')}
            </select>
         </label>
         <p class="muted small">A tab linked to a weekday shows that day of the selected week, and new tasks in it get that date. A general tab shows all its tasks for the selected week (or all time).</p>`,
      foot: `${tab ? `<button class="btn btn-danger btn-sm" type="button" data-modal-action="delete">${icons.trash} Delete</button><span class="spacer"></span>` : ''}
         <button class="btn btn-outline btn-sm" type="button" data-close>Cancel</button>
         <button class="btn btn-primary btn-sm" type="submit">${tab ? 'Save' : 'Create tab'}</button>`,
      onInput: (e, form) => {
         if (e.target.name === 'weekday' && !form.name.value.trim() && e.target.value) form.name.value = WEEKDAYS[e.target.value - 1];
      },
      onSubmit: form => {
         const name = form.name.value.trim();
         if (!name) return modalError(form, 'Give the tab a name.');
         const weekday = form.weekday.value ? Number(form.weekday.value) : null;
         if (tab) Object.assign(tab, { name, weekday });
         else {
            const t = { id: uid(), name, weekday };
            state.tabs.push(t);
            ui.tabId = t.id;
            ui.view = 'board';
         }
         commit();
      },
      onClick: action => {
         if (action === 'delete') openDeleteTab(tab);
      }
   });
}

export function openDeleteTab(tab) {
   const tasks = state.tasks.filter(t => t.tabId === tab.id);
   const others = state.tabs.filter(t => t !== tab);
   openModal({
      title: `Delete “${esc(tab.name)}”?`,
      body: tasks.length ? `
         <p>This tab holds <strong>${tasks.length} task${tasks.length === 1 ? '' : 's'}</strong> (${fmtDur(sumMs(tasks))}). What should happen to them?</p>
         <label class="field"><span class="field-label">Tasks</span>
            <select class="select" name="target">
               ${others.map(t => `<option value="${t.id}">Move to ${esc(t.name)}</option>`).join('')}
               <option value="__delete">Delete them with the tab</option>
            </select>
         </label>` : `<p>The tab is empty.</p>`,
      foot: `<button class="btn btn-outline btn-sm" type="button" data-close>Cancel</button><button class="btn btn-danger btn-sm" type="submit">Delete tab</button>`,
      onSubmit: form => {
         const target = form.target?.value;
         if (tasks.length && target === '__delete') state.tasks = state.tasks.filter(t => t.tabId !== tab.id);
         else if (tasks.length) tasks.forEach(t => (t.tabId = target));
         state.tabs = state.tabs.filter(t => t !== tab);
         if (ui.tabId === tab.id) ui.tabId = null;
         commit();
      }
   });
}

