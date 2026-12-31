/* Workdesk: entry point. Modules only declare things; listeners and timers start here, in order. */

import { esc } from './core/dom.js';
import { fmtShort, fmtTime, toISO, todayISO } from './core/format.js';
import { seedIfEmpty } from './domain/seed.js';
import { checkReminderToasts } from './features/reminders.js';
import { checkLongTimers, sendHeartbeat } from './features/timer-safety.js';
import { autoSync, loadNotionInfo, maybeSyncOnOpen, notionInfo, scheduleAutoSync } from './integrations/notion.js';
import { childrenOf, commit, flush, info, normalize, projectById, projectName, refreshFromServer, runningTasks, scheduleSave, setInfo, setState, setStatus, state, taskLabel, ui, unsaved } from './store.js';
import { choiceModal, modal } from './ui/modal.js';
import { render, tick } from './ui/render.js';
import { toast } from './ui/toast.js';
import { initTooltips } from './ui/tooltips.js';
import { initFiles } from './features/files.js';
import { initPeople } from './features/people.js';
import { initModal } from './ui/modal.js';
import { initNotionModals } from './modals/notion-modals.js';
import { initEvents } from './events.js';
import { initDragdrop } from './ui/dragdrop.js';
import { initLinks } from './features/links.js';
import { initTimerSafety } from './features/timer-safety.js';
import { initPalette } from './features/palette.js';
import { initShortcuts } from './features/shortcuts.js';
import { initMeetings } from './features/meetings.js';
import { initAiHelpers } from './features/ai-helpers.js';
import { initTheme } from './ui/theme.js';
import { initConnectionCards } from './ui/connection-card.js';
import { initPlannerOrder } from './integrations/planner.js';
import { initSidebar } from './ui/sidebar.js';

export const heartbeat = () => sendHeartbeat();

export async function checkStaleTimers(lastSeen) {
   const running = runningTasks();
   if (!running.length || !lastSeen || Date.now() - lastSeen < 10 * 60000) return;
   const when = new Date(lastSeen);
   const label = `${when.toDateString() === new Date().toDateString() ? 'today' : fmtShort(toISO(when))} at ${fmtTime(lastSeen).slice(0, 5)}`;
   const choice = await choiceModal({
      title: 'Timers were left running',
      message: `<p>The app was last open <strong>${esc(label)}</strong>, and ${running.length === 1 ? 'this timer was' : `these ${running.length} timers were`} still running:</p>
         <ul class="steps" style="margin:10px 0">${running.map(t => `<li><strong>${esc(taskLabel(t))}</strong> · ${esc(projectName(t.projectId))}</li>`).join('')}</ul>
         <p class="muted small">If the computer crashed or you stopped working, stop them at that time so the gap is not counted.</p>`,
      choices: [
         { value: 'keep', label: 'Keep running', cls: 'btn-outline' },
         { value: 'stop', label: `Stop at ${fmtTime(lastSeen).slice(0, 5)}`, cls: 'btn-primary' }
      ]
   });
   if (choice !== 'stop') return;
   running.forEach(t => t.sessions.forEach(x => {
      if (!x.end) x.end = Math.max(x.start + 1000, lastSeen);
   }));
   commit();
   toast('Timers stopped at the time the app was last open.');
}

export function initMain() {
   /* Init */

   window.addEventListener('beforeunload', e => {
      if (unsaved) {
         flush(true);
         e.preventDefault();
      }
   });

   document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return;
      refreshFromServer();
      if (runningTasks().length) sendHeartbeat();
   });

   setInterval(tick, 1000);
   setInterval(() => {
      if (ui.view === 'board' && !modal.open && document.activeElement?.tagName !== 'INPUT') {
         const today = todayISO();
         if (render.lastDay && render.lastDay !== today) render();
         render.lastDay = today;
      }
      if ((ui.view === 'brief' || ui.view === 'calendar') && !modal.open && !document.activeElement?.closest?.('#main input, #main textarea, #main .blocks, .select2-container--open')) {
         render();
      }
   }, 60000);

   (async () => {
      try {
         const [stateRes, infoRes] = await Promise.all([fetch('/api/state'), fetch('/api/info')]);
         const loaded = await stateRes.json();
         if (!stateRes.ok) {
            setStatus('Not loaded', true);
            toast(loaded.error || 'Could not load your data.', { error: true });
            return;
         }
         setState(normalize(loaded));
         setInfo(await infoRes.json());
         setStatus(state.savedAt ? 'Saved' : '');
         if (seedIfEmpty()) scheduleSave();
      } catch (err) {
         setStatus('Offline', true);
         toast('Could not reach the server. Start it with “npm start”.', { error: true });
      }
      await loadNotionInfo();
      render();
      heartbeat();
      setInterval(heartbeat, 60000);
      setInterval(checkLongTimers, 60000);
      checkReminderToasts();
      setInterval(checkReminderToasts, 15000);
      checkStaleTimers(info.lastSeen);
      if (notionInfo.connected) {
         state.projects.filter(p => p.notion?.pageId && p.notion.dirty).forEach(p => scheduleAutoSync(p.id, 2000));
         if (ui.view === 'project') maybeSyncOnOpen(ui.projectId);
      }
      setInterval(() => {
         if (document.hidden || !notionInfo.connected) return;
         if (ui.view === 'project') {
            const p = projectById(ui.projectId);
            if (p?.notion?.pageId) autoSync(p.id);
            childrenOf(ui.projectId).filter(s => s.notion?.pageId).forEach(s => autoSync(s.id));
         }
         state.projects.filter(p => p.notion?.dirty).forEach(p => autoSync(p.id));
      }, 180000);
   })();
}


initTooltips();
initFiles();
initPeople();
initModal();
initNotionModals();
initEvents();
initDragdrop();
initLinks();
initTimerSafety();
initPalette();
initShortcuts();
initMeetings();
initAiHelpers();
initTheme();
initConnectionCards();
initPlannerOrder();
initSidebar();
initMain();
