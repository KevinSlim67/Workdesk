import { isDark, toggleTheme } from '../ui/theme.js';
import { $, $$, esc } from '../core/dom.js';
import { fmtShort } from '../core/format.js';
import { icons } from '../core/icons.js';
import { copyText, fold } from '../core/util.js';
import { startItem } from '../domain/items.js';
import { PROJECT_STATUSES, isClosedStatus, projectStatus, statusOf } from '../domain/status.js';
import { stopAll, toggleTimer } from '../domain/tasks.js';
import { actions } from '../events.js';
import { openEmailModal, personName } from './emails.js';
import { collectPeople, initials } from './people.js';
import { openReminderModal } from './reminders.js';
import { openShortcutsModal } from './shortcuts.js';
import { openStandupModal } from './standup.js';
import { openStopAtModal } from './timer-safety.js';
import { openItemModal } from '../modals/item-modal.js';
import { openTaskModal } from '../modals/task-modal.js';
import { commit, isRunning, projectColor, projectName, runningTasks, state, taskLabel, ui } from '../store.js';
import { closeModal, modal } from '../ui/modal.js';
import { mergeSameTasks } from '../views/brief.js';

/* Command palette (Ctrl+K) */

export const palette = $('#palette');
export let paletteState = null;

export function paletteCommands() {
   const running = runningTasks();
   const last = !running.length && [...state.tasks].filter(t => t.sessions.length).sort((a, b) => (b.sessions.at(-1).end || 0) - (a.sessions.at(-1).end || 0))[0];
   const go = (view, label, icon, keys) => ({ type: 'command', icon, title: `Go to ${label}`, keys, run: () => actions.nav({ dataset: { view } }) });
   return [
      ...(running.length ? [
         { type: 'command', icon: icons.stop, title: running.length === 1 ? `Stop timer · ${taskLabel(running[0])}` : `Stop all ${running.length} timers`, keys: 'S', run: () => (stopAll(), commit()) },
         { type: 'command', icon: icons.clock, title: 'Stop timer at an earlier time…', run: () => openStopAtModal(running.length === 1 ? running[0] : null) }
      ] : []),
      ...(last ? [{ type: 'command', icon: icons.play, title: `Resume · ${taskLabel(last)}`, sub: projectName(last.projectId), keys: 'S', run: () => toggleTimer(last) }] : []),
      { type: 'command', icon: icons.plus, title: 'New task', keys: 'N', run: () => focusNewTask() },
      { type: 'command', icon: icons.bell, title: 'New reminder', run: () => openReminderModal(null, {}) },
      { type: 'command', icon: icons.copy, title: 'Standup text', sub: 'Yesterday / Today / Blockers', run: () => openStandupModal('standup') },
      { type: 'command', icon: icons.copy, title: 'End-of-day text', sub: 'Done today / Next / Blockers', run: () => openStandupModal('eod') },
      go('brief', 'Daily brief', icons.sun, 'D'),
      go('board', 'Board', icons.board, 'B'),
      go('calendar', 'Calendar', icons.calendar, 'C'),
      go('planner', 'My work', icons.flag, 'W'),
      go('report', 'Reports', icons.report, 'R'),
      go('data', 'Data & export', icons.data),
      { type: 'command', icon: icons.sun, title: isDark() ? 'Light mode' : 'Dark mode', run: () => toggleTheme() },
      { type: 'command', icon: icons.data, title: 'Keyboard shortcuts', keys: '?', run: () => openShortcutsModal() }
   ];
}

export function focusNewTask() {
   if (!['board', 'project'].includes(ui.view)) actions.nav({ dataset: { view: 'board' } });
   requestAnimationFrame(() => $('[data-preserve="add-title"]')?.focus());
}

export const ownersWith = key => [
   ...state.tasks.filter(t => (t[key] || []).length).map(t => ({ kind: 'task', owner: t, label: taskLabel(t) })),
   ...state.items.filter(i => (i[key] || []).length).map(i => ({ kind: 'item', owner: i, label: i.title })),
   ...state.projects.filter(p => (p[key] || []).length).map(p => ({ kind: 'project', owner: p, label: projectName(p.id) }))
];

