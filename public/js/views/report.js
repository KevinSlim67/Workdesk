import { esc } from '../core/dom.js';
import { icons } from '../core/icons.js';
import { buildReport, fmtReport, reportRange, reportToHtml, reportToMarkdown } from '../features/report.js';
import { alphabeticalProjects, childrenOf, parentOf, projectName, subAttrs, ui } from '../store.js';

export function viewReport() {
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

