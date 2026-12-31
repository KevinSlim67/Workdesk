import { $, esc } from '../core/dom.js';
import { addDays } from '../core/format.js';
import { stopAll, toggleTimer } from '../domain/tasks.js';
import { actions } from '../events.js';
import { openPalette, palette } from './palette.js';
import { commit, runningTasks, state, taskLabel, ui } from '../store.js';
import { modal, openModal } from '../ui/modal.js';
import { render } from '../ui/render.js';
import { toast } from '../ui/toast.js';

export function openShortcutsModal() {
   const rows = [
      ['Ctrl K  or  /', 'Search and commands'],
      ['N', 'New task'],
      ['S', 'Stop the running timer, or resume the last one'],
      ['← →', 'Previous / next day on the Board'],
      ['Shift ← →', 'Previous / next week on the Board'],
      ['T', 'Today on the Board'],
      ['D  B  C  W  R', 'Daily brief, Board, Calendar, My work, Reports'],
      ['?', 'This list']
   ];
   openModal({
      title: 'Keyboard shortcuts',
      body: `<div class="shortcuts">${rows.map(([k, l]) => `<div class="shortcut"><span>${k.split('  ').map(x => `<kbd>${esc(x)}</kbd>`).join(' or ')}</span><span>${esc(l)}</span></div>`).join('')}</div><p class="muted small">Single-key shortcuts work when you are not typing in a field.</p>`,
      foot: '<span class="spacer"></span><button class="btn btn-primary btn-sm" type="button" data-close>Close</button>'
   });
}

export function initShortcuts() {
   document.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') {
         e.preventDefault();
         return palette.open ? palette.close() : openPalette();
      }
      if (e.ctrlKey || e.metaKey || e.altKey || modal.open || palette.open) return;
      const a = document.activeElement;
      if (a && (/INPUT|TEXTAREA|SELECT/.test(a.tagName) || a.isContentEditable || a.closest?.('.select2-container, [contenteditable="true"]'))) return;
      if ($('.select2-container--open')) return;
      const key = e.key;
      const views = { d: 'brief', b: 'board', c: 'calendar', w: 'planner', r: 'report' };
      if (key === '/') {
         e.preventDefault();
         return openPalette();
      }
      if (key === '?') return openShortcutsModal();
      if (views[key]) return actions.nav({ dataset: { view: views[key] } });
      if (key === 's' || key === 'S') {
         const running = runningTasks();
         if (running.length) {
            stopAll();
            commit();
            return toast(running.length === 1 ? `Stopped “${taskLabel(running[0])}”.` : `Stopped ${running.length} timers.`);
         }
         const last = [...state.tasks].filter(t => t.sessions.length).sort((x, y) => (y.sessions.at(-1).end || 0) - (x.sessions.at(-1).end || 0))[0];
         if (last) toggleTimer(last);
         return;
      }
      if (ui.view !== 'board') return;
      if (key === 't') return actions['week-today']();
      if (key === 'ArrowLeft' || key === 'ArrowRight') {
         e.preventDefault();
         const dir = key === 'ArrowLeft' ? -1 : 1;
         if (e.shiftKey) return actions['week-shift']({ dataset: { dir } });
         const i = state.tabs.findIndex(t => t.id === ui.tabId);
         const next = state.tabs[i + dir];
         if (next) actions['select-tab']({ dataset: { tabId: next.id } });
         else if (ui.weekMode === 'week' && state.tabs.length) {
            // Past the last tab: on to the next week (or back to the last tab of the previous one)
            ui.weekStart = addDays(ui.weekStart, 7 * dir);
            ui.tabId = (dir > 0 ? state.tabs[0] : state.tabs[state.tabs.length - 1]).id;
            render();
         }
      }
   });

}