export const openOwner = (kind, owner, focus) => (kind === 'task' ? openTaskModal(owner, focus) : kind === 'item' ? openItemModal(owner, focus) : actions.nav({ dataset: { view: 'project', projectId: owner.id } }));

export function paletteIndex() {
   const out = [];
   state.projects.forEach(p => out.push({ type: 'project', icon: `<span class="project-dot" style="--dot:${p.color || '#949b9e'}"></span>`, title: projectName(p.id), sub: [projectStatusChipText(p), (p.links || []).length ? `${p.links.length} link${p.links.length === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · '), hay: [projectName(p.id)], run: () => actions.nav({ dataset: { view: 'project', projectId: p.id } }) }));
   state.items.filter(i => !i.archived).forEach(i => out.push({
      type: 'item', icon: icons.item, title: i.title || 'Untitled', sub: [projectName(i.projectId), statusOf(i.status)?.label, i.done ? 'Done' : ''].filter(Boolean).join(' · '), hay: [i.title, projectName(i.projectId), statusOf(i.status)?.label, ...(i.links || []).map(l => l.label)], recent: i.updatedAt || i.createdAt || 0, closed: i.done,
      run: () => openItemModal(i), alt: () => startItem(i), altLabel: state.tasks.some(t => t.itemId === i.id && isRunning(t)) ? 'Stop' : 'Start'
   }));
   mergeSameTasks(state.tasks).forEach(({ t }) => out.push({
      type: 'task', icon: `<span class="project-dot" style="--dot:${projectColor(t.projectId)}"></span>`, title: taskLabel(t), sub: [projectName(t.projectId), fmtShort(t.date), statusOf(t.status)?.label].filter(Boolean).join(' · '), hay: [taskLabel(t), projectName(t.projectId), statusOf(t.status)?.label, t.notes], recent: (t.sessions.at(-1)?.end || t.sessions.at(-1)?.start || t.createdAt || 0), closed: isClosedStatus(t.status), running: isRunning(t),
      run: () => openTaskModal(t), alt: () => toggleTimer(t), altLabel: isRunning(t) ? 'Stop' : 'Start'
   }));
   const notesOf = blocks => (blocks || []).map(b => b.text || '').filter(Boolean);
   state.projects.forEach(p => notesOf(p.notes).forEach(text => out.push({ type: 'note', icon: icons.edit, title: text, sub: `Page · ${projectName(p.id)}`, hay: [text], notesOnly: true, run: () => {
      ui.projectTab = 'page';
      actions.nav({ dataset: { view: 'project', projectId: p.id } });
   } })));
   state.items.forEach(i => notesOf(i.notes).forEach(text => out.push({ type: 'note', icon: icons.edit, title: text, sub: `Notes · ${i.title}`, hay: [text], notesOnly: true, run: () => openItemModal(i, 'notes') })));
   const seenMail = new Set();
   ownersWith('emails').forEach(({ kind, owner, label }) => owner.emails.forEach(m => {
      if (seenMail.has(m.id)) return;
      seenMail.add(m.id);
      out.push({ type: 'email', icon: icons.mail, title: m.subject, sub: `${personName(m.from)} · ${label}`, hay: [m.subject, personName(m.from), m.from?.email], recent: m.date ? Date.parse(m.date) : 0, run: () => openEmailModal(m.id, { onBack: () => openOwner(kind, owner, kind === 'project' ? null : 'attach') }) });
   }));
   paletteState.people.forEach(p => out.push({ type: 'person', icon: `<span class="person-avatar-sm">${esc(initials(p))}</span>`, title: p.name || p.email, sub: [p.email, `${p.owners[0].label}${p.owners.length > 1 ? ` +${p.owners.length - 1}` : ''}`].filter(Boolean).join(' · '), hay: [p.name, p.email], run: () => openOwner(p.owners[0].kind, p.owners[0].owner, 'people'), alt: p.email ? () => copyText(p.email, `Copied ${p.email}`) : null, altLabel: 'Copy email' }));
   return out;
}

export const projectStatusChipText = p => PROJECT_STATUSES[projectStatus(p)]?.label || '';

// Everyone on the attached emails and People tabs, one row per person (by email address)
export async function loadPalettePeople() {
   const map = new Map();
   const add = (p, o) => {
      const key = (p.email || '').toLowerCase() || `name:${fold(p.name)}`;
      if (!p.email && !p.name) return;
      const cur = map.get(key) || map.set(key, { name: p.name || '', email: p.email || '', owners: [] }).get(key);
      if (!cur.name && p.name) cur.name = p.name;
      if (!cur.owners.some(x => x.owner === o.owner)) cur.owners.push(o);
   };
   const owners = [...state.tasks.map(t => ({ kind: 'task', owner: t, label: taskLabel(t) })), ...state.items.map(i => ({ kind: 'item', owner: i, label: i.title }))].filter(o => (o.owner.emails || []).length || (o.owner.people || []).length);
   await Promise.all(owners.map(async o => {
      const { shown } = await collectPeople(o.kind, o.owner);
      shown.forEach(p => add(p, o));
   }));
   return [...map.values()];
}

export function paletteSearch(q) {
   const words = fold(q).split(/\s+/).filter(Boolean);
   const typeRank = { command: 0, task: 1, item: 2, project: 3, person: 4, email: 5, note: 6 };
   if (!words.length) {
      const running = paletteState.index.filter(r => r.running);
      const recentTasks = paletteState.index.filter(r => r.type === 'task' && !r.running && !r.closed).sort((a, b) => b.recent - a.recent).slice(0, 5);
      const recentItems = paletteState.index.filter(r => r.type === 'item' && !r.closed).sort((a, b) => b.recent - a.recent).slice(0, 4);
      return [...running, ...paletteCommands().slice(0, 7), ...recentTasks, ...recentItems];
   }
   const scored = [];
   [...paletteCommands(), ...paletteState.index].forEach(r => {
      const title = fold(r.title);
      // A person matches on name and address only, not on the tasks they appear on
      const hay = fold([r.title, ...(r.hay || []), r.type === 'person' ? '' : r.sub].filter(Boolean).join(' '));
      if (!words.every(w => hay.includes(w))) return;
      if (r.notesOnly && q.trim().length < 3) return;
      let score = 0;
      if (title.startsWith(words.join(' '))) score += 60;
      if (words.every(w => title.includes(w))) score += 30;
      if (words.some(w => new RegExp(`(^|[^a-z0-9])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(title))) score += 15;
      if (r.running) score += 20;
      if (r.closed) score -= 12;
      score -= typeRank[r.type] * 2;
      scored.push({ r, score });
   });
   scored.sort((a, b) => b.score - a.score || (b.r.recent || 0) - (a.r.recent || 0));
   // At most 6 of each kind, so one kind does not push everything else out
   const per = {};
   return scored.map(s => s.r).filter(r => (per[r.type] = (per[r.type] || 0) + 1) <= (r.type === 'command' ? 4 : 6)).slice(0, 40);
}

