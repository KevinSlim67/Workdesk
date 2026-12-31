import { connectionCard } from '../ui/connection-card.js';
import { aiCard } from '../features/ai-helpers.js';
import { calendarCard } from '../features/meetings.js';
import { esc } from '../core/dom.js';
import { fmtDur } from '../core/format.js';
import { icons } from '../core/icons.js';
import { statusColor } from '../domain/status.js';
import { timerSafetyCard } from '../features/timer-safety.js';
import { notionInfo, syncing, timeAgo } from '../integrations/notion.js';
import { PLANNER_BOARD_URL } from '../integrations/planner.js';
import { commit, info, projectName, state, sumMs, ui } from '../store.js';
import { confirmModal } from '../ui/modal.js';
import { render } from '../ui/render.js';
import { toast } from '../ui/toast.js';
import { notionStatusChip } from './project.js';

export function notionCard() {
   const steps = `
      <ol class="steps">
         <li>Open <a href="https://www.notion.so/profile/integrations" target="_blank" rel="noopener">Notion's connections page</a> → <strong>New connection</strong>, name it “Workdesk” and pick your workspace. On its <strong>Configuration</strong> tab, copy the <strong>API token</strong>.</li>
         <li>Give it access to your <strong>Projects &amp; Tasks</strong> database: on the connection's <strong>Content access</strong> tab, add that database (or in Notion: the database → <strong>•••</strong> → <strong>Connections</strong>).</li>
         <li>Paste the token and press Connect. The database link is optional: with more than one database, you pick it from a list.</li>
      </ol>
      <p class="muted small">The token stays on this computer (<code>data/notion.json</code>): never sent to the browser, not in backups or exports.</p>`;
   if (!notionInfo.connected) {
      return connectionCard({
         id: 'notion', icon: icons.notion, title: 'Notion', status: 'Not connected', wide: true,
         summary: 'Two-way sync of each project’s page: notes, checklists, links and work items.',
         body: `
            <form class="notion-connect" data-form="notion-connect">
               <label class="field"><span class="field-label">API token</span><input class="input input-sm" name="token" type="password" autocomplete="off" placeholder="ntn_…"></label>
               <label class="field"><span class="field-label">Database link <span class="muted">(optional)</span></span><input class="input input-sm" name="database" autocomplete="off" placeholder="Leave empty to pick from a list"></label>
               <button class="btn btn-primary btn-sm" type="submit">${icons.notion} Connect</button>
            </form>`,
         steps
      });
   }
   const linked = state.projects.filter(p => p.notion?.pageId);
   return connectionCard({
      id: 'notion', icon: icons.notion, title: 'Notion', status: 'Connected', on: true, wide: true,
      summary: `Two-way sync with <a href="${esc(notionInfo.databaseUrl || '#')}" target="_blank" rel="noopener"><strong>${esc(notionInfo.databaseTitle || 'your Notion database')}</strong></a>. Link a project from its <strong>Page</strong> tab.`,
      body: linked.length ? `<div class="log conn-list">${linked.map(p => `
            <div class="log-row">
               <span><button type="button" class="link-btn" data-action="nav" data-view="project" data-project-id="${p.id}">${esc(projectName(p.id))}</button> → ${esc(p.notion.title || 'Notion page')} ${notionStatusChip(p.notion.status)}</span>
               <span class="muted small">${syncing.has(p.id) ? 'Syncing…' : p.notion.error ? `<span class="is-minus">${esc(p.notion.error)}</span>` : p.notion.lastSync ? `Synced ${timeAgo(p.notion.lastSync)}` : 'Not synced yet'}</span>
               <button class="icon-btn icon-btn-sm" type="button" data-action="notion-sync" data-id="${p.id}" title="Sync now" aria-label="Sync now">${icons.sync}</button>
            </div>`).join('')}</div>` : '<p class="muted small">No project is linked yet.</p>',
      foot: `
         <button class="btn btn-sm" type="button" data-action="notion-sync-all"${linked.length ? '' : ' disabled'}>${icons.sync} Sync all</button>
         <button class="btn btn-outline btn-sm" type="button" data-action="notion-disconnect">Disconnect</button>`
   });
}

