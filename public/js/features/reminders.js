import { priorityOf } from '../core/constants.js';
import { $, esc, uid } from '../core/dom.js';
import { addDays, fmtShort, pad, toISO, todayISO } from '../core/format.js';
import { icons } from '../core/icons.js';
import { alphabeticalProjects, byDateDesc, commit, itemById, projectById, projectName, state, taskById, taskLabel } from '../store.js';
import { confirmModal, modalError, openModal } from '../ui/modal.js';
import { priorityOptions } from '../ui/pickers.js';
import { toast } from '../ui/toast.js';

/* Reminders */

export const reminderOffsets = r => (['urgent', 'high', 'moderate'].includes(r.priority) ? [30, 15, 5] : [15, 5]);
export const fmtHM = ms => new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
export const dayOf = ms => toISO(new Date(ms));
export const remindersOn = iso => state.reminders.filter(r => dayOf(r.at) === iso).sort((a, b) => a.at - b.at);
export const reminderKey = (r, o) => `${r.id}:${r.rev || 0}:${o}`;
export const openItemFilter = i => !i.archived && !i.done;

export function reminderTargetLabel(r) {
   if (r.targetKind === 'project') return projectById(r.targetId) ? projectName(r.targetId) : '';
   if (r.targetKind === 'item') {
      const it = itemById(r.targetId);
      return it ? `${projectName(it.projectId)} › ${it.title}` : '';
   }
   if (r.targetKind === 'task') {
      const t = taskById(r.targetId);
      return t ? taskLabel(t) : '';
   }
   return '';
}

export function countdown(ms) {
   const diff = ms - Date.now();
   const m = Math.round(Math.abs(diff) / 60000);
   if (m < 1) return 'now';
   const txt = m < 60 ? `${m} min` : m < 1440 ? `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ''}` : `${Math.round(m / 1440)} d`;
   return diff >= 0 ? `in ${txt}` : `${txt} ago`;
}

export function dueChip(item) {
   if (!item.due) return '';
   const today = todayISO();
   const cls = item.done ? '' : item.due < today ? ' is-overdue' : item.due === today ? ' is-today' : '';
   const label = item.due === today ? 'Due today' : item.due === addDays(today, 1) ? 'Due tomorrow' : `Due ${fmtShort(item.due)}`;
   return `<span class="due-chip${cls}" title="${item.due < today && !item.done ? 'Overdue' : 'Due date'}">${icons.calendar}${esc(label)}</span>`;
}

export function targetOptions(kind, id) {
   const sel = kind && id ? `${kind}:${id}` : '';
   const opt = (v, label) => `<option value="${v}"${v === sel ? ' selected' : ''}>${esc(label)}</option>`;
   const cutoff = addDays(todayISO(), -30);
   const tasks = state.tasks.filter(t => t.date >= cutoff || `task:${t.id}` === sel).sort(byDateDesc).slice(0, 200);
   const items = state.items.filter(i => !i.archived || `item:${i.id}` === sel).sort((a, b) => projectName(a.projectId).localeCompare(projectName(b.projectId)) || a.title.localeCompare(b.title));
   return opt('', 'Nothing, just a reminder')
      + `<optgroup label="Projects">${alphabeticalProjects().map(p => opt(`project:${p.id}`, projectName(p.id))).join('')}</optgroup>`
      + (items.length ? `<optgroup label="Work items">${items.map(i => opt(`item:${i.id}`, `${projectName(i.projectId)} › ${i.title}`)).join('')}</optgroup>` : '')
      + (tasks.length ? `<optgroup label="Tasks (last 30 days)">${tasks.map(t => opt(`task:${t.id}`, `${fmtShort(t.date)} · ${taskLabel(t)}`)).join('')}</optgroup>` : '');
}

