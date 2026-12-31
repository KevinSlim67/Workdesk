import { $, $$, esc } from '../core/dom.js';
import { addDays, fmtDate, fmtMin, fmtShort, parseISO, todayISO } from '../core/format.js';
import { icons } from '../core/icons.js';
import { copyRich } from '../core/util.js';
import { isClosedStatus, statusOf } from '../domain/status.js';
import { openItemFilter } from './reminders.js';
import { fmtDays, isWaiting } from './waiting.js';
import { msOnDay, projectName, runningTasks, saveUi, state, taskById, taskLabel, tasksOnDay, ui } from '../store.js';
import { openModal } from '../ui/modal.js';
import { toast } from '../ui/toast.js';
import { mergeSameTasks } from '../views/brief.js';

/* Standup / end-of-day text */

export function lastWorkDay(today) {
   for (let d = 1; d <= 14; d++) {
      const iso = addDays(today, -d);
      if (tasksOnDay(iso).some(t => msOnDay(t, iso) > 0)) return iso;
   }
   let iso = addDays(today, -1);
   while ([0, 6].includes(parseISO(iso).getDay())) iso = addDays(iso, -1);
   return iso;
}

export function standupData(mode) {
   const today = todayISO();
   const now = Date.now();
   const opt = ui.standup || {};
   const line = (t, ms, extra = '') => ({
      project: projectName(t.projectId),
      text: `${taskLabel(t)}${opt.groupByProject ? '' : ` (${projectName(t.projectId)})`}${t.status && statusOf(t.status) && t.status !== 'in_progress' ? ` · ${statusOf(t.status).label}` : ''}${opt.times && ms ? ` · ${fmtMin(ms, 15)}` : ''}${extra}`
   });
   const worked = iso => mergeSameTasks(tasksOnDay(iso, now).filter(t => msOnDay(t, iso, now) > 0)).map(({ t, ids }) => line(t, ids.reduce((s, id) => s + msOnDay(taskById(id), iso, now), 0)));
   const waitingLine = o => {
      const isItem = !!o.title && !('sessions' in o);
      const label = isItem ? o.title : taskLabel(o);
      const who = o.waiting?.on ? o.waiting.on.name || o.waiting.on.email : '';
      return { project: projectName(o.projectId), text: `${label}${opt.groupByProject ? '' : ` (${projectName(o.projectId)})`} · ${statusOf(o.status)?.label || 'Waiting'}${who ? ` (${who})` : ''}${o.waiting ? `, ${fmtDays(now - o.waiting.since)}` : ''}` };
   };
   const waitingItems = state.items.filter(i => openItemFilter(i) && isWaiting(i));
   const listed = new Set(waitingItems.map(i => i.id));
   const waitingTasks = mergeSameTasks(state.tasks.filter(t => isWaiting(t) && t.date >= addDays(today, -30) && !listed.has(t.itemId))).map(x => x.t);
   const blockers = [...waitingItems, ...waitingTasks].map(waitingLine);
   if (mode === 'eod') {
      const tomorrow = addDays(today, 1);
      const doneToday = worked(today);
      const workedIds = new Set(tasksOnDay(today, now).filter(t => msOnDay(t, today, now) > 0).map(t => t.id));
      const next = mergeSameTasks([...state.tasks.filter(t => t.date === tomorrow), ...state.tasks.filter(t => workedIds.has(t.id) && !isClosedStatus(t.status) && !isWaiting(t))]).map(({ t }) => line(t, 0));
      return [
         { title: `Done today (${fmtShort(today)})`, lines: doneToday, empty: 'Nothing tracked today.' },
         { title: 'Next', lines: next, empty: 'Nothing planned yet.' },
         { title: 'Blockers', lines: blockers, empty: 'None.' }
      ];
   }
   const prev = lastWorkDay(today);
   const todayList = mergeSameTasks([...tasksOnDay(today, now), ...runningTasks()].filter((t, n, all) => all.indexOf(t) === n && !isClosedStatus(t.status) && !isWaiting(t))).map(({ t }) => line(t, 0));
   const carry = todayList.length ? [] : state.items.filter(i => openItemFilter(i) && statusOf(i.status)?.group === 'active').map(i => ({ project: projectName(i.projectId), text: `${i.title}${opt.groupByProject ? '' : ` (${projectName(i.projectId)})`}` }));
   return [
      { title: `${prev === addDays(today, -1) ? 'Yesterday' : fmtDate(prev, { weekday: 'long' })} (${fmtShort(prev)})`, lines: worked(prev), empty: 'Nothing tracked.' },
      { title: 'Today', lines: todayList.length ? todayList : carry, empty: 'Nothing planned yet.' },
      { title: 'Blockers', lines: blockers, empty: 'None.' }
   ];
}

