(() => {
   'use strict';

   const svg = (paths, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${paths}</svg>`;
   const icons = {
      play: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 8 5.5z"/></svg>`,
      stop: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="1.5"/></svg>`,
      plus: svg('<path d="M12 5v14M5 12h14"/>'),
      edit: svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/>'),
      trash: svg('<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/>'),
      copy: svg('<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>'),
      close: svg('<path d="M18 6 6 18M6 6l12 12"/>'),
      left: svg('<path d="m15 18-6-6 6-6"/>'),
      right: svg('<path d="m9 18 6-6-6-6"/>'),
      board: svg('<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>'),
      report: svg('<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>'),
      data: svg('<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/><path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3"/>'),
      transfer: svg('<path d="M7 16H3m0 0 4-4m-4 4 4 4M17 8h4m0 0-4-4m4 4-4 4M3 8h12M9 16h12"/>'),
      clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
      reset: svg('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>'),
      download: svg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>'),
      upload: svg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>'),
      notion: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M8.5 16.5v-9l7 9v-9" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
      item: svg('<path d="M12 3 21 12 12 21 3 12z"/>'),
      flag: svg('<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>'),
      bell: svg('<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>'),
      calendar: svg('<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>'),
      sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>'),
      mail: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>'),
      paperclip: svg('<path d="m21 11-8.5 8.5a5 5 0 0 1-7-7L14 4a3.5 3.5 0 0 1 5 5l-8.5 8.5a2 2 0 0 1-3-3L15 7"/>'),
      folder: svg('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>'),
      sync: svg('<path d="M21 12a9 9 0 0 1-15.5 6.2L3 16"/><path d="M3 21v-5h5"/><path d="M3 12a9 9 0 0 1 15.5-6.2L21 8"/><path d="M21 3v5h-5"/>'),
      external: svg('<path d="M14 4h6v6"/><path d="M20 4 10 14"/><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/>'),
      unlink: svg('<path d="M9 15 15 9"/><path d="m11 6 1.5-1.5a4.24 4.24 0 0 1 6 6L17 12"/><path d="m13 18-1.5 1.5a4.24 4.24 0 0 1-6-6L7 12"/>'),
      grip: `<svg viewBox="0 0 10 18" fill="currentColor" aria-hidden="true"><circle cx="2.5" cy="3" r="1.5"/><circle cx="7.5" cy="3" r="1.5"/><circle cx="2.5" cy="9" r="1.5"/><circle cx="7.5" cy="9" r="1.5"/><circle cx="2.5" cy="15" r="1.5"/><circle cx="7.5" cy="15" r="1.5"/></svg>`
   };

   const PROJECT_COLORS = [
      '#0055b8', '#00539f', '#1e40af', '#2563eb', '#0ea5e9', '#06b6d4', '#00a8a3', '#19d3c5', '#14b8a6', '#10b981', '#004438', '#065f46',
      '#22c55e', '#7cc366', '#84cc16', '#3f6212', '#eab308', '#e8a33d', '#f59e0b', '#f97316', '#854d0e', '#9a3412', '#f50537', '#ef4444',
      '#be123c', '#ec4899', '#d2449b', '#d946ef', '#86198f', '#a855f7', '#8a5cd1', '#8b5cf6', '#6366f1', '#5b21b6', '#191c34', '#323e48',
      '#475569', '#64748b', '#78716c', '#a8a29e'
   ];
   const DEFAULT_COLORS = ['#0055b8', '#00a8a3', '#f50537', '#7cc366', '#e8a33d', '#8a5cd1', '#d2449b', '#191c34', '#0ea5e9', '#f97316', '#10b981', '#6366f1'];
   const PRIORITIES = [
      { key: 'urgent', label: 'Urgent', color: '#f50537' },
      { key: 'high', label: 'High', color: '#f97316' },
      { key: 'moderate', label: 'Moderate', color: '#d49a12' },
      { key: 'low', label: 'Low', color: '#5b8bd6' }
   ];
   const priorityOf = key => PRIORITIES.find(p => p.key === key) || null;
   const priorityRank = obj => {
      const i = PRIORITIES.findIndex(p => p.key === obj?.priority);
      return i < 0 ? PRIORITIES.length : i;
   };
   const STATUS_GROUPS = [
      { key: 'todo', label: 'To do', color: '#d6336c' },
      { key: 'active', label: 'Active', color: '#0055b8' },
      { key: 'waiting', label: 'Waiting on', color: '#d48806' },
      { key: 'paused', label: 'Paused', color: '#78716c' },
      { key: 'closed', label: 'Closed', color: '#0b8a4a' },
      { key: 'custom', label: 'Your statuses', color: '#475569' }
   ];
   const STATUSES = [
      { key: 'todo', label: 'To do', group: 'todo', color: '#d6336c' },
      { key: 'in_progress', label: 'In progress', group: 'active', color: '#0055b8' },
      { key: 'internal_review', label: 'Internal review', group: 'active', color: '#6366f1' },
      { key: 'qa', label: 'QA / Testing', group: 'active', color: '#8a5cd1' },
      { key: 'client_review', label: 'Client review', group: 'active', color: '#00a8a3' },
      { key: 'pending', label: 'Pending', group: 'waiting' },
      { key: 'pending_client', label: 'Pending client', group: 'waiting' },
      { key: 'pending_approval', label: 'Pending client approval', group: 'waiting' },
      { key: 'pending_content', label: 'Pending content', group: 'waiting' },
      { key: 'pending_designer', label: 'Pending designer', group: 'waiting' },
      { key: 'pending_frontend', label: 'Pending frontend', group: 'waiting' },
      { key: 'pending_backend', label: 'Pending backend', group: 'waiting' },
      { key: 'pending_briefing', label: 'Pending briefing', group: 'waiting' },
      { key: 'pending_info', label: 'Pending more info', group: 'waiting' },
      { key: 'pending_access', label: 'Pending access / credentials', group: 'waiting' },
      { key: 'pending_third_party', label: 'Pending third party', group: 'waiting' },
      { key: 'pending_go_live', label: 'Pending to go live', group: 'waiting' },
      { key: 'on_hold', label: 'On hold', group: 'paused' },
      { key: 'live', label: 'Live', group: 'closed', color: '#0b8a4a' },
      { key: 'completed', label: 'Completed', group: 'closed', color: '#0b6b36' },
      { key: 'cancelled', label: 'Cancelled', group: 'closed', color: '#8e979d' }
   ];
   const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
   const UI_KEY = 'tasks-tracker-ui';

   const $ = (sel, root = document) => root.querySelector(sel);
   const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
   const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
   const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

   const pad = n => String(n).padStart(2, '0');
   const toISO = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
   const parseISO = s => {
      const [y, m, d] = s.split('-').map(Number);
      return new Date(y, m - 1, d);
   };
   const todayISO = () => toISO(new Date());
   const addDays = (iso, n) => {
      const d = parseISO(iso);
      d.setDate(d.getDate() + n);
      return toISO(d);
   };
   const weekStartOf = iso => {
      const d = parseISO(iso);
      d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
      return toISO(d);
   };
   const isoWeekday = iso => ((parseISO(iso).getDay() + 6) % 7) + 1;
   const fmtDate = (iso, opts) => parseISO(iso).toLocaleDateString('en-GB', opts);
   const fmtShort = iso => fmtDate(iso, { weekday: 'short', day: 'numeric', month: 'short' });
   const fmtTime = ms => new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
   const toLocalInput = ms => {
      const d = new Date(ms);
      return `${toISO(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
   };

   function rangeLabel(from, to) {
      const a = parseISO(from);
      const b = parseISO(to);
      if (from === to) return fmtDate(from, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
      if (a.getFullYear() !== b.getFullYear()) return `${fmtDate(from, { day: 'numeric', month: 'short', year: 'numeric' })} – ${fmtDate(to, { day: 'numeric', month: 'short', year: 'numeric' })}`;
      if (a.getMonth() !== b.getMonth()) return `${fmtDate(from, { day: 'numeric', month: 'short' })} – ${fmtDate(to, { day: 'numeric', month: 'short', year: 'numeric' })}`;
      return `${a.getDate()} – ${fmtDate(to, { day: 'numeric', month: 'short', year: 'numeric' })}`;
   }

   function fmtMin(ms, rounding = 1) {
      let mins = Math.round(Math.max(0, ms) / 60000 / rounding) * rounding;
      const h = Math.floor(mins / 60);
      const m = mins % 60;
      if (!h) return `${m}m`;
      return m ? `${h}h${m}m` : `${h}h`;
   }

   function fmtDur(ms) {
      const s = Math.floor(Math.max(0, ms) / 1000);
      const h = Math.floor(s / 3600);
      const m = Math.floor((s % 3600) / 60);
      if (h) return `${h}h ${pad(m)}m ${pad(s % 60)}s`;
      if (m) return `${m}m ${pad(s % 60)}s`;
      return `${s}s`;
   }

   const fmtReport = (ms, r = ui.report) => (r.rounding === 's' ? fmtDur(ms) : fmtMin(ms));

   const fmtChip = ms => (Math.abs(ms) % 60000 ? fmtDur(Math.abs(ms)) : fmtMin(Math.abs(ms)));

   function fmtClock(ms) {
      const s = Math.floor(Math.max(0, ms) / 1000);
      return `${Math.floor(s / 3600)}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
   }

   function textOn(hex) {
      const n = parseInt(hex.slice(1), 16);
      const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
      return lum > 0.62 ? '#191c34' : '#ffffff';
   }

   /* State */

   let state = { version: 0, tabs: [], projects: [], tasks: [], items: [], reminders: [], settings: {} };
   let info = {};

   const ui = Object.assign({
      view: 'board',
      tabId: null,
      projectId: null,
      weekStart: weekStartOf(todayISO()),
      weekMode: 'week',
      lastProjectId: '',
      sidebarWidth: 260,
      report: { range: 'week', anchor: todayISO(), from: todayISO(), to: todayISO(), groupByDay: false, merge: true, hideEmpty: true, totals: false, rounding: 15, projectId: 'all', noProjectLabel: 'Other' }
   }, loadUi());

   function loadUi() {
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

   function saveUi() {
      try {
         localStorage.setItem(UI_KEY, JSON.stringify(ui));
      } catch {}
   }

   function normalize(s) {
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

   const tabById = id => state.tabs.find(t => t.id === id);
   const projectById = id => state.projects.find(p => p.id === id);
   const taskById = id => state.tasks.find(t => t.id === id);
   const isRunning = t => t.sessions.some(x => !x.end);
   const runningTasks = () => state.tasks.filter(isRunning);
   const runningTask = () => state.tasks.find(isRunning);
   const parentOf = p => (p?.parentId ? projectById(p.parentId) || null : null);
   const rootOf = p => parentOf(p) || p;
   const childrenOf = id => state.projects.filter(p => p.parentId === id);
   const topProjects = () => state.projects.filter(p => !parentOf(p));
   const orderedProjects = () => topProjects().flatMap(p => [p, ...childrenOf(p.id)]);
   const byName = (a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base', numeric: true });
   const alphabeticalProjects = () => [...topProjects()].sort(byName).flatMap(p => [p, ...childrenOf(p.id).sort(byName)]);
   const subAttrs = p => (parentOf(p) ? ` data-sub="${esc(p.name)}" data-parent="${esc(parentOf(p).name)}"` : '');
   const inProject = (t, id) => t.projectId === id || projectById(t.projectId)?.parentId === id;
   const projectName = id => {
      const p = projectById(id);
      if (!p) return 'No project';
      const parent = parentOf(p);
      return parent ? `${parent.name} › ${p.name}` : p.name;
   };
   const projectColor = id => projectById(id)?.color || '#d7dcdf';
   const itemById = id => (id ? state.items.find(i => i.id === id) || null : null);
   const byItemOrder = (a, b) => (a.order ?? 0) - (b.order ?? 0) || (a.createdAt || 0) - (b.createdAt || 0);
   const projectItems = (projectId, { withSubs = false, includeArchived = false } = {}) => state.items
      .filter(i => (includeArchived || !i.archived) && (i.projectId === projectId || (withSubs && projectById(i.projectId)?.parentId === projectId)))
      .sort(byItemOrder);
   const taskItem = t => itemById(t.itemId);
   const taskTitle = t => t.title || taskItem(t)?.title || 'Untitled task';
   const taskLabel = t => {
      const it = taskItem(t);
      if (!it) return t.title || 'Untitled task';
      return t.title ? `${it.title} - ${t.title}` : it.title;
   };

   const sessionMs = (t, now) => t.sessions.reduce((sum, x) => sum + ((x.end || now) - x.start), 0);
   const adjustMs = t => t.adjustments.reduce((sum, a) => sum + a.ms, 0);
   const taskMs = (t, now = Date.now()) => Math.max(0, sessionMs(t, now) + adjustMs(t));
   const sumMs = (tasks, now = Date.now()) => tasks.reduce((s, t) => s + taskMs(t, now), 0);
   // Time tracked on one calendar day: timer sessions are cut at midnight, manual adjustments count on the task's own date
   const msOnDay = (t, iso, now = Date.now()) => {
      const from = parseISO(iso).getTime();
      const to = parseISO(addDays(iso, 1)).getTime();
      const ms = t.sessions.reduce((sum, x) => sum + Math.max(0, Math.min(x.end || now, to) - Math.max(x.start, from)), 0);
      return Math.max(0, ms + (t.date === iso ? adjustMs(t) : 0));
   };
   const tasksOnDay = (iso, now = Date.now()) => state.tasks.filter(t => t.date === iso || msOnDay(t, iso, now) > 0);
   const nextOrder = () => state.tasks.reduce((m, t) => Math.max(m, t.order || 0), 0) + 1;
   const byOrder = (a, b) => (a.order || 0) - (b.order || 0);
   const byDateDesc = (a, b) => b.date.localeCompare(a.date) || byOrder(a, b);
   const inRange = (t, from, to) => (!from || t.date >= from) && (!to || t.date <= to);

   function weekdayTabForDate(iso) {
      return state.tabs.find(t => t.weekday === isoWeekday(iso));
   }

   function dateForTab(tab, weekStart) {
      return tab?.weekday ? addDays(weekStart, tab.weekday - 1) : null;
   }

   /* Persistence */

   let saveTimer = null;
   let retryTimer = null;
   let saving = false;
   let saveAgain = false;
   let unsaved = false;
   let failures = 0;

   function setStatus(text, isError = false) {
      const el = $('#save-status');
      el.textContent = text;
      el.classList.toggle('is-error', isError);
   }

   function commit() {
      scheduleSave();
      render();
   }

   function scheduleSave() {
      applyItemRules();
      unsaved = true;
      setStatus('Saving…');
      clearTimeout(saveTimer);
      saveTimer = setTimeout(flush, 300);
   }

   async function flush(keepalive = false) {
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

   async function refreshFromServer() {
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

   /* Domain */

   function createTask({ title, projectId, tabId, date, notes = '', itemId = null }) {
      const task = { id: uid(), title: (title || '').trim(), projectId: projectId || null, itemId: itemId || null, tabId, date, notes, order: nextOrder(), createdAt: Date.now(), sessions: [], adjustments: [] };
      state.tasks.push(task);
      return task;
   }

   function stopTimer(task, now = Date.now()) {
      task.sessions.forEach(x => {
         if (!x.end) x.end = now;
      });
   }

   function stopAll(now = Date.now()) {
      state.tasks.forEach(t => stopTimer(t, now));
   }

   function startTimer(task) {
      if (isRunning(task)) return;
      task.sessions.push({ id: uid(), start: Date.now(), end: null });
   }

   function addAdjustment(task, ms, note, transferId) {
      task.adjustments.push({ id: uid(), ms, note: note || '', at: Date.now(), transferId: transferId || null });
   }

   async function toggleTimer(task) {
      if (isRunning(task)) {
         stopTimer(task);
         commit();
         return;
      }
      const today = todayISO();
      if (task.date !== today) {
         const choice = await choiceModal({
            title: 'This task is not dated today',
            message: `<p>“${esc(taskLabel(task))}” is dated <strong>${esc(fmtShort(task.date))}</strong>. Time counts towards the task's date in reports.</p>`,
            choices: [
               { value: 'copy', label: 'Copy to today & start', cls: 'btn-primary' },
               { value: 'same', label: 'Track on original', cls: 'btn-outline' }
            ]
         });
         if (!choice) return;
         if (choice === 'copy') {
            const tab = weekdayTabForDate(today) || tabById(task.tabId);
            task = createTask({ title: task.title, projectId: task.projectId, itemId: task.itemId, tabId: tab?.id || task.tabId, date: today, notes: task.notes });
            toast(`Copied to ${tab ? tab.name : 'today'}.`);
         }
      }
      startTimer(task);
      commit();
   }

   function resetTask(task) {
      const before = { sessions: task.sessions, adjustments: task.adjustments };
      const wasRunning = isRunning(task);
      task.sessions = wasRunning ? [{ id: uid(), start: Date.now(), end: null }] : [];
      task.adjustments = [];
      commit();
      toast(`“${taskLabel(task)}” reset to 0${wasRunning ? ' (timer still running)' : ''}.`, {
         action: {
            label: 'Undo',
            run: () => {
               Object.assign(task, before);
               commit();
            }
         }
      });
   }

   function deleteTask(task) {
      const partners = task.adjustments.filter(a => a.transferId).map(a => a.transferId);
      state.tasks = state.tasks.filter(t => t !== task);
      if (partners.length) toast('Time moved to or from other tasks by transfers is kept on those tasks.');
   }

   function removeAdjustment(task, adjId) {
      const adj = task.adjustments.find(a => a.id === adjId);
      if (!adj) return;
      if (adj.transferId) {
         state.tasks.forEach(t => (t.adjustments = t.adjustments.filter(a => a.transferId !== adj.transferId)));
         toast('Transfer undone on both tasks.');
      } else {
         task.adjustments = task.adjustments.filter(a => a.id !== adjId);
      }
   }

   /* Work items */

   function createItem(projectId, title) {
      const order = state.items.filter(i => i.projectId === projectId).reduce((m, i) => Math.max(m, i.order ?? 0), -1) + 1;
      // New work items get a Planner card by default; untick it on the item to opt out
      const item = { id: uid(), projectId, title: title.trim(), done: false, notes: [], order, planner: { on: true }, createdAt: Date.now(), updatedAt: Date.now() };
      state.items.push(item);
      markNotionDirty(projectId);
      return item;
   }

   function fitItem(task) {
      const it = taskItem(task);
      if (it && it.projectId !== task.projectId) {
         if (!task.title) task.title = it.title;
         task.itemId = null;
      }
   }

   function stripNotionIds(blocks) {
      return (blocks || []).filter(b => b.type !== 'unsupported' && b.type !== 'anchor').map(b => {
         const copy = { ...b };
         delete copy.notionId;
         delete copy.base;
         return copy;
      });
   }

   function moveItem(item, projectId) {
      if (!projectId || projectId === item.projectId) return;
      const from = projectById(item.projectId);
      if (item.notionId) addTomb(from, { notionId: item.notionId, base: item.base });
      item.notionId = null;
      item.base = null;
      item.notes = stripNotionIds(item.notes);
      markNotionDirty(item.projectId);
      item.projectId = projectId;
      item.order = state.items.filter(i => i.projectId === projectId && i !== item).reduce((m, i) => Math.max(m, i.order ?? 0), -1) + 1;
      item.updatedAt = Date.now();
      state.tasks.forEach(t => {
         if (t.itemId === item.id) t.projectId = projectId;
      });
      markNotionDirty(projectId);
   }

   function deleteItem(item) {
      state.tasks.forEach(t => {
         if (t.itemId !== item.id) return;
         if (!t.title) t.title = item.title;
         t.itemId = null;
      });
      if (item.notionId) addTomb(projectById(item.projectId), { notionId: item.notionId, base: item.base });
      state.items = state.items.filter(i => i !== item);
      markNotionDirty(item.projectId);
   }

   function startItem(item) {
      const running = state.tasks.filter(t => t.itemId === item.id && isRunning(t));
      if (running.length) {
         running.forEach(t => stopTimer(t));
         commit();
         return;
      }
      const today = todayISO();
      const tab = weekdayTabForDate(today) || tabById(ui.tabId) || state.tabs[0];
      if (!tab) {
         toast('Create a tab on the Board first.');
         return;
      }
      const task = createTask({ title: '', projectId: item.projectId, itemId: item.id, tabId: tab.id, date: today });
      startTimer(task);
      commit();
      toast(`Timer started on “${item.title}” in ${tab.name}. Click the task to name what you're doing.`);
   }

   /* Notion */

   let notionInfo = { connected: false };
   const syncing = new Set();
   const autoSyncTimers = new Map();

   function addTomb(project, block) {
      if (!project?.notion?.pageId || !block?.notionId) return;
      project.notion.tombs = project.notion.tombs || [];
      if (!project.notion.tombs.some(t => t.notionId === block.notionId)) project.notion.tombs.push({ notionId: block.notionId, base: block.base });
   }

   function markNotionDirty(projectId) {
      const p = projectById(projectId);
      if (!p?.notion?.pageId) return;
      p.notion.dirty = true;
      scheduleAutoSync(p.id, 6000);
   }

   function scheduleAutoSync(projectId, delay) {
      clearTimeout(autoSyncTimers.get(projectId));
      autoSyncTimers.set(projectId, setTimeout(() => autoSync(projectId), delay));
   }

   function autoSync(projectId) {
      const p = projectById(projectId);
      if (!p?.notion?.pageId || !notionInfo.connected) return;
      if (editorFocused(projectId)) return scheduleAutoSync(projectId, 3000);
      syncProject(p, { silent: true });
   }

   function maybeSyncOnOpen(projectId) {
      const p = projectById(projectId);
      if (!p?.notion?.pageId || !notionInfo.connected) return;
      if (!p.notion.lastSync || p.notion.dirty || Date.now() - p.notion.lastSync > 60000) syncProject(p, { silent: true });
   }

   function stripNotion(project) {
      project.notes = stripNotionIds(project.notes);
      if (!project.notes.some(b => (b.text || '').trim())) project.notes = [];
      projectItems(project.id, { includeArchived: true }).forEach(i => {
         i.notionId = null;
         i.base = null;
         i.notes = stripNotionIds(i.notes);
      });
      delete project.notion;
   }

   function applySyncResult(p, data, sentItemIds, sentTombs) {
      const createdRev = new Map(Object.entries(data.created || {}).map(([ref, nid]) => [nid, ref]));
      const prevNotes = p.notes || [];
      p.notes = data.notes.map(b => {
         const prev = prevNotes.find(x => x.notionId && x.notionId === b.notionId);
         return { ...b, id: prev?.id || createdRev.get(b.notionId) || uid(), ...(prev?.open ? { open: true } : {}) };
      });
      const pendingTombs = new Set((p.notion.tombs || []).filter(t => !sentTombs.includes(t)).map(t => t.notionId));
      const seen = new Set();
      data.items.forEach((ri, idx) => {
         if (pendingTombs.has(ri.notionId)) return;
         let it = state.items.find(i => i.notionId === ri.notionId) || itemById(createdRev.get(ri.notionId));
         if (!it) {
            it = { id: uid(), createdAt: Date.now() };
            state.items.push(it);
         }
         const oldNotes = it.notes || [];
         Object.assign(it, {
            projectId: p.id,
            title: ri.title,
            done: !!ri.done,
            status: ri.done ? (isClosedStatus(it.status) ? it.status : 'completed') : isClosedStatus(it.status) ? null : it.status || null,
            notionId: ri.notionId,
            base: ri.base,
            order: idx,
            archived: false,
            updatedAt: Math.max(it.updatedAt || 0, ri.updatedAt || 0),
            notes: ri.notes.map(b => ({ ...b, id: oldNotes.find(x => x.notionId && x.notionId === b.notionId)?.id || createdRev.get(b.notionId) || uid() }))
         });
         seen.add(it.id);
      });
      state.items.filter(i => sentItemIds.has(i.id) && !seen.has(i.id)).forEach(i => {
         if (state.tasks.some(t => t.itemId === i.id)) Object.assign(i, { archived: true, notionId: null, base: null });
         else state.items = state.items.filter(x => x !== i);
      });
      p.notion.tombs = (p.notion.tombs || []).filter(t => !sentTombs.includes(t));
      p.notion.lastSync = Date.now();
      p.notion.dirty = false;
      if (data.page) Object.assign(p.notion, { title: data.page.title, status: data.page.status, url: data.page.url });
   }

   async function syncProject(project, { silent = false } = {}) {
      if (!notionInfo.connected || !project?.notion?.pageId || syncing.has(project.id)) return;
      editorsFor(project.id).forEach(e => e.ed.flushChange());
      syncing.add(project.id);
      refreshNotionUi(project.id);
      const items = projectItems(project.id);
      const sentItemIds = new Set(items.filter(i => i.notionId).map(i => i.id));
      const sentTombs = [...(project.notion.tombs || [])];
      const payload = {
         pageId: project.notion.pageId,
         notes: project.notes || [],
         items: items.map(i => ({ id: i.id, title: i.title, done: !!i.done, notionId: i.notionId || null, base: i.base || null, updatedAt: i.updatedAt || 0, notes: i.notes || [] })),
         tombs: sentTombs
      };
      const status = projectStatus(project);
      if (status && status !== project.notion.pushedStatus) payload.status = status;
      try {
         const res = await fetch('/api/notion/sync', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
         const data = await res.json();
         if (!res.ok) throw new Error(data.error || 'Sync failed');
         const p = projectById(project.id);
         if (!p?.notion) return;
         applySyncResult(p, data, sentItemIds, sentTombs);
         if (payload.status) p.notion.pushedStatus = payload.status;
         p.notion.error = data.error || null;
         if (data.error) toast(`Notion sync was partly done: ${data.error}`, { error: true });
         else if (data.warnings?.length && !silent) toast(data.warnings[0]);
         else if (!silent) toast(`Synced with Notion · ${p.notion.title}`);
         scheduleSave();
      } catch (err) {
         const p = projectById(project.id);
         if (p?.notion) p.notion.error = err.message;
         if (!silent) toast(`Notion sync failed: ${err.message}`, { error: true });
      } finally {
         syncing.delete(project.id);
         refreshNotionUi(project.id);
      }
   }

   async function loadNotionInfo() {
      try {
         notionInfo = await (await fetch('/api/notion')).json();
      } catch {
         notionInfo = { connected: false };
      }
   }

   function timeAgo(ms) {
      const s = Math.round((Date.now() - ms) / 1000);
      if (s < 60) return 'just now';
      if (s < 3600) return `${Math.floor(s / 60)} min ago`;
      if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
      return fmtShort(toISO(new Date(ms)));
   }

   /* Editors */

   const editors = new Set();

   function editorsFor(projectId) {
      return [...editors].filter(e => e.el.isConnected && e.projectId() === projectId);
   }

   function editorFocused(projectId) {
      return editorsFor(projectId).some(e => e.el.contains(document.activeElement));
   }

   function mountEditor(el) {
      const [kind, id] = el.dataset.editor.split(':');
      const owner = kind === 'project' ? projectById(id) : itemById(id);
      if (!owner || !window.BlockEditor) return;
      if (!Array.isArray(owner.notes)) owner.notes = [];
      const projectId = () => (kind === 'project' ? owner.id : owner.projectId);
      for (const e of [...editors]) if (e.el === el || !e.el.isConnected) editors.delete(e);
      const ed = new window.BlockEditor(el, {
         blocks: owner.notes,
         placeholder: kind === 'project' ? "Notes, checklists, links… type '/' for blocks" : "Notes for this work item… type '/' for blocks",
         readOnly: () => syncing.has(projectId()),
         onChange: () => {
            owner.updatedAt = Date.now();
            scheduleSave();
            markNotionDirty(projectId());
         },
         onRemove: block => addTomb(projectById(projectId()), block),
         onOpenPage: block => openNotionPreview(block.notionId, block.text)
      });
      editors.add({ el, ed, projectId });
   }

   function mountEditors(root) {
      if (root) $$('[data-editor]', root).forEach(mountEditor);
   }

   function refreshNotionUi(projectId) {
      editorsFor(projectId).forEach(e => {
         if (e.el.closest('#modal')) mountEditor(e.el);
      });
      const p = projectById(projectId);
      const viewing = ui.view === 'project' && (ui.projectId === projectId || p?.parentId === ui.projectId);
      const typing = document.activeElement?.closest?.('#main .blocks, #main input, #main textarea');
      if ((viewing && !typing) || ui.view === 'data') render();
   }

   function seedIfEmpty() {
      if (state.tabs.length || state.settings.seeded) return false;
      state.tabs = WEEKDAYS.slice(0, 5).map((name, i) => ({ id: uid(), name, weekday: i + 1 }));
      state.settings.seeded = true;
      return true;
   }

   /* Report */

   function reportRange(r = ui.report) {
      const a = r.anchor;
      const d = parseISO(a);
      switch (r.range) {
         case 'day':
            return { from: a, to: a, label: fmtDate(a, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) };
         case 'week': {
            const from = weekStartOf(a);
            const to = addDays(from, 6);
            return { from, to, label: rangeLabel(from, to) };
         }
         case 'month': {
            const from = toISO(new Date(d.getFullYear(), d.getMonth(), 1));
            const to = toISO(new Date(d.getFullYear(), d.getMonth() + 1, 0));
            return { from, to, label: d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) };
         }
         case 'year':
            return { from: `${d.getFullYear()}-01-01`, to: `${d.getFullYear()}-12-31`, label: String(d.getFullYear()) };
         case 'custom': {
            const from = r.from <= r.to ? r.from : r.to;
            const to = r.from <= r.to ? r.to : r.from;
            return { from, to, label: rangeLabel(from, to) };
         }
         default:
            return { from: null, to: null, label: 'All time' };
      }
   }

   function shiftAnchor(dir) {
      const r = ui.report;
      const d = parseISO(r.anchor);
      if (r.range === 'day') d.setDate(d.getDate() + dir);
      if (r.range === 'week') d.setDate(d.getDate() + dir * 7);
      if (r.range === 'month') d.setMonth(d.getMonth() + dir, 1);
      if (r.range === 'year') d.setFullYear(d.getFullYear() + dir, 0, 1);
      r.anchor = toISO(d);
   }

   function reportTasks(r = ui.report) {
      const { from, to } = reportRange(r);
      const now = Date.now();
      return state.tasks
         .filter(t => inRange(t, from, to))
         .filter(t => r.projectId === 'all' || (r.projectId === 'none' ? !t.projectId : inProject(t, r.projectId)))
         .filter(t => !r.hideEmpty || taskMs(t, now) >= 1000)
         .sort((a, b) => a.date.localeCompare(b.date) || byOrder(a, b));
   }

   function roundToStep(ms, step) {
      const mins = Math.floor(ms / 60000);
      if (step <= 1) return Math.round(ms / 60000) * 60000;
      if (ms > 0 && mins < step) return step * 60000;
      const rest = mins % step;
      return (mins - rest + (rest >= Math.floor(step / 2) ? step : 0)) * 60000;
   }

   function buildReport(r = ui.report) {
      const tasks = reportTasks(r);
      const now = Date.now();
      const roundMs = r.rounding === 's' ? ms => Math.floor(ms / 1000) * 1000 : ms => roundToStep(ms, Number(r.rounding) || 1);
      const buckets = new Map();

      tasks.forEach(t => {
         const dayKey = r.groupByDay ? t.date : 'all';
         if (!buckets.has(dayKey)) buckets.set(dayKey, new Map());
         const groups = buckets.get(dayKey);
         const own = projectById(t.projectId);
         const root = own ? rootOf(own) : null;
         const sub = own && root !== own ? own : null;
         const pKey = root ? root.id : 'none';
         if (!groups.has(pKey)) groups.set(pKey, { projectId: root?.id || null, name: root ? root.name : r.noProjectLabel || 'Other', color: root ? root.color : projectColor(null), items: new Map() });
         const group = groups.get(pKey);
         const it = taskItem(t);
         const title = [sub?.name, it?.title, t.title.trim()].filter(Boolean).join(' - ') || 'Untitled task';
         const itemKey = r.merge ? title.toLowerCase() : t.id;
         const item = group.items.get(itemKey) || { title, ms: 0 };
         item.ms += taskMs(t, now);
         group.items.set(itemKey, item);
      });

      const days = [...buckets.entries()].map(([day, groups]) => {
         const list = [...groups.values()].map(g => {
            const items = [...g.items.values()].map(i => ({ ...i, ms: roundMs(i.ms) })).filter(i => !r.hideEmpty || i.ms > 0);
            return { ...g, items, total: items.reduce((s, i) => s + i.ms, 0) };
         }).filter(g => g.items.length);
         list.sort((a, b) => (a.projectId ? 0 : 1) - (b.projectId ? 0 : 1));
         return { day: day === 'all' ? null : day, groups: list, total: list.reduce((s, g) => s + g.total, 0) };
      }).filter(d => d.groups.length);

      const total = days.reduce((s, d) => s + d.total, 0);
      return { days, total, taskCount: tasks.length };
   }

   function reportDayLabel(iso) {
      return fmtDate(iso, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
   }

   function reportToMarkdown(rep, r = ui.report) {
      const out = [];
      const t = ms => fmtReport(ms, r);
      rep.days.forEach(d => {
         if (d.day) out.push(`# ${reportDayLabel(d.day)}${r.totals ? ` (${t(d.total)})` : ''}`, '');
         d.groups.forEach(g => {
            out.push(`## ${g.name}${r.totals ? ` (${t(g.total)})` : ''}`, '');
            g.items.forEach(i => out.push(`- ${i.title} (${t(i.ms)})`));
            out.push('');
         });
      });
      if (r.totals && rep.days.length) out.push(`**Total: ${t(rep.total)}**`, '');
      return out.join('\n').trim() + '\n';
   }

   function reportToHtml(rep, r = ui.report) {
      const t = ms => fmtReport(ms, r);
      let html = '';
      rep.days.forEach(d => {
         if (d.day) html += `<h1>${esc(reportDayLabel(d.day))}${r.totals ? ` (${t(d.total)})` : ''}</h1>`;
         d.groups.forEach(g => {
            html += `<h2>${esc(g.name)}${r.totals ? ` (${t(g.total)})` : ''}</h2><ul>`;
            g.items.forEach(i => (html += `<li>${esc(i.title)} (${t(i.ms)})</li>`));
            html += '</ul>';
         });
      });
      if (r.totals && rep.days.length) html += `<p><strong>Total: ${t(rep.total)}</strong></p>`;
      return html;
   }

   function tasksToCsv(tasks) {
      const now = Date.now();
      const cell = v => {
         const s = String(v ?? '');
         return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
      };
      const rows = [['Task', 'Project', 'Subproject', 'Work item', 'Status', 'Priority', 'Date', 'Weekday', 'Tab', 'Minutes', 'Hours', 'Seconds', 'Duration', 'Notes']];
      tasks.forEach(t => {
         const ms = taskMs(t, now);
         const mins = Math.round(ms / 60000);
         const own = projectById(t.projectId);
         const root = own ? rootOf(own) : null;
         rows.push([taskTitle(t), root ? root.name : '', own && root !== own ? own.name : '', taskItem(t)?.title || '', statusOf(t.status)?.label || '', priorityOf(t.priority)?.label || '', t.date, fmtDate(t.date, { weekday: 'long' }), tabById(t.tabId)?.name || '', mins, (mins / 60).toFixed(2), Math.floor(ms / 1000), fmtDur(ms), t.notes]);
      });
      return '﻿' + rows.map(r => r.map(cell).join(',')).join('\r\n');
   }

   function download(filename, content, type) {
      const url = URL.createObjectURL(new Blob([content], { type }));
      const a = Object.assign(document.createElement('a'), { href: url, download: filename });
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
   }

   async function copyRich(html, text) {
      try {
         await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([text], { type: 'text/plain' }) })]);
      } catch {
         await navigator.clipboard.writeText(text);
      }
   }

   /* Tooltips */

   const tip = $('#tip');
   let tipTimer = null;
   let tipTarget = null;

   const tipOpen = () => {
      try {
         return tip.matches(':popover-open');
      } catch {
         return false;
      }
   };

   function tipify(root) {
      $$('[title]', root).forEach(el => {
         if (el.closest('.select2-container, .datepicker')) return;
         el.dataset.tip = el.getAttribute('title');
         el.removeAttribute('title');
      });
   }

   function hideTip() {
      clearTimeout(tipTimer);
      tipTarget = null;
      tip.classList.remove('is-visible');
      if (tipOpen()) tip.hidePopover();
   }

   function showTip(el) {
      tip.textContent = el.dataset.tip;
      if (tip.showPopover && !tipOpen()) tip.showPopover();
      const r = el.getBoundingClientRect();
      const t = tip.getBoundingClientRect();
      const top = r.top - t.height - 8 < 4 ? r.bottom + 8 : r.top - t.height - 8;
      const left = Math.min(Math.max(4, r.left + r.width / 2 - t.width / 2), innerWidth - t.width - 4);
      tip.style.top = `${top}px`;
      tip.style.left = `${left}px`;
      tip.classList.add('is-visible');
   }

   document.addEventListener('pointerover', e => {
      const el = e.target.closest?.('[data-tip]');
      if (el === tipTarget) return;
      hideTip();
      if (!el || e.pointerType === 'touch') return;
      tipTarget = el;
      tipTimer = setTimeout(() => {
         if (tipTarget === el && el.isConnected) showTip(el);
      }, 120);
   });

   ['pointerdown', 'scroll', 'keydown'].forEach(type => document.addEventListener(type, hideTip, true));

   /* Select2 and date pickers */

   const jq = window.jQuery;
   const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
   const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

   const pickerFormat = {
      toDisplay: d => `${DAY_NAMES[d.getUTCDay()]} ${d.getUTCDate()} ${MONTH_NAMES[d.getUTCMonth()]} ${d.getUTCFullYear()}`,
      toValue: s => {
         const m = /(\d{1,2}) ([A-Za-z]{3}) (\d{4})/.exec(s || '');
         return m ? new Date(Date.UTC(Number(m[3]), MONTH_NAMES.indexOf(m[2]), Number(m[1]))) : new Date(NaN);
      }
   };

   const displayDate = iso => (iso ? pickerFormat.toDisplay(new Date(Date.UTC(...iso.split('-').map((n, i) => Number(n) - (i === 1 ? 1 : 0))))) : '');

   function attachPicker(view, container, onPick) {
      jq(view)
         .datepicker({ format: pickerFormat, weekStart: 1, autoclose: true, todayHighlight: true, todayBtn: 'linked', orientation: 'bottom left', container, maxViewMode: 2 })
         .on('changeDate', e => {
            if (e.date) onPick(toISO(e.date));
         });
   }

   function enhanceDate(input, container) {
      const view = document.createElement('input');
      view.type = 'text';
      view.readOnly = true;
      view.className = `${input.className} date-view`;
      view.setAttribute('aria-label', input.getAttribute('aria-label') || 'Date');
      if (input.style.cssText) view.style.cssText = input.style.cssText;
      view.value = displayDate(input.value);
      input.type = 'hidden';
      input.before(view);
      attachPicker(view, container, iso => {
         input.value = iso;
         input.dispatchEvent(new Event('change', { bubbles: true }));
      });
   }

   function enhanceDateTime(input, container) {
      const [datePart = '', timePart = ''] = (input.value || '').split('T');
      let date = datePart;
      const wrap = document.createElement('div');
      wrap.className = 'dt-pair';
      const view = document.createElement('input');
      view.type = 'text';
      view.readOnly = true;
      view.className = 'input input-sm date-view';
      view.placeholder = input.placeholder || 'Date';
      view.setAttribute('aria-label', 'Date');
      view.value = displayDate(date);
      const time = document.createElement('input');
      time.type = 'time';
      time.step = 1;
      time.className = 'input input-sm';
      time.setAttribute('aria-label', 'Time');
      time.value = timePart;
      const sync = () => {
         if (date && !time.value) time.value = new Date().toTimeString().slice(0, 8);
         input.value = date && time.value ? `${date}T${time.value.length === 5 ? `${time.value}:00` : time.value}` : '';
      };
      time.addEventListener('input', sync);
      input.type = 'hidden';
      input.before(wrap);
      wrap.append(view, time);
      attachPicker(view, container, iso => {
         date = iso;
         sync();
      });
   }

   function enhance(root) {
      if (!root || !jq?.fn?.select2 || !jq.fn.datepicker) return;
      const inModal = !!root.closest?.('#modal');
      const parent = inModal ? modal : document.body;
      const container = inModal ? '#modal' : 'body';

      $$('select.select', root).forEach(select => {
         if (select.classList.contains('select2-hidden-accessible')) return;
         const size = select.classList.contains('input-sm') ? ' is-sm' : '';
         const tags = select.dataset.itemPicker !== undefined;
         jq(select)
            .select2({
               width: '100%',
               minimumResultsForSearch: select.dataset.search !== undefined || tags ? 0 : 10,
               selectionCssClass: `select2-kettaneh${size}`,
               dropdownCssClass: `select2-kettaneh${size}`,
               dropdownParent: jq(parent),
               tags,
               createTag: params => {
                  const term = (params.term || '').trim();
                  return term ? { id: `__new__${term}`, text: term, newTag: true } : null;
               },
               insertTag: (data, tag) => data.unshift(tag),
               templateResult: data => {
                  const color = data.element?.dataset?.color;
                  if (color) return jq('<span class="prio-opt"></span>').css('--prio', color).text(data.text);
                  if (data.newTag) return jq('<span class="select2-new"></span>').text(`+ New ${select.dataset.newLabel || 'work item'} “${data.text}”`);
                  const sub = data.element?.dataset?.sub;
                  if (!sub) return data.text;
                  return jq('<span class="select2-sub"></span>').text(sub).append(jq('<small></small>').text(data.element.dataset.parent || ''));
               }
            })
            .on('select2:select', () => select.dispatchEvent(new Event('change', { bubbles: true })));
         const label = select.closest('label');
         if (label && !label.dataset.select2) {
            label.dataset.select2 = '1';
            label.addEventListener('click', e => {
               if (e.target === select) return;
               e.preventDefault();
               if (!e.target.closest('.select2-container')) jq(select).select2('open');
            });
         }
         jq(select)
            .on('select2:open', () => setTimeout(() => {
               const field = $('.select2-container--open .select2-search__field');
               if (!field) return;
               field.placeholder = tags ? `Search or type a new ${select.dataset.newLabel || 'work item'}…` : select.dataset.searchHint || (select.dataset.search !== undefined ? 'Search projects…' : 'Search…');
               field.focus();
            }));
      });

      $$('input[data-date]:not([data-enhanced])', root).forEach(input => {
         input.dataset.enhanced = '1';
         enhanceDate(input, container);
      });

      $$('input[data-datetime]:not([data-enhanced])', root).forEach(input => {
         input.dataset.enhanced = '1';
         enhanceDateTime(input, container);
      });
   }

   /* Quick project switch */

   function closeProjectPicker() {
      const open = $('.project-picker');
      if (!open) return;
      const select = $('select', open);
      if (select && jq(select).data('select2')) jq(select).select2('destroy');
      open.remove();
   }

   function openProjectPicker(task, anchor) {
      closeProjectPicker();
      const wrap = document.createElement('div');
      wrap.className = 'project-picker';
      wrap.innerHTML = `<select class="select input-sm" aria-label="Change project" data-search>${projectOptions(task.projectId)}</select>`;
      const r = anchor.getBoundingClientRect();
      wrap.style.top = `${r.bottom + window.scrollY + 6}px`;
      wrap.style.left = `${Math.min(r.left, innerWidth - 300) + window.scrollX}px`;
      document.body.append(wrap);
      enhance(wrap);
      const select = $('select', wrap);
      select.addEventListener('change', () => {
         const pid = select.value || null;
         if (pid === task.projectId) return;
         task.projectId = pid;
         fitItem(task);
         commit();
         toast(`Moved “${taskTitle(task)}” to ${projectName(pid)}.`);
      });
      jq(select)
         .on('select2:close', () => setTimeout(closeProjectPicker))
         .select2('open');
   }

   /* Priority */

   function priorityOptions(selected) {
      return '<option value="">No priority</option>' + PRIORITIES.map(p => `<option value="${p.key}" data-color="${p.color}"${selected === p.key ? ' selected' : ''}>${p.label}</option>`).join('');
   }

   function priorityChip(obj, kind) {
      const p = priorityOf(obj.priority);
      return `<button type="button" class="prio-chip${p ? '' : ' is-none'}" data-action="set-priority" data-kind="${kind}" data-id="${obj.id}" style="--prio:${p ? p.color : '#949b9e'}" title="${p ? `${p.label} priority · click to change` : 'Set a priority'}">${icons.flag}${p ? esc(p.label) : ''}</button>`;
   }

   function openChoicePicker(anchor, selectHtml, onValue) {
      closeProjectPicker();
      const wrap = document.createElement('div');
      wrap.className = 'project-picker';
      wrap.innerHTML = selectHtml;
      const r = anchor.getBoundingClientRect();
      wrap.style.top = `${r.bottom + window.scrollY + 6}px`;
      wrap.style.left = `${Math.min(r.left, innerWidth - 300) + window.scrollX}px`;
      document.body.append(wrap);
      enhance(wrap);
      const select = $('select', wrap);
      select.addEventListener('change', () => onValue(select.value));
      jq(select)
         .on('select2:close', () => setTimeout(closeProjectPicker))
         .select2('open');
   }

   function openPriorityPicker(target, anchor, onDone) {
      openChoicePicker(anchor, `<select class="select input-sm" aria-label="Priority">${priorityOptions(target.priority)}</select>`, value => {
         if (state.tasks.includes(target)) setTaskPriority(target, value);
         else target.priority = value || null;
         target.updatedAt = Date.now();
         onDone();
      });
   }

   /* Status */

   const allStatuses = () => [...STATUSES, ...(state.settings.customStatuses || []).map(s => ({ ...s, group: s.group || 'custom' }))];
   const statusOf = key => (key ? allStatuses().find(s => s.key === key) || null : null);
   const statusColor = s => s.color || STATUS_GROUPS.find(g => g.key === s.group)?.color || '#8e979d';
   const isClosedStatus = key => statusOf(key)?.group === 'closed';

   function statusOptions(selected) {
      const list = allStatuses();
      // In the dropdown, Closed (Completed first) comes right after Active so it is near the top
      const order = ['todo', 'active', 'closed', 'waiting', 'paused', 'custom'];
      const groups = [...STATUS_GROUPS].sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
      return '<option value="">No status</option>' + groups.map(g => {
         const inGroup = list.filter(s => s.group === g.key).sort((a, b) => (b.key === 'completed') - (a.key === 'completed'));
         if (!inGroup.length) return '';
         return `<optgroup label="${esc(g.label)}">${inGroup.map(s => `<option value="${s.key}" data-color="${statusColor(s)}"${selected === s.key ? ' selected' : ''}>${esc(s.label)}</option>`).join('')}</optgroup>`;
      }).join('');
   }

   function statusSelect(selected, extra = '') {
      return `<select class="select" name="status" aria-label="Status" data-item-picker data-new-label="status" ${extra}>${statusOptions(selected)}</select>`;
   }

   function resolveStatus(value) {
      if (!value) return null;
      if (!value.startsWith('__new__')) return value;
      const label = value.slice(7).trim();
      const existing = allStatuses().find(s => s.label.toLowerCase() === label.toLowerCase());
      if (existing) return existing.key;
      const s = { key: `custom_${uid().slice(0, 8)}`, label, group: /^(pending|waiting|blocked|awaiting)/i.test(label) ? 'waiting' : 'custom' };
      state.settings.customStatuses = [...(state.settings.customStatuses || []), s];
      return s.key;
   }

   function applyStatus(target, value, kind) {
      target.status = resolveStatus(value);
      target.updatedAt = Date.now();
      if (kind === 'item') {
         const closed = isClosedStatus(target.status);
         if (!!target.done !== closed) {
            target.done = closed;
            markNotionDirty(target.projectId);
         }
      }
   }

   function syncTimerStatuses() {
      let changed = false;
      const runningItems = new Set(state.tasks.filter(isRunning).map(t => t.itemId).filter(Boolean));
      const sync = (obj, running, kind) => {
         if (running && !obj.autoStatus) {
            obj.autoStatus = { prev: obj.status || null };
            if (obj.status !== 'in_progress') applyStatus(obj, 'in_progress', kind);
            changed = true;
         } else if (!running && obj.autoStatus) {
            const prev = obj.autoStatus.prev;
            delete obj.autoStatus;
            if (obj.status === 'in_progress' && prev !== 'in_progress') applyStatus(obj, prev, kind);
            changed = true;
         }
      };
      state.tasks.forEach(t => sync(t, isRunning(t), 'task'));
      state.items.forEach(i => sync(i, runningItems.has(i.id), 'item'));
      return changed;
   }

   function setItemDone(item, done) {
      item.done = done;
      if (done && !isClosedStatus(item.status)) item.status = 'completed';
      if (!done && isClosedStatus(item.status)) item.status = null;
      item.updatedAt = Date.now();
      markNotionDirty(item.projectId);
   }

   // Work item → its tasks. Runs before every save, so it covers every way an item can change (chips, item window,
   // ticking it done, Notion sync).
   // - Status: when an item becomes closed (e.g. Completed), its open tasks get the same status. Only on the change,
   //   so reopening a task afterwards sticks.
   // - Priority: tasks follow their item's priority unless the task's own priority was set by hand (priorityOwn).
   function applyItemRules() {
      const byItem = new Map();
      state.tasks.forEach(t => t.itemId && (byItem.get(t.itemId) || byItem.set(t.itemId, []).get(t.itemId)).push(t));
      state.items.forEach(item => {
         const tasks = byItem.get(item.id) || [];
         const closed = isClosedStatus(item.status);
         if (item.rulesSeen === undefined) {
            // First time: remember the current state and keep any task priority that differs as its own choice
            tasks.forEach(t => {
               if (t.priority && t.priority !== item.priority) t.priorityOwn = true;
            });
         } else if (closed && item.rulesSeen !== item.status) {
            tasks.forEach(t => {
               if (isClosedStatus(t.status)) return;
               if (isRunning(t)) t.autoStatus = { prev: item.status }; // takes the status when its timer stops
               else {
                  delete t.autoStatus;
                  t.status = item.status;
               }
               t.updatedAt = Date.now();
            });
         }
         item.rulesSeen = closed ? item.status : null;
         tasks.forEach(t => {
            if (!t.priorityOwn && (t.priority || null) !== (item.priority || null)) t.priority = item.priority || null;
         });
      });
      // A project whose status changed gets synced, which updates the Status on its Notion page
      state.projects.forEach(p => {
         const st = p.notion?.pageId ? projectStatus(p) : null;
         if (st && st !== p.notion.pushedStatus && !p.notion.dirty) markNotionDirty(p.id);
      });
   }

   // Project status: worked out from its work items (and subprojects'), or from its tasks when it has no work items.
   // In progress wins over Pending, which wins over Completed. Can be set by hand instead (project.statusMode).
   const PROJECT_STATUSES = {
      in_progress: { label: 'In progress', color: '#0055b8' },
      pending: { label: 'Pending', color: '#d48806' },
      completed: { label: 'Completed', color: '#0b6b36' }
   };

   function autoProjectStatus(p) {
      const ids = new Set([p.id, ...childrenOf(p.id).map(c => c.id)]);
      let list = state.items.filter(i => !i.archived && ids.has(i.projectId));
      if (!list.length) list = state.tasks.filter(t => ids.has(t.projectId));
      if (!list.length) return null;
      const group = o => statusOf(o.status)?.group || (o.done ? 'closed' : null);
      if (list.some(o => group(o) === 'active' || (o.sessions && isRunning(o)))) return 'in_progress';
      if (list.some(o => group(o) !== 'closed')) return 'pending';
      return 'completed';
   }

   const projectStatus = p => (p && PROJECT_STATUSES[p.statusMode] ? p.statusMode : p ? autoProjectStatus(p) : null);

   function projectStatusChip(p) {
      const key = projectStatus(p);
      const st = PROJECT_STATUSES[key];
      const manual = !!PROJECT_STATUSES[p.statusMode];
      return `<button type="button" class="status-chip project-status${st ? '' : ' is-none'}" data-action="set-project-status" data-id="${p.id}" style="--st:${st ? st.color : '#949b9e'}" title="${st ? `${esc(st.label)} · ${manual ? 'set by hand' : 'from its work items'}. Click to change.` : 'No status yet · click to set one'}">${st ? esc(st.label) : 'Status'}${manual ? ' ✎' : ''}</button>`;
   }

   // A task's priority set by hand stays its own; clearing it makes the task follow its work item again
   function setTaskPriority(task, value) {
      task.priority = value || null;
      task.priorityOwn = !!value && !!task.itemId;
   }

   function statusChip(obj, kind) {
      const s = statusOf(obj.status);
      return `<button type="button" class="status-chip${s ? '' : ' is-none'}" data-action="set-status" data-kind="${kind}" data-id="${obj.id}" style="--st:${s ? statusColor(s) : '#949b9e'}" title="${s ? `Status: ${esc(s.label)} · click to change` : 'Set a status'}">${s ? esc(s.label) : 'Status'}</button>`;
   }

   function statusFilterMatch(obj) {
      const f = ui.statusFilter || 'all';
      if (f === 'all') return true;
      const s = statusOf(obj.status);
      if (f === 'open') return !s || s.group !== 'closed';
      if (f === 'waiting') return s?.group === 'waiting';
      if (f === 'active') return s?.group === 'active';
      if (f === 'closed') return s?.group === 'closed';
      if (f === 'none') return !s;
      return obj.status === f;
   }

   function statusFilter() {
      const f = ui.statusFilter || 'all';
      const opt = (v, l) => `<option value="${v}"${f === v ? ' selected' : ''}>${esc(l)}</option>`;
      return `<div class="status-filter"><select class="select input-sm" data-status-filter aria-label="Filter by status">
         <optgroup label="Show">${opt('all', 'All statuses')}${opt('open', 'Open (not closed)')}${opt('active', 'Active')}${opt('waiting', 'Waiting on someone')}${opt('closed', 'Closed')}${opt('none', 'No status')}</optgroup>
         <optgroup label="One status">${allStatuses().map(s => opt(s.key, s.label)).join('')}</optgroup>
      </select></div>`;
   }

   /* Emails */

   const fmtDateTime = iso => new Date(iso).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
   const fmtSize = n => (n < 1024 ? `${n} B` : n < 1048576 ? `${Math.round(n / 1024)} KB` : `${(n / 1048576).toFixed(1)} MB`);
   const personName = p => (p ? p.name || p.email : 'Unknown sender');
   const hasFiles = e => [...(e.dataTransfer?.types || [])].includes('Files');

   async function uploadEmails(files) {
      const out = [];
      for (const f of files) {
         if (!/\.(eml|msg)$/i.test(f.name) && f.type !== 'message/rfc822') {
            toast(`“${f.name}” is not an email file. In Outlook use ••• → Save as, then drop the .eml file.`, { error: true });
            continue;
         }
         try {
            const res = await fetch('/api/emails', { method: 'POST', headers: { 'X-Filename': encodeURIComponent(f.name), 'Content-Type': 'application/octet-stream' }, body: f });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Could not read the email');
            out.push(data);
         } catch (err) {
            toast(err.message, { error: true });
         }
      }
      return out;
   }

   function attachEmails(owner, summaries) {
      owner.emails = owner.emails || [];
      let added = 0;
      summaries.forEach(s => {
         if (owner.emails.some(e => e.id === s.id)) return;
         owner.emails.push(s);
         added++;
      });
      owner.updatedAt = Date.now();
      return added;
   }

   function emailRows(list) {
      if (!list?.length) return '<div class="log-empty">No emails attached yet.</div>';
      return `<div class="email-list">${list.map(e => `
         <div class="email-row">
            <button type="button" class="email-open" data-modal-action="open-email" data-email-id="${e.id}">
               <span class="email-icon">${icons.mail}</span>
               <span class="email-main"><strong>${esc(e.subject)}</strong><span>${esc(personName(e.from))}${e.date ? ` · ${esc(fmtDateTime(e.date))}` : ''}</span></span>
               ${e.earlier ? `<span class="email-badge" title="Messages in this thread">${e.earlier + 1} msgs</span>` : ''}
               ${e.attachments ? `<span class="email-badge" title="Attachments">${icons.paperclip}${e.attachments}</span>` : ''}
            </button>
            <button type="button" class="icon-btn icon-btn-sm is-danger" data-modal-action="remove-email" data-email-id="${e.id}" title="Remove from here" aria-label="Remove email">${icons.close}</button>
         </div>`).join('')}</div>`;
   }

   function emailBox(list) {
      return `
         <div class="email-box">
            <div class="email-box-list">${emailRows(list)}</div>
            <label class="email-drop" data-email-drop>${icons.mail}<span>Drop emails here (.eml files), or <u>choose files</u></span><input type="file" accept=".eml,message/rfc822" multiple hidden data-email-input></label>
         </div>`;
   }

   function wireEmailBox(form, owner) {
      const box = $('.email-box', form);
      if (!box) return () => {};
      const refresh = () => {
         $('.email-box-list', box).innerHTML = emailRows(owner.emails);
         tipify(box);
      };
      const add = async files => {
         const drop = $('[data-email-drop]', box);
         drop.classList.add('is-busy');
         const summaries = await uploadEmails(files);
         drop.classList.remove('is-busy');
         const added = attachEmails(owner, summaries);
         if (!added) return;
         scheduleSave();
         refresh();
         toast(`Attached ${added} email${added === 1 ? '' : 's'}.`);
      };
      $('[data-email-input]', box).addEventListener('change', e => {
         add([...e.target.files]);
         e.target.value = '';
      });
      const drop = $('[data-email-drop]', box);
      drop.addEventListener('dragover', e => {
         if (!hasFiles(e)) return;
         e.preventDefault();
         e.dataTransfer.dropEffect = 'copy';
         drop.classList.add('is-over');
      });
      drop.addEventListener('dragleave', () => drop.classList.remove('is-over'));
      drop.addEventListener('drop', e => {
         e.preventDefault();
         e.stopPropagation();
         drop.classList.remove('is-over');
         add([...e.dataTransfer.files]);
      });
      return refresh;
   }

   function removeEmail(owner, emailId) {
      const removed = (owner.emails || []).find(e => e.id === emailId);
      owner.emails = (owner.emails || []).filter(e => e.id !== emailId);
      scheduleSave();
      if (removed) {
         toast(`Removed “${removed.subject}”.`, {
            action: {
               label: 'Undo',
               run: () => {
                  attachEmails(owner, [removed]);
                  commit();
               }
            }
         });
      }
   }

   /* Attached files (stored by the server in data/files/<Project>/…, see server.js) */

   const FILE_HEADERS = { 'X-Tasks-Tracker': '1' };
   const VIEWABLE = /\.(pdf|png|jpe?g|gif|webp|svg|txt|csv|json|md|log|mp4|mp3)$/i;
   const fileUrl = rel => `/api/files/raw?rel=${encodeURIComponent(rel)}`;
   const fileOwner = (kind, id) => (kind === 'task' ? taskById(id) : kind === 'item' ? itemById(id) : projectById(id));

   async function filesApi(url, body) {
      const res = await fetch(url, { method: 'POST', headers: { ...FILE_HEADERS, 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Something went wrong with that file.');
      return data;
   }

   async function sendFile(file, params) {
      const res = await fetch(`/api/files/upload?${new URLSearchParams({ ...params, name: file.name })}`, { method: 'POST', headers: { ...FILE_HEADERS, 'Content-Type': 'application/octet-stream' }, body: file });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Could not save “${file.name}”.`);
      return data;
   }

   // Everything dropped, folders included: [{ file, path: 'Folder/sub/name.pdf' or 'name.pdf' }]
   async function droppedFiles(dt) {
      const entries = [...(dt.items || [])].map(i => i.webkitGetAsEntry?.()).filter(Boolean);
      if (!entries.length) return [...dt.files].map(file => ({ file, path: file.name }));
      const out = [];
      const walk = async (entry, prefix) => {
         if (entry.isFile) {
            const file = await new Promise((res, rej) => entry.file(res, rej));
            out.push({ file, path: prefix + file.name });
         } else if (entry.isDirectory) {
            const reader = entry.createReader();
            let batch;
            do {
               batch = await new Promise((res, rej) => reader.readEntries(res, rej));
               for (const child of batch) await walk(child, `${prefix}${entry.name}/`);
            } while (batch.length);
         }
      };
      for (const entry of entries) await walk(entry, '');
      return out;
   }

   // Copies the files to the server and records them on the owner. Folders stay folders.
   async function attachFiles(kind, owner, list) {
      if (!list.length) return 0;
      if (unsaved) await flush();
      owner.files = owner.files || [];
      const folders = new Map();
      const singles = [];
      list.forEach(x => {
         const parts = x.path.split('/');
         if (parts.length > 1) (folders.get(parts[0]) || folders.set(parts[0], []).get(parts[0])).push({ file: x.file, sub: parts.slice(1, -1).join('/') });
         else singles.push(x.file);
      });
      let added = 0;
      setStatus('Saving files…');
      for (const file of singles) {
         try {
            const r = await sendFile(file, { kind, id: owner.id });
            owner.files.push({ id: uid(), kind: 'file', name: r.name, rel: r.rel, size: r.size, at: Date.now() });
            added++;
         } catch (err) {
            toast(err.message, { error: true });
         }
      }
      for (const [name, files] of folders) {
         try {
            const dir = await filesApi('/api/files/folder', { kind, id: owner.id, name });
            let size = 0;
            for (const f of files) size += (await sendFile(f.file, { dir: dir.rel, sub: f.sub })).size;
            owner.files.push({ id: uid(), kind: 'folder', name: dir.name, rel: dir.rel, count: files.length, size, at: Date.now() });
            added++;
         } catch (err) {
            toast(err.message, { error: true });
         }
      }
      if (added) {
         owner.updatedAt = Date.now();
         scheduleSave();
      } else setStatus('');
      return added;
   }

   function fileRows(list) {
      if (!list?.length) return '<div class="log-empty">No files attached yet.</div>';
      return `<div class="files-list">${list.map(f => {
         const icon = f.kind === 'folder' || f.dir ? icons.folder : f.kind === 'link' ? icons.external : icons.paperclip;
         const meta = f.kind === 'link' ? `Linked · ${f.path}` : f.kind === 'folder' ? `Folder · ${f.count} file${f.count === 1 ? '' : 's'} · ${fmtSize(f.size || 0)}` : `${fmtSize(f.size || 0)} · added ${fmtShort(toISO(new Date(f.at)))}`;
         return `
            <div class="file-row">
               <button type="button" class="file-open" data-file-act="open" data-fid="${f.id}" title="${f.kind === 'link' ? esc(f.path) : f.kind === 'file' && VIEWABLE.test(f.name) ? 'Open in a new tab' : 'Open'}">
                  <span class="file-icon">${icon}</span>
                  <span class="file-main"><strong>${esc(f.name)}</strong><span>${esc(meta)}</span></span>
               </button>
               <button type="button" class="icon-btn icon-btn-sm" data-file-act="reveal" data-fid="${f.id}" title="Show in File Explorer" aria-label="Show in File Explorer">${icons.folder}</button>
               <button type="button" class="icon-btn icon-btn-sm is-danger" data-file-act="remove" data-fid="${f.id}" title="${f.kind === 'link' ? 'Remove the link (the folder stays where it is)' : 'Remove and delete the stored copy'}" aria-label="Remove">${icons.close}</button>
            </div>`;
      }).join('')}</div>`;
   }

   function filesBox(kind, owner) {
      return `
         <div class="files-box" data-files-owner data-kind="${kind}" data-id="${owner.id}">
            <div class="files-box-list">${fileRows(owner.files)}</div>
            <div class="files-drop" data-files-drop>
               <span class="files-drop-text">${icons.paperclip}<span>Drop files or folders here</span></span>
               <span class="files-drop-actions">
                  <label class="link-btn">Add files<input type="file" multiple hidden data-files-input></label>
                  <label class="link-btn">Add a folder<input type="file" webkitdirectory hidden data-files-input></label>
                  <button type="button" class="link-btn" data-file-act="link-toggle" title="Point to a folder or file somewhere else on this PC, without copying it">Link a path</button>
                  <button type="button" class="link-btn" data-file-act="open-owner" title="Open this ${kind === 'item' ? 'work item' : kind}’s folder in File Explorer">Open its folder</button>
               </span>
            </div>
            <div class="files-link" hidden>
               <input class="input input-sm" data-files-link placeholder="Paste a folder or file path, e.g. C:\\Users\\you\\Documents\\Client brief" autocomplete="off" spellcheck="false">
               <button type="button" class="btn btn-sm" data-file-act="link-add">Link</button>
            </div>
         </div>`;
   }

   const refreshFilesBox = box => {
      const owner = fileOwner(box.dataset.kind, box.dataset.id);
      if (owner) $('.files-box-list', box).innerHTML = fileRows(owner.files);
      tipify(box);
   };

   async function addToFilesBox(box, list) {
      const owner = fileOwner(box.dataset.kind, box.dataset.id);
      if (!owner || !list.length) return;
      box.classList.add('is-busy');
      const added = await attachFiles(box.dataset.kind, owner, list);
      box.classList.remove('is-busy');
      refreshFilesBox(box);
      if (added) toast(`Attached ${added} item${added === 1 ? '' : 's'}.`);
   }

   document.addEventListener('click', async e => {
      const btn = e.target.closest('[data-file-act]');
      if (!btn) return;
      e.preventDefault();
      e.stopPropagation();
      const box = btn.closest('[data-files-owner]');
      const kind = box.dataset.kind;
      const owner = fileOwner(kind, box.dataset.id);
      if (!owner) return;
      const act = btn.dataset.fileAct;
      const f = (owner.files || []).find(x => x.id === btn.dataset.fid);
      const where = f ? (f.kind === 'link' ? { path: f.path } : { rel: f.rel }) : null;
      try {
         if (act === 'open' && f) {
            if (f.kind === 'file' && VIEWABLE.test(f.name)) window.open(fileUrl(f.rel), '_blank', 'noopener');
            else await filesApi('/api/files/open', where);
         } else if (act === 'reveal' && f) {
            await filesApi('/api/files/reveal', where);
         } else if (act === 'open-owner') {
            if (unsaved) await flush();
            await filesApi('/api/files/owner', { kind, id: owner.id });
         } else if (act === 'link-toggle') {
            const row = $('.files-link', box);
            row.hidden = !row.hidden;
            if (!row.hidden) $('[data-files-link]', row).focus();
         } else if (act === 'link-add') {
            const input = $('[data-files-link]', box);
            const p = input.value.trim().replace(/^"(.*)"$/, '$1');
            if (!p) return input.focus();
            const st = await filesApi('/api/files/stat', { path: p });
            if (!st.exists) throw new Error('Nothing found at that path. Copy it from the File Explorer address bar.');
            owner.files = owner.files || [];
            owner.files.push({ id: uid(), kind: 'link', name: st.name || p, path: p, dir: st.dir, at: Date.now() });
            owner.updatedAt = Date.now();
            input.value = '';
            $('.files-link', box).hidden = true;
            scheduleSave();
            refreshFilesBox(box);
         } else if (act === 'remove' && f) {
            if (f.kind !== 'link' && !window.confirm(`Remove “${f.name}”? The stored copy in the app's files folder is deleted.`)) return;
            if (f.kind !== 'link') await filesApi('/api/files/delete', { rel: f.rel });
            owner.files = owner.files.filter(x => x !== f);
            owner.updatedAt = Date.now();
            scheduleSave();
            refreshFilesBox(box);
         }
      } catch (err) {
         toast(err.message, { error: true });
      }
   }, true);

   document.addEventListener('change', e => {
      const input = e.target.closest?.('[data-files-input]');
      if (!input) return;
      const list = [...input.files].map(file => ({ file, path: file.webkitRelativePath || file.name }));
      input.value = '';
      addToFilesBox(input.closest('[data-files-owner]'), list);
   });

   document.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || !e.target.matches?.('[data-files-link]')) return;
      e.preventDefault();
      e.stopPropagation();
      e.target.closest('[data-files-owner]').querySelector('[data-file-act="link-add"]').click();
   }, true);

   /* People involved: everyone on the attached emails (From/To/Cc, earlier thread messages too), plus people added by hand.
      A task also counts its work item's emails, and a work item its tasks' emails. One row per person: rows are merged by
      email address, and a name-only entry joins the entry with the same name. owner.people = people added by hand,
      owner.peopleHidden = keys of email people removed from the list. */

   const emailPeople = new Map(); // email id -> Promise of its people list
   const peopleOf = id => {
      if (!emailPeople.has(id)) {
         emailPeople.set(id, fetch(`/api/emails/${id}`).then(r => (r.ok ? r.json() : null)).then(m => m?.people || []).catch(() => {
            emailPeople.delete(id);
            return [];
         }));
      }
      return emailPeople.get(id);
   };
   const normName = s => String(s || '').toLowerCase().replace(/\s*\(.*?\)\s*/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
   const personKey = p => (p.email ? p.email.trim().toLowerCase() : `name:${normName(p.name)}`);
   const ROLE_LABEL = { from: 'From', to: 'To', cc: 'Cc' };

   function peopleEmails(kind, owner) {
      const sets = [owner.emails || []];
      if (kind === 'task' && taskItem(owner)) sets.push(taskItem(owner).emails || []);
      if (kind === 'item') state.tasks.filter(t => t.itemId === owner.id).forEach(t => sets.push(t.emails || []));
      return [...new Map(sets.flat().map(e => [e.id, e])).values()];
   }

   async function collectPeople(kind, owner) {
      const byKey = new Map();
      const merge = (raw, src) => {
         if (!raw || !(raw.email || raw.name)) return;
         // Quoted Outlook threads give names like “Jane Doe <jane@x.com<mailto:jane@x.com>>”: take the address out of the name
         const p = { ...raw };
         const found = !p.email && String(p.name || '').match(/[^\s<>[\]():;,"']+@[^\s<>[\]():;,"']+\.[a-z]{2,}/i);
         if (found) {
            p.email = found[0].replace(/^mailto:/i, '');
            p.name = p.name.split(/\s*[<[(]/)[0].replace(/^["'\s]+|["'\s]+$/g, '');
            if (p.name.includes('@')) p.name = '';
         }
         let key = personKey(p);
         // A name-only entry (from a quoted thread) joins the person with that name and an address
         if (!p.email) {
            const n = normName(p.name);
            const match = [...byKey.values()].find(x => x.email && normName(x.name) === n);
            if (match) key = personKey(match);
         }
         const cur = byKey.get(key);
         if (!cur) {
            byKey.set(key, { key, name: p.name || '', email: p.email || '', roles: [...(p.roles || [])], emails: new Set(src.email ? [src.email] : []), manual: src.manual || null });
            return;
         }
         if (src.manual) {
            cur.manual = src.manual;
            if (p.name) cur.name = p.name;
         } else if (!cur.name && p.name) cur.name = p.name;
         if (!cur.email && p.email) cur.email = p.email;
         (p.roles || []).forEach(r => !cur.roles.includes(r) && cur.roles.push(r));
         if (src.email) cur.emails.add(src.email);
      };
      const lists = await Promise.all(peopleEmails(kind, owner).map(e => peopleOf(e.id).then(list => [e.id, list])));
      lists.forEach(([id, list]) => list.forEach(p => merge(p, { email: id })));
      // Name-only entries that came before their addressed twin: fold them in now
      [...byKey.values()].filter(x => !x.email).forEach(x => {
         const twin = [...byKey.values()].find(y => y.email && normName(y.name) === normName(x.name));
         if (!twin) return;
         x.emails.forEach(id => twin.emails.add(id));
         x.roles.forEach(r => !twin.roles.includes(r) && twin.roles.push(r));
         byKey.delete(x.key);
      });
      (owner.people || []).forEach(p => merge(p, { manual: p.id }));
      const hidden = new Set(owner.peopleHidden || []);
      const all = [...byKey.values()];
      const shown = all.filter(p => p.manual || !hidden.has(p.key));
      shown.sort((a, b) => b.emails.size - a.emails.size || (a.name || a.email).localeCompare(b.name || b.email));
      return { shown, hidden: all.filter(p => !p.manual && hidden.has(p.key)) };
   }

   const initials = p => {
      const words = normName(p.name || p.email.split('@')[0]).split(' ').filter(Boolean);
      return ((words[0]?.[0] || '?') + (words.length > 1 ? words[words.length - 1][0] : '')).toUpperCase();
   };

   function personRows(shown, emailCount) {
      if (!shown.length) return `<div class="log-empty">${emailCount ? 'Nobody left on the list.' : 'No people yet. Attach emails (Attachments tab) and everyone on them shows up here, or add someone below.'}</div>`;
      return `<div class="files-list">${shown.map(p => {
         const meta = [
            p.email ? `<a href="mailto:${esc(p.email)}">${esc(p.email)}</a>` : '<span>No email address</span>',
            p.roles.length ? `<span>${p.roles.map(r => ROLE_LABEL[r] || r).join(' · ')}</span>` : '',
            p.emails.size ? `<span>${p.emails.size} email${p.emails.size === 1 ? '' : 's'}</span>` : '',
            p.manual ? '<span>Added by you</span>' : ''
         ].filter(Boolean).join('<i>·</i>');
         return `
            <div class="file-row person-row">
               <div class="file-open">
                  <span class="file-icon person-avatar">${esc(initials(p))}</span>
                  <span class="file-main"><strong>${esc(p.name || p.email)}</strong><span class="person-meta">${meta}</span></span>
               </div>
               ${p.email ? `<button type="button" class="icon-btn icon-btn-sm" data-people-act="copy" data-email="${esc(p.email)}" title="Copy email address" aria-label="Copy email address">${icons.copy}</button>` : ''}
               <button type="button" class="icon-btn icon-btn-sm is-danger" data-people-act="remove" data-key="${esc(p.key)}" data-manual="${p.manual || ''}" title="${p.manual ? 'Remove' : 'Hide from this list (the email stays attached)'}" aria-label="Remove">${icons.close}</button>
            </div>`;
      }).join('')}</div>`;
   }

   function peopleBox(kind, owner) {
      return `
         <div class="files-box people-box" data-people-owner data-kind="${kind}" data-id="${owner.id}">
            <div class="people-box-list"><div class="log-empty">Loading…</div></div>
            <div class="people-add">
               <input class="input input-sm" data-people-name placeholder="Name" autocomplete="off" aria-label="Name">
               <input class="input input-sm" data-people-email type="email" placeholder="Email (optional)" autocomplete="off" aria-label="Email">
               <button type="button" class="btn btn-sm" data-people-act="add">${icons.plus} Add</button>
            </div>
            <p class="muted small people-hidden" hidden></p>
            <div class="people-copy"><button type="button" class="btn btn-outline btn-sm" data-people-act="copy-all" title="Copy every email address, separated by semicolons, ready to paste into To or Cc">${icons.copy} Copy all emails</button></div>
         </div>`;
   }

   async function refreshPeopleBox(box) {
      const owner = fileOwner(box.dataset.kind, box.dataset.id);
      if (!owner) return;
      const { shown, hidden } = await collectPeople(box.dataset.kind, owner);
      $('.people-box-list', box).innerHTML = personRows(shown, peopleEmails(box.dataset.kind, owner).length);
      const note = $('.people-hidden', box);
      note.hidden = !hidden.length;
      note.innerHTML = hidden.length ? `${hidden.length} hidden: ${esc(hidden.map(p => p.name || p.email).join(', '))}. <button type="button" class="link-btn" data-people-act="unhide">Show them again</button>` : '';
      tipify(box);
   }

   document.addEventListener('click', async e => {
      const btn = e.target.closest('[data-people-act]');
      if (btn) {
         e.preventDefault();
         e.stopPropagation();
      }
      // Opening the People tab picks up emails attached meanwhile
      const tab = btn ? null : e.target.closest('[data-mtab="people"]');
      if (tab) return $$('[data-people-owner]', tab.closest('form')).forEach(refreshPeopleBox);
      if (!btn) return;
      const box = btn.closest('[data-people-owner]');
      const owner = fileOwner(box.dataset.kind, box.dataset.id);
      if (!owner) return;
      const act = btn.dataset.peopleAct;
      if (act === 'copy') {
         try {
            await navigator.clipboard.writeText(btn.dataset.email);
            toast(`Copied ${btn.dataset.email}.`);
         } catch {
            toast('Could not copy to the clipboard.', { error: true });
         }
         return;
      }
      if (act === 'copy-all') {
         const { shown } = await collectPeople(box.dataset.kind, owner);
         const emails = [...new Set(shown.map(p => p.email).filter(Boolean))];
         if (!emails.length) return toast('There are no email addresses to copy yet.', { error: true });
         try {
            await navigator.clipboard.writeText(emails.join('; '));
            toast(`Copied ${emails.length} email address${emails.length === 1 ? '' : 'es'}.`);
         } catch {
            toast('Could not copy to the clipboard.', { error: true });
         }
         return;
      }
      if (act === 'add') {
         const nameIn = $('[data-people-name]', box);
         const emailIn = $('[data-people-email]', box);
         const name = nameIn.value.trim();
         const email = emailIn.value.trim().replace(/^mailto:/i, '');
         if (!name && !email) return nameIn.focus();
         if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            toast('That email address doesn’t look right.', { error: true });
            return emailIn.focus();
         }
         const { shown, hidden } = await collectPeople(box.dataset.kind, owner);
         const key = personKey({ name, email });
         const n = normName(name);
         const same = p => p.key === key || (!email && n && normName(p.name) === n) || (email && !p.email && n && normName(p.name) === n);
         const back = hidden.find(same);
         if (back) {
            owner.peopleHidden = owner.peopleHidden.filter(k => k !== back.key);
            toast(`${back.name || back.email} is back on the list.`);
         } else if (shown.some(same)) {
            toast(`${name || email} is already on the list.`);
            return;
         } else {
            owner.people = owner.people || [];
            owner.people.push({ id: uid(), name, email });
         }
         nameIn.value = '';
         emailIn.value = '';
         nameIn.focus();
      }
      if (act === 'remove') {
         if (btn.dataset.manual) owner.people = (owner.people || []).filter(p => p.id !== btn.dataset.manual);
         // Someone who is on the emails too would come straight back, so hide them as well
         if (!btn.dataset.manual || peopleEmails(box.dataset.kind, owner).length) owner.peopleHidden = [...new Set([...(owner.peopleHidden || []), btn.dataset.key])];
      }
      if (act === 'unhide') owner.peopleHidden = [];
      owner.updatedAt = Date.now();
      scheduleSave();
      refreshPeopleBox(box);
   }, true);

   document.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || !e.target.matches?.('[data-people-name], [data-people-email]')) return;
      e.preventDefault();
      e.stopPropagation();
      e.target.closest('[data-people-owner]').querySelector('[data-people-act="add"]').click();
   }, true);

   async function openEmailModal(id, { onBack } = {}) {
      const foot = data => `${onBack ? `<button class="btn btn-outline btn-sm" type="button" data-modal-action="back">${icons.left} Back</button>` : ''}<span class="spacer"></span>${data ? `<a class="btn btn-outline btn-sm" href="/api/emails/${id}/eml" download>${icons.download} Download .eml</a>` : ''}<button class="btn btn-primary btn-sm" type="button" data-close>Close</button>`;
      const onClick = action => {
         if (action === 'back' && onBack) onBack();
      };
      openModal({ wide: true, title: `${icons.mail} Email`, body: '<p class="muted">Loading…</p>', foot: foot(null), onClick });
      let data;
      try {
         const res = await fetch(`/api/emails/${id}`);
         data = await res.json();
         if (!res.ok) throw new Error(data.error || 'Could not open the email');
      } catch (err) {
         openModal({ wide: true, title: `${icons.mail} Email`, body: `<p class="modal-error">${esc(err.message)}</p>`, foot: foot(null), onClick });
         return;
      }
      const person = p => (p ? `<a class="person" href="mailto:${esc(p.email || '')}" title="${esc(p.email || p.name)}">${esc(p.name || p.email)}</a>` : '');
      const atts = data.attachments.filter(a => !a.inline);
      const form = openModal({
         wide: true,
         title: `${icons.mail} ${esc(data.subject)}`,
         body: `
            <div class="email-headers">
               <span>From</span><div class="people">${person(data.from) || '<span class="muted">Unknown</span>'}</div>
               ${data.date ? `<span>Date</span><div>${esc(fmtDateTime(data.date))}</div>` : ''}
               ${data.to.length ? `<span>To</span><div class="people">${data.to.map(person).join('')}</div>` : ''}
               ${data.cc.length ? `<span>Cc</span><div class="people">${data.cc.map(person).join('')}</div>` : ''}
            </div>
            ${atts.length ? `<div class="section-label">Attachments · ${atts.length}</div><div class="email-atts">${atts.map(a => `<a class="email-att" href="/api/emails/${id}/att/${a.n}?download=1" download="${esc(a.name)}">${icons.paperclip}<span>${esc(a.name)}</span><small>${fmtSize(a.size)}</small></a>`).join('')}</div>` : ''}
            <div class="section-label">Message</div>
            ${data.html ? '<iframe class="email-frame" sandbox="allow-popups allow-popups-to-escape-sandbox" title="Email content"></iframe><p class="muted small">Pictures from the internet are blocked for privacy; attached pictures show.</p>' : `<pre class="email-text">${esc(data.text || '(empty)')}</pre>`}
            ${data.earlier.length ? `
            <details class="history email-thread">
               <summary>Earlier in this thread <span class="muted">· ${data.earlier.length} message${data.earlier.length === 1 ? '' : 's'}</span></summary>
               <div class="thread-list">${data.earlier.map(m => `
                  <div class="thread-msg">
                     <div class="thread-head"><strong>${esc(personName(m.from))}</strong><span>${esc(m.sent)}</span></div>
                     ${m.to.length || m.cc.length ? `<div class="thread-meta">${m.to.length ? `To: ${esc(m.to.map(personName).join(', '))}` : ''}${m.cc.length ? ` · Cc: ${esc(m.cc.map(personName).join(', '))}` : ''}</div>` : ''}
                     <pre class="email-text">${esc(m.body)}</pre>
                  </div>`).join('')}</div>
            </details>` : ''}
            <div class="section-label">People involved · ${data.people.length}</div>
            <div class="people">${data.people.map(p => `${person(p)}`).join('')}</div>`,
         foot: foot(data),
         onClick
      });
      const frame = $('.email-frame', form);
      if (frame) {
         frame.srcdoc = `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${location.origin} data:; style-src 'unsafe-inline'; font-src data:"><base target="_blank"><style>body{font-family:'Segoe UI',Arial,sans-serif;font-size:14px;line-height:1.5;color:#171a1f;margin:16px;overflow-wrap:anywhere}img{max-width:100%;height:auto}</style>${data.html}`;
      }
   }

   /* Reminders */

   const reminderOffsets = r => (['urgent', 'high', 'moderate'].includes(r.priority) ? [30, 15, 5] : [15, 5]);
   const fmtHM = ms => new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
   const dayOf = ms => toISO(new Date(ms));
   const remindersOn = iso => state.reminders.filter(r => dayOf(r.at) === iso).sort((a, b) => a.at - b.at);
   const reminderKey = (r, o) => `${r.id}:${r.rev || 0}:${o}`;
   const openItemFilter = i => !i.archived && !i.done;

   function reminderTargetLabel(r) {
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

   function countdown(ms) {
      const diff = ms - Date.now();
      const m = Math.round(Math.abs(diff) / 60000);
      if (m < 1) return 'now';
      const txt = m < 60 ? `${m} min` : m < 1440 ? `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ''}` : `${Math.round(m / 1440)} d`;
      return diff >= 0 ? `in ${txt}` : `${txt} ago`;
   }

   function dueChip(item) {
      if (!item.due) return '';
      const today = todayISO();
      const cls = item.done ? '' : item.due < today ? ' is-overdue' : item.due === today ? ' is-today' : '';
      const label = item.due === today ? 'Due today' : item.due === addDays(today, 1) ? 'Due tomorrow' : `Due ${fmtShort(item.due)}`;
      return `<span class="due-chip${cls}" title="${item.due < today && !item.done ? 'Overdue' : 'Due date'}">${icons.calendar}${esc(label)}</span>`;
   }

   function targetOptions(kind, id) {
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

   function timeOptions(d) {
      const current = d.getHours() * 60 + d.getMinutes();
      const minutes = Array.from({ length: 96 }, (_, i) => i * 15);
      if (!minutes.includes(current)) minutes.push(current), minutes.sort((x, y) => x - y);
      return minutes.map(m => {
         const value = `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
         const label = fmtHM(new Date(2000, 0, 1, Math.floor(m / 60), m % 60).getTime());
         return `<option value="${value}"${m === current ? ' selected' : ''}>${label}</option>`;
      }).join('');
   }

   function openReminderModal(reminder, preset = {}) {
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

   function reminderRow(r, { showDay = false, inModal = false } = {}) {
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

   // Tasks that are the same piece of work (same work item, project and title, e.g. yesterday's task and today's copy)
   // collapse into one row: the running one if any, else the most recent. `ids` are the tasks whose time it shows.
   function mergeSameTasks(tasks, timeIds = list => list.map(t => t.id)) {
      const groups = new Map();
      tasks.forEach(t => {
         const key = `${t.itemId || ''}|${t.projectId || ''}|${(t.title || '').trim().toLowerCase()}`;
         (groups.get(key) || groups.set(key, []).get(key)).push(t);
      });
      return [...groups.values()].map(list => {
         const rep = list.find(isRunning) || [...list].sort((a, b) => b.date.localeCompare(a.date) || (b.order || 0) - (a.order || 0))[0];
         return { t: rep, ids: timeIds(list) };
      });
   }

   function briefTaskRow(t, ids) {
      if (t && t.t) return briefTaskRow(t.t, t.ids);
      if (!Array.isArray(ids)) ids = [t.id];
      const running = isRunning(t);
      return `
         <div class="brief-row${running ? ' is-running' : ''}" style="--prio:${projectColor(t.projectId)}">
            <span class="project-dot" style="--dot:${projectColor(t.projectId)}"></span>
            <button type="button" class="brief-title" data-action="edit-task" data-id="${t.id}">${esc(taskLabel(t))}<small>${esc(projectName(t.projectId))}${t.date !== todayISO() ? ` · ${esc(fmtShort(t.date))}` : ''}</small></button>
            ${statusChip(t, 'task')}
            ${priorityOf(t.priority) ? priorityChip(t, 'task') : ''}
            <span class="brief-time tabular" data-ids="${ids.join(',')}"${ids.length === 1 && ids[0] === t.id ? ' data-format="task"' : ''}>${ids.length ? '' : '0s'}</span>
            <button class="timer-btn is-small${running ? ' is-running' : ''}" type="button" data-action="toggle-timer" data-id="${t.id}" aria-label="${running ? 'Stop' : 'Start'} timer">${running ? icons.stop : icons.play}</button>
         </div>`;
   }

   function briefItemRow(i) {
      return `
         <div class="brief-row" style="--prio:${projectColor(i.projectId)}">
            <span class="brief-diamond">${icons.item}</span>
            <button type="button" class="brief-title" data-action="open-item" data-id="${i.id}">${esc(i.title)}<small>${esc(projectName(i.projectId))}</small></button>
            ${dueChip(i)}
            ${statusChip(i, 'item')}
            ${priorityOf(i.priority) ? priorityChip(i, 'item') : ''}
         </div>`;
   }

   function viewBrief() {
      const today = todayISO();
      const tomorrow = addDays(today, 1);
      const now = Date.now();
      const hour = new Date().getHours();
      const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
      const remToday = remindersOn(today);
      const upcoming = remToday.filter(r => !r.done && r.at >= now - 5 * 60000);
      const earlier = remToday.filter(r => r.done || r.at < now - 5 * 60000);
      const hot = p => p === 'urgent' || p === 'high';
      const urgentItems = state.items.filter(i => openItemFilter(i) && hot(i.priority)).sort((a, b) => priorityRank(a) - priorityRank(b) || (a.due || '9').localeCompare(b.due || '9'));
      const dueItems = state.items.filter(i => openItemFilter(i) && i.due && i.due <= today && !hot(i.priority)).sort((a, b) => a.due.localeCompare(b.due));
      const waitingItems = state.items.filter(i => openItemFilter(i) && statusOf(i.status)?.group === 'waiting');
      // A task whose work item is already listed in the brief is not listed again on its own
      const listedItems = new Set([...urgentItems, ...dueItems, ...waitingItems].map(i => i.id));
      const urgentTasks = mergeSameTasks(state.tasks.filter(t => !isClosedStatus(t.status) && hot(t.priority) && t.date <= today && !listedItems.has(t.itemId)))
         .sort((a, b) => priorityRank(a.t) - priorityRank(b.t) || byDateDesc(a.t, b.t));
      // Today's tasks: anything with time today (or dated today), with today's time only
      const todayAll = tasksOnDay(today, now);
      const todayIds = new Set(todayAll.filter(t => msOnDay(t, today, now) > 0).map(t => t.id));
      const todayTasks = mergeSameTasks(todayAll, list => list.filter(t => todayIds.has(t.id)).map(t => t.id)).sort((a, b) => taskSorter()(a.t, b.t));
      const waitingTasks = mergeSameTasks(state.tasks.filter(t => statusOf(t.status)?.group === 'waiting' && t.date >= addDays(today, -30) && !listedItems.has(t.itemId)));
      const tomorrowRem = remindersOn(tomorrow).filter(r => !r.done);
      const tomorrowDue = state.items.filter(i => openItemFilter(i) && i.due === tomorrow);
      const tomorrowTasks = state.tasks.filter(t => t.date === tomorrow);
      const overdueCount = state.items.filter(i => openItemFilter(i) && i.due && i.due < today).length;
      const notifyOn = state.settings.windowsNotifications !== false;
      const section = (title, count, body, empty) => `
         <section class="card brief-card">
            <div class="brief-card-head"><h2 class="card-title">${title}</h2>${count ? `<span class="brief-count">${count}</span>` : ''}</div>
            ${body || `<p class="muted small">${empty}</p>`}
         </section>`;
      return `
         <div class="page-head">
            <div>
               <div class="eyebrow">Daily brief</div>
               <h1 class="page-title">${greet}</h1>
               <p class="page-sub">${esc(fmtDate(today, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</p>
            </div>
            <div class="toolbar">
               <button class="btn btn-outline btn-sm" type="button" data-action="toggle-win-notify" title="Windows notifications for reminders">${icons.bell} Notifications ${notifyOn ? 'on' : 'off'}</button>
               ${notifyOn ? `<button class="btn btn-outline btn-sm" type="button" data-action="test-notify">Test</button>` : ''}
               <button class="btn btn-primary btn-sm" type="button" data-action="new-reminder">${icons.plus} Reminder</button>
            </div>
         </div>
         <div class="tiles">
            <div class="tile"><strong class="tabular">${upcoming.length}</strong><span>Reminders left today</span></div>
            <div class="tile"><strong class="tabular">${urgentTasks.length + urgentItems.length}</strong><span>Urgent &amp; high priority</span></div>
            <div class="tile${overdueCount ? ' is-alert' : ''}"><strong class="tabular">${dueItems.length + urgentItems.filter(i => i.due && i.due <= today).length}</strong><span>Due today${overdueCount ? ` · ${overdueCount} overdue` : ''}</span></div>
            <div class="tile"><strong class="tabular" data-ids="${[...todayIds].join(',')}">${todayIds.size ? '' : '0s'}</strong><span>Tracked today</span></div>
         </div>
         <div class="brief-grid">
            <div class="brief-main">
               ${section(`${icons.bell} Reminders today`, upcoming.length, upcoming.length || earlier.length ? `${upcoming.map(r => reminderRow(r)).join('')}${earlier.length ? `<details class="brief-earlier"><summary>Earlier today · ${earlier.length}</summary>${earlier.map(r => reminderRow(r)).join('')}</details>` : ''}` : '', 'No reminders today. Add one with + Reminder.')}
               ${section(`${icons.flag} Urgent &amp; high priority`, urgentTasks.length + urgentItems.length, [...urgentItems.map(briefItemRow), ...urgentTasks.map(briefTaskRow)].join(''), 'Nothing urgent. Set a priority on tasks or work items to see them here.')}
               ${section(`${icons.calendar} Due today &amp; overdue`, dueItems.length, dueItems.map(briefItemRow).join(''), 'No other work items due. Give work items a due date to see them here.')}
               ${section(`${icons.clock} Today's tasks`, todayTasks.length, todayTasks.map(briefTaskRow).join(''), "No tasks dated today yet. They'll appear as you add them on the board.")}
            </div>
            <aside class="brief-side">
               <section class="card brief-card brief-tomorrow">
                  <div class="brief-card-head"><h2 class="card-title">Tomorrow</h2><span class="muted small">${esc(fmtShort(tomorrow))}</span></div>
                  ${tomorrowRem.length || tomorrowDue.length || tomorrowTasks.length ? `
                     ${tomorrowRem.map(r => reminderRow(r)).join('')}
                     ${tomorrowDue.map(briefItemRow).join('')}
                     ${tomorrowTasks.length ? `<p class="brief-note">${tomorrowTasks.length} task${tomorrowTasks.length === 1 ? '' : 's'} planned: ${esc(tomorrowTasks.slice(0, 4).map(taskLabel).join(', '))}${tomorrowTasks.length > 4 ? '…' : ''}</p>` : ''}` : '<p class="muted small">Nothing planned for tomorrow yet.</p>'}
               </section>
               ${section(`Waiting on others`, waitingItems.length + waitingTasks.length, [...waitingItems.map(briefItemRow), ...waitingTasks.map(briefTaskRow)].join(''), 'Nothing is waiting on someone else.')}
            </aside>
         </div>`;
   }

   function openDayModal(iso) {
      const rems = remindersOn(iso);
      const due = state.items.filter(i => !i.archived && i.due === iso);
      const now = Date.now();
      const tasks = tasksOnDay(iso, now).sort(byOrder);
      const dayMs = t => msOnDay(t, iso, now);
      openModal({
         wide: true,
         title: `${icons.calendar} ${esc(fmtDate(iso, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}`,
         body: `
            <div class="section-label">Reminders</div>
            ${rems.length ? `<div class="brief-list">${rems.map(r => reminderRow(r, { inModal: true })).join('')}</div>` : '<p class="muted small">No reminders.</p>'}
            <div class="section-label">Work items due</div>
            ${due.length ? `<div class="brief-list">${due.map(i => `<div class="brief-row"><span class="brief-diamond">${icons.item}</span><button type="button" class="brief-title" data-modal-action="open-item" data-id="${i.id}">${esc(i.title)}<small>${esc(projectName(i.projectId))}</small></button>${statusChip(i, 'item').replace('data-action="set-status"', 'disabled')}</div>`).join('')}</div>` : '<p class="muted small">Nothing due.</p>'}
            <div class="section-label">Tracked this day · ${fmtDur(tasks.reduce((s, t) => s + dayMs(t), 0))}</div>
            ${tasks.length ? `<div class="brief-list">${tasks.map(t => {
               const other = taskMs(t, now) - dayMs(t);
               const note = t.date !== iso ? `task dated ${fmtShort(t.date)}` : other > 0 ? `${fmtDur(other)} on other days` : '';
               return `<div class="brief-row"><span class="project-dot" style="--dot:${projectColor(t.projectId)}"></span><button type="button" class="brief-title" data-modal-action="open-task" data-id="${t.id}">${esc(taskLabel(t))}<small>${esc(projectName(t.projectId))}${note ? ` · ${esc(note)}` : ''}</small></button><span class="brief-time tabular">${esc(fmtDur(dayMs(t)))}</span></div>`;
            }).join('')}</div>` : '<p class="muted small">No tasks.</p>'}`,
         foot: `<button class="btn btn-outline btn-sm" type="button" data-close>Close</button><button class="btn btn-primary btn-sm" type="button" data-modal-action="add-reminder">${icons.bell} Add reminder</button>`,
         onClick: (action, el) => {
            if (action === 'add-reminder') return openReminderModal(null, { at: new Date(`${iso}T09:00`).getTime() });
            if (action === 'edit-reminder') return openReminderModal(state.reminders.find(r => r.id === el.dataset.id));
            if (action === 'open-item') return openItemModal(itemById(el.dataset.id));
            if (action === 'open-task') return openTaskModal(taskById(el.dataset.id));
            if (action === 'toggle-reminder') {
               const r = state.reminders.find(x => x.id === el.dataset.id);
               if (r) r.done = !r.done;
               commit();
               openDayModal(iso);
            }
         }
      });
      tick();
   }

   function viewCalendar() {
      const today = todayISO();
      const month = ui.calMonth || today.slice(0, 7);
      const first = parseISO(`${month}-01`);
      const last = new Date(first.getFullYear(), first.getMonth() + 1, 0);
      const start = weekStartOf(toISO(first));
      const end = addDays(weekStartOf(toISO(last)), 6);
      const days = [];
      for (let d = start; d <= end; d = addDays(d, 1)) days.push(d);
      const cell = iso => {
         const rems = remindersOn(iso);
         const due = state.items.filter(i => !i.archived && i.due === iso);
         const now = Date.now();
         const tasks = tasksOnDay(iso, now);
         const entries = [
            ...rems.map(r => `<span class="cal-entry is-reminder${r.done ? ' is-done' : ''}" style="--prio:${priorityOf(r.priority)?.color || 'var(--color-primary)'}"><b>${esc(fmtHM(r.at))}</b> ${esc(r.title)}</span>`),
            ...due.map(i => `<span class="cal-entry is-due${i.done ? ' is-done' : iso < today ? ' is-overdue' : ''}">${icons.item}${esc(i.title)}</span>`)
         ];
         const shown = entries.slice(0, 3);
         const more = entries.length - shown.length;
         const total = tasks.reduce((s, t) => s + msOnDay(t, iso, now), 0);
         // Tracked time as a bar split by project colour, full width = an 8h day
         const byProject = new Map();
         tasks.forEach(t => {
            const own = projectById(t.projectId);
            const key = own ? rootOf(own).id : 'none';
            byProject.set(key, (byProject.get(key) || 0) + msOnDay(t, iso, now));
         });
         const bar = total ? [...byProject.entries()].filter(([, ms]) => ms > 0).sort((a, b) => b[1] - a[1]).map(([id, ms]) => {
            const p = projectById(id);
            return `<i style="flex:${ms};--seg:${p ? p.color : projectColor(null)}" title="${esc(p ? p.name : 'No project')}: ${esc(fmtMin(ms))}"></i>`;
         }).join('') : '';
         const fill = Math.min(1, total / (8 * 3600000));
         const other = iso.slice(0, 7) !== month;
         return `
            <button type="button" class="cal-cell${other ? ' is-other' : ''}${iso === today ? ' is-today' : ''}${iso < today ? ' is-past' : ''}${isoWeekday(iso) > 5 ? ' is-weekend' : ''}" data-action="open-day" data-day="${iso}">
               <span class="cal-top">
                  <span class="cal-date">${parseISO(iso).getDate()}</span>
                  ${iso === today ? '<span class="cal-today-label">Today</span>' : ''}
               </span>
               <span class="cal-entries">${shown.join('')}${more > 0 ? `<span class="cal-more">+${more} more</span>` : ''}</span>
               ${tasks.length ? `
                  <span class="cal-tasks">
                     <span class="cal-tasks-text"><span>${tasks.length} task${tasks.length === 1 ? '' : 's'}</span><strong class="tabular">${esc(fmtMin(total))}</strong></span>
                     <span class="cal-bar"><span class="cal-bar-fill" style="width:${(fill * 100).toFixed(1)}%">${bar}</span></span>
                  </span>` : ''}
            </button>`;
      };
      const inMonth = iso => iso.slice(0, 7) === month;
      const monthMs = days.filter(inMonth).reduce((s, iso) => s + state.tasks.reduce((x, t) => x + msOnDay(t, iso), 0), 0);
      const monthReminders = state.reminders.filter(r => inMonth(dayOf(r.at)));
      const monthDue = state.items.filter(i => !i.archived && i.due && inMonth(i.due));
      const summary = [
         `${fmtMin(monthMs)} tracked`,
         `${monthReminders.length} reminder${monthReminders.length === 1 ? '' : 's'}`,
         `${monthDue.length} due date${monthDue.length === 1 ? '' : 's'}`
      ];
      return `
         <div class="page-head">
            <div>
               <div class="eyebrow">Calendar</div>
               <h1 class="page-title">${esc(first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }))}</h1>
               <p class="page-sub">${summary.map(esc).join(' · ')}. Click a day for details.</p>
            </div>
            <div class="toolbar">
               <div class="stepper">
                  <button class="icon-btn" type="button" data-action="cal-shift" data-dir="-1" aria-label="Previous month">${icons.left}</button>
                  <span class="stepper-label">${esc(first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }))}</span>
                  <button class="icon-btn" type="button" data-action="cal-shift" data-dir="1" aria-label="Next month">${icons.right}</button>
               </div>
               <button class="btn btn-outline btn-sm${month === today.slice(0, 7) ? ' is-placeholder' : ''}" type="button" data-action="cal-today">This month</button>
               <button class="btn btn-primary btn-sm" type="button" data-action="new-reminder">${icons.plus} Reminder</button>
            </div>
         </div>
         <div class="cal">
            ${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, i) => `<div class="cal-head${i > 4 ? ' is-weekend' : ''}">${d}</div>`).join('')}
            ${days.map(cell).join('')}
         </div>`;
   }

   const FIRED_KEY = 'tasks-tracker-reminders-fired';

   function checkReminderToasts() {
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

   /* Rendering */

   function render() {
      if (syncTimerStatuses()) scheduleSave();
      renderHeader();
      renderSidebar();
      renderMain();
      tick();
      tipify(document.body);
      enhance($('#main'));
      mountEditors($('#main'));
   }

   const lastStart = t => Math.max(0, ...t.sessions.filter(x => !x.end).map(x => x.start));

   function renderHeader() {
      const running = runningTasks().sort((a, b) => lastStart(b) - lastStart(a));
      const el = $('#header-running');
      if (running.length < 2) ui.runningMenu = false;
      if (!running.length) {
         el.innerHTML = `<span class="header-idle">No timer running</span>`;
         return;
      }
      const [top, ...rest] = running;
      el.innerHTML = `
         <div class="running-pill">
            <span class="running-dot"></span>
            <button class="running-text" type="button" data-action="edit-task" data-id="${top.id}">${esc(taskLabel(top))} <span>· ${esc(projectName(top.projectId))}</span></button>
            <span class="running-time tabular" data-clock="${top.id}"></span>
            ${rest.length ? `<button class="running-count${ui.runningMenu ? ' is-open' : ''}" type="button" data-action="toggle-running-menu" aria-expanded="${!!ui.runningMenu}" title="Show all ${running.length} running timers">+${rest.length}</button>` : ''}
            <button class="timer-btn is-running is-small" type="button" data-action="toggle-timer" data-id="${top.id}" aria-label="Stop timer" title="Stop timer">${icons.stop}</button>
         </div>
         ${rest.length && ui.runningMenu ? `
         <div class="running-menu">
            <div class="running-menu-head">${running.length} timers running</div>
            ${running.map(t => `
               <div class="running-row">
                  <span class="project-dot" style="--dot:${projectColor(t.projectId)}"></span>
                  <button class="running-row-title" type="button" data-action="edit-task" data-id="${t.id}">${esc(taskLabel(t))}<span>${esc(projectName(t.projectId))}</span></button>
                  <span class="running-row-time tabular" data-clock="${t.id}"></span>
                  <button class="timer-btn is-running is-small" type="button" data-action="toggle-timer" data-id="${t.id}" aria-label="Stop timer" title="Stop timer">${icons.stop}</button>
               </div>`).join('')}
            <div class="running-menu-foot"><button class="btn btn-inverse btn-xs" type="button" data-action="stop-all">${icons.stop} Stop all</button></div>
         </div>` : ''}`;
   }

   function navLink({ view, label, icon, meta = '', active, attrs = '', cls = '', after = '' }) {
      return `<button type="button" class="nav-link${cls ? ` ${cls}` : ''}${active ? ' is-active' : ''}" data-action="nav" data-view="${view}" ${attrs}>${icon}<span class="nav-label">${esc(label)}</span>${after}<span class="nav-meta tabular" ${meta.attrs || ''}>${meta.text || ''}</span></button>`;
   }

   function renderSidebar() {
      const today = todayISO();
      const todayTasks = state.tasks.filter(t => t.date === today);
      const collapsed = ui.collapsed || {};
      const projects = orderedProjects().filter(p => {
         const parent = parentOf(p);
         return !parent || !collapsed[parent.id] || (ui.view === 'project' && ui.projectId === p.id);
      }).map(p => {
         const tasks = state.tasks.filter(t => inProject(t, p.id));
         const subCount = parentOf(p) ? 0 : childrenOf(p.id).length;
         const isClosed = !!collapsed[p.id];
         return navLink({
            view: 'project',
            label: p.name,
            after: subCount ? `<span class="nav-caret${isClosed ? ' is-closed' : ''}" role="button" tabindex="0" data-action="toggle-collapse" data-id="${p.id}" aria-expanded="${!isClosed}" title="${isClosed ? `Show ${subCount} subproject${subCount === 1 ? '' : 's'}` : 'Hide subprojects'}">${isClosed ? `<span class="nav-caret-count">${subCount}</span>` : ''}${icons.right}</span>` : '',
            cls: parentOf(p) ? 'is-sub' : '',
            icon: `<span class="project-dot" style="--dot:${p.color}"></span>`,
            meta: { text: fmtDur(sumMs(tasks)), attrs: `data-ids="${tasks.map(t => t.id).join(',')}"` },
            active: ui.view === 'project' && ui.projectId === p.id,
            attrs: `data-project-id="${p.id}" data-drop-project="${p.id}" data-drag-project="${p.id}" draggable="true" title="${esc(projectName(p.id))}"`
         });
      }).join('');
      const noneTasks = state.tasks.filter(t => !t.projectId);

      $('#sidebar').innerHTML = `
         <div class="sidebar-scroll">
         <div class="sidebar-section">
            <div class="sidebar-heading">Workspace</div>
            ${navLink({ view: 'brief', label: 'Daily brief', icon: `<span class="nav-icon">${icons.sun}</span>`, meta: { text: (() => { const n = remindersOn(todayISO()).filter(r => !r.done && r.at >= Date.now()).length; return n ? `${n} reminder${n === 1 ? '' : 's'}` : ''; })() }, active: ui.view === 'brief' })}
            ${navLink({ view: 'calendar', label: 'Calendar', icon: `<span class="nav-icon">${icons.calendar}</span>`, active: ui.view === 'calendar' })}
            ${navLink({ view: 'board', label: 'Board', icon: `<span class="nav-icon">${icons.board}</span>`, meta: { text: fmtDur(sumMs(todayTasks)), attrs: `data-ids="${todayTasks.map(t => t.id).join(',')}" title="Logged today"` }, active: ui.view === 'board' })}
            ${navLink({ view: 'planner', label: 'My work', icon: `<span class="nav-icon">${icons.flag}</span>`, meta: { text: (() => { const n = state.items.filter(i => !i.done && !i.archived).length; return n ? `${n} open` : ''; })() }, active: ui.view === 'planner' })}
            ${navLink({ view: 'report', label: 'Reports', icon: `<span class="nav-icon">${icons.report}</span>`, active: ui.view === 'report' })}
            ${navLink({ view: 'data', label: 'Data & export', icon: `<span class="nav-icon">${icons.data}</span>`, active: ui.view === 'data' })}
         </div>
         <div class="sidebar-section">
            <div class="sidebar-heading">Projects <button class="icon-btn icon-btn-sm" type="button" data-action="new-project" aria-label="New project" title="New project">${icons.plus}</button></div>
            ${projects}
            ${navLink({
               view: 'project',
               label: 'No project',
               icon: `<span class="project-dot is-none"></span>`,
               meta: { text: fmtDur(sumMs(noneTasks)), attrs: `data-ids="${noneTasks.map(t => t.id).join(',')}"` },
               active: ui.view === 'project' && ui.projectId === 'none',
               attrs: `data-project-id="none" data-drop-project="none"`
            })}
         </div>
         </div>
         <div class="sidebar-foot">
            <a class="nav-link" href="${BIPM_URL}" target="_blank" rel="noopener" title="Open My Timesheet on BIPM in a new tab"><span class="nav-icon">${icons.external}</span><span class="nav-label">BIPM timesheet</span><span class="nav-meta"></span></a>
            <a class="nav-link" href="${PLANNER_BOARD_URL}" target="_blank" rel="noopener" title="Open the team Planner board in a new tab"><span class="nav-icon">${icons.external}</span><span class="nav-label">Planner board</span><span class="nav-meta"></span></a>
         </div>`;
   }

   function renderMain() {
      const main = $('#main');
      const keep = $$('[data-preserve]', main).map(el => ({ key: el.dataset.preserve, value: el.value, focused: document.activeElement === el }));
      if (ui.view === 'project' && ui.projectId !== 'none' && !projectById(ui.projectId)) ui.view = 'board';
      $$('body > .datepicker-dropdown').forEach(el => el.remove());
      main.innerHTML = ui.view === 'report' ? viewReport() : ui.view === 'data' ? viewData() : ui.view === 'project' ? viewProject() : ui.view === 'brief' ? viewBrief() : ui.view === 'calendar' ? viewCalendar() : ui.view === 'planner' ? viewPlanner() : viewBoard();
      keep.forEach(k => {
         const el = $(`[data-preserve="${k.key}"]`, main);
         if (!el) return;
         if (el.tagName !== 'SELECT' || [...el.options].some(o => o.value === k.value)) el.value = k.value;
         if (k.focused) el.focus();
      });
      saveUi();
   }

   function taskCard(t, { showDate = false, showTab = false } = {}) {
      const running = isRunning(t);
      const project = projectById(t.projectId);
      const item = taskItem(t);
      const mails = (t.emails || []).length;
      const meta = [
         project ?`<button type="button" class="tag tag-btn" data-action="change-project" data-id="${t.id}" title="Change project" style="--tag-bg:${project.color};--tag-color:${textOn(project.color)}">${esc(projectName(project.id))}</button>` : `<button type="button" class="tag tag-outline tag-btn" data-action="change-project" data-id="${t.id}" title="Change project">No project</button>`,
         item ? (() => {
            const st = item.status && item.status !== t.status ? statusOf(item.status) : null; // same as the task's own status → shown once, by the task chip
            return `<button type="button" class="item-chip${st ? ' has-status' : ''}" data-action="open-item" data-id="${item.id}" title="${st ? `Work item status: ${esc(st.label)} · click to open` : 'Open work item'}">${icons.item}<span class="item-chip-name">${esc(t.title ? item.title : 'Work item')}</span>${st ? `<span class="item-chip-status" style="--st:${statusColor(st)}">${esc(st.label)}</span>` : ''}</button>`;
         })() : '',
         statusChip(t, 'task'),
         priorityChip(t, 'task'),
         mails ?`<button type="button" class="mail-chip" data-action="edit-task" data-id="${t.id}" data-focus="emails" title="${mails} attached email${mails === 1 ? '' : 's'}">${icons.mail}${mails}</button>` : '',
         (t.files || []).length ? `<button type="button" class="mail-chip" data-action="edit-task" data-id="${t.id}" data-focus="files" title="${t.files.length} attached file${t.files.length === 1 ? '' : 's'}">${icons.paperclip}${t.files.length}</button>` : '',
         showTab && tabById(t.tabId) ? `<span>${esc(tabById(t.tabId).name)}</span>` : '',
         showDate ? `<span>${esc(fmtShort(t.date))}</span>` : '',
         t.notes ? `<span class="task-notes" title="${esc(t.notes)}">${esc(t.notes)}</span>` : ''
      ].filter(Boolean).join('');

      return `
         <article class="task${running ? ' is-running' : ''}${isClosedStatus(t.status) ? ' is-closed' : ''}" draggable="true" data-task-id="${t.id}" style="--project-color:${projectColor(t.projectId)}">
            <span class="task-handle">${icons.grip}</span>
            <div class="task-main">
               <button class="task-title" type="button" data-action="edit-task" data-id="${t.id}" title="${esc(taskTitle(t))}">${esc(taskTitle(t))}</button>
               <div class="task-meta">${meta}</div>
            </div>
            <div class="task-time tabular" data-ids="${t.id}" data-format="task"></div>
            <button class="timer-btn${running ? ' is-running' : ''}" type="button" data-action="toggle-timer" data-id="${t.id}" aria-label="${running ? 'Stop' : 'Start'} timer" title="${running ? 'Stop' : 'Start'} timer">${running ? icons.stop : icons.play}</button>
            <div class="task-actions">
               <button class="icon-btn" type="button" data-action="edit-task" data-id="${t.id}" data-focus="time" aria-label="Adjust time" title="Adjust time">${icons.clock}</button>
               <button class="icon-btn" type="button" data-action="open-transfer" data-id="${t.id}" aria-label="Transfer time" title="Transfer time to another task">${icons.transfer}</button>
               <button class="icon-btn" type="button" data-action="reset-task" data-id="${t.id}" aria-label="Reset time" title="Reset time to 0">${icons.reset}</button>
               <button class="icon-btn" type="button" data-action="duplicate-task" data-id="${t.id}" aria-label="Duplicate" title="Duplicate">${icons.copy}</button>
               <button class="icon-btn is-danger" type="button" data-action="delete-task" data-id="${t.id}" aria-label="Delete" title="Delete">${icons.trash}</button>
            </div>
         </article>`;
   }

   function projectOptions(selected, { includeNone = true } = {}) {
      return (includeNone ? `<option value="">No project</option>` : '') + alphabeticalProjects().map(p => `<option value="${p.id}"${subAttrs(p)}${p.id === selected ? ' selected' : ''}>${esc(projectName(p.id))}</option>`).join('');
   }

   function itemOptions(projectId, selected) {
      const p = projectById(projectId);
      if (!p) return '<option value="">Pick a project first</option>';
      const opt = it => `<option value="${it.id}"${it.id === selected ? ' selected' : ''}>${esc(it.title)}${it.done ? ' ✓' : ''}</option>`;
      const sorted = list => [...list.filter(i => !i.done), ...list.filter(i => i.done)];
      let html = '<option value="">No work item</option>' + sorted(projectItems(p.id)).map(opt).join('');
      if (!parentOf(p)) {
         childrenOf(p.id).sort(byName).forEach(s => {
            const list = projectItems(s.id);
            if (list.length) html += `<optgroup label="${esc(s.name)}">${sorted(list).map(opt).join('')}</optgroup>`;
         });
      }
      const current = itemById(selected);
      if (current && current.archived) html += opt(current);
      return html;
   }

   function itemSelect(projectId, selected, extra = '') {
      return `<select class="select" name="itemId" aria-label="Work item" data-item-picker${projectId ? '' : ' disabled'} ${extra}>${itemOptions(projectId, selected)}</select>`;
   }

   function refillItemSelect(select, projectId) {
      const current = select.value;
      select.innerHTML = itemOptions(projectId, current);
      select.disabled = !projectId;
      if (jq && jq(select).data('select2')) jq(select).trigger('change.select2');
   }

   function tabOptions(selected) {
      return state.tabs.map(t => `<option value="${t.id}"${t.id === selected ? ' selected' : ''}>${esc(t.name)}</option>`).join('');
   }

   function taskSorter() {
      return ui.taskSort === 'priority' ? (a, b) => priorityRank(a) - priorityRank(b) || byOrder(a, b) : byOrder;
   }

   function sortToggle() {
      const byPrio = ui.taskSort === 'priority';
      return `<div class="segmented is-sm" role="group" aria-label="Order tasks">
         <button type="button" class="${byPrio ? '' : 'is-active'}" data-action="task-sort" data-sort="manual" title="Your own order (drag to reorder)">Manual</button>
         <button type="button" class="${byPrio ? 'is-active' : ''}" data-action="task-sort" data-sort="priority" title="Urgent first">${icons.flag} Priority</button>
      </div>`;
   }

   function weekTitle(weekStart) {
      const current = weekStartOf(todayISO());
      if (weekStart === current) return 'This week';
      if (weekStart === addDays(current, -7)) return 'Last week';
      if (weekStart === addDays(current, 7)) return 'Next week';
      return `Week of ${fmtDate(weekStart, { day: 'numeric', month: 'short' })}`;
   }

   function viewBoard() {
      const weekMode = ui.weekMode === 'week';
      const from = weekMode ? ui.weekStart : null;
      const to = weekMode ? addDays(ui.weekStart, 6) : null;
      const today = todayISO();

      if (!tabById(ui.tabId)) {
         const todayTab = weekMode && today >= from && today <= to ? weekdayTabForDate(today) : null;
         ui.tabId = (todayTab || state.tabs[0])?.id || null;
      }

      const head = `
         <div class="page-head">
            <div>
               <div class="eyebrow">Board</div>
               <h1 class="page-title">${weekMode ? weekTitle(ui.weekStart) : 'All time'}</h1>
               <p class="page-sub">${weekMode ? esc(rangeLabel(from, to)) : 'Every task in each tab, whatever its date'}</p>
            </div>
            <div class="toolbar">
               ${weekMode ? `
               <div class="stepper">
                  <button class="icon-btn" type="button" data-action="week-shift" data-dir="-1" aria-label="Previous week">${icons.left}</button>
                  <span class="stepper-label">${esc(rangeLabel(from, to))}</span>
                  <button class="icon-btn" type="button" data-action="week-shift" data-dir="1" aria-label="Next week">${icons.right}</button>
               </div>
               <button class="btn btn-outline btn-sm${ui.weekStart === weekStartOf(today) ? ' is-placeholder' : ''}" type="button" data-action="week-today"${ui.weekStart === weekStartOf(today) ? ' tabindex="-1" aria-hidden="true"' : ''}>This week</button>` : ''}
               <div class="segmented" role="group" aria-label="Board range">
                  <button type="button" class="${weekMode ? 'is-active' : ''}" data-action="week-mode" data-mode="week">Week</button>
                  <button type="button" class="${!weekMode ? 'is-active' : ''}" data-action="week-mode" data-mode="all">All time</button>
               </div>
            </div>
         </div>`;

      if (!state.tabs.length) {
         return head + `
            <div class="empty">
               <strong>No tabs yet</strong>
               <span>Tabs hold your tasks: one per weekday, or anything else (Backlog, Meetings…).</span>
               <div class="btn-group">
                  <button class="btn btn-primary" type="button" data-action="seed-week">${icons.plus} Add Monday to Friday</button>
                  <button class="btn btn-outline" type="button" data-action="new-tab">New tab</button>
               </div>
            </div>`;
      }

      const tabsHtml = state.tabs.map(tab => {
         const tasks = state.tasks.filter(t => t.tabId === tab.id && inRange(t, from, to));
         const date = weekMode ? dateForTab(tab, ui.weekStart) : null;
         const meta = [date ? fmtDate(date, { day: 'numeric', month: 'short' }) : '', `<span data-ids="${tasks.map(t => t.id).join(',')}"></span>`].filter(Boolean).join(' · ');
         return `
            <button type="button" class="tab${tab.id === ui.tabId ? ' is-active' : ''}${tasks.some(isRunning) ? ' has-running' : ''}" data-action="select-tab" data-tab-id="${tab.id}" data-drop-tab="${tab.id}" title="Double-click to edit">
               <span class="tab-name">${esc(tab.name)}${date === today ? '<span class="tab-today" title="Today"></span>' : ''}</span>
               <span class="tab-meta tabular">${meta}</span>
            </button>`;
      }).join('');

      const tab = tabById(ui.tabId);
      const allInTab = state.tasks.filter(t => t.tabId === tab.id && inRange(t, from, to));
      const tasks = allInTab.filter(statusFilterMatch).sort(taskSorter());
      const hiddenByFilter = allInTab.length - tasks.length;
      const tabDate = weekMode ? dateForTab(tab, ui.weekStart) : null;
      const showDate = !tabDate;
      const defaultDate = tabDate || (tab.weekday ? addDays(weekStartOf(today), tab.weekday - 1) : weekMode && !(today >= from && today <= to) ? from : today);

      return head + `
         <div class="tabs-bar" role="tablist">
            ${tabsHtml}
            <button type="button" class="tab tab-add" data-action="new-tab">${icons.plus} New tab</button>
         </div>
         <div class="panel-head">
            <h2 class="panel-title">${esc(tab.name)} ${tabDate ? `<small>${esc(fmtDate(tabDate, { day: 'numeric', month: 'long', year: 'numeric' }))}</small>` : ''}
               <button class="icon-btn icon-btn-sm" type="button" data-action="edit-tab" data-id="${tab.id}" aria-label="Edit tab" title="Edit tab">${icons.edit}</button>
            </h2>
            <div class="panel-tools">
               ${statusFilter()}
               ${sortToggle()}
               <span class="total-badge tabular"><span>Total</span><b data-ids="${tasks.map(t => t.id).join(',')}"></b></span>
            </div>
         </div>
         <form class="add-task has-project" data-form="add-task" data-tab-id="${tab.id}">
            <input class="input add-task-title" name="title" placeholder="What are you working on?" autocomplete="off" data-preserve="add-title">
            <select class="select" name="projectId" aria-label="Project" data-preserve="add-project" data-search>${projectOptions(ui.lastProjectId)}</select>
            ${itemSelect(projectById(ui.lastProjectId) ? ui.lastProjectId : '', '', 'data-preserve="add-item"')}
            <input class="input" type="text" data-date name="date" value="${defaultDate}" aria-label="Date" data-preserve="add-date-${tab.id}-${ui.weekStart}-${ui.weekMode}">
            <div class="btn-group">
               <button class="btn" type="submit" name="mode" value="add">${icons.plus} Add</button>
               <button class="btn btn-primary" type="submit" name="mode" value="start" title="Add and start the timer">${icons.play} Start</button>
            </div>
         </form>
         ${tasks.length ? `<div class="task-list" data-list>${tasks.map(t => taskCard(t, { showDate })).join('')}</div>` : `
            <div class="empty">
               <strong>${hiddenByFilter ? `${hiddenByFilter} task${hiddenByFilter === 1 ? '' : 's'} hidden by the status filter` : `Nothing in ${esc(tab.name)}${weekMode ? ' this week' : ''}`}</strong>
               <span>${hiddenByFilter ? 'Change the filter above to see them.' : 'Add a task above. Drag tasks onto another tab to move them, or onto a project in the sidebar to assign it.'}</span>
            </div>`}`;
   }

   const NOTION_COLORS = { gray: '#9b9a97', brown: '#a27763', orange: '#d9730d', yellow: '#cb912f', green: '#448361', blue: '#337ea9', purple: '#9065b0', pink: '#c14c8a', red: '#d44c47', default: '#9b9a97' };

   function notionStatusChip(status) {
      if (!status) return '';
      return `<span class="notion-status" style="--status:${NOTION_COLORS[status.color] || NOTION_COLORS.default}">${esc(status.name)}</span>`;
   }

   function notionBar(p) {
      if (!notionInfo.connected) {
         return `<div class="notion-bar is-off">${icons.notion}<span>Connect Notion in <button type="button" class="link-btn" data-action="nav" data-view="data">Data &amp; export</button> to sync this page both ways.</span></div>`;
      }
      if (!p.notion?.pageId) {
         return `<div class="notion-bar">${icons.notion}<span>This page is not linked to Notion.</span><span class="spacer"></span><button class="btn btn-outline btn-xs" type="button" data-action="notion-link" data-id="${p.id}">Link to a Notion page</button></div>`;
      }
      const busy = syncing.has(p.id);
      const err = p.notion.error;
      const state = busy ? 'Syncing…' : err ? err : p.notion.lastSync ? `Synced ${timeAgo(p.notion.lastSync)}` : 'Not synced yet';
      return `
         <div class="notion-bar${err && !busy ? ' is-error' : ''}${busy ? ' is-busy' : ''}">
            ${icons.notion}
            <a class="notion-page" href="${esc(p.notion.url || '#')}" target="_blank" rel="noopener" title="Open in Notion">${esc(p.notion.title || 'Notion page')}${icons.external}</a>
            ${notionStatusChip(p.notion.status)}
            <span class="notion-state">${esc(state)}</span>
            <span class="spacer"></span>
            <button class="btn btn-outline btn-xs" type="button" data-action="notion-sync" data-id="${p.id}"${busy ? ' disabled' : ''}>${icons.sync} Sync now</button>
            <button class="btn btn-outline btn-xs" type="button" data-action="notion-unlink" data-id="${p.id}" title="Stop syncing this project with Notion">${icons.unlink} Unlink</button>
         </div>`;
   }

   function itemRow(it, { showProject = false } = {}) {
      const tasks = state.tasks.filter(t => t.itemId === it.id);
      const last = tasks.map(t => t.date).sort().pop();
      const running = tasks.some(isRunning);
      const hasNotes = (it.notes || []).some(b => b.type !== 'anchor' && (b.text || b.type === 'divider'));
      const proj = projectById(it.projectId);
      return `
         <div class="item-row${it.done ? ' is-done' : ''}${running ? ' is-running' : ''}" data-item-id="${it.id}">
            <button type="button" class="item-check${it.done ? ' is-checked' : ''}" data-action="toggle-item-done" data-id="${it.id}" title="${it.done ? 'Mark as not done' : 'Mark as done'}" aria-pressed="${!!it.done}"></button>
            ${priorityChip(it, 'item')}
            <button type="button" class="item-title" data-action="open-item" data-id="${it.id}">${esc(it.title || 'Untitled')}${hasNotes ? '<span class="item-has-notes" title="Has notes"></span>' : ''}</button>
            ${statusChip(it, 'item')}
            ${dueChip(it)}
            ${(it.emails || []).length ? `<button type="button" class="mail-chip" data-action="open-item" data-id="${it.id}" title="${it.emails.length} attached email${it.emails.length === 1 ? '' : 's'}">${icons.mail}${it.emails.length}</button>` : ''}
            ${showProject && proj ? `<span class="tag" style="--tag-bg:${proj.color};--tag-color:${textOn(proj.color)}">${esc(proj.name)}</span>` : ''}
            <span class="item-meta">${tasks.length ? `${tasks.length} task${tasks.length === 1 ? '' : 's'}${last ? ` · last ${esc(fmtShort(last))}` : ''}` : 'Not worked on yet'}</span>
            <span class="item-time tabular" data-ids="${tasks.map(t => t.id).join(',')}"></span>
            <button class="timer-btn is-small${running ? ' is-running' : ''}" type="button" data-action="start-item" data-id="${it.id}" title="${running ? 'Stop the timer' : 'Start a timer on this work item'}" aria-label="${running ? 'Stop' : 'Start'} timer">${running ? icons.stop : icons.play}</button>
         </div>`;
   }

   // Project files, plus a read-only overview of what its work items and tasks have attached
   function filesPanel(project, subs) {
      const ids = new Set([project.id, ...subs.map(s => s.id)]);
      const fromItems = state.items.filter(i => ids.has(i.projectId) && (i.files || []).length);
      const fromTasks = state.tasks.filter(t => ids.has(t.projectId) && (t.files || []).length);
      const others = [
         ...subs.filter(s => (s.files || []).length).map(s => ({ label: s.name, sub: 'Subproject', files: s.files, action: `data-action="nav" data-view="project" data-project-id="${s.id}"` })),
         ...fromItems.map(i => ({ label: i.title, sub: 'Work item', files: i.files, action: `data-action="open-item" data-id="${i.id}"` })),
         ...fromTasks.map(t => ({ label: taskLabel(t), sub: `Task · ${fmtShort(t.date)}`, files: t.files, action: `data-action="edit-task" data-id="${t.id}" data-focus="files"` }))
      ];
      return `
         <section class="card files-card">
            <h2 class="card-title">Project files</h2>
            ${filesBox('project', project)}
         </section>
         ${others.length ? `
         <section class="card files-card">
            <h2 class="card-title">Attached to its work items and tasks</h2>
            <div class="files-elsewhere">${others.map(o => `
               <button type="button" class="files-elsewhere-row" ${o.action}>
                  <span class="file-main"><strong>${esc(o.label)}</strong><span>${esc(o.sub)}</span></span>
                  <span class="files-elsewhere-names">${o.files.map(f => esc(f.name)).join(' · ')}</span>
                  <span class="email-badge">${icons.paperclip}${o.files.length}</span>
               </button>`).join('')}</div>
         </section>` : ''}
         <p class="muted small editor-hint">Files are copied into the app's <code>data/files</code> folder, sorted by project, then “Work items” and “Tasks”. Linked paths stay where they are.</p>`;
   }

   function itemsPanel(project, subs) {
      const groups = [project, ...[...subs].sort(byName)].map(p => ({ p, items: projectItems(p.id).filter(statusFilterMatch) }));
      const total = groups.reduce((n, g) => n + g.items.length, 0);
      const group = ({ p, items }, showHead) => {
         const open = items.filter(i => !i.done).sort((a, b) => priorityRank(a) - priorityRank(b) || byItemOrder(a, b));
         const done = items.filter(i => i.done);
         if (!items.length && p !== project) return '';
         return `
            <section class="item-group">
               ${showHead ? `<div class="item-group-head"><span class="project-dot" style="--dot:${p.color}"></span>${esc(p === project ? `${p.name} (main)` : p.name)}<span class="muted">${items.length}</span></div>` : ''}
               ${open.length ? `<div class="item-list">${open.map(i => itemRow(i)).join('')}</div>` : `<div class="item-empty">${items.length ? 'Everything here is done.' : 'No work items yet.'}</div>`}
               ${done.length ? `<details class="item-done"><summary>Closed · ${done.length}</summary><div class="item-list">${done.map(i => itemRow(i)).join('')}</div></details>` : ''}
            </section>`;
      };
      return `
         <form class="item-add card" data-form="add-item">
            ${icons.item}
            <input class="input" name="title" placeholder="Add a work item, e.g. Seasons Greeting" autocomplete="off" data-preserve="add-item-title">
            ${subs.length ? `<select class="select" name="projectId" aria-label="Project" data-search data-preserve="add-item-project">${[project, ...[...subs].sort(byName)].map(p => `<option value="${p.id}"${subAttrs(p)}>${esc(projectName(p.id))}</option>`).join('')}</select>` : `<input type="hidden" name="projectId" value="${project.id}">`}
            <button class="btn btn-sm" type="submit">${icons.plus} Add</button>
         </form>
         <p class="muted small item-hint">Work items are the pieces of a project you come back to. Link tracked tasks to them, and they show in reports as “Work item - task”.${project.notion?.pageId ? ' They sync to Notion as a checklist under a “Work items” heading.' : ''}</p>
         <div class="list-tools">${statusFilter()}</div>
         ${total || !subs.length ? groups.map(g => group(g, subs.length > 0)).join('') : `<div class="empty"><strong>No work items yet</strong><span>Add one above.</span></div>`}`;
   }

   function activityPanel(allTasks, project, subs) {
      const today = todayISO();
      const range = ui.activityRange || 'all';
      const bounds = {
         week: [weekStartOf(today), addDays(weekStartOf(today), 6)],
         month: [today.slice(0, 8) + '01', toISO(new Date(parseISO(today).getFullYear(), parseISO(today).getMonth() + 1, 0))],
         year: [today.slice(0, 4) + '-01-01', today.slice(0, 4) + '-12-31'],
         all: [null, null]
      }[range];
      const tasks = allTasks.filter(t => inRange(t, bounds[0], bounds[1]));
      const now = Date.now();
      const total = sumMs(tasks, now);
      const dayMap = new Map();
      tasks.forEach(t => {
         if (!dayMap.has(t.date)) dayMap.set(t.date, []);
         dayMap.get(t.date).push(t);
      });
      const days = [...dayMap.entries()].sort((a, b) => b[0].localeCompare(a[0]));

      const byItem = new Map();
      tasks.forEach(t => {
         const it = taskItem(t);
         const key = it ? it.id : 'none';
         const cur = byItem.get(key) || { label: it ? it.title : 'No work item', id: it?.id, color: projectColor(t.projectId), ms: 0, count: 0 };
         cur.ms += taskMs(t, now);
         cur.count += 1;
         byItem.set(key, cur);
      });
      const itemBars = [...byItem.values()].sort((a, b) => b.ms - a.ms);
      const subBars = subs.length ? [project, ...subs].map(p => ({ label: p === project ? `${p.name} (main)` : p.name, color: p.color, ms: sumMs(tasks.filter(t => t.projectId === p.id), now) })).filter(b => b.ms > 0).sort((a, b) => b.ms - a.ms) : [];
      const bars = (list, clickable) => {
         const max = Math.max(1, ...list.map(b => b.ms));
         return `<div class="bars">${list.map(b => `
            <div class="bar-row">
               ${clickable && b.id ? `<button type="button" class="bar-row-name link-name" data-action="open-item" data-id="${b.id}"><span class="project-dot" style="--dot:${b.color}"></span>${esc(b.label)}</button>` : `<span class="bar-row-name"><span class="project-dot" style="--dot:${b.color}"></span>${esc(b.label)}</span>`}
               <span class="bar-track"><span class="bar-fill" style="display:block;width:${(b.ms / max) * 100}%;--dot:${b.color}"></span></span>
               <span class="bar-row-time tabular">${fmtDur(b.ms)}</span>
            </div>`).join('')}</div>`;
      };
      const ranges = [['all', 'All time'], ['year', 'This year'], ['month', 'This month'], ['week', 'This week']];
      return `
         <div class="activity-head">
            <div class="segmented">${ranges.map(([k, l]) => `<button type="button" class="${range === k ? 'is-active' : ''}" data-action="activity-range" data-range="${k}">${l}</button>`).join('')}</div>
         </div>
         <div class="tiles">
            <div class="tile"><strong class="tabular" data-ids="${tasks.map(t => t.id).join(',')}"></strong><span>Total time</span></div>
            <div class="tile"><strong class="tabular">${days.length}</strong><span>Days worked</span></div>
            <div class="tile"><strong class="tabular">${tasks.length}</strong><span>Tracked tasks</span></div>
            <div class="tile"><strong class="tabular">${days.length ? fmtDur(total / days.length) : '0s'}</strong><span>Average per day worked</span></div>
         </div>
         ${tasks.length ? `
         <div class="activity-grid${subBars.length ? '' : ' is-single'}">
            <section class="card"><h3 class="card-title">Time by work item</h3>${bars(itemBars, true)}</section>
            ${subBars.length ? `<section class="card"><h3 class="card-title">Time by subproject</h3>${bars(subBars, false)}</section>` : ''}
         </div>
         <section class="card activity-days">
            <h3 class="card-title">Day by day</h3>
            ${days.map(([date, list]) => `
               <div class="activity-day">
                  <div class="activity-day-head"><span>${esc(fmtDate(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</span><b class="tabular" data-ids="${list.map(t => t.id).join(',')}"></b></div>
                  ${list.sort(byOrder).map(t => {
                     const p = projectById(t.projectId);
                     const sub = p && parentOf(p) && !parentOf(project) ? p.name : '';
                     return `<button type="button" class="activity-row" data-action="edit-task" data-id="${t.id}"><span class="project-dot" style="--dot:${projectColor(t.projectId)}"></span><span class="activity-label">${sub ? `<em>${esc(sub)}</em> · ` : ''}${esc(taskLabel(t))}</span><span class="tabular" data-ids="${t.id}" data-format="task"></span></button>`;
                  }).join('')}
               </div>`).join('')}
         </section>` : `<div class="empty"><strong>Nothing tracked ${range === 'all' ? 'yet' : range === 'week' ? 'this week' : range === 'month' ? 'this month' : 'this year'}</strong><span>Time you track on this project shows up here, by work item and by day.</span></div>`}`;
   }

   function viewProject() {
      const isNone = ui.projectId === 'none';
      const project = isNone ? null : projectById(ui.projectId);
      const color = project?.color || '#949b9e';
      const tasks = state.tasks.filter(t => (isNone ? !t.projectId : inProject(t, project.id))).sort(byDateDesc);
      const parent = parentOf(project);
      const subs = project && !parent ? childrenOf(project.id) : [];
      const today = todayISO();
      const ws = weekStartOf(today);
      const ms = today.slice(0, 8) + '01';
      const ids = list => list.map(t => t.id).join(',');
      const statDefs = [
         ['Today', tasks.filter(t => t.date === today)],
         ['This week', tasks.filter(t => inRange(t, ws, addDays(ws, 6)))],
         ['This month', tasks.filter(t => t.date >= ms && t.date.slice(0, 7) === today.slice(0, 7))],
         ['All time', tasks]
      ];
      const itemCount = project ? projectItems(project.id, { withSubs: true }).filter(i => !i.done).length : 0;
      const tabs = isNone ? [['tasks', 'Tasks'], ['activity', 'Activity']] : [['page', 'Page'], ['items', 'Work items', itemCount], ['files', 'Files', (project.files || []).length], ['activity', 'Activity'], ['tasks', 'Tasks', tasks.length]];
      let tab = ui.projectTab || 'page';
      if (!tabs.some(([k]) => k === tab)) tab = tabs[0][0];

      const hero = `
         <section class="project-hero" style="--project-color:${color}">
            <span class="project-hero-swatch"></span>
            <div class="project-hero-text">
               <div class="eyebrow">${parent ? `<button type="button" class="eyebrow-link" data-action="nav" data-view="project" data-project-id="${parent.id}">${esc(parent.name)}</button> › Subproject` : 'Project'}${project ? ` ${projectStatusChip(project)}` : ''}</div>
               <h1 class="page-title">${esc(project ? project.name : 'No project')}</h1>
               <p class="page-sub" style="color:var(--color-text-light-muted)">${tasks.length} task${tasks.length === 1 ? '' : 's'}${subs.length ? ` · ${subs.length} subproject${subs.length === 1 ? '' : 's'}` : ''}${project?.notion?.pageId ? ' · linked to Notion' : ''}</p>
            </div>
            <ul class="stats">${statDefs.map(([label, list]) => `<li class="stat"><strong class="tabular" data-ids="${ids(list)}"></strong><span>${label}</span></li>`).join('')}</ul>
            <div class="btn-group">
               ${project ? `<button class="btn btn-white btn-sm" type="button" data-action="edit-project" data-id="${project.id}">${icons.edit} Edit</button>` : ''}
               ${project && !parent ? `<button class="btn btn-inverse btn-sm" type="button" data-action="new-subproject" data-id="${project.id}">${icons.plus} Subproject</button>` : ''}
               ${project ? `<button class="btn btn-inverse btn-sm" type="button" data-action="new-reminder" data-kind="project" data-id="${project.id}">${icons.bell} Reminder</button>` : ''}
               <button class="btn btn-inverse btn-sm" type="button" data-action="project-report" data-id="${ui.projectId}">${icons.report} Report</button>
            </div>
         </section>
         <div class="tabs-bar project-tabs" role="tablist">
            ${tabs.map(([k, label, count]) => `<button type="button" class="tab${k === tab ? ' is-active' : ''}" data-action="project-tab" data-tab="${k}" role="tab" aria-selected="${k === tab}"><span class="tab-name">${label}${count ? `<span class="tab-count">${count}</span>` : ''}</span></button>`).join('')}
         </div>`;

      if (tab === 'page') {
         return hero + `
            ${notionBar(project)}
            <section class="card page-card">
               <div class="editor" data-editor="project:${project.id}"></div>
            </section>
            <p class="muted small editor-hint">Type <code>/</code> for blocks, <code>-</code> for a list, <code>[]</code> for a checkbox, <code>#</code> for a heading. Paste a link over selected text to make it a link.</p>`;
      }
      if (tab === 'items') return hero + itemsPanel(project, subs);
      if (tab === 'files') return hero + filesPanel(project, subs);
      if (tab === 'activity') return hero + activityPanel(tasks, project, subs);

      // Each task sits under the day(s) its time was tracked on, so a task moved to another date still shows where the work happened
      const byDay = new Map();
      tasks.forEach(t => {
         const tracked = [...new Set([t.date, ...t.sessions.flatMap(s => {
            const out = [];
            for (let d = toISO(new Date(s.start)); d <= toISO(new Date(s.end || Date.now())); d = addDays(d, 1)) out.push(d);
            return out;
         })])].filter(d => msOnDay(t, d) > 0).sort().reverse();
         (tracked.length ? tracked : [t.date]).forEach(d => (byDay.get(d) || byDay.set(d, []).get(d)).push(t));
      });
      const days = [...byDay.keys()].sort().reverse().map(date => ({ date, tasks: byDay.get(date) }));
      const defaultTab = weekdayTabForDate(today) || tabById(ui.tabId) || state.tabs[0];
      return hero + `
         ${state.tabs.length ? `
         <form class="add-task has-project${subs.length ? ' has-sub' : ''}" data-form="add-task" data-project-id="${project?.id || ''}">
            <input class="input add-task-title" name="title" placeholder="Add a task to ${esc(project ? project.name : 'no project')}" autocomplete="off" data-preserve="add-title">
            ${subs.length ? `<select class="select" name="projectId" aria-label="Project" data-preserve="add-subproject" data-search>${[project, ...[...subs].sort(byName)].map(p => `<option value="${p.id}"${subAttrs(p)}>${esc(projectName(p.id))}</option>`).join('')}</select>` : ''}
            ${project ? itemSelect(project.id, '', 'data-preserve="add-item"') : ''}
            <select class="select" name="tabId" aria-label="Tab" data-preserve="add-tab">${tabOptions(defaultTab?.id)}</select>
            <input class="input" type="text" data-date name="date" value="${today}" aria-label="Date">
            <div class="btn-group">
               <button class="btn" type="submit" name="mode" value="add">${icons.plus} Add</button>
               <button class="btn btn-primary" type="submit" name="mode" value="start">${icons.play} Start</button>
            </div>
         </form>` : ''}
         ${days.length ? `<div class="list-tools">${statusFilter()}${sortToggle()}</div>` : ''}
         ${days.length ? days.map(d => `
            <section class="day-group">
               <div class="day-head"><h3>${esc(fmtDate(d.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</h3><span class="tabular" data-ids="${ids(d.tasks)}" data-on-day="${d.date}"></span></div>
               <div class="task-list" data-list>${d.tasks.filter(statusFilterMatch).sort(taskSorter()).map(t => taskCard(t, { showTab: true })).join('') || '<div class="item-empty">Hidden by the status filter.</div>'}</div>
            </section>`).join('') : `<div class="empty"><strong>No tasks yet</strong><span>Tasks you assign to this project from any tab show up here.</span></div>`}`;
   }

   function viewReport() {
      const r = ui.report;
      const range = reportRange(r);
      const rep = buildReport(r);
      const html = reportToHtml(rep, r);
      const md = reportToMarkdown(rep, r);
      const projectTotals = new Map();
      rep.days.forEach(d => d.groups.forEach(g => {
         const key = g.projectId || 'none';
         const cur = projectTotals.get(key) || { name: g.name, color: g.projectId ? g.color : '#949b9e', ms: 0 };
         cur.ms += g.total;
         projectTotals.set(key, cur);
      }));
      const bars = [...projectTotals.values()].sort((a, b) => b.ms - a.ms);
      const max = Math.max(1, ...bars.map(b => b.ms));
      const ranges = [['day', 'Day'], ['week', 'Week'], ['month', 'Month'], ['year', 'Year'], ['all', 'All'], ['custom', 'Custom']];
      const opt = (key, label) => `<label class="check"><input type="checkbox" data-report-opt="${key}"${r[key] ? ' checked' : ''}> ${label}</label>`;

      return `
         <div class="page-head">
            <div>
               <div class="eyebrow">Reports</div>
               <h1 class="page-title">${esc(range.label)}</h1>
               <p class="page-sub">Your tasks in the Notion format, ready to copy.</p>
            </div>
         </div>
         <div class="report-layout">
            <aside class="card report-controls">
               <div class="control-block">
                  <span class="section-label">Period</span>
                  <div class="segmented">${ranges.map(([k, l]) => `<button type="button" class="${r.range === k ? 'is-active' : ''}" data-action="report-range" data-range="${k}">${l}</button>`).join('')}</div>
                  ${['day', 'week', 'month', 'year'].includes(r.range) ? `
                  <div class="stepper">
                     <button class="icon-btn" type="button" data-action="report-shift" data-dir="-1" aria-label="Previous">${icons.left}</button>
                     <span class="stepper-label">${esc(range.label)}</span>
                     <button class="icon-btn" type="button" data-action="report-shift" data-dir="1" aria-label="Next">${icons.right}</button>
                  </div>
                  <div class="inline-row">
                     <input class="input input-sm" type="text" data-date value="${r.anchor}" data-report-input="anchor" aria-label="Pick a date" style="flex:1">
                     <button class="btn btn-outline btn-xs" type="button" data-action="report-today">Today</button>
                  </div>` : ''}
                  ${r.range === 'custom' ? `
                  <div class="report-range-custom">
                     <label class="field"><span class="field-label">From</span><input class="input input-sm" type="text" data-date value="${r.from}" data-report-input="from"></label>
                     <label class="field"><span class="field-label">To</span><input class="input input-sm" type="text" data-date value="${r.to}" data-report-input="to"></label>
                  </div>` : ''}
               </div>
               <label class="control-block">
                  <span class="section-label">Project</span>
                  <select class="select input-sm" data-report-input="projectId" data-search>
                     <option value="all">All projects</option>
                     ${alphabeticalProjects().map(p => `<option value="${p.id}"${subAttrs(p)}${r.projectId === p.id ? ' selected' : ''}>${esc(projectName(p.id))}${!parentOf(p) && childrenOf(p.id).length ? ' (with subprojects)' : ''}</option>`).join('')}
                     <option value="none"${r.projectId === 'none' ? ' selected' : ''}>No project only</option>
                  </select>
               </label>
               <div class="control-block">
                  <span class="section-label">Options</span>
                  ${opt('groupByDay', 'Split by day')}
                  ${opt('merge', 'Merge tasks with the same name')}
                  ${opt('hideEmpty', 'Hide tasks with no time')}
                  ${opt('totals', 'Show totals')}
               </div>
               <div class="inline-row">
                  <label class="field"><span class="field-label">Round to</span>
                     <select class="select input-sm" data-report-input="rounding">
                        ${[['s', 'Exact (seconds)'], [1, 'Minute'], [5, '5 min'], [15, '15 min'], [30, '30 min']].map(([v, l]) => `<option value="${v}"${String(r.rounding) === String(v) ? ' selected' : ''}>${l}</option>`).join('')}
                     </select>
                  </label>
                  <label class="field"><span class="field-label">No-project heading</span>
                     <input class="input input-sm" value="${esc(r.noProjectLabel)}" data-report-input="noProjectLabel" data-preserve="report-noproject">
                  </label>
               </div>
            </aside>
            <div>
               <section class="card">
                  <div class="report-summary">
                     <div>
                        <div class="eyebrow">Total</div>
                        <div class="report-total tabular">${fmtReport(rep.total, r)}</div>
                     </div>
                     <div class="btn-group">
                        <button class="btn btn-primary btn-sm" type="button" data-action="report-copy-rich" ${rep.days.length ? '' : 'disabled'}>${icons.copy} Copy for Notion</button>
                        <button class="btn btn-outline btn-sm" type="button" data-action="report-copy-md" ${rep.days.length ? '' : 'disabled'}>Copy Markdown</button>
                        <button class="btn btn-outline btn-sm" type="button" data-action="report-md" ${rep.days.length ? '' : 'disabled'}>${icons.download} .md</button>
                        <button class="btn btn-outline btn-sm" type="button" data-action="report-csv" ${rep.taskCount ? '' : 'disabled'}>${icons.download} .csv</button>
                     </div>
                  </div>
                  ${bars.length ? `<div class="bars">${bars.map(b => `
                     <div class="bar-row">
                        <span class="bar-row-name"><span class="project-dot" style="--dot:${b.color}"></span>${esc(b.name)}</span>
                        <span class="bar-track"><span class="bar-fill" style="display:block;width:${(b.ms / max) * 100}%;--dot:${b.color}"></span></span>
                        <span class="bar-row-time tabular">${fmtReport(b.ms, r)}</span>
                     </div>`).join('')}</div>` : ''}
               </section>
               <section class="card">
                  <div class="report-preview">${html || '<p class="report-preview-empty">No tracked tasks in this period.</p>'}</div>
               </section>
               <details class="card">
                  <summary>Markdown source</summary>
                  <pre class="code-block">${esc(md)}</pre>
               </details>
            </div>
         </div>`;
   }

   function notionCard() {
      if (!notionInfo.connected) {
         return `
            <section class="card data-card is-wide notion-card">
               <h2 class="card-title">${icons.notion} Notion sync</h2>
               <p class="muted">Link each project to its page in your Notion database. Notes, checklists, links and work items then sync both ways.</p>
               <ol class="steps">
                  <li>Open <a href="https://www.notion.so/profile/integrations" target="_blank" rel="noopener">Notion's connections page</a> → <strong>New connection</strong>, name it “Workdesk” and pick your workspace. On its <strong>Configuration</strong> tab, copy the <strong>API token</strong> (copy icon next to the dots).</li>
                  <li>Give it access to your <strong>Projects &amp; Tasks</strong> database: on the connection's <strong>Content access</strong> tab, add that database. (Or in Notion, open the database → <strong>•••</strong> → <strong>Connections</strong> → your connection.)</li>
                  <li>Paste the token below and press Connect. You don't need the database link: if the connection can see more than one database, you'll pick it from a list.</li>
               </ol>
               <form class="notion-connect" data-form="notion-connect">
                  <label class="field"><span class="field-label">API token</span><input class="input input-sm" name="token" type="password" autocomplete="off" placeholder="ntn_…"></label>
                  <label class="field"><span class="field-label">Database link <span class="muted">(optional)</span></span><input class="input input-sm" name="database" autocomplete="off" placeholder="Leave empty to pick from a list"></label>
                  <button class="btn btn-primary btn-sm" type="submit">${icons.notion} Connect</button>
               </form>
               <p class="muted small">The secret stays on this computer, in <code>data/notion.json</code>. It is never sent to the browser and is not part of backups or exports.</p>
            </section>`;
      }
      const linked = state.projects.filter(p => p.notion?.pageId);
      return `
         <section class="card data-card is-wide notion-card">
            <h2 class="card-title">${icons.notion} Notion sync <span class="notion-ok">Connected</span></h2>
            <p class="muted">Database: <a href="${esc(notionInfo.databaseUrl || '#')}" target="_blank" rel="noopener"><strong>${esc(notionInfo.databaseTitle || 'Notion database')}</strong></a>. Link a project from its <strong>Page</strong> tab.</p>
            ${linked.length ? `<div class="log">${linked.map(p => `
               <div class="log-row">
                  <span><button type="button" class="link-btn" data-action="nav" data-view="project" data-project-id="${p.id}">${esc(projectName(p.id))}</button> → ${esc(p.notion.title || 'Notion page')} ${notionStatusChip(p.notion.status)}</span>
                  <span class="muted small">${syncing.has(p.id) ? 'Syncing…' : p.notion.error ? `<span class="is-minus">${esc(p.notion.error)}</span>` : p.notion.lastSync ? `Synced ${timeAgo(p.notion.lastSync)}` : 'Not synced yet'}</span>
                  <button class="icon-btn icon-btn-sm" type="button" data-action="notion-sync" data-id="${p.id}" title="Sync now" aria-label="Sync now">${icons.sync}</button>
               </div>`).join('')}</div>` : '<p class="muted small">No project is linked yet.</p>'}
            <div class="btn-group">
               <button class="btn btn-sm" type="button" data-action="notion-sync-all"${linked.length ? '' : ' disabled'}>${icons.sync} Sync all linked projects</button>
               <button class="btn btn-outline btn-sm" type="button" data-action="notion-disconnect">Disconnect Notion</button>
            </div>
         </section>`;
   }

   const BIPM_URL = 'https://bipm.borninteractive.net/Timesheet/Detail';

   function bipmBookmarklet() {
      const src = `${location.origin}/bipm.js`;
      return `javascript:(function(){var s=document.createElement('script');s.src='${src}?v='+Date.now();s.onerror=function(){alert('Workdesk is not running. Start it from the desktop shortcut, then click this bookmark again.')};document.body.appendChild(s)})()`;
   }

   function bipmCard() {
      return `
         <section class="card data-card">
            <h2 class="card-title">BIPM timesheet</h2>
            <p class="muted">Sends a day's tracked tasks to <strong>My Timesheet</strong>: one row per task, same hours as estimated and actual (rounded to 15m), then closes each task.</p>
            <div class="bipm-drag">
               <a class="btn btn-primary btn-sm" href="${esc(bipmBookmarklet())}" data-action="bipm-bookmark" draggable="true" title="Drag me to your bookmarks bar">${icons.upload} Send to BIPM</a>
               <span class="small muted">Drag this to your bookmarks bar<br>(Ctrl+Shift+B shows it)</span>
            </div>
            <ol class="steps">
               <li>Open BIPM's timesheet and click the bookmark.</li>
               <li>Check each task's BIPM project (guessed once, then remembered) and press <strong>Send</strong>.</li>
            </ol>
            <p class="muted small">First time only: if Chrome asks whether BIPM may access your local network, choose <strong>Allow</strong>.</p>
            <div class="btn-group"><a class="btn btn-outline btn-sm" href="${BIPM_URL}" target="_blank" rel="noopener">${icons.external} Open BIPM timesheet</a></div>
         </section>`;
   }

   function plannerCard() {
      const n = state.items.filter(i => i.planner?.on && !i.archived).length;
      const src = `${location.origin}/planner.js`;
      const bookmark = `javascript:(function(){var s=document.createElement('script');s.src='${src}?v='+Date.now();s.onerror=function(){alert('Workdesk is not running. Start it from the desktop shortcut, then click this bookmark again.')};document.body.appendChild(s)})()`;
      return `
         <section class="card data-card">
            <h2 class="card-title">Microsoft Planner</h2>
            <p class="muted">Keeps a card on the team plan for each work item you choose: title, bucket and labels from its status, priority, due date, and your Planner note plus estimate as the card text. One way only: the tracker updates Planner.</p>
            <div class="bipm-drag">
               <a class="btn btn-primary btn-sm" href="${esc(bookmark)}" data-action="bipm-bookmark" draggable="true" title="Drag me to your bookmarks bar">${icons.upload} Update Planner</a>
               <span class="small muted">Drag this to your bookmarks bar<br>(Ctrl+Shift+B shows it)</span>
            </div>
            <ol class="steps">
               <li>On a work item, tick <strong>Keep a card for this on Planner</strong> (paste a card’s link to reuse an existing one).</li>
               <li>Open the plan’s Board, click the bookmark, check the list and press <strong>Apply</strong>.</li>
            </ol>
            <p class="muted small">${n ? `${n} work item${n === 1 ? '' : 's'} set to have a card.` : 'No work item is set to have a card yet.'}</p>
            <div class="btn-group"><a class="btn btn-outline btn-sm" href="${PLANNER_BOARD_URL}" target="_blank" rel="noopener">${icons.external} Open Planner board</a></div>
         </section>`;
   }

   let cloud = null;
   async function loadCloud() {
      try {
         const r = await fetch('/api/backup');
         cloud = r.ok ? await r.json() : { missing: true };
      } catch {
         cloud = { missing: true };
      }
      if (ui.view === 'data') render();
   }

   async function cloudPost(url, body) {
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data.error || 'Backup failed.');
      return data;
   }

   function cloudCard() {
      if (!cloud) {
         loadCloud();
         return '<section class="card data-card"><h2 class="card-title">Daily cloud backup</h2><p class="muted">Loading…</p></section>';
      }
      if (cloud.missing) return '<section class="card data-card"><h2 class="card-title">Daily cloud backup</h2><p class="muted">Restart the app (desktop shortcut) to turn this on.</p></section>';
      const suggest = cloud.suggestions?.[0] || '';
      return `
         <section class="card data-card">
            <h2 class="card-title">Daily cloud backup</h2>
            <p class="muted">At the start of each day, a copy of your data goes to a folder you choose, like your OneDrive, which uploads it. The last 60 days are kept there. Notion's key is never copied.</p>
            <form class="cloud-form" data-form="cloud-dir">
               <input class="input" name="dir" value="${esc(cloud.dir || '')}" placeholder="${esc(suggest || 'C:\\Users\\you\\OneDrive\\Workdesk backups')}" autocomplete="off" spellcheck="false" aria-label="Backup folder">
               <div class="btn-group">
                  <button class="btn btn-primary btn-sm" type="submit">${cloud.dir ? 'Change folder' : 'Turn on'}</button>
                  ${!cloud.dir && suggest ? `<button class="btn btn-outline btn-sm" type="button" data-action="cloud-suggest" data-dir="${esc(suggest)}">Use OneDrive</button>` : ''}
                  ${cloud.dir ? `<button class="btn btn-outline btn-sm" type="button" data-action="cloud-now">${icons.upload} Back up now</button><button class="btn btn-outline btn-sm" type="button" data-action="cloud-off">Turn off</button>` : ''}
               </div>
            </form>
            ${cloud.error ? `<p class="small cloud-error">Last try failed: ${esc(cloud.error)}</p>` : ''}
            <p class="muted small">${cloud.dir ? (cloud.last ? `Last backup ${esc(timeAgo(cloud.last))} · ${cloud.count} kept.` : 'No backup yet.') : 'Off.'} To restore one, use <strong>Import backup</strong> below.</p>
         </section>`;
   }

   // Statuses typed into a status dropdown ("Your statuses" and custom "Pending…" ones) can be removed here
   function statusesCard() {
      const custom = state.settings.customStatuses || [];
      if (!custom.length) return '';
      const uses = key => state.tasks.filter(t => t.status === key).length + state.items.filter(i => i.status === key).length;
      return `
         <section class="card data-card">
            <h2 class="card-title">Your statuses</h2>
            <p class="muted">Statuses you typed into a status dropdown. Removing one clears it from any task or work item using it.</p>
            <div class="custom-statuses">
               ${custom.map(st => {
                  const n = uses(st.key);
                  return `<div class="custom-status"><span class="status-chip" style="--st:${statusColor(st)}">${esc(st.label)}</span><span class="muted small">${n ? `used by ${n}` : 'not used'}</span><button class="btn btn-outline btn-xs" type="button" data-action="remove-status" data-key="${esc(st.key)}">${icons.trash} Remove</button></div>`;
               }).join('')}
            </div>
         </section>`;
   }

   async function removeCustomStatus(key) {
      const st = (state.settings.customStatuses || []).find(x => x.key === key);
      if (!st) return;
      const using = [...state.tasks, ...state.items].filter(o => o.status === key);
      if (using.length && !(await confirmModal('Remove status', `“${esc(st.label)}” is used by ${using.length} task${using.length === 1 ? '' : 's'} or work item${using.length === 1 ? '' : 's'}. They will be left without a status.`, 'Remove'))) return;
      state.settings.customStatuses = state.settings.customStatuses.filter(x => x.key !== key);
      using.forEach(o => {
         o.status = null;
         o.updatedAt = Date.now();
      });
      [...state.tasks, ...state.items].forEach(o => {
         if (o.autoStatus?.prev === key) o.autoStatus.prev = null;
      });
      toast(`Removed “${st.label}”.`);
      commit();
   }

   function viewData() {
      const s = state;
      const now = Date.now();
      return `
         <div class="page-head">
            <div>
               <div class="eyebrow">Data &amp; export</div>
               <h1 class="page-title">Your data</h1>
               <p class="page-sub">${s.tasks.length} tasks · ${s.projects.length} projects · ${s.tabs.length} tabs · ${fmtDur(sumMs(s.tasks, now))} tracked</p>
            </div>
         </div>
         <div class="data-grid">
            ${notionCard()}
            ${bipmCard()}
            ${plannerCard()}
            ${cloudCard()}
            ${statusesCard()}
            <section class="card data-card">
               <h2 class="card-title">Copy a report to Notion</h2>
               <p class="muted">Pick a day, week, month or year in Reports and press <strong>Copy for Notion</strong>, then paste into any Notion page. Headings and bullets come through as Notion blocks.</p>
               <div class="btn-group"><button class="btn btn-primary btn-sm" type="button" data-action="nav" data-view="report">${icons.report} Open reports</button></div>
            </section>
            <section class="card data-card">
               <h2 class="card-title">Notion database (CSV)</h2>
               <p class="muted">Every task as one row: task, project, date, weekday, tab, minutes, hours, duration and notes.</p>
               <ol class="steps">
                  <li>Download the CSV.</li>
                  <li>In Notion: <strong>⋯ → Import → CSV</strong>, or drag the file onto a page.</li>
                  <li>Notion creates a database you can group by Project or Date.</li>
               </ol>
               <div class="btn-group"><button class="btn btn-sm" type="button" data-action="export-csv" ${s.tasks.length ? '' : 'disabled'}>${icons.download} Download all tasks (.csv)</button></div>
            </section>
            <section class="card data-card">
               <h2 class="card-title">Backup</h2>
               <p class="muted">A full copy of tabs, projects, tasks and time logs. Import replaces everything currently in the app.</p>
               <div class="btn-group">
                  <button class="btn btn-sm" type="button" data-action="export-json">${icons.download} Export backup (.json)</button>
                  <button class="btn btn-outline btn-sm" type="button" data-action="import-json">${icons.upload} Import backup</button>
               </div>
            </section>
            <section class="card data-card">
               <h2 class="card-title">Where it is stored</h2>
               <p class="muted">Everything stays on this computer, in a JSON file next to the app. A daily copy is kept for the last 30 days.</p>
               <p class="small">Data file<br><code>${esc(info.dataFile || 'data/db.json')}</code></p>
               <p class="small">Daily backups<br><code>${esc(info.backupDir || 'data/backups')}</code></p>
            </section>
         </div>`;
   }

   function setTime(el, text) {
      if (el.dataset.time === text) return;
      el.dataset.time = text;
      el.textContent = text;
   }

   function tick() {
      const now = Date.now();
      const running = runningTasks();
      const runningIds = new Set(running.map(t => t.id));
      const tasksById = new Map(state.tasks.map(t => [t.id, t]));
      $$('[data-ids]').forEach(el => {
         const ids = el.dataset.ids ? el.dataset.ids.split(',') : [];
         if (el.dataset.rendered && !ids.some(id => runningIds.has(id))) return;
         if (el.dataset.format === 'task') {
            const t = tasksById.get(ids[0]);
            if (t) setTime(el, isRunning(t) ? fmtClock(taskMs(t, now)) : fmtDur(taskMs(t, now)));
         } else {
            const day = el.dataset.onDay;
            setTime(el, fmtDur(ids.reduce((s, id) => s + (tasksById.has(id) ? (day ? msOnDay(tasksById.get(id), day, now) : taskMs(tasksById.get(id), now)) : 0), 0)));
         }
         el.dataset.rendered = '1';
      });
      $$('[data-clock]').forEach(el => {
         const t = tasksById.get(el.dataset.clock);
         if (t) setTime(el, fmtClock(taskMs(t, now)));
      });
      const first = running[0];
      document.title = first ? `● ${fmtClock(taskMs(first, now))} · ${taskLabel(first)}${running.length > 1 ? ` (+${running.length - 1})` : ''}` : 'Workdesk';
   }

   /* Toasts */

   function toast(message, { error = false, action, duration } = {}) {
      const el = document.createElement('div');
      el.className = 'toast' + (error ? ' is-error' : '');
      el.innerHTML = `<span>${esc(message)}</span>`;
      if (action) {
         const b = document.createElement('button');
         b.type = 'button';
         b.textContent = action.label;
         b.addEventListener('click', () => {
            action.run();
            el.remove();
         });
         el.append(b);
      }
      $('#toasts').append(el);
      setTimeout(() => el.remove(), duration || (error ? 8000 : action ? 7000 : 3500));
   }

   /* Modal */

   const modal = $('#modal');
   let modalResolve = null;

   // Tabs inside a modal: modalTabs([[key, label, countSelector?]], active) + modalPane(key, active, html).
   // A countSelector keeps the tab's badge equal to the number of matching elements in its pane.
   const modalTabs = (tabs, active) => `<div class="modal-tabs" role="tablist">${tabs.map(([k, label, count]) => `<button type="button" class="modal-tab${k === active ? ' is-active' : ''}" data-mtab="${k}" role="tab" aria-selected="${k === active}"${count ? ` data-count="${esc(count)}"` : ''}>${label}${count ? '<span class="tab-count"></span>' : ''}</button>`).join('')}</div>`;
   const modalPane = (key, active, html) => `<div class="modal-pane" data-pane="${key}"${key === active ? '' : ' hidden'}>${html}</div>`;

   function showModalTab(form, key) {
      $$('[data-mtab]', form).forEach(b => {
         b.classList.toggle('is-active', b.dataset.mtab === key);
         b.setAttribute('aria-selected', b.dataset.mtab === key);
      });
      $$('[data-pane]', form).forEach(p => (p.hidden = p.dataset.pane !== key));
      $('.modal-body', form).scrollTop = 0;
   }

   function wireModalTabs(form) {
      $$('[data-mtab][data-count]', form).forEach(btn => {
         const pane = $(`[data-pane="${btn.dataset.mtab}"]`, form);
         const badge = $('.tab-count', btn);
         const recount = () => {
            const n = $$(btn.dataset.count, pane).length;
            badge.textContent = n || '';
            badge.hidden = !n;
         };
         recount();
         new MutationObserver(recount).observe(pane, { childList: true, subtree: true });
      });
   }

   function openModal({ title, body, foot, wide = false, onSubmit, onClick, onInput, onOpen }) {
      modal.classList.toggle('is-wide', wide);
      modal.innerHTML = `
         <form class="modal-form" novalidate>
            <div class="modal-head">
               <h2 class="modal-title">${title}</h2>
               <button class="icon-btn" type="button" data-close aria-label="Close">${icons.close}</button>
            </div>
            <div class="modal-body">${body}<div class="modal-error" role="alert"></div></div>
            <div class="modal-foot">${foot}</div>
         </form>`;
      const form = $('form', modal);
      tipify(form);
      enhance(form);
      wireModalTabs(form);
      form.addEventListener('submit', e => {
         e.preventDefault();
         if (!onSubmit) return closeModal();
         $('.modal-error', form).textContent = '';
         if (onSubmit(form, e.submitter) !== false) closeModal();
      });
      form.addEventListener('click', e => {
         if (e.target.closest('[data-close]')) return closeModal();
         const tab = e.target.closest('[data-mtab]');
         if (tab) return showModalTab(form, tab.dataset.mtab);
         const el = e.target.closest('[data-modal-action]');
         if (el && onClick) onClick(el.dataset.modalAction, el, form);
      });
      form.addEventListener('keydown', e => {
         const trigger = e.key === 'Enter' && e.target.dataset?.enter;
         if (!trigger) return;
         e.preventDefault();
         $(`[data-modal-action="${trigger}"]`, form)?.click();
      });
      if (onInput) {
         form.addEventListener('input', e => onInput(e, form));
         form.addEventListener('change', e => onInput(e, form));
      }
      if (!modal.open) modal.showModal();
      onOpen?.(form);
      const auto = $('[autofocus]', form);
      if (auto) auto.focus();
      return form;
   }

   function modalError(form, message) {
      $('.modal-error', form).textContent = message;
      return false;
   }

   function closeModal(value) {
      if (modal.open) modal.close();
      if (modalResolve) {
         const r = modalResolve;
         modalResolve = null;
         r(value);
      }
   }

   modal.addEventListener('close', () => {
      if (modalResolve) {
         const r = modalResolve;
         modalResolve = null;
         r(undefined);
      }
   });

   modal.addEventListener('mousedown', e => {
      if (e.target === modal) closeModal();
   });

   function choiceModal({ title, message, choices }) {
      return new Promise(resolve => {
         openModal({
            title: esc(title),
            body: message,
            foot: `<button class="btn btn-outline btn-sm" type="button" data-close>Cancel</button>` + choices.map(c => `<button class="btn ${c.cls || ''} btn-sm" type="button" data-modal-action="choose" data-value="${c.value}">${esc(c.label)}</button>`).join(''),
            onClick: (action, el) => {
               if (action === 'choose') closeModal(el.dataset.value);
            }
         });
         modalResolve = resolve;
      });
   }

   function confirmModal(title, message, okLabel = 'Delete', danger = true) {
      return choiceModal({ title, message: `<p>${message}</p>`, choices: [{ value: 'ok', label: okLabel, cls: danger ? 'btn-danger' : 'btn-primary' }] }).then(v => v === 'ok');
   }

   /* Project modal */

   function openProjectModal(project, presetParentId = null) {
      const used = new Set(state.projects.map(p => p.color));
      const presetParent = projectById(presetParentId);
      const color = project?.color || presetParent?.color || [...DEFAULT_COLORS, ...PROJECT_COLORS].find(c => !used.has(c)) || PROJECT_COLORS[0];
      const hasChildren = !!project && childrenOf(project.id).length > 0;
      const parentId = project ? project.parentId || '' : presetParentId || '';
      const parentChoices = topProjects().filter(p => p !== project).sort(byName);
      const isCustom = !PROJECT_COLORS.includes(color);
      const customValue = isCustom ? color : '#6b7280';
      openModal({
         title: project ? (parentOf(project) ? 'Edit subproject' : 'Edit project') : presetParent ? `New subproject of ${esc(presetParent.name)}` : 'New project',
         body: `
            <label class="field"><span class="field-label">Name</span><input class="input" name="name" value="${esc(project?.name)}" placeholder="${presetParent ? 'e.g. Hub Support' : 'e.g. SITA'}" autocomplete="off" autofocus required></label>
            <label class="field"><span class="field-label">Parent project</span>
               <select class="select" name="parentId" data-search${hasChildren ? ' disabled' : ''}>
                  <option value="">None: a main project</option>
                  ${parentChoices.map(p => `<option value="${p.id}"${p.id === parentId ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}
               </select>
            </label>
            ${hasChildren ? '<p class="muted small">This project has subprojects, so it stays a main project.</p>' : '<p class="muted small">Pick a parent to make this a subproject. In reports its tasks appear under the parent, as “Subproject - Task”.</p>'}
            <div class="field"><span class="field-label">Colour</span>
               <div class="color-swatches">${PROJECT_COLORS.map(c => `<label class="color-swatch" style="--swatch:${c}" title="${c}"><input type="radio" name="color" value="${c}"${c === color ? ' checked' : ''}><span class="sr-only">${c}</span></label>`).join('')}
                  <label class="color-swatch is-custom" style="--swatch:${customValue}" title="Pick any colour"><input type="radio" name="color" value="${customValue}" data-custom${isCustom ? ' checked' : ''}><span class="sr-only">Custom colour</span><input class="color-custom-input" type="color" value="${customValue}" aria-label="Pick any colour"></label>
               </div>
            </div>`,
         onInput: (e, form) => {
            if (!e.target.classList.contains('color-custom-input')) return;
            const radio = $('[data-custom]', form);
            radio.value = e.target.value;
            radio.checked = true;
            radio.closest('.color-swatch').style.setProperty('--swatch', e.target.value);
         },
         foot: `${project ? `<button class="btn btn-danger btn-sm" type="button" data-modal-action="delete">${icons.trash} Delete</button><span class="spacer"></span>` : ''}
            <button class="btn btn-outline btn-sm" type="button" data-close>Cancel</button>
            <button class="btn btn-primary btn-sm" type="submit">${project ? 'Save' : 'Create project'}</button>`,
         onSubmit: form => {
            const name = form.name.value.trim();
            if (!name) return modalError(form, 'Give the project a name.');
            const newParent = hasChildren ? null : form.parentId.value || null;
            if (state.projects.some(p => p !== project && (p.parentId || null) === newParent && p.name.toLowerCase() === name.toLowerCase())) return modalError(form, newParent ? 'This parent already has a subproject with this name.' : 'A main project with this name already exists.');
            const chosen = form.querySelector('[name=color]:checked')?.value || color;
            if (project) {
               Object.assign(project, { name, color: chosen });
               if (newParent) project.parentId = newParent;
               else delete project.parentId;
            } else {
               const p = { id: uid(), name, color: chosen };
               if (newParent) p.parentId = newParent;
               state.projects.push(p);
               ui.lastProjectId = p.id;
            }
            commit();
         },
         onClick: async action => {
            if (action !== 'delete') return;
            const count = state.tasks.filter(t => t.projectId === project.id).length;
            const parent = parentOf(project);
            const subs = childrenOf(project.id);
            const ok = await confirmModal(parent ? 'Delete subproject?' : 'Delete project?', `“${esc(project.name)}” will be removed.${count ? ` Its ${count} task${count === 1 ? '' : 's'} and their time are kept and moved to <strong>${esc(parent ? parent.name : 'No project')}</strong>.` : ''}${subs.length ? ` Its ${subs.length} subproject${subs.length === 1 ? ' becomes a main project' : 's become main projects'}.` : ''}${projectItems(project.id).length ? ` Its work items ${parent ? `move to ${esc(parent.name)}` : 'and their notes are deleted'}.` : ''}${project.notion?.pageId ? ' The linked Notion page is not touched.' : ''}`);
            if (!ok) return;
            projectItems(project.id, { includeArchived: true }).forEach(i => {
               if (parent) moveItem(i, parent.id);
               else deleteItem(i);
            });
            state.tasks.forEach(t => {
               if (t.projectId === project.id) t.projectId = parent ? parent.id : null;
            });
            subs.forEach(p => delete p.parentId);
            state.projects = state.projects.filter(p => p !== project);
            if (ui.projectId === project.id) ui.view = 'board';
            commit();
         }
      });
   }

   /* Tab modal */

   function openTabModal(tab) {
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

   function openDeleteTab(tab) {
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

   /* Task modal */

   function timeSectionHtml(task, editingSessionId, historyOpen = false) {
      const now = Date.now();
      const rows = [
         ...task.sessions.map(x => ({ kind: 'session', at: x.start, x })),
         ...task.adjustments.map(a => ({ kind: 'adj', at: a.at, a }))
      ].sort((a, b) => a.at - b.at);

      const rowHtml = rows.map(r => {
         if (r.kind === 'session') {
            const x = r.x;
            if (x.id === editingSessionId) {
               return `
                  <div class="log-row" style="grid-template-columns:1fr">
                     <div class="inline-row">
                        <label class="field"><span class="field-label">Start</span><input class="input input-sm" type="text" data-datetime name="sessStart" value="${toLocalInput(x.start)}"></label>
                        <label class="field"><span class="field-label">End</span><input class="input input-sm" type="text" data-datetime name="sessEnd" value="${x.end ? toLocalInput(x.end) : ''}" ${x.end ? '' : 'placeholder="Running"'}></label>
                        <button class="btn btn-primary btn-xs" type="button" data-modal-action="save-session" data-sid="${x.id}">Save</button>
                        <button class="btn btn-outline btn-xs" type="button" data-modal-action="cancel-session">Cancel</button>
                     </div>
                  </div>`;
            }
            const sameDay = !x.end || toISO(new Date(x.start)) === toISO(new Date(x.end));
            return `
               <div class="log-row">
                  <span>${esc(fmtShort(toISO(new Date(x.start))))} · ${fmtTime(x.start)} – ${x.end ? (sameDay ? '' : esc(fmtShort(toISO(new Date(x.end)))) + ' ') + fmtTime(x.end) : '<em>running</em>'}</span>
                  <strong class="tabular">${fmtDur((x.end || now) - x.start)}</strong>
                  <span>
                     <button class="icon-btn icon-btn-sm" type="button" data-modal-action="edit-session" data-sid="${x.id}" aria-label="Edit times" title="Edit start/end">${icons.edit}</button>
                     <button class="icon-btn icon-btn-sm is-danger" type="button" data-modal-action="del-session" data-sid="${x.id}" aria-label="Delete session" title="Delete">${icons.trash}</button>
                  </span>
               </div>`;
         }
         const a = r.a;
         return `
            <div class="log-row">
               <span>${esc(a.note || 'Manual adjustment')} <span class="muted small">· ${esc(fmtShort(toISO(new Date(a.at))))}</span></span>
               <strong class="tabular ${a.ms > 0 ? 'is-plus' : 'is-minus'}">${a.ms > 0 ? '+' : '−'}${fmtDur(Math.abs(a.ms))}</strong>
               <span><button class="icon-btn icon-btn-sm is-danger" type="button" data-modal-action="del-adj" data-aid="${a.id}" aria-label="Remove" title="${a.transferId ? 'Undo transfer on both tasks' : 'Remove'}">${icons.trash}</button></span>
            </div>`;
      }).join('');

      return `
         <div class="time-head">
            <span class="section-label">Time</span>
            <span class="time-head-actions">
               <button class="link-btn" type="button" data-modal-action="transfer">${icons.transfer} Move time to another task</button>
               <button class="link-btn is-danger" type="button" data-modal-action="reset" ${rows.length ? '' : 'disabled'}>${icons.reset} Reset to 0</button>
            </span>
            <span class="total-badge tabular"><span>Total</span><b data-ids="${task.id}" data-format="task"></b></span>
         </div>
         <div class="time-box">
            <div class="time-quick" role="group" aria-label="Quick adjust">
               <div class="time-quick-group is-minus">${[-3600000, -1800000, -900000, -300000, -30000].map(ms => `<button class="chip is-minus" type="button" data-modal-action="adj" data-ms="${ms}">−${fmtChip(ms)}</button>`).join('')}</div>
               <div class="time-quick-group">${[30000, 300000, 900000, 1800000, 3600000].map(ms => `<button class="chip" type="button" data-modal-action="adj" data-ms="${ms}">+${fmtChip(ms)}</button>`).join('')}</div>
            </div>
            <div class="time-custom">
               <div class="time-sign" role="radiogroup" aria-label="Add or remove">
                  <label><input type="radio" name="adjSign" value="1" checked><span>Add</span></label>
                  <label><input type="radio" name="adjSign" value="-1"><span>Remove</span></label>
               </div>
               <div class="time-dur" aria-label="Amount">
                  <input type="number" min="0" step="1" name="adjH" placeholder="0" aria-label="Hours" data-enter="adj-custom"><span>h</span>
                  <input type="number" min="0" step="1" name="adjM" placeholder="0" aria-label="Minutes" data-enter="adj-custom"><span>m</span>
                  <input type="number" min="0" step="1" name="adjS" placeholder="0" aria-label="Seconds" data-enter="adj-custom"><span>s</span>
               </div>
               <input class="input input-sm time-reason" name="adjNote" placeholder="Reason (optional)" title="e.g. Forgot to start the timer" aria-label="Reason" data-enter="adj-custom">
               <button class="btn btn-sm" type="button" data-modal-action="adj-custom">Apply</button>
            </div>
         </div>
         <details class="history"${historyOpen || editingSessionId ? ' open' : ''}>
            <summary>History <span class="muted">· ${rows.length ? `${rows.length} entr${rows.length === 1 ? 'y' : 'ies'}` : 'empty'}</span></summary>
            <div class="log">${rowHtml || '<div class="log-empty">No time logged yet.</div>'}</div>
         </details>`;
   }

   function openTaskModal(task, focus) {
      const taskTab = focus === 'time' ? 'time' : focus === 'people' ? 'people' : focus === 'emails' || focus === 'files' ? 'attach' : 'details';
      let editingSession = null;
      let historyOpen = false;
      const refreshTime = form => {
         $('#task-time', form).innerHTML = timeSectionHtml(task, editingSession, historyOpen);
         tick();
         tipify(form);
         enhance(form);
      };
      const form = openModal({
         wide: true,
         title: 'Edit task',
         body: `
            ${modalTabs([['details', 'Details'], ['attach', 'Attachments', '.email-row, .file-row:not(.person-row)'], ['people', 'People', '.person-row'], ['time', `Time <span class="tab-count is-time tabular" data-ids="${task.id}" data-format="task"></span>`]], taskTab)}
            ${modalPane('details', taskTab, `
            <div class="form-grid">
               <label class="field is-wide"><span class="field-label">Task</span><input class="input" name="title" value="${esc(task.title)}" placeholder="${taskItem(task) ? `Optional: what you did on “${esc(taskItem(task).title)}”` : 'What did you work on?'}" autocomplete="off" ${focus === 'time' ? '' : 'autofocus'}></label>
               <label class="field"><span class="field-label">Project</span><select class="select" name="projectId" data-search>${projectOptions(task.projectId)}</select></label>
               <label class="field"><span class="field-label">Work item</span>${itemSelect(task.projectId, task.itemId)}</label>
               <label class="field"><span class="field-label">Status</span>${statusSelect(task.status)}</label>
               <label class="field"><span class="field-label">Priority</span><select class="select" name="priority">${priorityOptions(task.priority)}</select></label>
               <label class="field"><span class="field-label">Tab</span><select class="select" name="tabId">${tabOptions(task.tabId)}</select></label>
               <label class="field"><span class="field-label">Date</span><input class="input" type="text" data-date name="date" value="${task.date}" required></label>
               <label class="field is-wide"><span class="field-label">Notes</span><textarea class="textarea" name="notes" rows="2" placeholder="Optional">${esc(task.notes)}</textarea></label>
            </div>`)}
            ${modalPane('attach', taskTab, `
            <div class="field" id="task-emails"><span class="section-label">Emails</span>${emailBox(task.emails)}</div>
            <div class="field" id="task-files"><span class="section-label">Files</span>${filesBox('task', task)}</div>`)}
            ${modalPane('people', taskTab, `${peopleBox('task', task)}${taskItem(task) ? '<p class="muted small">Includes the people on the work item’s emails.</p>' : ''}`)}
            ${modalPane('time', taskTab, `<div id="task-time" style="display:flex;flex-direction:column;gap:14px">${timeSectionHtml(task, null)}</div>`)}`,
         foot: `<button class="btn btn-danger btn-sm" type="button" data-modal-action="delete">${icons.trash} Delete</button>
            <span class="spacer"></span>
            <button class="btn btn-outline btn-sm" type="button" data-modal-action="reminder">${icons.bell} Reminder</button>
            <button class="btn btn-outline btn-sm" type="button" data-close>Close</button>
            <button class="btn btn-primary btn-sm" type="submit">Save</button>`,
         onSubmit: f => {
            const title = f.title.value.trim();
            if (!f.date.value) return modalError(f, 'Pick a date.');
            let projectId = f.projectId.value || null;
            let itemId = f.itemId.value || '';
            if (itemId.startsWith('__new__')) {
               if (!projectId) return modalError(f, 'Pick a project for the new work item.');
               itemId = createItem(projectId, itemId.slice(7)).id;
            }
            const item = itemById(itemId);
            if (item) projectId = item.projectId;
            if (!title && !item) return modalError(f, 'Give the task a name or pick a work item.');
            const priority = f.priority.value || null;
            const itemChanged = (task.itemId || null) !== (item ? item.id : null);
            Object.assign(task, { title, projectId, itemId: item ? item.id : null, status: resolveStatus(f.status.value), tabId: f.tabId.value, date: f.date.value, notes: f.notes.value.trim() });
            // Only a priority actually changed here counts as the task's own; otherwise it keeps following the work item
            if (priority !== (task.priority || null) && !(itemChanged && !task.priorityOwn)) setTaskPriority(task, priority);
            commit();
         },
         onClick: async (action, el, f) => {
            if (action === 'open-email') return openEmailModal(el.dataset.emailId, { onBack: () => openTaskModal(task, 'emails') });            if (action === 'reminder') return openReminderModal(null, { targetKind: 'task', targetId: task.id, priority: task.priority });
            if (action === 'remove-email') {
               removeEmail(task, el.dataset.emailId);
               refreshEmails();
               return render();
            }
            if (action === 'adj') {
               const ms = Number(el.dataset.ms);
               if (ms < 0 && taskMs(task) + ms < 0) return modalError(f, `This task only has ${fmtDur(taskMs(task))}.`);
               addAdjustment(task, ms, 'Quick adjustment');
            }
            if (action === 'adj-custom') {
               const amount = ((Number(f.adjH.value) || 0) * 3600 + (Number(f.adjM.value) || 0) * 60 + (Number(f.adjS.value) || 0)) * 1000;
               if (amount <= 0) return modalError(f, 'Enter hours, minutes or seconds to add or remove.');
               const signed = amount * Number(f.adjSign.value);
               if (signed < 0 && taskMs(task) + signed < 0) return modalError(f, `You can remove at most ${fmtDur(taskMs(task))} from this task.`);
               addAdjustment(task, signed, f.adjNote.value.trim() || (signed > 0 ? 'Added manually' : 'Removed manually'));
            }
            if (action === 'del-adj') removeAdjustment(task, el.dataset.aid);
            if (action === 'del-session') task.sessions = task.sessions.filter(x => x.id !== el.dataset.sid);
            if (action === 'edit-session') {
               editingSession = el.dataset.sid;
               return refreshTime(f);
            }
            if (action === 'cancel-session') {
               editingSession = null;
               return refreshTime(f);
            }
            if (action === 'save-session') {
               const x = task.sessions.find(s => s.id === el.dataset.sid);
               const start = new Date(f.sessStart.value).getTime();
               const end = f.sessEnd.value ? new Date(f.sessEnd.value).getTime() : null;
               if (!start || Number.isNaN(start)) return modalError(f, 'Enter a valid start time.');
               if (end !== null && end <= start) return modalError(f, 'The end must be after the start.');
               if (end === null && x.end) return modalError(f, 'Enter an end time.');
               if (end && end > Date.now() + 60000) return modalError(f, 'The end cannot be in the future.');
               x.start = start;
               if (end) x.end = end;
               editingSession = null;
            }
            if (action === 'reset') {
               closeModal();
               return resetTask(task);
            }
            if (action === 'transfer') {
               closeModal();
               return openTransferModal(task);
            }
            if (action === 'delete') {
               const ok = await confirmModal('Delete task?', `“${esc(taskLabel(task))}” and its ${fmtDur(taskMs(task))} will be removed.`);
               if (!ok) return openTaskModal(task);
               deleteTask(task);
               commit();
               return;
            }
            $('.modal-error', f).textContent = '';
            scheduleSave();
            render();
            refreshTime(f);
         }
      });
      form.addEventListener('toggle', e => {
         if (e.target.matches?.('.history')) historyOpen = e.target.open;
      }, true);
      const refreshEmails = wireEmailBox(form, task);
      $$('[data-people-owner]', form).forEach(refreshPeopleBox);
      if (focus === 'files') $('#task-files', form).scrollIntoView({ block: 'start' });
   }

   /* Work item modal */

   function itemTasksHtml(item) {
      const tasks = state.tasks.filter(t => t.itemId === item.id).sort(byDateDesc);
      if (!tasks.length) return '<div class="log-empty">No tracked tasks yet. Press Start timer, or pick this work item when you add a task.</div>';
      return `<div class="log">${tasks.map(t => `
         <button type="button" class="log-row item-task-row" data-modal-action="open-task" data-id="${t.id}">
            <span>${esc(fmtShort(t.date))} · ${esc(t.title || 'No description')}</span>
            <strong class="tabular" data-ids="${t.id}" data-format="task"></strong>
            <span>${isRunning(t) ? '<span class="running-dot"></span>' : ''}</span>
         </button>`).join('')}</div>`;
   }

   const PLANNER_BOARD_URL = 'https://planner.cloud.microsoft/ui/web/plan/2mDQPXUoPUSDXwcYWHDePZYABfWw/view/board?tid=5be18714-ea3b-44d9-b837-844c1244428a';
   const plannerCardUrl = id => PLANNER_BOARD_URL.replace('/view/board?', `/view/board/task/${id}?`);
   const parsePlannerCard = v => {
      const s = String(v || '').trim();
      const m = s.match(/\/task\/([A-Za-z0-9_-]{20,40})/) || s.match(/^([A-Za-z0-9_-]{24,40})$/) || s.match(/[?&]taskId=([A-Za-z0-9_-]{20,40})/i);
      return m ? m[1] : null;
   };
   const plannerCardText = item => [String(item.plannerNote || '').trim(), item.estimate ? `${item.estimate}h` : ''].filter(Boolean).join('\n');

   /* Planner preview tab: what the "Update Planner" bookmark will make the cards look like */

   // Buckets and labels as they exist on the plan (read from the board on 23 Dec 2026)
   const PLANNER_BUCKETS = ['No bucket', 'SITA - Pending', 'Pending', 'In Progress', 'Pending Go Live', 'Completed'];
   const PLANNER_LABEL_COLORS = {
      'SITA': ['#0b6a0b', '#ffffff'],
      'Pending': ['#fbf2c5', '#6b5600'],
      'Pending Client': ['#fbdcc8', '#8a3707'],
      'Pending Designers': ['#eadcf5', '#5c2e91'],
      'Pending Backend': ['#d3e7f8', '#0f4a85'],
      'Pending Third-Party': ['#f3e4d3', '#6b3f12'],
      'Pending Go Live': ['#13a10e', '#ffffff'],
      'Missing Info': ['#fde1e4', '#a4262c'],
      'In Progress': ['#d6ecfa', '#0f5a8a'],
      'On Hold': ['#e5e3e1', '#3b3a39'],
      'Live': ['#0e700e', '#ffffff'],
      'Done': ['#dff6dd', '#0e700e']
   };
   const plannerPreview = { items: null, key: null, loading: false, error: null };

   async function loadPlannerPreview() {
      plannerPreview.loading = true;
      try {
         if (unsaved) await flush();
         const res = await fetch('/api/planner/items');
         const data = await res.json().catch(() => ({}));
         if (res.status === 404) throw new Error('The app server is an older version. Restart it with the desktop shortcut, then come back to this tab.');
         if (!res.ok) throw new Error(data.error || 'Could not read the Planner preview');
         plannerPreview.items = data.items;
         plannerPreview.error = null;
      } catch (err) {
         plannerPreview.error = err.message;
      }
      plannerPreview.key = `${state.version}`;
      plannerPreview.loading = false;
      if (ui.view === 'planner') renderMain();
   }

   async function forgetPlannerLinks(body) {
      try {
         const res = await fetch('/api/planner/forget', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
         const data = await res.json().catch(() => ({}));
         if (!res.ok) throw new Error(data.error || 'Could not forget the links');
         toast(`Forgot ${data.count} card link${data.count === 1 ? '' : 's'}. The next Planner update creates new cards.`);
      } catch (err) {
         toast(err.message);
      }
      plannerPreview.key = null;
      renderMain();
   }

   function plannerCardHtml(it, groupBy) {
      const w = it.want;
      const bucket = w.bucket === 'Pending' && w.projectLabel && PLANNER_BUCKETS.includes(`${w.projectLabel} - Pending`) ? `${w.projectLabel} - Pending` : w.bucket;
      const labels = [w.statusLabel, PLANNER_LABEL_COLORS[w.projectLabel] ? w.projectLabel : null].filter(Boolean);
      const today = todayISO();
      const due = w.due ? `<span class="pl-due${w.due < today ? ' is-late' : ''}">${icons.calendar}${esc(parseISO(w.due).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit' }))}</span>` : '';
      const prio = w.priority ? `<span class="pl-prio is-${w.priority.toLowerCase()}">${esc(w.priority)}</span>` : '';
      const state = it.synced ? ['ok', 'Up to date'] : w.progress ? ['update', 'Will complete'] : it.cardId ? ['update', 'Will update'] : ['new', 'New card'];
      return `
         <button type="button" class="pl-card is-${state[0]}" data-action="open-item" data-id="${it.itemId}" title="${esc(it.projectName)} · click to edit the work item">
            <span class="pl-state">${state[1]}</span>
            ${labels.length ? `<span class="pl-labels">${labels.map(l => { const c = PLANNER_LABEL_COLORS[l] || ['#e1e1e1', '#333']; return `<span class="pl-label" style="background:${c[0]};color:${c[1]}">${esc(l)}</span>`; }).join('')}</span>` : ''}
            <span class="pl-title"><span class="pl-circle"></span>${esc(w.title)}</span>
            ${groupBy === 'person' ? `<span class="pl-bucket">${esc(bucket)}</span>` : ''}
            ${w.notes ? `<span class="pl-notes">${esc(w.notes)}</span>` : ''}
            ${due || prio ? `<span class="pl-indicators">${due}${prio}</span>` : ''}
            <span class="pl-foot">${it.cardId ? `<span class="pl-forget" role="button" tabindex="0" data-action="planner-forget" data-id="${it.itemId}" title="Use this if the card was deleted in Planner: the next update creates a new one">Forget card link</span>` : ''}<span class="pl-avatar">Me</span></span>
         </button>`;
   }

   function plannerTab() {
      const key =`${state.version}${unsaved ? '*' : ''}`;
      if (!plannerPreview.loading && plannerPreview.key !== key) loadPlannerPreview();
      const groupBy = ui.plannerGroup || 'person';
      // Completed items whose card is already marked Completed on Planner are no longer shown
      const finished = (plannerPreview.items || []).filter(i => i.finished).length;
      const items = (plannerPreview.items || []).filter(i => !i.finished);
      // In progress first, then by priority (Urgent, Important, Medium, Low, none), then nearest due date: the order the cards should have on Planner
      const rank = it => (it.want.bucket === 'In Progress' ? 0 : 10) + (['Urgent', 'Important', 'Medium', 'Low'].indexOf(it.want.priority) + 1 || 5);
      const shown = (ui.plannerChangesOnly ? items.filter(i => !i.synced) : [...items])
         .sort((a, b) => rank(a) - rank(b) || (a.want.due || '9999').localeCompare(b.want.due || '9999') || a.want.title.localeCompare(b.want.title));
      const counts = { new: items.filter(i => !i.cardId).length, update: items.filter(i => i.cardId && !i.synced).length, ok: items.filter(i => i.synced).length };
      const bucketOf = it => (it.want.bucket === 'Pending' && it.want.projectLabel && PLANNER_BUCKETS.includes(`${it.want.projectLabel} - Pending`) ? `${it.want.projectLabel} - Pending` : it.want.bucket);
      const columns = groupBy === 'person'
         ? [{ title: 'You', list: shown }]
         : PLANNER_BUCKETS.map(b => ({ title: b, list: shown.filter(i => bucketOf(i) === b) }));
      const board = !plannerPreview.items
         ? `<div class="empty"><strong>${plannerPreview.error ? esc(plannerPreview.error) : 'Loading…'}</strong></div>`
         : !items.length
            ? `<div class="empty"><strong>No work item has a Planner card yet</strong><span>Open a work item and tick “Keep a card for this on Planner”.</span></div>`
            : `<div class="pl-board">${columns.map(c => `
               <section class="pl-column">
                  <header class="pl-col-head">${groupBy === 'person' ? '<span class="pl-avatar is-big">Me</span>' : ''}<span>${esc(c.title)} (${c.list.length})</span></header>
                  <div class="pl-col-body">${c.list.map(it => plannerCardHtml(it, groupBy)).join('') || '<p class="pl-empty">No cards</p>'}</div>
               </section>`).join('')}</div>`;
      return {
         title: 'On Planner',
         sub: `How your cards will look on Microsoft Planner after the next <strong>Update Planner</strong>: ${counts.new} new · ${counts.update} to update · ${counts.ok} up to date${finished ? ` · ${finished} completed and hidden` : ''}. Completed work items are set to Status “Completed” on Planner, then drop off this list. Click a card to edit its work item.`,
         body: board,
         tools: `
               <div class="segmented" role="group" aria-label="Group by">
                  <button type="button" class="${groupBy === 'person' ? 'is-active' : ''}" data-action="planner-group" data-group="person">Assigned to</button>
                  <button type="button" class="${groupBy === 'bucket' ? 'is-active' : ''}" data-action="planner-group" data-group="bucket">Bucket</button>
               </div>
               <button type="button" class="btn btn-outline btn-sm${ui.plannerChangesOnly ? ' is-active' : ''}" data-action="planner-changes" aria-pressed="${!!ui.plannerChangesOnly}">${ui.plannerChangesOnly ? 'Showing changes only' : 'Only changes'}</button>
               <button type="button" class="btn btn-outline btn-sm" data-action="planner-refresh">${icons.sync} Refresh</button>
               ${items.some(i => i.cardId) ? `<button type="button" class="btn btn-outline btn-sm" data-action="planner-forget-all" title="Use this after deleting the cards in Planner">${icons.unlink} Forget card links</button>` : ''}
               <a class="btn btn-primary btn-sm" href="${PLANNER_BOARD_URL}" target="_blank" rel="noopener">${icons.external} Open Planner</a>`
      };
   }

   /* My work: everything in one place (Planner preview, all work items, all tasks, all projects) */

   const WORK_TABS = [
      { key: 'planner', label: 'On Planner' },
      { key: 'items', label: 'Work items' },
      { key: 'tasks', label: 'Tasks' },
      { key: 'projects', label: 'Projects' }
   ];

   const workSeg = (opt, value, choices, label) => `
      <div class="segmented is-sm" role="group" aria-label="${esc(label)}">
         ${choices.map(([v, text]) => `<button type="button" class="${v === value ? 'is-active' : ''}" data-action="work-opt" data-opt="${opt}" data-value="${v}">${esc(text)}</button>`).join('')}
      </div>`;
   const workSearch = placeholder => `<input class="input input-sm work-search" type="search" data-work-search data-preserve="work-search-${ui.workTab}" value="${esc(ui.workSearch || '')}" placeholder="${esc(placeholder)}" autocomplete="off">`;
   const workMatch = (...texts) => {
      const q = (ui.workSearch || '').trim().toLowerCase();
      return !q || texts.some(t => String(t || '').toLowerCase().includes(q));
   };
   const workControl = (label, html) => `<label class="work-control"><span>${esc(label)}</span>${html}</label>`;

   function workGroupsHtml(groups, rowHtml, listCls) {
      const shown = groups.filter(g => g.list.length);
      if (!shown.length) return '<div class="empty"><strong>Nothing matches</strong><span>Try another filter or search.</span></div>';
      return shown.map(g => `
         <section class="work-group">
            <header class="work-group-head">
               ${g.color ? `<span class="project-dot" style="--dot:${g.color}"></span>` : ''}
               <h3>${esc(g.title)}</h3>
               <span class="work-group-meta">${esc(g.meta || '')}</span>
            </header>
            <div class="${listCls}">${g.list.map(rowHtml).join('')}</div>
         </section>`).join('');
   }

   function itemsTab() {
      const group = ui.workItemGroup || 'project';
      const sort = ui.workItemSort || 'priority';
      const show = ui.workItemShow || 'open';
      const now = Date.now();
      const today = todayISO();
      const tasksOf = new Map();
      state.tasks.forEach(t => t.itemId && (tasksOf.get(t.itemId) || tasksOf.set(t.itemId, []).get(t.itemId)).push(t));
      const msOf = i => sumMs(tasksOf.get(i.id) || [], now);
      const lastOf = i => (tasksOf.get(i.id) || []).map(t => t.date).sort().pop() || '';
      const items = state.items.filter(i => !i.archived && (show === 'all' || !i.done) && workMatch(i.title, projectName(i.projectId), statusOf(i.status)?.label, i.plannerNote));
      const sorters = {
         priority: (a, b) => priorityRank(a) - priorityRank(b) || (a.due || '9999').localeCompare(b.due || '9999') || a.title.localeCompare(b.title),
         due: (a, b) => (a.due || '9999').localeCompare(b.due || '9999') || priorityRank(a) - priorityRank(b),
         recent: (a, b) => lastOf(b).localeCompare(lastOf(a)) || (b.updatedAt || 0) - (a.updatedAt || 0),
         time: (a, b) => msOf(b) - msOf(a),
         name: (a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base', numeric: true })
      };
      items.sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0) || sorters[sort](a, b));
      const weekEnd = addDays(weekStartOf(today), 6);
      const dueBucket = i => (!i.due ? 'none' : i.due < today ? 'overdue' : i.due === today ? 'today' : i.due <= weekEnd ? 'week' : 'later');
      const groups = group === 'project'
         ? alphabeticalProjects().map(p => ({ key: p.id, title: projectName(p.id), color: p.color })).concat([{ key: null, title: 'No project' }])
            .map(g => ({ ...g, list: items.filter(i => (i.projectId || null) === g.key) }))
         : group === 'status'
            ? [...allStatuses().map(st => ({ key: st.key, title: st.label, color: statusColor(st) })), { key: null, title: 'No status' }]
               .map(g => ({ ...g, list: items.filter(i => (statusOf(i.status) ? i.status : null) === g.key) }))
            : group === 'priority'
               ? [...PRIORITIES.map(p => ({ key: p.key, title: p.label, color: p.color })), { key: null, title: 'No priority' }]
                  .map(g => ({ ...g, list: items.filter(i => (priorityOf(i.priority) ? i.priority : null) === g.key) }))
               : group === 'due'
                  ? [['overdue', 'Overdue', '#f50537'], ['today', 'Due today', '#e8a33d'], ['week', 'Due this week', '#0055b8'], ['later', 'Due later', '#00a8a3'], ['none', 'No due date', null]]
                     .map(([key, title, color]) => ({ key, title, color, list: items.filter(i => dueBucket(i) === key) }))
                  : [{ title: 'All work items', list: items }];
      groups.forEach(g => (g.meta = `${g.list.length} item${g.list.length === 1 ? '' : 's'} · ${fmtDur(g.list.reduce((s, i) => s + msOf(i), 0))}`));
      const open = state.items.filter(i => !i.archived && !i.done).length;
      return {
         title: 'Work items',
         sub: `${open} open work item${open === 1 ? '' : 's'} across ${state.projects.length} projects. Click one to open it.`,
         tools: '',
         controls: `
            ${workSearch('Search work items…')}
            ${workControl('Group by', workSeg('workItemGroup', group, [['project', 'Project'], ['status', 'Status'], ['priority', 'Priority'], ['due', 'Due date'], ['none', 'None']], 'Group by'))}
            ${workControl('Sort by', workSeg('workItemSort', sort, [['priority', 'Priority'], ['due', 'Due date'], ['recent', 'Last worked'], ['time', 'Time spent'], ['name', 'Name']], 'Sort by'))}
            ${workControl('Show', workSeg('workItemShow', show, [['open', 'Open'], ['all', 'All']], 'Show'))}`,
         body: workGroupsHtml(groups, i => itemRow(i, { showProject: group !== 'project' }), 'item-list')
      };
   }

   function tasksTab() {
      const group = ui.workTaskGroup || 'day';
      const range = ui.workTaskRange || 'week';
      const today = todayISO();
      const now = Date.now();
      const from = range === 'week' ? weekStartOf(today) : range === 'month' ? `${today.slice(0, 7)}-01` : range === 'last' ? addDays(weekStartOf(today), -7) : '';
      const to = range === 'last' ? addDays(weekStartOf(today), -1) : '';
      const tasks = state.tasks
         .filter(t => (!from || t.date >= from) && (!to || t.date <= to) && workMatch(taskLabel(t), projectName(t.projectId), t.notes))
         .sort((a, b) => b.date.localeCompare(a.date) || byOrder(a, b));
      let groups;
      if (group === 'day') {
         groups = [...new Set(tasks.map(t => t.date))].map(d => ({ title: fmtDate(d, { weekday: 'long', day: 'numeric', month: 'long' }), list: tasks.filter(t => t.date === d) }));
      } else if (group === 'project') {
         groups = topProjects().slice().sort(byName).map(p => ({ title: p.name, color: p.color, list: tasks.filter(t => projectById(t.projectId) && rootOf(projectById(t.projectId)).id === p.id) }))
            .concat([{ title: 'No project', list: tasks.filter(t => !projectById(t.projectId)) }]);
      } else {
         const keys = [...new Set(tasks.map(t => t.itemId || ''))];
         groups = keys.map(k => ({ title: k ? `${itemById(k)?.title || 'Work item'} · ${projectName(itemById(k)?.projectId)}` : 'No work item', color: k ? projectColor(itemById(k)?.projectId) : null, list: tasks.filter(t => (t.itemId || '') === k) }))
            .sort((a, b) => (a.title === 'No work item') - (b.title === 'No work item') || sumMs(b.list, now) - sumMs(a.list, now));
      }
      groups.forEach(g => (g.meta = `${g.list.length} task${g.list.length === 1 ? '' : 's'} · ${fmtDur(sumMs(g.list, now))}`));
      return {
         title: 'Tasks',
         sub: `${tasks.length} task${tasks.length === 1 ? '' : 's'} · ${fmtDur(sumMs(tasks, now))} tracked${range === 'all' ? ' in total' : range === 'month' ? ' this month' : range === 'last' ? ' last week' : ' this week'}.`,
         tools: '',
         controls: `
            ${workSearch('Search tasks…')}
            ${workControl('When', workSeg('workTaskRange', range, [['week', 'This week'], ['last', 'Last week'], ['month', 'This month'], ['all', 'All time']], 'When'))}
            ${workControl('Group by', workSeg('workTaskGroup', group, [['day', 'Day'], ['project', 'Project'], ['item', 'Work item']], 'Group by'))}`,
         body: workGroupsHtml(groups, t => taskCard(t, { showDate: group !== 'day', showTab: false }), 'task-list')
      };
   }

   function projectsTab() {
      const sort = ui.workProjectSort || 'order';
      const now = Date.now();
      const week = weekStartOf(todayISO());
      const statsOf = ids => {
         const items = state.items.filter(i => !i.archived && ids.includes(i.projectId));
         const tasks = state.tasks.filter(t => ids.includes(t.projectId));
         const groups = STATUS_GROUPS.map(g => ({ ...g, n: items.filter(i => !i.done && (statusOf(i.status)?.group || 'todo') === g.key).length }));
         return {
            open: items.filter(i => !i.done).length,
            done: items.filter(i => i.done).length,
            ms: sumMs(tasks, now),
            weekMs: sumMs(tasks.filter(t => t.date >= week), now),
            last: tasks.map(t => t.date).sort().pop() || '',
            groups,
            running: tasks.some(isRunning)
         };
      };
      const bar = st => {
         const total = st.groups.reduce((s, g) => s + g.n, 0);
         return total ? `<span class="proj-bar">${st.groups.filter(g => g.n).map(g => `<i style="flex:${g.n};--seg:${g.color}" title="${esc(g.label)}: ${g.n}"></i>`).join('')}</span>` : '<span class="proj-bar is-empty"></span>';
      };
      const legend = st => st.groups.filter(g => g.n).map(g => `<span class="proj-legend"><i style="--seg:${g.color}"></i>${g.n} ${esc(g.label.toLowerCase())}</span>`).join('') || '<span class="proj-legend">No open work items</span>';
      const list = topProjects().filter(p => workMatch(p.name, ...childrenOf(p.id).map(c => c.name))).map(p => ({ p, st: statsOf([p.id, ...childrenOf(p.id).map(c => c.id)]) }));
      if (sort === 'name') list.sort((a, b) => byName(a.p, b.p));
      if (sort === 'recent') list.sort((a, b) => b.st.last.localeCompare(a.st.last));
      if (sort === 'time') list.sort((a, b) => b.st.weekMs - a.st.weekMs || b.st.ms - a.st.ms);
      if (sort === 'open') list.sort((a, b) => b.st.open - a.st.open);
      const card = ({ p, st }) => {
         const subs = childrenOf(p.id).sort(byName);
         return `
            <section class="card proj-card${st.running ? ' is-running' : ''}" style="--dot:${p.color}">
               <header class="proj-card-head">
                  <span class="project-dot" style="--dot:${p.color}"></span>
                  <button type="button" class="proj-card-name" data-action="nav" data-view="project" data-project-id="${p.id}">${esc(p.name)}</button>
                  ${st.running ? '<span class="proj-live">Timer running</span>' : ''}
                  ${projectStatusChip(p)}
               </header>
               <div class="proj-facts">
                  <div><strong class="tabular">${st.open}</strong><span>open</span></div>
                  <div><strong class="tabular">${st.done}</strong><span>done</span></div>
                  <div><strong class="tabular">${esc(fmtMin(st.weekMs))}</strong><span>this week</span></div>
                  <div><strong class="tabular">${esc(fmtMin(st.ms))}</strong><span>all time</span></div>
               </div>
               ${bar(st)}
               <div class="proj-legends">${legend(st)}</div>
               ${subs.length ? `<div class="proj-subs">${subs.map(c => {
                  const cs = statsOf([c.id]);
                  return `<button type="button" class="proj-sub" data-action="nav" data-view="project" data-project-id="${c.id}">
                     <span class="project-dot" style="--dot:${c.color}"></span>
                     <span class="proj-sub-name">${esc(c.name)}</span>
                     ${bar(cs)}
                     <span class="proj-sub-meta tabular">${cs.open} open · ${esc(fmtMin(cs.ms))}</span>
                  </button>`;
               }).join('')}</div>` : ''}
               <p class="proj-last muted small">${st.last ? `Last worked ${esc(fmtShort(st.last))}` : 'Not worked on yet'}</p>
            </section>`;
      };
      return {
         title: 'Projects',
         sub: `${topProjects().length} projects, ${state.projects.length - topProjects().length} subprojects. The bar shows open work items by status. Click a name to open the project.`,
         tools: '',
         controls: `
            ${workSearch('Search projects…')}
            ${workControl('Sort by', workSeg('workProjectSort', sort, [['order', 'Sidebar order'], ['name', 'Name'], ['recent', 'Last worked'], ['time', 'Time this week'], ['open', 'Open items']], 'Sort by'))}`,
         body: list.length ? `<div class="proj-grid">${list.map(card).join('')}</div>` : '<div class="empty"><strong>No projects match</strong></div>'
      };
   }

   function viewPlanner() {
      const tab = WORK_TABS.some(t => t.key === ui.workTab) ? ui.workTab : 'planner';
      ui.workTab = tab;
      const t = tab === 'items' ? itemsTab() : tab === 'tasks' ? tasksTab() : tab === 'projects' ? projectsTab() : plannerTab();
      return `
         <div class="page-head">
            <div>
               <div class="eyebrow">My work</div>
               <h1 class="page-title">${esc(t.title)}</h1>
               <p class="page-sub">${t.sub}</p>
            </div>
            ${t.tools ? `<div class="toolbar">${t.tools}</div>` : ''}
         </div>
         <div class="work-tabs" role="tablist" aria-label="My work">
            ${WORK_TABS.map(x => `<button type="button" role="tab" class="work-tab${x.key === tab ? ' is-active' : ''}" aria-selected="${x.key === tab}" data-action="work-tab" data-tab="${x.key}">${esc(x.label)}</button>`).join('')}
         </div>
         ${t.controls ? `<div class="work-controls">${t.controls}</div>` : ''}
         ${t.body}`;
   }

   function updatePlannerPreview(f, item) {
      const el = $('#planner-preview', f);
      if (!el) return;
      const text = plannerCardText(item);
      el.innerHTML = text
         ? `Card notes will read: <strong>${esc(text).replace(/\n/g, ' · ')}</strong>. Labels, bucket, priority and due date follow the status, priority and due date above.`
         : 'Add a note or an estimate to show text on the card. Labels, bucket, priority and due date follow the status, priority and due date above.';
   }

   function openItemModal(item, focus) {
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
            ${modalTabs([['details', 'Details'], ['notes', `Notes${hasNotes ? '<span class="tab-dot" title="Has notes"></span>' : ''}`], ['attach', 'Attachments', '.email-row, .file-row:not(.person-row)'], ['people', 'People', '.person-row'], ['tasks', `Tasks${tasks.length ? `<span class="tab-count">${tasks.length}</span>` : ''}`]], itemTab)}
            ${modalPane('details', itemTab, `
            <div class="item-facts">
               <label class="field"><span class="field-label">Project</span><select class="select input-sm" name="projectId" data-search>${projectOptions(item.projectId, { includeNone: false })}</select></label>
               <label class="field"><span class="field-label">Status</span>${statusSelect(item.status).replace('class="select"', 'class="select input-sm"')}</label>
               <label class="field"><span class="field-label">Priority</span><select class="select input-sm" name="priority">${priorityOptions(item.priority)}</select></label>
               <label class="field"><span class="field-label">Due date</span><input class="input input-sm" type="text" data-date name="due" value="${item.due || ''}" placeholder="No due date"></label>
               <div class="item-fact"><span>Total time</span><strong class="tabular" data-ids="${tasks.map(t => t.id).join(',')}"></strong></div>
               <div class="item-fact"><span>Tracked tasks</span><strong class="tabular">${tasks.length}</strong></div>
            </div>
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
            if (e.target.name === 'status' && e.type === 'change') {
               applyStatus(item, e.target.value, 'item');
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
      tick();
      modal.addEventListener('close', () => {
         if (!item.title.trim()) item.title = 'Untitled';
         render();
      }, { once: true });
   }

   /* Notion page preview */

   const previewStack = [];

   async function openNotionPreview(pageId, title, { push = true } = {}) {
      if (!pageId) return;
      if (push) previewStack.push({ pageId, title });
      const back = previewStack.length > 1 ? `<button class="btn btn-outline btn-sm" type="button" data-modal-action="back">${icons.left} Back</button>` : '';
      const foot = data => `${back}<span class="spacer"></span>${data?.page?.url ? `<a class="btn btn-outline btn-sm" href="${esc(data.page.url)}" target="_blank" rel="noopener">${icons.external} Open in Notion</a>` : ''}<button class="btn btn-primary btn-sm" type="button" data-close>Close</button>`;
      const onClick = action => {
         if (action !== 'back') return;
         previewStack.pop();
         const prev = previewStack[previewStack.length - 1];
         if (prev) openNotionPreview(prev.pageId, prev.title, { push: false });
      };
      openModal({ wide: true, title: `${icons.notion} ${esc(title || 'Notion page')}`, body: '<p class="muted">Loading from Notion…</p>', foot: foot(null), onClick });
      try {
         const res = await fetch(`/api/notion/page/${encodeURIComponent(pageId)}`);
         const data = await res.json();
         if (!res.ok) throw new Error(data.error || 'Could not load the page');
         if (previewStack[previewStack.length - 1]?.pageId !== pageId) return;
         const form = openModal({
            wide: true,
            title: `${icons.notion} ${esc(data.page.title || title || 'Notion page')}`,
            body: `<p class="muted small">Read-only view of this Notion page. Open it in Notion to edit it.</p><div class="editor-card is-preview"><div class="editor-preview"></div></div>`,
            foot: foot(data),
            onClick
         });
         const blocks = data.blocks.map(b => ({ ...b, id: b.notionId }));
         new window.BlockEditor($('.editor-preview', form), {
            blocks,
            readOnly: () => true,
            placeholder: '',
            onOpenPage: b => openNotionPreview(b.notionId, b.text)
         });
         if (!blocks.length) $('.editor-preview', form).innerHTML = '<div class="blocks-empty">This page is empty.</div>';
      } catch (err) {
         openModal({ wide: true, title: `${icons.notion} ${esc(title || 'Notion page')}`, body: `<p class="modal-error">${esc(err.message)}</p>`, foot: foot(null), onClick });
      }
   }

   modal.addEventListener('close', () => {
      previewStack.length = 0;
   });

   /* Notion link modal */

   async function openNotionLinkModal(project) {
      openModal({ title: `${icons.notion} Link to Notion`, body: '<p class="muted">Loading the pages in your Notion database…</p>', foot: '<button class="btn btn-outline btn-sm" type="button" data-close>Cancel</button>' });
      let pages;
      try {
         const res = await fetch('/api/notion/pages');
         const data = await res.json();
         if (!res.ok) throw new Error(data.error || 'Could not load pages');
         pages = data.pages;
      } catch (err) {
         openModal({ title: `${icons.notion} Link to Notion`, body: `<p class="modal-error">${esc(err.message)}</p>`, foot: '<button class="btn btn-outline btn-sm" type="button" data-close>Close</button>' });
         return;
      }
      const compactId = id => String(id || '').replace(/-/g, '');
      const taken = new Map(state.projects.filter(p => p !== project && p.notion?.pageId).map(p => [compactId(p.notion.pageId), p]));
      const parentPage = parentOf(project)?.notion?.pageId;
      const guess = pages.find(pg => pg.title.trim().toLowerCase() === project.name.trim().toLowerCase() && !taken.has(compactId(pg.id)))
         || pages.find(pg => parentPage && compactId(pg.id) === compactId(parentPage));
      const hasNotes = (project.notes || []).some(b => b.text) || projectItems(project.id).length;
      let subpages = [];

      const loadSubpages = async f => {
         const pg = pages.find(x => x.id === f.page.value);
         const sel = f.sub;
         const owner = pg && taken.get(compactId(pg.id));
         sel.innerHTML = `<option value="">${owner ? `Whole page (linked to ${esc(owner.name)})` : 'Whole page'}</option><option value="" disabled>Loading sub-pages…</option>`;
         sel.options[0].disabled = !!owner;
         jq(sel).trigger('change.select2');
         if (!pg) return;
         try {
            const res = await fetch(`/api/notion/subpages/${encodeURIComponent(pg.id)}`);
            const data = await res.json();
            if (!res.ok) throw new Error(data.error);
            if (f.page.value !== pg.id) return;
            subpages = data.pages;
            const match = subpages.find(s => s.title.trim().toLowerCase() === project.name.trim().toLowerCase() && !taken.has(compactId(s.id)));
            sel.innerHTML = `<option value="">${owner ? `Whole page (linked to ${esc(owner.name)})` : 'Whole page'}</option>` + subpages.map(s => {
               const subOwner = taken.get(compactId(s.id));
               return `<option value="${s.id}"${subOwner ? ' disabled' : ''}${match && match.id === s.id ? ' selected' : ''}>${'— '.repeat(s.depth)}📄 ${esc(s.title)}${subOwner ? ` (linked to ${esc(subOwner.name)})` : ''}</option>`;
            }).join('');
            sel.options[0].disabled = !!owner;
            if (owner && !match) {
               const firstFree = [...sel.options].find(o => !o.disabled);
               if (firstFree) sel.value = firstFree.value;
            }
            $('#sub-count', f).textContent = subpages.length ? `${subpages.length} sub-page${subpages.length === 1 ? '' : 's'} in this page.` : 'This page has no sub-pages.';
         } catch (err) {
            sel.innerHTML = `<option value="">${owner ? `Whole page (linked to ${esc(owner.name)})` : 'Whole page'}</option>`;
            $('#sub-count', f).textContent = `Could not load sub-pages: ${err.message}`;
         }
         jq(sel).trigger('change.select2');
      };

      openModal({
         title: `${icons.notion} Link “${esc(project.name)}” to Notion`,
         body: `
            <p class="muted small">Pick its page in <strong>${esc(notionInfo.databaseTitle || 'your database')}</strong>, or a sub-page inside it (e.g. “Card Payments” inside SITA). The page's content and this project's page sync both ways. Work items appear on the Notion page as a checklist under a “Work items” heading.</p>
            <label class="field"><span class="field-label">Notion page</span>
               <select class="select" name="page" data-search>
                  ${pages.map(pg => {
                     const owner = taken.get(compactId(pg.id));
                     return `<option value="${pg.id}"${guess && guess.id === pg.id ? ' selected' : ''}>${esc(pg.icon ? `${pg.icon} ` : '')}${esc(pg.title)}${pg.status ? ` · ${esc(pg.status.name)}` : ''}${owner ? ` (linked to ${esc(owner.name)})` : ''}</option>`;
                  }).join('')}
               </select>
            </label>
            <label class="field"><span class="field-label">Sync with</span>
               <select class="select" name="sub" data-search><option value="">Whole page</option></select>
            </label>
            <p class="muted small" id="sub-count"></p>
            ${hasNotes ? '<p class="muted small">What you already wrote here is added to the end of the Notion page on the first sync.</p>' : ''}
            ${pages.length ? '' : '<p class="modal-error">No pages found in that database.</p>'}`,
         foot: `<button class="btn btn-outline btn-sm" type="button" data-close>Cancel</button><button class="btn btn-primary btn-sm" type="submit">${icons.sync} Link &amp; sync</button>`,
         onOpen: f => loadSubpages(f),
         onInput: (e, f) => {
            if (e.target.name === 'page' && e.type === 'change') loadSubpages(f);
         },
         onSubmit: f => {
            const pg = pages.find(x => x.id === f.page.value);
            if (!pg) return modalError(f, 'Pick a page.');
            const sub = subpages.find(s => s.id === f.sub.value);
            const target = sub ? { id: sub.id, title: `${pg.title} › ${sub.title}`, url: `https://www.notion.so/${compactId(sub.id)}`, status: null } : { id: pg.id, title: pg.title, url: pg.url, status: pg.status };
            const owner = taken.get(compactId(target.id));
            if (owner) return modalError(f, `That page is already linked to ${owner.name}. Pick a sub-page, or unlink ${owner.name} first.`);
            if (project.notion?.pageId && compactId(project.notion.pageId) !== compactId(target.id)) stripNotion(project);
            project.notion = { pageId: target.id, title: target.title, url: target.url, status: target.status, tombs: [], lastSync: null, error: null, dirty: true };
            commit();
            syncProject(project);
         }
      });
   }

   /* Transfer modal */

   function openTransferModal(fromTask) {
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

   /* Events */

   const actions = {
      nav: el => {
         if (el.dataset.view === 'report' && ui.view !== 'report') ui.report.projectId = 'all';
         ui.view = el.dataset.view;
         if (el.dataset.projectId) ui.projectId = el.dataset.projectId;
         if (ui.view === 'board') {
            // Opening the Board always lands on today's tab in the current week
            const todayTab = weekdayTabForDate(todayISO());
            if (todayTab) {
               ui.weekStart = weekStartOf(todayISO());
               ui.tabId = todayTab.id;
            }
         }
         render();
         scrollToTop();
         if (ui.view === 'project') maybeSyncOnOpen(ui.projectId);
      },
      'set-priority': el => {
         const target = el.dataset.kind === 'item' ? itemById(el.dataset.id) : taskById(el.dataset.id);
         if (target) openPriorityPicker(target, el, commit);
      },
      'new-reminder': el => openReminderModal(null, { targetKind: el.dataset.kind || null, targetId: el.dataset.id || null }),
      'edit-reminder': el => openReminderModal(state.reminders.find(r => r.id === el.dataset.id)),
      'toggle-reminder': el => {
         const r = state.reminders.find(x => x.id === el.dataset.id);
         if (!r) return;
         r.done = !r.done;
         commit();
      },
      'open-day': el => openDayModal(el.dataset.day),
      'cal-shift': el => {
         const d = parseISO(`${ui.calMonth || todayISO().slice(0, 7)}-01`);
         d.setMonth(d.getMonth() + Number(el.dataset.dir));
         ui.calMonth = toISO(d).slice(0, 7);
         render();
      },
      'cal-today': () => {
         ui.calMonth = todayISO().slice(0, 7);
         render();
      },
      'toggle-win-notify': () => {
         state.settings.windowsNotifications = state.settings.windowsNotifications === false;
         commit();
         toast(state.settings.windowsNotifications ? 'Windows notifications are on.' : 'Windows notifications are off. Reminders still show inside the app.');
      },
      'test-notify': async () => {
         try {
            const res = await fetch('/api/notify/test', { method: 'POST' });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed');
            toast('Test notification sent. If nothing appeared, check that Focus assist / Do not disturb is off in Windows.');
         } catch (err) {
            toast(`Could not send: ${err.message}. Restart the app if you just updated it.`, { error: true });
         }
      },
      'set-status': el => {
         const kind = el.dataset.kind;
         const target = kind === 'item' ? itemById(el.dataset.id) : taskById(el.dataset.id);
         if (!target) return;
         openChoicePicker(el, `<select class="select input-sm" aria-label="Status" data-item-picker data-new-label="status">${statusOptions(target.status)}</select>`, value => {
            applyStatus(target, value, kind);
            commit();
         });
      },
      'task-sort': el => {
         ui.taskSort = el.dataset.sort;
         render();
      },
      'toggle-collapse': el => {
         ui.collapsed = { ...(ui.collapsed || {}) };
         if (ui.collapsed[el.dataset.id]) delete ui.collapsed[el.dataset.id];
         else ui.collapsed[el.dataset.id] = true;
         saveUi();
         renderSidebar();
         tipify($('#sidebar'));
         tick();
      },
      'project-tab': el => {
         ui.projectTab = el.dataset.tab;
         render();
      },
      'activity-range': el => {
         ui.activityRange = el.dataset.range;
         render();
      },
      'open-item': el => openItemModal(itemById(el.dataset.id)),
      'toggle-item-done': el => {
         const it = itemById(el.dataset.id);
         if (!it) return;
         setItemDone(it, !it.done);
         commit();
      },
      'start-item': el => startItem(itemById(el.dataset.id)),
      'notion-link': el => openNotionLinkModal(projectById(el.dataset.id)),
      'notion-sync': el => syncProject(projectById(el.dataset.id)),
      'notion-sync-all': async () => {
         for (const p of state.projects.filter(x => x.notion?.pageId)) await syncProject(p, { silent: true });
         toast('All linked projects synced.');
      },
      'notion-unlink': async el => {
         const p = projectById(el.dataset.id);
         if (!p?.notion) return;
         const ok = await confirmModal('Unlink from Notion?', `“${esc(p.name)}” stops syncing with “${esc(p.notion.title || 'its Notion page')}”. The notes stay in both places; blocks that only exist in Notion (sub-pages, embeds) are removed from the app copy.`, 'Unlink', false);
         if (!ok) return;
         stripNotion(p);
         commit();
      },
      'notion-disconnect': async () => {
         const ok = await confirmModal('Disconnect Notion?', 'The integration secret is removed from this computer and syncing stops. Project links are kept, so reconnecting later picks up where it left off.', 'Disconnect', true);
         if (!ok) return;
         await fetch('/api/notion/disconnect', { method: 'POST' });
         notionInfo = { connected: false };
         render();
      },
      'select-tab': el => {
         ui.tabId = el.dataset.tabId;
         render();
      },
      'new-tab': () => openTabModal(null),
      'edit-tab': el => openTabModal(tabById(el.dataset.id)),
      'seed-week': () => {
         state.settings.seeded = false;
         seedIfEmpty();
         commit();
      },
      'week-shift': el => {
         ui.weekStart = addDays(ui.weekStart, 7 * Number(el.dataset.dir));
         render();
      },
      'week-today': () => {
         ui.weekStart = weekStartOf(todayISO());
         ui.tabId = weekdayTabForDate(todayISO())?.id || ui.tabId;
         render();
      },
      'week-mode': el => {
         ui.weekMode = el.dataset.mode;
         render();
      },
      'new-project': () => openProjectModal(null),
      'edit-project': el => openProjectModal(projectById(el.dataset.id)),
      'project-report': el => {
         ui.report.projectId = el.dataset.id;
         ui.view = 'report';
         render();
      },
      'toggle-timer': el => toggleTimer(taskById(el.dataset.id)),
      'change-project': el => openProjectPicker(taskById(el.dataset.id), el),
      'new-subproject': el => openProjectModal(null, el.dataset.id),
      'reset-task': el => resetTask(taskById(el.dataset.id)),
      'toggle-running-menu': () => {
         ui.runningMenu = !ui.runningMenu;
         renderHeader();
         tick();
         tipify($('#header-running'));
      },
      'stop-all': () => {
         stopAll();
         commit();
      },
      'edit-task': el => openTaskModal(taskById(el.dataset.id), el.dataset.focus),
      'duplicate-task': el => {
         const t = taskById(el.dataset.id);
         const copy = createTask({ title: t.title, projectId: t.projectId, itemId: t.itemId, tabId: t.tabId, date: t.date, notes: t.notes });
         copy.order = t.order + 0.5;
         commit();
         toast('Task duplicated (without its time).');
      },
      'delete-task': async el => {
         const t = taskById(el.dataset.id);
         const snapshot = JSON.parse(JSON.stringify(t));
         if (taskMs(t) > 60000 && !(await confirmModal('Delete task?', `“${esc(taskLabel(t))}” and its ${fmtDur(taskMs(t))} will be removed.`))) return;
         deleteTask(t);
         commit();
         toast(`Deleted “${snapshot.title || itemById(snapshot.itemId)?.title || 'task'}”.`, {
            action: {
               label: 'Undo',
               run: () => {
                  state.tasks.push(snapshot);
                  commit();
               }
            }
         });
      },
      'open-transfer': el => openTransferModal(el.dataset.id ? taskById(el.dataset.id) : null),
      'report-range': el => {
         ui.report.range = el.dataset.range;
         if (el.dataset.range === 'custom') {
            const { from, to } = reportRange({ ...ui.report, range: 'week' });
            ui.report.from = from;
            ui.report.to = to;
         }
         render();
      },
      'report-shift': el => {
         shiftAnchor(Number(el.dataset.dir));
         render();
      },
      'report-today': () => {
         ui.report.anchor = todayISO();
         render();
      },
      'report-copy-rich': async () => {
         const rep = buildReport();
         await copyRich(reportToHtml(rep), reportToMarkdown(rep));
         toast('Copied. Paste it into a Notion page.');
      },
      'report-copy-md': async () => {
         await navigator.clipboard.writeText(reportToMarkdown(buildReport()));
         toast('Markdown copied.');
      },
      'report-md': () => {
         const { from, to } = reportRange();
         download(`tasks-${from ? `${from}_${to}` : 'all-time'}.md`, reportToMarkdown(buildReport()), 'text/markdown;charset=utf-8');
      },
      'report-csv': () => {
         const { from, to } = reportRange();
         download(`tasks-${from ? `${from}_${to}` : 'all-time'}.csv`, tasksToCsv(reportTasks()), 'text/csv;charset=utf-8');
      },
      'work-tab': el => {
         if (ui.workTab !== el.dataset.tab) ui.workSearch = '';
         ui.workTab = el.dataset.tab;
         renderMain();
      },
      'work-opt': el => {
         ui[el.dataset.opt] = el.dataset.value;
         renderMain();
      },
      'planner-group': el => {
         ui.plannerGroup = el.dataset.group;
         renderMain();
      },
      'planner-changes': () => {
         ui.plannerChangesOnly = !ui.plannerChangesOnly;
         renderMain();
      },
      'planner-refresh': () => {
         plannerPreview.key = null;
         renderMain();
      },
      'planner-forget': async el => {
         const item = itemById(el.dataset.id);
         const ok = await confirmModal('Forget this card link?', `“${esc(item?.title || 'This work item')}” will get a <strong>new</strong> card on the next Planner update. Only do this if its card was deleted in Planner; nothing is deleted there.`, 'Forget link', false);
         if (ok) await forgetPlannerLinks({ itemIds: [el.dataset.id] });
      },
      'planner-forget-all': async () => {
         const n = (plannerPreview.items || []).filter(i => i.cardId).length;
         const ok = await confirmModal('Forget all card links?', `The ${n} work item${n === 1 ? '' : 's'} linked to a Planner card will each get a <strong>new</strong> card on the next update. Only do this if you deleted those cards in Planner, or you will get duplicates. Nothing is deleted in Planner.`, 'Forget links', false);
         if (ok) await forgetPlannerLinks({ itemIds: (plannerPreview.items || []).filter(i => i.cardId).map(i => i.itemId) });
      },
      'bipm-bookmark': () => toast('Drag this button to your bookmarks bar, then click it on the site it is for.'),
      'export-csv': () => download(`tasks-all-${todayISO()}.csv`, tasksToCsv([...state.tasks].sort((a, b) => a.date.localeCompare(b.date) || byOrder(a, b))), 'text/csv;charset=utf-8'),
      'remove-status': el => removeCustomStatus(el.dataset.key),
      'set-project-status': el => {
         const p = projectById(el.dataset.id);
         if (!p) return;
         const auto = PROJECT_STATUSES[autoProjectStatus(p)];
         const cur = PROJECT_STATUSES[p.statusMode] ? p.statusMode : '';
         const opts = [['', `Automatic${auto ? ` (now ${auto.label})` : ''}`], ...Object.entries(PROJECT_STATUSES).map(([k, v]) => [k, v.label])];
         openChoicePicker(el, `<select class="select input-sm" aria-label="Project status">${opts.map(([v, l]) => `<option value="${v}"${v === cur ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`, value => {
            p.statusMode = PROJECT_STATUSES[value] ? value : null;
            p.updatedAt = Date.now();
            commit();
         });
      },
      'cloud-suggest': el => setCloudDir(el.dataset.dir),
      'cloud-off': () => setCloudDir(''),
      'cloud-now': async () => {
         try {
            await flush();
            await cloudPost('/api/backup/now');
            toast('Backed up.');
         } catch (err) {
            toast(err.message, { error: true });
         }
         loadCloud();
      },
      'export-json': () => download(`tasks-backup-${todayISO()}.json`, JSON.stringify(state, null, 2), 'application/json'),
      'import-json': () => $('#import-file').click()
   };

   document.addEventListener('click', e => {
      const el = e.target.closest('[data-action]');
      if (!el || el.closest('#modal')) return;
      const fn = actions[el.dataset.action];
      if (!fn) return;
      e.preventDefault();
      fn(el, e);
   });

   document.addEventListener('dblclick', e => {
      const tab = e.target.closest('.tab[data-tab-id]');
      if (tab) openTabModal(tabById(tab.dataset.tabId));
   });

   const setCloudDir = async dir => {
      try {
         await flush();
         const r = await cloudPost('/api/backup', { dir });
         toast(dir ? (r.file ? 'Backup folder set. Today’s copy is saved there.' : 'Backup folder set.') : 'Daily cloud backup turned off.');
      } catch (err) {
         toast(err.message, { error: true });
      }
      loadCloud();
   };

   document.addEventListener('submit', async e => {
      const cloudForm = e.target.closest('[data-form="cloud-dir"]');
      if (cloudForm) {
         e.preventDefault();
         const dir = cloudForm.dir.value.trim() || cloudForm.dir.placeholder;
         return setCloudDir(dir);
      }
      const connect = e.target.closest('[data-form="notion-connect"]');
      if (connect) {
         e.preventDefault();
         const btn = connect.querySelector('button[type="submit"]');
         const token = connect.token.value;
         const send = async database => {
            const res = await fetch('/api/notion/connect', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, database }) });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Could not connect');
            return data;
         };
         const done = data => {
            notionInfo = data;
            toast(`Connected to “${data.databaseTitle}”. Link a project from its Page tab.`);
            render();
         };
         btn.disabled = true;
         try {
            const data = await send(connect.database.value);
            if (!data.choose) return done(data);
            btn.disabled = false;
            openModal({
               title: `${icons.notion} Pick your database`,
               body: `
                  ${data.note ? `<p class="muted small">${esc(data.note)}</p>` : '<p class="muted small">The connection can see several databases. Which one holds your projects?</p>'}
                  <label class="field"><span class="field-label">Database</span>
                     <select class="select" name="db" data-search>${data.choose.map(d => `<option value="${d.id}"${/project|task/i.test(d.title) ? ' selected' : ''}>${esc(d.title)}</option>`).join('')}</select>
                  </label>`,
               foot: `<button class="btn btn-outline btn-sm" type="button" data-close>Cancel</button><button class="btn btn-primary btn-sm" type="submit">${icons.notion} Connect</button>`,
               onSubmit: f => {
                  send(f.db.value).then(done).catch(err => toast(err.message, { error: true }));
               }
            });
         } catch (err) {
            toast(err.message, { error: true });
            btn.disabled = false;
         }
         return;
      }

      const addItem = e.target.closest('[data-form="add-item"]');
      if (addItem) {
         e.preventDefault();
         const title = addItem.title.value.trim();
         if (!title) return addItem.title.focus();
         createItem(addItem.projectId.value, title);
         addItem.title.value = '';
         commit();
         $('[data-preserve="add-item-title"]')?.focus();
         return;
      }

      const form = e.target.closest('[data-form="add-task"]');
      if (!form) return;
      e.preventDefault();
      const title = form.title.value.trim();
      let projectId = form.projectId ? form.projectId.value : form.dataset.projectId;
      let itemId = form.itemId ? form.itemId.value : '';
      if (itemId.startsWith('__new__')) {
         if (!projectId) {
            toast('Pick a project for the new work item.', { error: true });
            return;
         }
         itemId = createItem(projectId, itemId.slice(7)).id;
      }
      const item = itemById(itemId);
      if (item) projectId = item.projectId;
      if (!title && !item) return form.title.focus();
      const tabId = form.tabId ? form.tabId.value : form.dataset.tabId;
      const date = form.date.value || todayISO();
      const task = createTask({ title, projectId, itemId: item?.id, tabId, date });
      if (form.projectId) ui.lastProjectId = form.projectId.value;
      if (e.submitter?.value === 'start') startTimer(task);
      form.title.value = '';
      commit();
      const input = $('[data-preserve="add-title"]');
      input?.focus();
   });

   document.addEventListener('change', e => {
      const el = e.target;
      if (el.dataset.statusFilter !== undefined) {
         ui.statusFilter = el.value;
         render();
      }
      if (el.dataset.reportOpt) {
         ui.report[el.dataset.reportOpt] = el.checked;
         render();
      }
      if (el.dataset.reportInput && el.dataset.reportInput !== 'noProjectLabel') {
         if (el.dataset.date !== undefined && !el.value) return;
         ui.report[el.dataset.reportInput] = el.value;
         render();
      }
      if (el.name === 'projectId' && el.closest('[data-form="add-task"]') && !el.closest('[data-project-id]')?.dataset.projectId) ui.lastProjectId = el.value;
      if (el.name === 'projectId') {
         const form = el.closest('[data-form="add-task"], .modal-form');
         const itemSel = form?.querySelector('select[name="itemId"]');
         if (itemSel) refillItemSelect(itemSel, el.value);
      }
   });

   document.addEventListener('input', e => {
      if (e.target.dataset.reportInput === 'noProjectLabel') {
         ui.report.noProjectLabel = e.target.value;
         clearTimeout(e.target._t);
         e.target._t = setTimeout(render, 250);
      }
      if (e.target.matches('[data-work-search]')) {
         ui.workSearch = e.target.value;
         clearTimeout(e.target._t);
         e.target._t = setTimeout(renderMain, 200);
      }
   });

   $('#import-file').addEventListener('change', async e => {
      const file = e.target.files[0];
      e.target.value = '';
      if (!file) return;
      try {
         const data = normalize(JSON.parse(await file.text()));
         if (!Array.isArray(data.tasks) || !Array.isArray(data.tabs)) throw new Error('Not a Workdesk backup');
         const ok = await confirmModal('Replace all data?', `The backup has ${data.tasks.length} tasks, ${data.projects.length} projects and ${data.tabs.length} tabs. Everything currently in the app is replaced (a daily backup of the current data is in the backups folder).`, 'Replace', true);
         if (!ok) return;
         data.version = state.version;
         state = data;
         commit();
         toast('Backup imported.');
      } catch (err) {
         toast(`Could not import: ${err.message}`, { error: true });
      }
   });

   document.addEventListener('keydown', e => {
      if (e.key !== 'n' || e.ctrlKey || e.metaKey || e.altKey || modal.open) return;
      if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return;
      const input = $('[data-preserve="add-title"]');
      if (input) {
         e.preventDefault();
         input.focus();
      }
   });

   /* Drag and drop */

   let dragId = null;

   const clearDrop = () => $$('.is-drop-target, .is-drop-before, .is-drop-after, .nav-link.is-dragging').forEach(el => el.classList.remove('is-drop-target', 'is-drop-before', 'is-drop-after', 'is-dragging'));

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

   let dragProjectId = null;

   const projectDropTarget = e => {
      const link = e.target.closest?.('[data-drag-project]');
      if (!link || link.dataset.dragProject === dragProjectId) return null;
      const r = link.getBoundingClientRect();
      return { link, after: e.clientY > r.top + r.height / 2 };
   };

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

   /* Dropping files on tasks and work items (emails go to Emails, anything else to Files), and on a files box */

   const fileTarget = e => (e.target.closest?.('[data-email-drop]') ? null : e.target.closest?.('[data-files-owner], .task[data-task-id], .item-row[data-item-id]'));
   const clearFileOver = keep => $$('.is-file-over').forEach(el => el !== keep && el.classList.remove('is-file-over'));
   const isEmailFile = f => /\.(eml|msg)$/i.test(f.name) || f.type === 'message/rfc822';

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

   function scrollToTop() {
      window.scrollTo(0, 0);
   }

   /* Sidebar resize */

   const SIDEBAR_MIN = 200;
   const SIDEBAR_MAX = 560;
   const resizer = $('#sidebar-resizer');

   function setSidebarWidth(width) {
      ui.sidebarWidth = Math.round(Math.min(SIDEBAR_MAX, Math.max(SIDEBAR_MIN, width)));
      document.documentElement.style.setProperty('--sidebar-width', `${ui.sidebarWidth}px`);
      resizer.setAttribute('aria-valuenow', ui.sidebarWidth);
   }

   resizer.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      e.preventDefault();
      resizer.setPointerCapture(e.pointerId);
      document.body.classList.add('is-resizing');
      const move = ev => setSidebarWidth(ev.clientX);
      const up = () => {
         resizer.removeEventListener('pointermove', move);
         document.body.classList.remove('is-resizing');
         saveUi();
      };
      resizer.addEventListener('pointermove', move);
      resizer.addEventListener('pointerup', up, { once: true });
      resizer.addEventListener('pointercancel', up, { once: true });
   });

   resizer.addEventListener('dblclick', () => {
      setSidebarWidth(260);
      saveUi();
   });

   resizer.addEventListener('keydown', e => {
      const step = e.key === 'ArrowLeft' ? -16 : e.key === 'ArrowRight' ? 16 : 0;
      if (!step) return;
      e.preventDefault();
      setSidebarWidth(ui.sidebarWidth + step);
      saveUi();
   });

   setSidebarWidth(ui.sidebarWidth || 260);

   document.addEventListener('click', e => {
      if (!ui.runningMenu || !e.target.isConnected || e.target.closest('.header-running')) return;
      ui.runningMenu = false;
      renderHeader();
      tick();
   });

   /* Init */

   window.addEventListener('beforeunload', e => {
      if (unsaved) {
         flush(true);
         e.preventDefault();
      }
   });

   const heartbeat = () => fetch('/api/heartbeat', { method: 'POST' }).catch(() => {});

   async function checkStaleTimers(lastSeen) {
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

   document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') refreshFromServer();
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
         state = normalize(loaded);
         info = await infoRes.json();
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
})();