export function timeOptions(d) {
   const current = d.getHours() * 60 + d.getMinutes();
   const minutes = Array.from({ length: 96 }, (_, i) => i * 15);
   if (!minutes.includes(current)) minutes.push(current), minutes.sort((x, y) => x - y);
   return minutes.map(m => {
      const value = `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
      const label = fmtHM(new Date(2000, 0, 1, Math.floor(m / 60), m % 60).getTime());
      return `<option value="${value}"${m === current ? ' selected' : ''}>${label}</option>`;
   }).join('');
}

export function openReminderModal(reminder, preset = {}) {
   const r = reminder || null;
   const defaultAt = () => {
      const d = new Date();
      d.setMinutes(0, 0, 0);
      d.setHours(d.getHours() + 1);
      return d.getTime();
   };
   const d = new Date(r ? r.at : preset.at || defaultAt());
   const explain = f => {
      const pr = f.priority.value || null;
      const offs = reminderOffsets({ priority: pr });
      const at = new Date(`${f.day.value}T${f.time.value || '09:00'}`).getTime();
      const when = Number.isNaN(at) ? '' : ` That's ${countdown(at)}.`;
      $('#reminder-when', f).textContent = offs.length === 3
         ? `You'll get a Windows notification 30, 15 and 5 minutes before.${when}`
         : `You'll get a Windows notification 15 and 5 minutes before (the 30-minute one is only for moderate, high or urgent).${when}`;
   };
   openModal({
      title: `${icons.bell} ${r ? 'Edit reminder' : 'New reminder'}`,
      body: `
         <label class="field"><span class="field-label">What</span><input class="input" name="title" value="${esc(r?.title)}" placeholder="e.g. Meeting with Byblos about the OTP API" autocomplete="off" autofocus></label>
         <div class="form-grid">
            <label class="field"><span class="field-label">Day</span><input class="input" type="text" data-date name="day" value="${toISO(d)}"></label>
            <label class="field"><span class="field-label">Time</span><select class="select" name="time" data-search data-search-hint="Search times, e.g. 3:30">${timeOptions(d)}</select></label>
            <label class="field"><span class="field-label">Priority</span><select class="select" name="priority">${priorityOptions(r ? r.priority : preset.priority)}</select></label>
            <label class="field"><span class="field-label">Linked to</span><select class="select" name="target" data-search>${targetOptions(r ? r.targetKind : preset.targetKind, r ? r.targetId : preset.targetId)}</select></label>
            <label class="field is-wide"><span class="field-label">Notes</span><textarea class="textarea" name="notes" rows="2" placeholder="Optional: meeting link, who's attending…">${esc(r?.notes)}</textarea></label>
         </div>
         <p class="muted small" id="reminder-when"></p>`,
      foot: `${r ? `<button class="btn btn-danger btn-sm" type="button" data-modal-action="delete">${icons.trash} Delete</button><span class="spacer"></span>` : ''}
         <button class="btn btn-outline btn-sm" type="button" data-close>Cancel</button>
         <button class="btn btn-primary btn-sm" type="submit">${icons.bell} ${r ? 'Save' : 'Add reminder'}</button>`,
      onOpen: explain,
      onInput: (e, f) => explain(f),
      onSubmit: f => {
         const title = f.title.value.trim();
         if (!title) return modalError(f, 'What is the reminder about?');
         if (!f.day.value) return modalError(f, 'Pick a day.');
         const at = new Date(`${f.day.value}T${f.time.value || '09:00'}`).getTime();
         if (Number.isNaN(at)) return modalError(f, 'Pick a valid time.');
         const [kind, id] = (f.target.value || '').split(':');
         const data = { title, at, priority: f.priority.value || null, targetKind: kind || null, targetId: id || null, notes: f.notes.value.trim() };
         if (r) {
            if (r.at !== at || r.priority !== data.priority) data.rev = (r.rev || 0) + 1;
            Object.assign(r, data, { done: at > Date.now() ? false : r.done });
         } else state.reminders.push({ id: uid(), createdAt: Date.now(), done: false, rev: 0, ...data });
         commit();
         toast(`Reminder set for ${fmtShort(dayOf(at))} at ${fmtHM(at)}.`);
      },
      onClick: async action => {
         if (action !== 'delete') return;
         const ok = await confirmModal('Delete reminder?', `“${esc(r.title)}” will be removed.`);
         if (!ok) return openReminderModal(r);
         state.reminders = state.reminders.filter(x => x !== r);
         commit();
      }
   });
}

export function reminderRow(r, { showDay = false, inModal = false } = {}) {
   const past = r.at < Date.now();
   const p = priorityOf(r.priority);
   const target = reminderTargetLabel(r);
   const act = name => (inModal ? `data-modal-action="${name}"` : `data-action="${name}"`);
   return `
      <div class="brief-row is-reminder${r.done ? ' is-done' : past ? ' is-past' : ''}" style="--prio:${p ? p.color : 'var(--color-primary)'}">
         <button type="button" class="rem-check${r.done ? ' is-checked' : ''}" ${act('toggle-reminder')} data-id="${r.id}" title="${r.done ? 'Mark as not done' : 'Mark as done'}" aria-pressed="${!!r.done}"></button>
         <span class="brief-time tabular">${showDay ? `${esc(fmtShort(dayOf(r.at)))} · ` : ''}${esc(fmtHM(r.at))}</span>
         <button type="button" class="brief-title" ${act('edit-reminder')} data-id="${r.id}">${esc(r.title)}${target ? `<small>${esc(target)}</small>` : ''}</button>
         ${p ? `<span class="prio-dot" title="${p.label} priority"></span>` : ''}
         <span class="brief-countdown">${r.done ? 'Done' : esc(countdown(r.at))}</span>
      </div>`;
}

export const FIRED_KEY = 'tasks-tracker-reminders-fired';

export function checkReminderToasts() {
   let fired = {};
   try {
      fired = JSON.parse(localStorage.getItem(FIRED_KEY) || '{}');
   } catch {}
   const now = Date.now();
   let changed = false;
   for (const r of state.reminders) {
      if (r.done || !r.at) continue;
      const offs = reminderOffsets(r);
      const due = offs.filter(o => now >= r.at - o * 60000 && now < r.at);
      if (!due.length) continue;
      const o = Math.min(...due);
      if (fired[reminderKey(r, o)]) continue;
      offs.filter(x => x >= o).forEach(x => (fired[reminderKey(r, x)] = now));
      changed = true;
      const target = reminderTargetLabel(r);
      toast(`⏰ In ${o} min (${fmtHM(r.at)}): ${r.title}${target ? ` · ${target}` : ''}`, { duration: 60000, action: { label: 'Open', run: () => openReminderModal(r) } });
   }
   Object.keys(fired).forEach(k => {
      if (fired[k] < now - 3 * 86400000) {
         delete fired[k];
         changed = true;
      }
   });
   if (changed) {
      try {
         localStorage.setItem(FIRED_KEY, JSON.stringify(fired));
      } catch {}
   }
}

