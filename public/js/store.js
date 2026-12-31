import { STATUSES, UI_KEY } from './core/constants.js';
import { $, esc, uid } from './core/dom.js';
import { addDays, isoWeekday, parseISO, todayISO, weekStartOf } from './core/format.js';
import { applyItemRules } from './domain/status.js';
import { trackWaiting } from './features/waiting.js';
import { modal } from './ui/modal.js';
import { render } from './ui/render.js';
import { toast } from './ui/toast.js';

/* State */

export let state = { version: 0, tabs: [], projects: [], tasks: [], items: [], reminders: [], settings: {} };
export let info = {};

// Imported bindings are read-only elsewhere, so other modules replace these through the setters
export function setState(next) {
   state = next;
}

export function setInfo(next) {
   info = next;
}

export const ui = Object.assign({
   view: 'board',
   tabId: null,
   projectId: null,
   weekStart: weekStartOf(todayISO()),
   weekMode: 'week',
   lastProjectId: '',
   sidebarWidth: 260,
   report: { range: 'week', anchor: todayISO(), from: todayISO(), to: todayISO(), groupByDay: false, merge: true, hideEmpty: true, totals: false, rounding: 15, projectId: 'all', noProjectLabel: 'Other' }
}, loadUi());

export function loadUi() {
   try {
      const saved = JSON.parse(localStorage.getItem(UI_KEY) || '{}');
      delete saved.weekStart;
      delete saved.runningMenu;
      delete saved.tabId; // a fresh start opens on today's tab
      if (saved.report) {
         saved.report.anchor = todayISO();
         saved.report.projectId = 'all';
      }
      if (saved.report && !saved.roundingDefault15) saved.report.rounding = 15;
      saved.roundingDefault15 = true;
      return saved;
   } catch {
      return {};
   }
}

export function saveUi() {
   try {
      localStorage.setItem(UI_KEY, JSON.stringify(ui));
   } catch {}
}

export function normalize(s) {
   const out = { version: s.version || 0, tabs: s.tabs || [], projects: s.projects || [], tasks: s.tasks || [], items: s.items || [], reminders: s.reminders || [], settings: s.settings || {} };
   out.items.forEach(i => {
      i.notes = Array.isArray(i.notes) ? i.notes : [];
   });
   out.tasks.forEach(t => {
      t.sessions = t.sessions || [];
      t.adjustments = t.adjustments || [];
      t.sessions.forEach(x => (x.id = x.id || uid()));
      t.adjustments.forEach(a => {
         if (typeof a.ms !== 'number') a.ms = (a.minutes || 0) * 60000;
         delete a.minutes;
      });
      t.projectId = t.projectId || null;
      t.notes = t.notes || '';
   });
   // Items from before the work item → task rules: start from what is there now (see applyItemRules)
   const closedKeys = new Set([...STATUSES, ...(out.settings.customStatuses || [])].filter(s => s.group === 'closed').map(s => s.key));
   out.items.forEach(i => {
      if (i.rulesSeen !== undefined) return;
      i.rulesSeen = closedKeys.has(i.status) ? i.status : null;
      out.tasks.forEach(t => {
         if (t.itemId === i.id && t.priority && t.priority !== i.priority) t.priorityOwn = true;
      });
   });
   return out;
}

