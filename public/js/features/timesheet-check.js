import { esc } from '../core/dom.js';
import { fmtShort, todayISO } from '../core/format.js';
import { icons } from '../core/icons.js';
import { ui } from '../store.js';
import { modal } from '../ui/modal.js';
import { render } from '../ui/render.js';

/* Timesheet check: hours tracked here (rounded to quarters, as they are entered) next to the hours entered in BIPM.
   The "Send to BIPM" bookmark reads BIPM's day totals each time it opens and reports them. */

const STALE_MS = 5 * 60000;
let check = null; // { checkedAt, days: [{ date, tracked, entered }], at }
let loading = false;

function load() {
   if (loading) return;
   loading = true;
   fetch(`/api/bipm/reconcile?today=${todayISO()}`)
      .then(r => r.json())
      .then(data => (check = { ...data, at: Date.now() }))
      .catch(() => (check = { checkedAt: null, days: [], at: Date.now() }))
      .finally(() => {
         loading = false;
         if (ui.view === 'brief' && !modal.open) render();
      });
}

const fmtH = h => `${Number(h).toFixed(2).replace(/\.?0+$/, '')}h`;

// Past days where the two disagree by a quarter of an hour or more (today is still going, so it is left out)
export function timesheetIssues() {
   if (!check?.checkedAt) return [];
   const today = todayISO();
   return check.days
      .filter(d => d.date < today && d.entered !== null && Math.abs(d.tracked - d.entered) >= 0.25)
      .map(d => ({ ...d, kind: !d.entered ? 'missing' : d.entered < d.tracked ? 'short' : 'over' }));
}

export function timesheetCard() {
   if (!check || Date.now() - check.at > STALE_MS) load();
   if (!check) return '';
   const tracked = check.days.some(d => d.tracked > 0);
   if (!check.checkedAt) {
      if (!tracked) return '';
      return `
         <section class="card brief-card">
            <div class="brief-card-head"><h2 class="card-title">${icons.report} Timesheet check</h2></div>
            <p class="muted small">Open BIPM and click your <strong>Send to BIPM</strong> bookmark once: Workdesk then compares what you tracked with what is entered, day by day.</p>
         </section>`;
   }
   const issues = timesheetIssues();
   const label = { missing: 'Not entered', short: 'Less entered', over: 'More entered' };
   return `
      <section class="card brief-card timesheet-card">
         <div class="brief-card-head"><h2 class="card-title">${icons.report} Timesheet check</h2>${issues.length ? `<span class="brief-count is-alert">${issues.length}</span>` : ''}</div>
         ${issues.length ? `<div class="brief-list">${issues.slice(0, 8).map(d => `
            <div class="brief-row ts-row is-${d.kind}">
               <span class="ts-day">${esc(fmtShort(d.date))}</span>
               <span class="ts-hours tabular">${esc(fmtH(d.tracked))} tracked · ${esc(fmtH(d.entered || 0))} entered</span>
               <span class="ts-chip">${label[d.kind]}</span>
            </div>`).join('')}</div>${issues.length > 8 ? `<p class="muted small">and ${issues.length - 8} more.</p>` : ''}` : '<p class="muted small">Everything tracked in the last 3 weeks is entered in BIPM.</p>'}
         <p class="muted small ts-note">Checked ${esc(new Date(check.checkedAt).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' }))}, when the BIPM bookmark last ran. Tracked hours are rounded to quarters, as they are entered.</p>
      </section>`;
}