export const PALETTE_LABEL = { command: 'Actions', task: 'Tasks', item: 'Work items', project: 'Projects', person: 'People', email: 'Emails', note: 'Notes' };

export function highlight(text, q) {
   const words = fold(q).split(/\s+/).filter(Boolean);
   const t = String(text || '').slice(0, 140);
   if (!words.length) return esc(t);
   const f = fold(t);
   const marks = new Array(t.length).fill(false);
   words.forEach(w => {
      for (let i = f.indexOf(w); i >= 0; i = f.indexOf(w, i + 1)) for (let k = i; k < i + w.length; k++) marks[k] = true;
   });
   let out = '';
   let open = false;
   [...t].forEach((c, i) => {
      if (marks[i] && !open) (out += '<mark>'), (open = true);
      if (!marks[i] && open) (out += '</mark>'), (open = false);
      out += esc(c);
   });
   return out + (open ? '</mark>' : '');
}

export function renderPalette() {
   const { results, sel, q } = paletteState;
   const list = $('.palette-list', palette);
   if (!results.length) {
      list.innerHTML = `<div class="palette-empty">Nothing matches “${esc(q)}”.</div>`;
      return;
   }
   let html = '';
   let lastType = null;
   results.forEach((r, n) => {
      const group = q.trim() ? r.type : r.running ? 'running' : r.type;
      if (group !== lastType) {
         html += `<div class="palette-group">${group === 'running' ? 'Running' : !q.trim() && r.type === 'task' ? 'Recent tasks' : !q.trim() && r.type === 'item' ? 'Recent work items' : PALETTE_LABEL[r.type]}</div>`;
         lastType = group;
      }
      html += `
         <button type="button" class="palette-row${n === sel ? ' is-active' : ''}" data-pal="${n}">
            <span class="palette-icon">${r.icon || ''}</span>
            <span class="palette-main"><strong>${highlight(r.title, q)}</strong>${r.sub ? `<small>${highlight(r.sub, q)}</small>` : ''}</span>
            ${r.keys ? `<kbd>${esc(r.keys)}</kbd>` : ''}
            ${r.alt && n === sel ? `<span class="palette-alt"><kbd>⇧ ↵</kbd> ${esc(r.altLabel)}</span>` : ''}
         </button>`;
   });
   list.innerHTML = html;
   $('.palette-row.is-active', list)?.scrollIntoView({ block: 'nearest' });
}