export const tabById = id => state.tabs.find(t => t.id === id);
export const projectById = id => state.projects.find(p => p.id === id);
export const taskById = id => state.tasks.find(t => t.id === id);
export const isRunning = t => t.sessions.some(x => !x.end);
export const runningTasks = () => state.tasks.filter(isRunning);
export const runningTask = () => state.tasks.find(isRunning);
export const parentOf = p => (p?.parentId ? projectById(p.parentId) || null : null);
export const rootOf = p => parentOf(p) || p;
export const childrenOf = id => state.projects.filter(p => p.parentId === id);
export const topProjects = () => state.projects.filter(p => !parentOf(p));
export const orderedProjects = () => topProjects().flatMap(p => [p, ...childrenOf(p.id)]);
export const byName = (a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base', numeric: true });
export const alphabeticalProjects = () => [...topProjects()].sort(byName).flatMap(p => [p, ...childrenOf(p.id).sort(byName)]);
export const subAttrs = p => (parentOf(p) ? ` data-sub="${esc(p.name)}" data-parent="${esc(parentOf(p).name)}"` : '');
export const inProject = (t, id) => t.projectId === id || projectById(t.projectId)?.parentId === id;
export const projectName = id => {
   const p = projectById(id);
   if (!p) return 'No project';
   const parent = parentOf(p);
   return parent ? `${parent.name} › ${p.name}` : p.name;
};
export const projectColor = id => projectById(id)?.color || '#d7dcdf';
export const itemById = id => (id ? state.items.find(i => i.id === id) || null : null);
export const byItemOrder = (a, b) => (a.order ?? 0) - (b.order ?? 0) || (a.createdAt || 0) - (b.createdAt || 0);
export const projectItems = (projectId, { withSubs = false, includeArchived = false } = {}) => state.items
   .filter(i => (includeArchived || !i.archived) && (i.projectId === projectId || (withSubs && projectById(i.projectId)?.parentId === projectId)))
   .sort(byItemOrder);
export const taskItem = t => itemById(t.itemId);
export const taskTitle = t => t.title || taskItem(t)?.title || 'Untitled task';
export const taskLabel = t => {
   const it = taskItem(t);
   if (!it) return t.title || 'Untitled task';
   return t.title ? `${it.title} - ${t.title}` : it.title;
};

export const sessionMs = (t, now) => t.sessions.reduce((sum, x) => sum + ((x.end || now) - x.start), 0);
export const adjustMs = t => t.adjustments.reduce((sum, a) => sum + a.ms, 0);
export const taskMs = (t, now = Date.now()) => Math.max(0, sessionMs(t, now) + adjustMs(t));
export const sumMs = (tasks, now = Date.now()) => tasks.reduce((s, t) => s + taskMs(t, now), 0);
// Time tracked on one calendar day: timer sessions are cut at midnight, manual adjustments count on the task's own date
export const msOnDay = (t, iso, now = Date.now()) => {
   const from = parseISO(iso).getTime();
   const to = parseISO(addDays(iso, 1)).getTime();
   const ms = t.sessions.reduce((sum, x) => sum + Math.max(0, Math.min(x.end || now, to) - Math.max(x.start, from)), 0);
   return Math.max(0, ms + (t.date === iso ? adjustMs(t) : 0));
};
export const tasksOnDay = (iso, now = Date.now()) => state.tasks.filter(t => t.date === iso || msOnDay(t, iso, now) > 0);
export const nextOrder = () => state.tasks.reduce((m, t) => Math.max(m, t.order || 0), 0) + 1;
export const byOrder = (a, b) => (a.order || 0) - (b.order || 0);
export const byDateDesc = (a, b) => b.date.localeCompare(a.date) || byOrder(a, b);
export const inRange = (t, from, to) => (!from || t.date >= from) && (!to || t.date <= to);

export function weekdayTabForDate(iso) {
   return state.tabs.find(t => t.weekday === isoWeekday(iso));
}

export function dateForTab(tab, weekStart) {
   return tab?.weekday ? addDays(weekStart, tab.weekday - 1) : null;
}

/* Persistence */

export let saveTimer = null;
export let retryTimer = null;
export let saving = false;
export let saveAgain = false;
export let unsaved = false;
export let failures = 0;

export function setStatus(text, isError = false) {
   const el = $('#save-status');
   el.textContent = text;
   el.classList.toggle('is-error', isError);
}

export function commit() {
   scheduleSave();
   render();
}

export function scheduleSave() {
   applyItemRules();
   trackWaiting();
   unsaved = true;
   setStatus('Saving…');
   clearTimeout(saveTimer);
   saveTimer = setTimeout(flush, 300);
}

export async function flush(keepalive = false) {
   saveTimer = null;
   clearTimeout(retryTimer);
   retryTimer = null;
   if (saving && !keepalive) {
      saveAgain = true;
      return;
   }
   saving = true;
   try {
      const body = JSON.stringify(state);
      const res = await fetch('/api/state', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body, keepalive: keepalive && body.length < 60000 });
      const data = await res.json();
      if (res.status === 409) {
         state = normalize(data.state);
         render();
         toast('This data was changed in another window, so it was reloaded here. Your last change was not saved; please redo it.', { error: true });
         setStatus('Reloaded');
      } else if (!res.ok) {
         throw new Error(data.error || res.statusText);
      } else {
         state.version = data.version;
         setStatus('Saved');
         if (failures) toast('Reconnected. Everything is saved.');
      }
      unsaved = false;
      failures = 0;
   } catch (err) {
      failures += 1;
      setStatus('Not saved · retrying', true);
      if (failures === 1) toast(`Could not save: ${err.message}. Is the server still running? Your changes are kept here and will be saved as soon as it is back.`, { error: true });
      retryTimer = setTimeout(flush, Math.min(30000, 3000 * failures));
   } finally {
      saving = false;
      if (saveAgain) {
         saveAgain = false;
         flush();
      }
   }
}

export async function refreshFromServer() {
   if (saveTimer || saving || unsaved || modal.open) return;
   try {
      const res = await fetch('/api/state');
      const data = await res.json();
      if (data.version !== state.version) {
         state = normalize(data);
         render();
      }
   } catch {}
}

