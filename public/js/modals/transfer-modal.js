import { $, esc, uid } from '../core/dom.js';
import { addDays, fmtDur, fmtMin, fmtShort, todayISO } from '../core/format.js';
import { icons } from '../core/icons.js';
import { addAdjustment, createTask } from '../domain/tasks.js';
import { byDateDesc, commit, projectName, runningTask, state, taskById, taskLabel, taskMs } from '../store.js';
import { projectOptions } from '../ui/components.js';
import { modalError, openModal } from '../ui/modal.js';
import { toast } from '../ui/toast.js';

/* Transfer modal */

export function openTransferModal(fromTask) {
   const now = Date.now();
   const cutoff = addDays(todayISO(), -45);
   const source = fromTask || runningTask() || [...state.tasks].filter(t => taskMs(t, now) > 0).sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0))[0];
   const candidates = state.tasks.filter(t => t.date >= cutoff || t === source).sort(byDateDesc);

   if (!state.tasks.length) {
      toast('Add some tasks first.');
      return;
   }

   const grouped = selected => {
      const byDate = new Map();
      candidates.forEach(t => {
         if (!byDate.has(t.date)) byDate.set(t.date, []);
         byDate.get(t.date).push(t);
      });
      return [...byDate.entries()].map(([d, list]) => `<optgroup label="${esc(fmtShort(d))}">${list.map(t => `<option value="${t.id}"${t.id === selected ? ' selected' : ''}>${esc(taskLabel(t))} · ${esc(projectName(t.projectId))} (${fmtDur(taskMs(t, now))})</option>`).join('')}</optgroup>`).join('');
   };

   const readAmount = f => ((Number(f.h.value) || 0) * 3600 + (Number(f.m.value) || 0) * 60 + (Number(f.s.value) || 0)) * 1000;

   const updatePreview = f => {
      const from = taskById(f.from.value);
      const amount = readAmount(f);
      const isNew = f.to.value === '__new';
      $('#new-task-fields', f).hidden = !isNew;
      const to = isNew ? null : taskById(f.to.value);
      const toName = isNew ? `${f.newTitle.value.trim() || 'New task'} · ${projectName(f.newProject.value || null)}` : to ? `${taskLabel(to)} · ${projectName(to.projectId)}` : '';
      const fromMs = from ? taskMs(from) : 0;
      const toMs = to ? taskMs(to) : 0;
      $('#transfer-preview', f).innerHTML = from && amount > 0
         ? `<strong>${esc(taskLabel(from))}</strong> ${fmtDur(fromMs)} → ${fmtDur(Math.max(0, fromMs - amount))}<br><strong>${esc(toName)}</strong> ${fmtDur(toMs)} → ${fmtDur(toMs + amount)}`
         : 'Pick the tasks and an amount to see the result.';
   };

   openModal({
      title: 'Transfer time',
      wide: true,
      body: `
         <p class="muted small">Forgot to stop a timer while working on something else? Take time from one task and give it to another. Both tasks get a log entry, and removing either one undoes the whole transfer.</p>
         <label class="field"><span class="field-label">Take time from</span><select class="select" name="from">${grouped(source?.id)}</select></label>
         <div class="field">
            <span class="field-label">Amount</span>
            <div class="inline-row">
               <div class="input-suffix field" style="flex:0 0 96px"><input class="input" type="number" min="0" step="1" name="h" value="1" aria-label="Hours"><span>h</span></div>
               <div class="input-suffix field" style="flex:0 0 96px"><input class="input" type="number" min="0" max="59" step="1" name="m" value="0" aria-label="Minutes"><span>m</span></div>
               <div class="input-suffix field" style="flex:0 0 96px"><input class="input" type="number" min="0" max="59" step="1" name="s" value="0" aria-label="Seconds"><span>s</span></div>
               <div class="chips">
                  ${[15, 30, 60, 120].map(m => `<button class="chip" type="button" data-modal-action="amount" data-min="${m}">${fmtMin(m * 60000)}</button>`).join('')}
                  <button class="chip" type="button" data-modal-action="amount" data-min="all">All of it</button>
               </div>
            </div>
         </div>
         <div class="transfer-arrow">Give it to</div>
         <label class="field"><span class="field-label">Task</span>
            <select class="select" name="to">
               <option value="__new">＋ A new task…</option>
               ${grouped(null)}
            </select>
         </label>
         <div class="form-grid" id="new-task-fields">
            <label class="field"><span class="field-label">New task name</span><input class="input" name="newTitle" placeholder="What you were really working on" autocomplete="off"></label>
            <label class="field"><span class="field-label">Project</span><select class="select" name="newProject" data-search>${projectOptions(null)}</select></label>
            <p class="muted small is-wide">It is created on the same date and in the same tab as the task the time comes from.</p>
         </div>
         <label class="field"><span class="field-label">Reason (optional)</span><input class="input" name="note" placeholder="e.g. Timer left running" autocomplete="off"></label>
         <div class="preview-line" id="transfer-preview"></div>`,
      foot: `<button class="btn btn-outline btn-sm" type="button" data-close>Cancel</button><button class="btn btn-primary btn-sm" type="submit">${icons.transfer} Transfer</button>`,
      onOpen: f => updatePreview(f),
      onInput: (e, f) => updatePreview(f),
      onClick: (action, el, f) => {
         if (action !== 'amount') return;
         const secs = el.dataset.min === 'all' ? Math.floor(taskMs(taskById(f.from.value)) / 1000) : Number(el.dataset.min) * 60;
         f.h.value = Math.floor(secs / 3600);
         f.m.value = Math.floor((secs % 3600) / 60);
         f.s.value = secs % 60;
         updatePreview(f);
      },
      onSubmit: f => {
         const from = taskById(f.from.value);
         const amount = readAmount(f);
         if (!from) return modalError(f, 'Pick the task to take time from.');
         if (amount <= 0) return modalError(f, 'Enter how much time to move.');
         if (amount > taskMs(from) + 1000) return modalError(f, `“${taskLabel(from)}” only has ${fmtDur(taskMs(from))}.`);
         let to;
         if (f.to.value === '__new') {
            const title = f.newTitle.value.trim();
            if (!title) return modalError(f, 'Name the new task.');
            to = createTask({ title, projectId: f.newProject.value || null, tabId: from.tabId, date: from.date });
         } else {
            to = taskById(f.to.value);
            if (!to) return modalError(f, 'Pick the task to give time to.');
            if (to === from) return modalError(f, 'Pick two different tasks.');
         }
         const id = uid();
         const note = f.note.value.trim();
         addAdjustment(from, -amount, `Moved to “${taskLabel(to)}”${note ? ` · ${note}` : ''}`, id);
         addAdjustment(to, amount, `Moved from “${taskLabel(from)}”${note ? ` · ${note}` : ''}`, id);
         commit();
         toast(`Moved ${fmtDur(amount)} from “${taskLabel(from)}” to “${taskLabel(to)}”.`, {
            action: {
               label: 'Undo',
               run: () => {
                  state.tasks.forEach(t => (t.adjustments = t.adjustments.filter(a => a.transferId !== id)));
                  commit();
               }
            }
         });
      }
   });
}