export function openPalette(initial = '') {
   if (palette.open) return $('.palette-input', palette).select();
   if (modal.open) closeModal();
   paletteState = { q: initial, sel: 0, people: [], index: [], results: [] };
   paletteState.index = paletteIndex();
   palette.innerHTML = `
      <div class="palette-box">
         <div class="palette-search">${icons.search}<input class="palette-input" placeholder="Search tasks, work items, projects, notes, emails, people… or type a command" autocomplete="off" spellcheck="false" value="${esc(initial)}"><kbd>Esc</kbd></div>
         <div class="palette-list"></div>
         <div class="palette-foot"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>↵</kbd> open</span><span><kbd>⇧ ↵</kbd> start / stop timer · copy email</span><span class="spacer"></span><span><kbd>?</kbd> shortcuts</span></div>
      </div>`;
   const input = $('.palette-input', palette);
   const update = () => {
      paletteState.q = input.value;
      paletteState.results = paletteSearch(input.value);
      paletteState.sel = Math.min(paletteState.sel, Math.max(0, paletteState.results.length - 1));
      renderPalette();
   };
   input.addEventListener('input', () => {
      paletteState.sel = 0;
      update();
   });
   input.addEventListener('keydown', e => {
      const n = paletteState.results.length;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
         e.preventDefault();
         if (!n) return;
         paletteState.sel = (paletteState.sel + (e.key === 'ArrowDown' ? 1 : -1) + n) % n;
         renderPalette();
      }
      if (e.key === 'Enter') {
         e.preventDefault();
         runPalette(paletteState.sel, e.shiftKey);
      }
   });
   $('.palette-list', palette).addEventListener('click', e => {
      const row = e.target.closest('[data-pal]');
      if (row) runPalette(Number(row.dataset.pal), e.shiftKey);
   });
   $('.palette-list', palette).addEventListener('mousemove', e => {
      const row = e.target.closest('[data-pal]');
      if (row && Number(row.dataset.pal) !== paletteState.sel) {
         paletteState.sel = Number(row.dataset.pal);
         $$('.palette-row', palette).forEach(r => r.classList.toggle('is-active', r === row));
      }
   });
   palette.showModal();
   update();
   input.focus();
   // People come from the stored emails, which takes a moment the first time
   loadPalettePeople().then(people => {
      if (!palette.open) return;
      paletteState.people = people;
      paletteState.index = paletteIndex();
      update();
   });
}

export function runPalette(n, alt) {
   const r = paletteState?.results[n];
   if (!r) return;
   palette.close();
   if (alt && r.alt) return r.alt();
   r.run();
}

export function initPalette() {
   palette.addEventListener('mousedown', e => {
      if (e.target === palette) palette.close();
   });

}