export const BIPM_URL = 'https://bipm.borninteractive.net/Timesheet/Detail';

export function bipmBookmarklet() {
   const src = `${location.origin}/bookmarklets/bipm.js`;
   return `javascript:(function(){var s=document.createElement('script');s.src='${src}?v='+Date.now();s.onerror=function(){alert('Workdesk is not running. Start it from the desktop shortcut, then click this bookmark again.')};document.body.appendChild(s)})()`;
}

const bookmarkRow = (href, label) => `
   <div class="bipm-drag">
      <a class="btn btn-primary btn-sm" href="${esc(href)}" data-action="bipm-bookmark" draggable="true" title="Drag me to your bookmarks bar">${icons.upload} ${label}</a>
      <span class="small muted">Drag to your bookmarks bar (Ctrl+Shift+B shows it). Drag it again after an update.</span>
   </div>`;

export function bipmCard() {
   return connectionCard({
      id: 'bipm', icon: icons.report, title: 'BIPM timesheet', status: 'Bookmark',
      summary: 'Sends a day’s tracked tasks to My Timesheet, and checks what is already entered (Daily brief → Timesheet check).',
      body: bookmarkRow(bipmBookmarklet(), 'Send to BIPM'),
      steps: `
         <ol class="steps">
            <li>Open BIPM's timesheet and click the bookmark.</li>
            <li>Check each task's BIPM project (guessed once, then remembered) and press <strong>Send</strong>: one row per task, hours rounded to 15 min, then closed.</li>
         </ol>
         <p class="muted small">First time only: if Chrome asks whether BIPM may access your local network, choose <strong>Allow</strong>.</p>`,
      foot: `<a class="btn btn-outline btn-sm" href="${BIPM_URL}" target="_blank" rel="noopener">${icons.external} Open BIPM</a>`
   });
}

export function plannerCard() {
   const n = state.items.filter(i => i.planner?.on && !i.archived).length;
   const src = `${location.origin}/bookmarklets/planner.js`;
   const bookmark = `javascript:(function(){var s=document.createElement('script');s.src='${src}?v='+Date.now();s.onerror=function(){alert('Workdesk is not running. Start it from the desktop shortcut, then click this bookmark again.')};document.body.appendChild(s)})()`;
   return connectionCard({
      id: 'planner', icon: icons.board, title: 'Microsoft Planner', status: n ? `${n} card${n === 1 ? '' : 's'}` : 'No cards', on: !!n,
      summary: 'Keeps a card on the team plan for the work items you choose. One way: Workdesk updates Planner.',
      body: bookmarkRow(bookmark, 'Update Planner'),
      steps: `
         <ol class="steps">
            <li>On a work item, tick <strong>Keep a card for this on Planner</strong> (paste a card’s link to reuse an existing one).</li>
            <li>Open the plan’s Board, click the bookmark, check the list and press <strong>Apply</strong>. Title, bucket and labels follow the status; priority, due date and your note plus estimate go on the card.</li>
            <li>Card order: drag cards in <strong>My work → On Planner</strong>, then <strong>Reorder cards</strong> in the bookmark (experimental).</li>
         </ol>`,
      foot: `<button class="btn btn-outline btn-sm" type="button" data-action="nav" data-view="planner">Preview cards</button><a class="btn btn-outline btn-sm" href="${PLANNER_BOARD_URL}" target="_blank" rel="noopener">${icons.external} Open Planner</a>`
   });
}

export let cloud = null;
export async function loadCloud() {
   try {
      const r = await fetch('/api/backup');
      cloud = r.ok ? await r.json() : { missing: true };
   } catch {
      cloud = { missing: true };
   }
   if (ui.view === 'data') render();
}

