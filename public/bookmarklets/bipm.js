/* Workdesk → BIPM timesheet.
   Loaded by the "Send to BIPM" bookmark while you are on bipm.borninteractive.net, logged in.
   It reads the day from the tracker, lets you check every row, then for each one calls BIPM's own
   endpoints (the same ones its Add Task / Save / Close buttons use): CreateTask, SaveEntries, MarkTaskDone. */
(() => {
   'use strict';

   const TRACKER = new URL(document.currentScript ? document.currentScript.src : 'http://localhost:4877/bipm.js').origin;
   const ID = 'tt-bipm';

   if (!/bipm\.borninteractive\.net$/i.test(location.hostname)) {
      alert('Open BIPM (bipm.borninteractive.net) and log in, then click the bookmark again.');
      return;
   }
   document.getElementById(ID)?.remove();

   const jq = window.jQuery;
   const pad = n => String(n).padStart(2, '0');
   const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
   const today = iso(new Date());
   const isoLocal = d => `${iso(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`;
   const fmtDay = s => new Date(`${s}T12:00`).toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' });
   const fmtH = h => `${Number(h).toFixed(2).replace(/\.?0+$/, '')}h`;
   const token = () => document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';

   function h(tag, attrs = {}, ...kids) {
      const el = document.createElement(tag);
      Object.entries(attrs).forEach(([k, v]) => {
         if (v == null || v === false) return;
         if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
         else if (k === 'class') el.className = v;
         else if (k in el && k !== 'list') el[k] = v;
         else el.setAttribute(k, v === true ? '' : v);
      });
      kids.flat().forEach(c => c != null && c !== false && el.append(c.nodeType ? c : String(c)));
      return el;
   }

   /* Tracker API */

   async function tracker(path, body) {
      let r;
      try {
         r = await fetch(TRACKER + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
      } catch {
         throw new Error('Workdesk is not reachable. Make sure it is running, and if Chrome asks whether this site may access your local network, choose Allow.');
      }
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data.error || `Workdesk answered ${r.status}`);
      return data;
   }

   /* BIPM API (same calls as the page's own buttons) */

   async function bipm(url, { json, form, method = 'POST' } = {}) {
      const headers = { RequestVerificationToken: token(), 'X-Requested-With': 'XMLHttpRequest' };
      let body;
      if (json !== undefined) {
         headers['Content-Type'] = 'application/json';
         body = JSON.stringify(json);
      } else if (form) {
         body = new URLSearchParams(form);
      }
      const r = await fetch(url, { method, headers, body, credentials: 'same-origin' });
      if (r.redirected && /login|signin/i.test(r.url)) throw new Error('BIPM session expired. Reload the page, log in again and retry.');
      if (!r.ok) throw new Error(`BIPM answered ${r.status} for ${url.split('?')[0]}`);
      const type = r.headers.get('content-type') || '';
      return type.includes('json') ? r.json() : r.text();
   }

   async function loadBipmProjects() {
      const all = [];
      for (let page = 1, more = true; more && page < 50; page++) {
         const r = await bipm(`/Timesheet/SearchProjects?term=&page=${page}`, { method: 'GET' });
         all.push(...(r.results || []));
         more = !!r.pagination?.more;
      }
      return all.map(p => ({ id: String(p.id), text: String(p.text) }));
   }

   const mondayOf = s => {
      const d = new Date(`${s}T12:00`);
      d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
      return iso(d);
   };

   async function weekRequestIds(date) {
      const html = await bipm(`/Timesheet/GridPartial?weekStart=${mondayOf(date)}`, { method: 'GET' });
      return new Set([...String(html).matchAll(/data-request-id="([^"]+)"/g)].map(m => m[1]));
   }

   /* What is already entered: the "Day totals" row of each week's timesheet grid, sent to Workdesk so it can
      compare with what was tracked. Only reads; skipped quietly when the grid does not look as expected. */

   function dayTotals(html, weekStart) {
      const doc = new DOMParser().parseFromString(String(html), 'text/html');
      const label = [...doc.querySelectorAll('td, th, div, span')].find(el => /^\s*day totals?\s*$/i.test(el.textContent));
      if (!label) return null;
      const week = [...Array(7)].map((_, i) => {
         const d = new Date(`${weekStart}T12:00`);
         d.setDate(d.getDate() + i);
         return d;
      });
      const hoursIn = el => {
         const m = (el?.textContent || '').match(/(\d+(?:[.,]\d+)?)\s*h\b/i);
         return m ? parseFloat(m[1].replace(',', '.')) : null;
      };
      // In a table: line the totals row up with the date headers (12/28 …), so extra columns do not matter
      const table = label.closest('table');
      if (table) {
         const columns = tr => {
            let at = 0;
            return [...tr.cells].map(cell => {
               const c = { cell, at };
               at += cell.colSpan || 1;
               return c;
            });
         };
         const header = [...table.rows].find(tr => week.filter(d => tr.textContent.includes(`${d.getMonth() + 1}/${d.getDate()}`)).length >= 7);
         const totalsRow = label.closest('tr');
         if (header && totalsRow) {
            const cellsAt = columns(totalsRow);
            const out = {};
            let found = 0;
            columns(header).forEach(({ cell, at }) => {
               const d = week.find(x => new RegExp(`(^|\\D)${x.getMonth() + 1}/${x.getDate()}(\\D|$)`).test(cell.textContent));
               if (!d) return;
               const v = hoursIn(cellsAt.find(c => c.at === at)?.cell);
               if (v === null) return;
               out[iso(d)] = v;
               found++;
            });
            if (found === 7) return out;
         }
      }
      // The row: the nearest ancestor holding at least 7 "<n>h" values
      const hourCells = root => [...root.querySelectorAll('*')].filter(el => !el.children.length && /^\s*\d+(?:[.,]\d+)?\s*h\s*$/i.test(el.textContent));
      let row = label.closest('tr') || label.parentElement;
      while (row && hourCells(row).length < 7) row = row.parentElement;
      if (!row) return null;
      const values = hourCells(row).map(el => parseFloat(el.textContent.replace(',', '.')));
      if (values.length !== 7) return null; // not sure which value is which day: better nothing than wrong
      const out = {};
      values.forEach((v, i) => {
         const d = new Date(`${weekStart}T12:00`);
         d.setDate(d.getDate() + i);
         out[iso(d)] = v;
      });
      return out;
   }

   async function reportEntered(weeks = 4) {
      const days = {};
      for (let w = 0; w < weeks; w++) {
         const d = new Date(`${mondayOf(today)}T12:00`);
         d.setDate(d.getDate() - 7 * w);
         const monday = iso(d);
         const totals = dayTotals(await bipm(`/Timesheet/GridPartial?weekStart=${monday}`, { method: 'GET' }), monday);
         if (!totals) return null;
         Object.assign(days, totals);
      }
      Object.keys(days).forEach(k => k > today && delete days[k]);
      await tracker('/api/bipm/entered', { days });
      return days;
   }

   async function scheduleStart(date) {
      if (date === today) {
         try {
            const r = await bipm('/Timesheet/GetDefaultScheduleDate', { method: 'GET' });
            const d = r?.scheduleDate ? new Date(r.scheduleDate) : null;
            if (d && !Number.isNaN(d.getTime())) return d;
         } catch {}
      }
      return new Date(`${date}T09:00`);
   }

   /* Guess a BIPM project from the tracker project name */

   // The first word (usually the client) counts most; among equal matches the name with the fewest extra words wins.
   const STOP = new Set(['the', 'and', 'for', 'with', 'hours', 'project', '2024', '2025', '2026', '2027']);
   const words = s => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(w => w.length > 2 && !STOP.has(w));
   function guessProject(name, projects) {
      const want = [...new Set(words(name))];
      if (!want.length) return null;
      let best = null;
      let bestScore = 0;
      projects.forEach(p => {
         const have = words(p.text);
         const hits = want.reduce((s, w, i) => s + (have.includes(w) ? (i === 0 ? 3 : 1) : 0), 0);
         if (!hits) return;
         const score = hits - 0.05 * have.filter(w => !want.includes(w)).length;
         if (score > bestScore) (best = p), (bestScore = score);
      });
      return bestScore >= 2 ? best : null;
   }

   /* UI */

   const css = `
      #${ID}{position:fixed;inset:0;z-index:100000;background:rgba(25,28,52,.45);display:flex;align-items:flex-start;justify-content:center;padding:32px 16px;overflow:auto;font-family:inherit}
      #${ID} .ttb-panel{background:#fff;border-radius:12px;box-shadow:0 20px 60px rgba(0,0,0,.25);width:min(1100px,100%);display:flex;flex-direction:column;max-height:calc(100vh - 64px)}
      #${ID} .ttb-head{display:flex;align-items:center;gap:12px;padding:18px 22px;border-bottom:1px solid #eef0f4}
      #${ID} .ttb-head h2{margin:0;font-size:17px;font-weight:700;color:#191c34;flex:1}
      #${ID} .ttb-nav{display:flex;align-items:center;gap:6px}
      #${ID} .ttb-nav input{border:1px solid #dbdfe9;border-radius:6px;padding:6px 8px;font:inherit;font-size:13px}
      #${ID} .ttb-x{border:0;background:none;font-size:22px;line-height:1;color:#7e8299;cursor:pointer;padding:4px 8px}
      #${ID} .ttb-btn{border:1px solid #dbdfe9;background:#f9f9f9;border-radius:6px;padding:6px 12px;font:inherit;font-size:13px;cursor:pointer;color:#191c34}
      #${ID} .ttb-btn:hover{background:#f1f1f4}
      #${ID} .ttb-btn.is-primary{background:#1b5da8;border-color:#1b5da8;color:#fff;font-weight:600;padding:9px 18px}
      #${ID} .ttb-btn.is-primary:hover{background:#174f8f}
      #${ID} .ttb-btn[disabled]{opacity:.5;cursor:default}
      #${ID} .ttb-body{overflow:auto;padding:6px 22px 10px}
      #${ID} table{width:100%;border-collapse:collapse;font-size:13px}
      #${ID} th{font-size:11px;text-transform:uppercase;letter-spacing:.04em;color:#7e8299;text-align:left;padding:10px 6px;border-bottom:1px solid #eef0f4;font-weight:600}
      #${ID} td{padding:9px 6px;border-bottom:1px solid #f3f4f7;vertical-align:top}
      #${ID} td input[type=text],#${ID} td input[type=number],#${ID} td textarea{width:100%;box-sizing:border-box;border:1px solid #dbdfe9;border-radius:6px;padding:6px 8px;font:inherit;font-size:13px}
      #${ID} td textarea{resize:vertical;min-height:32px;margin-top:6px;color:#5e6278}
      #${ID} td input[type=number]{width:74px}
      #${ID} .ttb-from{font-size:11px;color:#7e8299;margin-bottom:4px}
      #${ID} .ttb-task{width:40%}
      #${ID} .ttb-proj{width:34%;min-width:240px}
      #${ID} td:first-child{width:24px;padding-top:12px}
      #${ID} .ttb-guess{font-size:11px;color:#b5850b;margin-top:4px}
      #${ID} .ttb-state{font-size:12px;white-space:nowrap;color:#7e8299;min-width:120px}
      #${ID} .ttb-state.is-ok{color:#17a34a;font-weight:600}
      #${ID} .ttb-state.is-err{color:#d6204e;white-space:normal}
      #${ID} .ttb-state.is-busy{color:#1b5da8}
      #${ID} tr.is-sent td{opacity:.6}
      #${ID} tr.is-sent td.ttb-state{opacity:1}
      #${ID} .ttb-link{border:0;background:none;color:#1b5da8;cursor:pointer;padding:0;font:inherit;font-size:11px;text-decoration:underline;display:block;margin-top:3px}
      #${ID} .ttb-foot{display:flex;align-items:center;gap:14px;padding:14px 22px;border-top:1px solid #eef0f4;background:#fafbfc;border-radius:0 0 12px 12px}
      #${ID} .ttb-foot label{font-size:13px;color:#3f4254;display:flex;gap:6px;align-items:center}
      #${ID} .ttb-total{flex:1;font-size:13px;color:#3f4254}
      #${ID} .ttb-msg{padding:28px 6px;color:#7e8299;font-size:14px}
      #${ID} .ttb-msg.is-err{color:#d6204e}
      #${ID} .ttb-warn{font-size:11px;color:#d6204e;margin-top:4px}
      #${ID} .select2-container{width:100%!important}
      #${ID} .ttb-pending{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:10px 22px;background:#fff8e6;border-bottom:1px solid #f6e3b0;font-size:12px;color:#8a6100}
      #${ID} .ttb-pending:empty{display:none}
      #${ID} .ttb-chip{border:1px solid #f0cf7a;background:#fff;border-radius:999px;padding:4px 10px;font:inherit;font-size:12px;color:#5c4100;cursor:pointer}
      #${ID} .ttb-chip:hover{background:#fff1c9}
   `;

   let rows = [];
   let projects = [];
   let date = today;
   let sending = false;
   const ui = new Map(); // taskId -> { tr, check, title, desc, hours, select, state }

   const pendingBar = h('div', { class: 'ttb-pending' });

   async function loadPending() {
      try {
         const { days } = await tracker(`/api/bipm/pending?today=${today}`);
         const others = days.filter(d => d.date !== date);
         pendingBar.replaceChildren();
         if (!others.length) return;
         pendingBar.append(h('span', {}, 'Not entered yet:'));
         others.forEach(d => pendingBar.append(h('button', { class: 'ttb-chip', type: 'button', onclick: () => !sending && load(d.date) },
            `${new Date(`${d.date}T12:00`).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })} · ${d.count} task${d.count > 1 ? 's' : ''} (${fmtH(d.hours)})`)));
      } catch {
         pendingBar.replaceChildren();
      }
   }

   const root = h('div', { id: ID });
   root.append(h('style', {}, css));
   const body = h('div', { class: 'ttb-body' });
   const total = h('div', { class: 'ttb-total' });
   const closeAfter = h('input', { type: 'checkbox', checked: true });
   const sendBtn = h('button', { class: 'ttb-btn is-primary', type: 'button', onclick: () => send() }, 'Send to timesheet');
   const dateInput = h('input', { type: 'date', value: date, onchange: e => e.target.value && load(e.target.value) });
   const shift = n => {
      const d = new Date(`${date}T12:00`);
      d.setDate(d.getDate() + n);
      if (n !== 0) while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + Math.sign(n));
      load(iso(d));
   };
   const panel = h('div', { class: 'ttb-panel' },
      h('div', { class: 'ttb-head' },
         h('h2', {}, 'Send tracked tasks to the timesheet'),
         h('div', { class: 'ttb-nav' },
            h('button', { class: 'ttb-btn', type: 'button', title: 'Previous day', onclick: () => shift(-1) }, '‹'),
            dateInput,
            h('button', { class: 'ttb-btn', type: 'button', title: 'Next day', onclick: () => shift(1) }, '›'),
            h('button', { class: 'ttb-btn', type: 'button', onclick: () => load(today) }, 'Today')),
         h('button', { class: 'ttb-x', type: 'button', title: 'Close', onclick: () => closePanel() }, '×')),
      pendingBar,
      body,
      h('div', { class: 'ttb-foot' },
         total,
         h('label', {}, closeAfter, 'Close each task after entering it'),
         sendBtn));
   root.append(panel);
   root.addEventListener('mousedown', e => e.target === root && !sending && closePanel());
   document.body.append(root);

   let changed = false;
   function closePanel() {
      root.remove();
      if (changed) location.reload();
   }

   function message(text, isErr) {
      body.replaceChildren(h('div', { class: `ttb-msg${isErr ? ' is-err' : ''}` }, text));
      sendBtn.disabled = true;
      total.textContent = '';
   }

   async function load(d) {
      date = d;
      dateInput.value = d;
      message('Loading…');
      try {
         if (!projects.length) projects = await loadBipmProjects();
         rows = (await tracker(`/api/bipm/day?date=${d}`)).rows;
      } catch (err) {
         return message(err.message, true);
      }
      render();
      loadPending();
   }

   const isDone = r => !!r.sent && r.sent.stage !== 'created';

   function render() {
      ui.forEach(u => u.select && jq && jq(u.select).data('select2') && jq(u.select).select2('destroy'));
      ui.clear();
      if (!rows.length) return message(`Nothing tracked on ${fmtDay(date)}.`);
      const tbody = h('tbody');
      rows.forEach(r => {
         const done = isDone(r);
         const check = h('input', { type: 'checkbox', checked: !done, disabled: done, onchange: updateTotal });
         const title = h('input', { type: 'text', value: r.sent?.title || r.title, disabled: done || r.sent?.requestId });
         const desc = h('textarea', { rows: 1, placeholder: 'Description (optional)', value: r.description, disabled: done || r.sent?.requestId });
         const hours = h('input', { type: 'number', step: '0.25', min: '0', value: r.sent?.hours || r.hours, disabled: done, oninput: updateTotal });
         const select = h('select', { class: 'form-select form-select-sm', disabled: done || r.sent?.requestId }, h('option', { value: '' }, 'Pick the BIPM project…'),
            projects.map(p => h('option', { value: p.id }, p.text)));
         const guess = !r.bipmProjectId && !r.sent ? guessProject(r.projectName, projects) : null;
         select.value = r.bipmProjectId || guess?.id || '';
         const guessNote = guess ? h('div', { class: 'ttb-guess' }, 'Best guess. Check it, it will be remembered.') : null;
         const state = h('td', { class: 'ttb-state' });
         const tr = h('tr', { class: done ? 'is-sent' : '' },
            h('td', {}, check),
            h('td', { class: 'ttb-task' }, h('div', { class: 'ttb-from' }, r.projectName), title, desc, r.running ? h('div', { class: 'ttb-warn' }, 'Timer still running: hours will be what is tracked now.') : null),
            h('td', { class: 'ttb-proj' }, select, guessNote),
            h('td', {}, hours),
            state);
         tbody.append(tr);
         const u = { r, tr, check, title, desc, hours, select, state, guessNote };
         ui.set(r.taskId, u);
         setState(u);
      });
      body.replaceChildren(h('table', {},
         h('thead', {}, h('tr', {}, h('th', {}, ''), h('th', {}, 'Task'), h('th', {}, 'BIPM project'), h('th', {}, 'Hours'), h('th', {}, 'Status'))),
         tbody));
      if (jq?.fn?.select2) {
         ui.forEach(u => {
            jq(u.select).select2({ dropdownParent: jq(root), width: '100%', placeholder: 'Pick the BIPM project…' })
               .on('change', () => u.guessNote && (u.guessNote.textContent = ''));
         });
      }
      updateTotal();
   }

   function setState(u, text, kind) {
      const r = u.r;
      u.state.className = 'ttb-state';
      u.state.replaceChildren();
      if (text) {
         u.state.classList.add(`is-${kind}`);
         u.state.textContent = text;
         return;
      }
      if (!r.sent) return (u.state.textContent = 'Not entered yet');
      const label = r.sent.stage === 'closed' ? 'Entered and closed' : r.sent.stage === 'saved' ? 'Entered (not closed)' : 'Created, hours not saved';
      u.state.classList.add(r.sent.stage === 'created' ? 'is-err' : 'is-ok');
      u.state.append(`${label} · ${fmtH(r.sent.hours)}`);
      if (r.sent.stage !== 'created' && Math.abs(r.sent.hours - r.hours) >= 0.25) u.state.append(h('div', { class: 'ttb-warn' }, `Tracker now says ${fmtH(r.hours)}`));
      u.state.append(h('button', {
         class: 'ttb-link', type: 'button', title: 'Only resets the tracker\'s note, nothing is changed in BIPM',
         onclick: async () => {
            if (!confirm('Mark this task as not entered? Nothing is deleted in BIPM, so delete it there first if it should go.')) return;
            await tracker('/api/bipm/sent', { taskId: r.taskId, date, clear: true });
            load(date);
         }
      }, 'Mark as not entered'));
   }

   function updateTotal() {
      const picked = [...ui.values()].filter(u => u.check.checked);
      const sum = picked.reduce((s, u) => s + (parseFloat(u.hours.value) || 0), 0);
      const all = rows.reduce((s, r) => s + (r.sent && r.sent.stage !== 'created' ? r.sent.hours : 0), 0);
      total.textContent = `${fmtDay(date)} · ${picked.length} to send (${fmtH(sum)})${all ? ` · already entered ${fmtH(all)}` : ''}`;
      sendBtn.disabled = sending || !picked.length;
      sendBtn.textContent = picked.length ? `Send ${picked.length} task${picked.length > 1 ? 's' : ''}` : 'Send to timesheet';
   }

   async function send() {
      const picked = [...ui.values()].filter(u => u.check.checked);
      for (const u of picked) {
         if (!u.select.value && !u.r.sent?.requestId) return setState(u, 'Pick a BIPM project', 'err');
         if (!u.title.value.trim()) return setState(u, 'Needs a title', 'err');
         if (!(parseFloat(u.hours.value) > 0)) return setState(u, 'Needs hours', 'err');
      }
      if (!picked.length || !token()) return alert('Could not find the BIPM security token on this page. Reload the timesheet page and try again.');
      sending = true;
      updateTotal();
      changed = true;
      let start = await scheduleStart(date);
      let failed = 0;

      for (const u of picked) {
         const r = u.r;
         const hours = Math.round(parseFloat(u.hours.value) * 4) / 4;
         const title = u.title.value.trim();
         const projectId = u.select.value;
         let requestId = r.sent?.requestId || null;
         try {
            if (r.projectId && projectId && projectId !== r.bipmProjectId) {
               await tracker('/api/bipm/map', { projectId: r.projectId, bipmProjectId: projectId });
               rows.forEach(x => x.projectId === r.projectId && (x.bipmProjectId = projectId));
            }

            if (!requestId) {
               setState(u, 'Creating task…', 'busy');
               const before = await weekRequestIds(date);
               const res = await bipm('/Timesheet/CreateTask', {
                  json: { projectId, title, description: u.desc.value.trim(), scheduleDate: isoLocal(start), estimatedHours: hours }
               });
               if (!res || res.success === false) throw new Error(res?.message || 'BIPM refused the task');
               requestId = res.requestId || res.data?.requestId || res.id || res.data?.id || null;
               if (!requestId) {
                  const fresh = [...(await weekRequestIds(date))].filter(id => !before.has(id));
                  if (fresh.length !== 1) throw new Error('Task created, but could not find it in the grid. Enter its hours by hand.');
                  requestId = fresh[0];
               }
               r.sent = { requestId, stage: 'created', hours, title };
               await tracker('/api/bipm/sent', { taskId: r.taskId, date, requestId, stage: 'created', hours, title });
            }

            setState(u, 'Saving hours…', 'busy');
            const saved = await bipm('/Timesheet/SaveEntries', { json: [{ entryId: null, requestId, workDate: date, durationMinutes: hours }] });
            const result = saved?.results?.[0];
            if (!saved?.success || !result?.success) throw new Error(result?.message || saved?.message || 'BIPM did not save the hours');
            r.sent = { requestId, stage: 'saved', hours, title };
            await tracker('/api/bipm/sent', { taskId: r.taskId, date, requestId, stage: 'saved', hours, title });

            if (closeAfter.checked) {
               setState(u, 'Closing…', 'busy');
               const closed = await bipm('/Timesheet/MarkTaskDone', { form: { requestId } });
               if (closed && closed.success === false) throw new Error(closed.message || 'BIPM did not close the task');
               r.sent.stage = 'closed';
               await tracker('/api/bipm/sent', { taskId: r.taskId, date, requestId, stage: 'closed', hours, title });
            }
            start = new Date(start.getTime() + hours * 3600000);
            u.check.checked = false;
            setState(u);
         } catch (err) {
            failed++;
            setState(u, err.message, 'err');
         }
         updateTotal();
      }

      sending = false;
      if (!failed) {
         await load(date);
         reportEntered().catch(() => {});
         body.prepend(h('div', { class: 'ttb-msg', style: 'padding:14px 6px;color:#17a34a' }, `Done. Close this panel to see the timesheet updated.`));
      } else updateTotal();
   }

   load(date);
   // In the background: tell Workdesk what is entered for the last weeks (for its "Timesheet check")
   reportEntered().catch(() => {});
})();
