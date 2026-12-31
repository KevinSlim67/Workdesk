import { toggleTheme } from './ui/theme.js';
import { $, esc } from './core/dom.js';
import { addDays, fmtDur, parseISO, toISO, todayISO, weekStartOf } from './core/format.js';
import { icons } from './core/icons.js';
import { copyRich, download, scrollToTop } from './core/util.js';
import { createItem, startItem } from './domain/items.js';
import { seedIfEmpty } from './domain/seed.js';
import { PROJECT_STATUSES, applyStatus, autoProjectStatus, setItemDone, statusOptions } from './domain/status.js';
import { createTask, deleteTask, resetTask, startTimer, stopAll, toggleTimer } from './domain/tasks.js';
import { openLinksModal } from './features/links.js';
import { openPalette } from './features/palette.js';
import { openReminderModal } from './features/reminders.js';
import { buildReport, reportRange, reportTasks, reportToHtml, reportToMarkdown, shiftAnchor, tasksToCsv } from './features/report.js';
import { openStandupModal } from './features/standup.js';
import { openStopAtModal } from './features/timer-safety.js';
import { openFollowUpModal } from './features/waiting.js';
import { maybeSyncOnOpen, notionInfo, setNotionInfo, stripNotion, syncProject } from './integrations/notion.js';
import { forgetPlannerLinks, plannerPreview } from './integrations/planner.js';
import { openItemModal } from './modals/item-modal.js';
import { openNotionLinkModal } from './modals/notion-modals.js';
import { openProjectModal } from './modals/project-modal.js';
import { openTabModal } from './modals/tab-modal.js';
import { openTaskModal } from './modals/task-modal.js';
import { openTransferModal } from './modals/transfer-modal.js';
import { byOrder, commit, flush, itemById, normalize, projectById, saveUi, setState, state, tabById, taskById, taskLabel, taskMs, ui, weekdayTabForDate } from './store.js';
import { refillItemSelect } from './ui/components.js';
import { confirmModal, modal, openModal } from './ui/modal.js';
import { openChoicePicker, openPriorityPicker, openProjectPicker } from './ui/pickers.js';
import { render, renderHeader, renderMain, renderSidebar, tick } from './ui/render.js';
import { toast } from './ui/toast.js';
import { tipify } from './ui/tooltips.js';
import { openDayModal } from './views/calendar.js';
import { cloudPost, loadCloud, removeCustomStatus } from './views/data.js';

/* Events */

export const actions = {
   'data-tab': el => {
      ui.dataTab = el.dataset.tab;
      render();
   },
   'toggle-theme': () => toggleTheme(),
   'follow-up': el => openFollowUpModal(el.dataset.kind, el.dataset.kind === 'item' ? itemById(el.dataset.id) : taskById(el.dataset.id)),
   'project-links': el => openLinksModal(projectById(el.dataset.id)),
   'stop-at': el => openStopAtModal(taskById(el.dataset.id)),
   standup: () => openStandupModal(),
   palette: () => openPalette(),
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
      setNotionInfo({ connected: false });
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

export const setCloudDir = async dir => {
   try {
      await flush();
      const r = await cloudPost('/api/backup', { dir });
      toast(dir ? (r.file ? 'Backup folder set. Today’s copy is saved there.' : 'Backup folder set.') : 'Daily cloud backup turned off.');
   } catch (err) {
      toast(err.message, { error: true });
   }
   loadCloud();
};

export function initEvents() {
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
            setNotionInfo(data);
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
         setState(data);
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

}

