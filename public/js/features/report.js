import { priorityOf } from '../core/constants.js';
import { esc } from '../core/dom.js';
import { addDays, fmtDate, fmtDur, fmtMin, parseISO, rangeLabel, toISO, weekStartOf } from '../core/format.js';
import { statusOf } from '../domain/status.js';
import { byOrder, inProject, inRange, projectById, projectColor, rootOf, state, tabById, taskItem, taskMs, taskTitle, ui } from '../store.js';

export const fmtReport = (ms, r = ui.report) => (r.rounding === 's' ? fmtDur(ms) : fmtMin(ms));

/* Report */

export function reportRange(r = ui.report) {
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

export function shiftAnchor(dir) {
   const r = ui.report;
   const d = parseISO(r.anchor);
   if (r.range === 'day') d.setDate(d.getDate() + dir);
   if (r.range === 'week') d.setDate(d.getDate() + dir * 7);
   if (r.range === 'month') d.setMonth(d.getMonth() + dir, 1);
   if (r.range === 'year') d.setFullYear(d.getFullYear() + dir, 0, 1);
   r.anchor = toISO(d);
}

export function reportTasks(r = ui.report) {
   const { from, to } = reportRange(r);
   const now = Date.now();
   return state.tasks
      .filter(t => inRange(t, from, to))
      .filter(t => r.projectId === 'all' || (r.projectId === 'none' ? !t.projectId : inProject(t, r.projectId)))
      .filter(t => !r.hideEmpty || taskMs(t, now) >= 1000)
      .sort((a, b) => a.date.localeCompare(b.date) || byOrder(a, b));
}

export function roundToStep(ms, step) {
   const mins = Math.floor(ms / 60000);
   if (step <= 1) return Math.round(ms / 60000) * 60000;
   if (ms > 0 && mins < step) return step * 60000;
   const rest = mins % step;
   return (mins - rest + (rest >= Math.floor(step / 2) ? step : 0)) * 60000;
}

export function buildReport(r = ui.report) {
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

export function reportDayLabel(iso) {
   return fmtDate(iso, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

export function reportToMarkdown(rep, r = ui.report) {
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

export function reportToHtml(rep, r = ui.report) {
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

export function tasksToCsv(tasks) {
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