export async function cloudPost(url, body) {
   const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
   const data = await r.json().catch(() => ({}));
   if (!r.ok) throw new Error(data.error || 'Backup failed.');
   return data;
}

export function cloudCard() {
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
         <p class="muted small">${cloud.dir ? (cloud.last ? `Last backup ${esc(timeAgo(cloud.last))} · ${cloud.count} kept.` : 'No backup yet.') : 'Off.'} To restore one, use <strong>Import backup</strong>.</p>
      </section>`;
}

// Statuses typed into a status dropdown ("Your statuses" and custom "Pending…" ones) can be removed here
export function statusesCard() {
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

export async function removeCustomStatus(key) {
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

const DATA_TABS = [['connections', 'Connections'], ['settings', 'Settings'], ['backup', 'Backup & export']];

export function viewData() {
   const s = state;
   const now = Date.now();
   const tab = DATA_TABS.some(([k]) => k === ui.dataTab) ? ui.dataTab : 'connections';
   const head = `
      <div class="page-head">
         <div>
            <div class="eyebrow">Data &amp; export</div>
            <h1 class="page-title">Your data</h1>
            <p class="page-sub">${s.tasks.length} tasks · ${s.projects.length} projects · ${s.tabs.length} tabs · ${fmtDur(sumMs(s.tasks, now))} tracked</p>
         </div>
      </div>
      <div class="tabs-bar project-tabs data-tabs" role="tablist">
         ${DATA_TABS.map(([k, label]) => `<button type="button" class="tab${k === tab ? ' is-active' : ''}" data-action="data-tab" data-tab="${k}" role="tab" aria-selected="${k === tab}"><span class="tab-name">${label}</span></button>`).join('')}
      </div>`;
   if (tab === 'connections') {
      return head + `
         <div class="conn-grid">
            ${notionCard()}
            ${bipmCard()}
            ${plannerCard()}
            ${calendarCard()}
            ${aiCard()}
         </div>`;
   }
   if (tab === 'settings') {
      return head + `
         <div class="data-grid is-two">
            ${timerSafetyCard()}
            ${statusesCard() || '<section class="card data-card"><h2 class="card-title">Your statuses</h2><p class="muted">Statuses you type into a status dropdown show up here, so you can remove them again. None yet.</p></section>'}
         </div>`;
   }
   return head + `
      <div class="data-grid is-two">
         ${cloudCard()}
         <section class="card data-card">
            <h2 class="card-title">Backup file</h2>
            <p class="muted">A full copy of tabs, projects, tasks and time logs. Importing one replaces everything currently in the app.</p>
            <div class="btn-group">
               <button class="btn btn-sm" type="button" data-action="export-json">${icons.download} Export backup (.json)</button>
               <button class="btn btn-outline btn-sm" type="button" data-action="import-json">${icons.upload} Import backup</button>
            </div>
         </section>
         <section class="card data-card">
            <h2 class="card-title">Export to Notion</h2>
            <p class="muted"><strong>Report:</strong> pick a period in Reports and press <strong>Copy for Notion</strong>, then paste into any Notion page. <strong>Database:</strong> download every task as a CSV, then in Notion use <strong>⋯ → Import → CSV</strong>.</p>
            <div class="btn-group">
               <button class="btn btn-sm" type="button" data-action="nav" data-view="report">${icons.report} Open Reports</button>
               <button class="btn btn-outline btn-sm" type="button" data-action="export-csv" ${s.tasks.length ? '' : 'disabled'}>${icons.download} Tasks (.csv)</button>
            </div>
         </section>
         <section class="card data-card">
            <h2 class="card-title">Where it is stored</h2>
            <p class="muted">Everything stays on this computer, next to the app. A copy is kept for each of the last 30 days.</p>
            <p class="small">Data file<br><code>${esc(info.dataFile || 'data/db.json')}</code></p>
            <p class="small">Daily copies<br><code>${esc(info.backupDir || 'data/backups')}</code></p>
         </section>
      </div>`;
}
