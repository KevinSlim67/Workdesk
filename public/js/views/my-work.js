import { PRIORITIES, STATUS_GROUPS, priorityOf, priorityRank } from '../core/constants.js';
import { esc } from '../core/dom.js';
import { addDays, fmtDate, fmtDur, fmtMin, fmtShort, todayISO, weekStartOf } from '../core/format.js';
import { allStatuses, projectStatusChip, statusColor, statusOf } from '../domain/status.js';
import { plannerTab } from '../integrations/planner.js';
import { alphabeticalProjects, byName, byOrder, childrenOf, isRunning, itemById, projectById, projectColor, projectName, rootOf, state, sumMs, taskLabel, topProjects, ui } from '../store.js';
import { taskCard } from '../ui/components.js';
import { itemRow } from './project.js';

/* My work: everything in one place (Planner preview, all work items, all tasks, all projects) */

export const WORK_TABS = [
   { key: 'planner', label: 'On Planner' },
   { key: 'items', label: 'Work items' },
   { key: 'tasks', label: 'Tasks' },
   { key: 'projects', label: 'Projects' }
];

export const workSeg = (opt, value, choices, label) => `
   <div class="segmented is-sm" role="group" aria-label="${esc(label)}">
      ${choices.map(([v, text]) => `<button type="button" class="${v === value ? 'is-active' : ''}" data-action="work-opt" data-opt="${opt}" data-value="${v}">${esc(text)}</button>`).join('')}
   </div>`;
export const workSearch = placeholder => `<input class="input input-sm work-search" type="search" data-work-search data-preserve="work-search-${ui.workTab}" value="${esc(ui.workSearch || '')}" placeholder="${esc(placeholder)}" autocomplete="off">`;
export const workMatch = (...texts) => {
   const q = (ui.workSearch || '').trim().toLowerCase();
   return !q || texts.some(t => String(t || '').toLowerCase().includes(q));
};
export const workControl = (label, html) => `<label class="work-control"><span>${esc(label)}</span>${html}</label>`;

export function workGroupsHtml(groups, rowHtml, listCls) {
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

export function itemsTab() {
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

export function tasksTab() {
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

export function projectsTab() {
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

export function viewPlanner() {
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