export function standupText(sections) {
   const opt = ui.standup || {};
   const text = sections.map(s => {
      if (!s.lines.length) return `${s.title}\n• ${s.empty}`;
      if (!opt.groupByProject) return `${s.title}\n${s.lines.map(l => `• ${l.text}`).join('\n')}`;
      const groups = new Map();
      s.lines.forEach(l => (groups.get(l.project) || groups.set(l.project, []).get(l.project)).push(l.text));
      return `${s.title}\n${[...groups].map(([p, list]) => `• ${p}\n${list.map(x => `   ◦ ${x}`).join('\n')}`).join('\n')}`;
   }).join('\n\n');
   const html = sections.map(s => {
      if (!s.lines.length) return `<p><strong>${esc(s.title)}</strong></p><ul><li>${esc(s.empty)}</li></ul>`;
      if (!opt.groupByProject) return `<p><strong>${esc(s.title)}</strong></p><ul>${s.lines.map(l => `<li>${esc(l.text)}</li>`).join('')}</ul>`;
      const groups = new Map();
      s.lines.forEach(l => (groups.get(l.project) || groups.set(l.project, []).get(l.project)).push(l.text));
      return `<p><strong>${esc(s.title)}</strong></p><ul>${[...groups].map(([p, list]) => `<li>${esc(p)}<ul>${list.map(x => `<li>${esc(x)}</li>`).join('')}</ul></li>`).join('')}</ul>`;
   }).join('');
   return { text, html };
}

export function openStandupModal(mode = new Date().getHours() >= 15 ? 'eod' : 'standup') {
   ui.standup = { times: false, groupByProject: false, ...(ui.standup || {}) };
   let edited = false;
   const fill = f => {
      $('[data-standup-text]', f).value = standupText(standupData(mode)).text;
      edited = false;
   };
   const form = openModal({
      wide: true,
      title: 'Standup text',
      body: `
         <div class="standup-head">
            <div class="segmented is-sm" role="group" aria-label="Kind">${[['standup', 'Standup'], ['eod', 'End of day']].map(([k, l]) => `<button type="button" class="${k === mode ? 'is-active' : ''}" data-modal-action="mode" data-mode="${k}">${l}</button>`).join('')}</div>
            <label class="check"><input type="checkbox" name="times"${ui.standup.times ? ' checked' : ''}> Times</label>
            <label class="check"><input type="checkbox" name="groupByProject"${ui.standup.groupByProject ? ' checked' : ''}> Group by project</label>
         </div>
         <textarea class="textarea standup-text" data-standup-text rows="14" spellcheck="false"></textarea>
         <p class="muted small">From your tracked tasks, their statuses and the Waiting list. Edit it here if you like; Copy pastes as bullets in Teams and Slack.</p>`,
      foot: '<span class="spacer"></span><button class="btn btn-outline btn-sm" type="button" data-close>Close</button><button class="btn btn-primary btn-sm" type="button" data-modal-action="copy">' + icons.copy + ' Copy</button>',
      onInput: (e, f) => {
         if (e.target.matches('[data-standup-text]')) return (edited = true);
         if (e.type !== 'change' || !['times', 'groupByProject'].includes(e.target.name)) return;
         ui.standup[e.target.name] = e.target.checked;
         saveUi();
         fill(f);
      },
      onClick: async (action, el, f) => {
         if (action === 'mode') {
            mode = el.dataset.mode;
            $$('[data-modal-action="mode"]', f).forEach(b => b.classList.toggle('is-active', b === el));
            return fill(f);
         }
         if (action === 'copy') {
            const out = edited ? { text: $('[data-standup-text]', f).value } : standupText(standupData(mode));
            try {
               if (out.html) await copyRich(out.html, out.text);
               else await navigator.clipboard.writeText(out.text);
               toast('Copied. Paste it into Teams or Slack.');
            } catch {
               toast('Could not copy to the clipboard.', { error: true });
            }
         }
      }
   });
   fill(form);
}

