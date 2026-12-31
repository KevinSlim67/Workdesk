import { priorityRank } from '../core/constants.js';
import { esc } from '../core/dom.js';
import { addDays, fmtDate, fmtDur, fmtShort, parseISO, textOn, toISO, todayISO, weekStartOf } from '../core/format.js';
import { icons } from '../core/icons.js';
import { projectStatusChip, statusChip, statusFilter, statusFilterMatch } from '../domain/status.js';
import { filesBox } from '../features/files.js';
import { branchBox, linkChip, linksBox, ownerLinks } from '../features/links.js';
import { dueChip } from '../features/reminders.js';
import { notionInfo, syncing, timeAgo } from '../integrations/notion.js';
import { byDateDesc, byItemOrder, byName, byOrder, childrenOf, inProject, inRange, isRunning, msOnDay, parentOf, projectById, projectColor, projectItems, projectName, state, subAttrs, sumMs, tabById, taskItem, taskLabel, taskMs, ui, weekdayTabForDate } from '../store.js';
import { itemSelect, sortToggle, tabOptions, taskCard, taskSorter } from '../ui/components.js';
import { priorityChip } from '../ui/pickers.js';

export const NOTION_COLORS = { gray: '#9b9a97', brown: '#a27763', orange: '#d9730d', yellow: '#cb912f', green: '#448361', blue: '#337ea9', purple: '#9065b0', pink: '#c14c8a', red: '#d44c47', default: '#9b9a97' };

export function notionStatusChip(status) {
   if (!status) return '';
   return `<span class="notion-status" style="--status:${NOTION_COLORS[status.color] || NOTION_COLORS.default}">${esc(status.name)}</span>`;
}

export function notionBar(p) {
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

export function itemRow(it, { showProject = false } = {}) {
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
// Links tab: the project's links (a subproject also shows its parent's), its branch, and work items with a branch of their own
export function linksPanel(project, subs) {
   const own = [project, ...subs].flatMap(p => projectItems(p.id)).filter(i => i.branch && !i.archived).sort(byItemOrder);
   return `
      <section class="card links-card">
         <h3 class="card-title">Links</h3>
         <p class="muted small">Repo, staging and prod, Figma, CMS admin, shared folders… Work items in ${esc(project.name)} get these too, and can override one by adding a link with the same label.</p>
         ${linksBox('project', project)}
      </section>
      <section class="card links-card">
         <h3 class="card-title">Branch</h3>
         ${branchBox('project', project)}
         ${own.length ? `
         <div class="section-label">Work items with their own branch</div>
         <div class="files-list branch-list">${own.map(i => `
            <div class="file-row branch-row">
               <button type="button" class="file-open" data-action="open-item" data-id="${i.id}" title="Open the work item">
                  <span class="file-icon">${icons.item}</span>
                  <span class="file-main"><strong>${esc(i.title)}</strong><code class="branch-name">${esc(i.branch)}</code></span>
               </button>
               <button type="button" class="icon-btn icon-btn-sm" data-link-act="copy-branch" data-name="${esc(i.branch)}" title="Copy branch name" aria-label="Copy branch name">${icons.copy}</button>
            </div>`).join('')}</div>` : ''}
      </section>`;
}

export function filesPanel(project, subs) {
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

export function itemsPanel(project, subs) {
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

export function activityPanel(allTasks, project, subs) {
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

export function viewProject() {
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
   const tabs = isNone ? [['tasks', 'Tasks'], ['activity', 'Activity']] : [['page', 'Page'], ['items', 'Work items', itemCount], ['links', 'Links', ownerLinks('project', project).length], ['files', 'Files', (project.files || []).length], ['activity', 'Activity'], ['tasks', 'Tasks', tasks.length]];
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
         ${project ? `<div class="hero-links">${ownerLinks('project', project).map(linkChip).join('')}<button type="button" class="link-chip is-add" data-action="project-tab" data-tab="links">${ownerLinks('project', project).length ? icons.edit : icons.link}<span>${ownerLinks('project', project).length ? 'Manage links' : 'Add links'}</span></button></div>` : ''}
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
   if (tab === 'links') return hero + linksPanel(project, subs);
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

