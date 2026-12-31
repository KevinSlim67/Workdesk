/* Workdesk → Microsoft Planner (one-way).
   Loaded by the "Update Planner" bookmark while the plan's Board view is open and you are signed in.
   It does what you would do by hand, through Planner's own screens: filter the board to the card, open it,
   set title, bucket, labels, priority, due date and notes, close it. Cards of other people are never opened. */
(() => {
   'use strict';

   const TRACKER = new URL(document.currentScript ? document.currentScript.src : 'http://localhost:4877/planner.js').origin;
   const ID = 'tt-planner';

   if (!/(^|\.)planner\.cloud\.microsoft$/i.test(location.hostname)) {
      alert('Open your plan on planner.cloud.microsoft (Board view), then click the bookmark again.');
      return;
   }
   document.getElementById(ID)?.remove();

   /* Small helpers */

   const sleep = ms => new Promise(r => setTimeout(r, ms));
   const q = (s, r = document) => r.querySelector(s);
   const qa = (s, r = document) => [...r.querySelectorAll(s)];
   const txt = el => (el?.innerText || el?.textContent || '').replace(/\s+/g, ' ').trim();
   const same = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();

   async function waitFor(fn, timeout = 6000) {
      const end = Date.now() + timeout;
      while (Date.now() < end) {
         const v = fn();
         if (v) return v;
         await sleep(100);
      }
      return null;
   }

   function setValue(input, value) {
      const proto = input instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto, 'value').set.call(input, value);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
   }

   function key(el, k) {
      const codes = { Enter: 13, Escape: 27, Tab: 9 };
      ['keydown', 'keypress', 'keyup'].forEach(type => el.dispatchEvent(new KeyboardEvent(type, { key: k, code: k, keyCode: codes[k] || 0, which: codes[k] || 0, bubbles: true, cancelable: true })));
   }

   class Stop extends Error {}
   class Missing extends Stop {}
   const fail = msg => {
      throw new Stop(msg);
   };

   /* Tracker */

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

   /* Planner screens */

   const me = () => (q('#O365_MainLink_Me')?.getAttribute('aria-label') || '').replace(/^Account manager for\s*/i, '').trim();
   const board = () => q('[data-testid="taskBoardView"]');
   const dialog = () => q('[data-testid="task-details-dialog"]');

   async function setFilter(text) {
      let box = q('[data-testid="keyword-filter-search-box"]');
      if (!box && text) {
         q('[data-testid="keyword-filter"] button')?.click();
         box = await waitFor(() => q('[data-testid="keyword-filter-search-box"]'), 3000);
         if (!box) fail('Could not open Planner\'s "Filter by keywords" box.');
      }
      if (!box) return;
      if (box.value === text) return;
      setValue(box, text);
      await sleep(700);
   }

   async function closeDialog() {
      const d = dialog();
      if (!d) return;
      // Let any field that is still focused save first
      document.activeElement?.blur?.();
      await sleep(300);
      q('[data-testid="task-editor-dismiss-button"]', d)?.click();
      await waitFor(() => !dialog(), 4000);
   }

   async function findCard(cardId, titles) {
      let el = document.getElementById(cardId);
      for (const t of titles.filter(Boolean)) {
         if (el) break;
         await setFilter(t);
         el = await waitFor(() => document.getElementById(cardId), 3000);
         if (!el) {
            // Titles with punctuation can filter badly; try the first few words
            const short = t.split(/\s+/).slice(0, 3).join(' ');
            if (short !== t) {
               await setFilter(short);
               el = await waitFor(() => document.getElementById(cardId), 3000);
            }
         }
      }
      return el;
   }

   async function openCard(cardId, titles) {
      await closeDialog();
      const card = await findCard(cardId, titles);
      if (!card) throw new Missing('This card is no longer on the board (deleted, or renamed in Planner).');
      q('[data-testid="task-card-content"]', card)?.click();
      const d = await waitFor(() => dialog() && location.pathname.includes(`/task/${cardId}`) && dialog(), 6000);
      if (!d) fail('The card did not open.');
      await waitFor(() => q('[data-testid="task-editor-title-input"]', d)?.value, 3000);
      return d;
   }

   async function createCard(title) {
      await closeDialog();
      await setFilter('');
      const cols = qa('[data-testid="task-board-column"]');
      const titleOf = c => txt(q('[data-testid="task-board-column-title-section"]', c));
      const col = cols.find(c => titleOf(c).startsWith(me())) || cols.find(c => /^No bucket/i.test(titleOf(c))) || cols.find(c => q('[data-testid="addTaskButton"]', c));
      if (!col) fail('No column with an "Add task" button on this board.');
      q('[data-testid="addTaskButton"]', col).click();
      const input = await waitFor(() => q('[data-testid="task-board-add-card-control"] [data-testid="input-field-input"]', col), 4000);
      if (!input) fail('Planner\'s "Add task" form did not open.');
      const before = new Set(qa('[data-testid="task-board-card"]').map(c => c.id));
      setValue(input, title);
      await sleep(200);
      q('[data-testid="add-task-card-submit-button"]', col)?.click();
      const card = await waitFor(() => qa('[data-testid="task-board-card"]', col).find(c => !before.has(c.id) && !/^LOCAL/i.test(c.id) && c.getAttribute('aria-label') === title), 12000);
      const formInput = q('[data-testid="task-board-add-card-control"] [data-testid="input-field-input"]', col);
      if (formInput) {
         formInput.focus();
         key(formInput, 'Escape');
         await sleep(300);
      }
      if (!card) fail('Planner did not confirm the new card. Check the board before trying again, so it is not created twice.');
      return card.id;
   }

   async function pickDropdown(d, label, choices) {
      const btn = () => q(`button[role="combobox"][aria-label="${label}"]`, d);
      if (!btn()) fail(`The ${label} field was not found on the card.`);
      if (choices.some(c => same(txt(btn()), c))) return txt(btn());
      btn().click();
      const options = () => qa('[data-testid="dropdown-option"]');
      const opts = await waitFor(() => (options().length ? options() : null), 3000);
      const opt = choices.map(c => (opts || []).find(o => same(txt(o), c))).find(Boolean);
      if (!opt) {
         key(btn(), 'Escape');
         await sleep(200);
         return null;
      }
      opt.click();
      await waitFor(() => same(txt(btn()), txt(opt)), 3000);
      return txt(btn());
   }

   const cardLabels = d => qa('[data-testid="editable-label-button"]', d).map(txt);

   // The plan's labels, read once per run from the label picker, so labels that don't exist are never searched for
   let knownLabels = null;
   async function loadKnownLabels(d) {
      if (knownLabels) return;
      const input = q('[data-testid="label-picker-search-input"]', d);
      if (!input) return;
      input.focus();
      input.click();
      setValue(input, '');
      const opts = await waitFor(() => {
         const o = qa('[data-testid="floating-picker-suggestion-option"]');
         return o.length ? o : null;
      }, 2500);
      if (opts) knownLabels = new Set([...opts.map(txt), ...cardLabels(d)].map(l => l.toLowerCase()));
      input.blur();
      await sleep(200);
   }

   async function addLabel(d, name) {
      if (cardLabels(d).some(l => same(l, name))) return true;
      if (knownLabels && !knownLabels.has(String(name).toLowerCase())) return false;
      const input = q('[data-testid="label-picker-search-input"]', d);
      if (!input) fail('The label picker was not found on the card.');
      input.focus();
      setValue(input, name);
      const opt = await waitFor(() => qa('[data-testid="floating-picker-suggestion-option"]').find(o => same(txt(o), name)), 2500);
      if (!opt) {
         setValue(input, '');
         return false;
      }
      (q('[data-testid="suggestions-item-button"]', opt) || opt).click();
      const ok = await waitFor(() => cardLabels(d).some(l => same(l, name)), 3000);
      setValue(input, '');
      return !!ok;
   }

   async function removeLabel(d, name) {
      const btn = qa('[data-testid="editable-label-button-cancel"]', d).find(b => same((b.getAttribute('aria-label') || '').replace(/^Remove\s+/i, ''), name));
      if (!btn) return;
      btn.click();
      await waitFor(() => !cardLabels(d).some(l => same(l, name)), 3000);
   }

   // Planner shows dates in the browser's own order (e.g. 12/30/2026 or 30/12/2026); type it that way.
   function formatDate(iso) {
      const [y, m, d] = iso.split('-').map(Number);
      const parts = new Intl.DateTimeFormat(navigator.language, { year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(new Date(y, m - 1, d));
      return parts.map(p => (p.type === 'literal' ? p.value : p.type === 'year' ? String(y) : p.type === 'month' ? String(m) : p.type === 'day' ? String(d) : '')).join('');
   }

   async function setDue(d, iso) {
      const input = q('input[data-testid="date-picker"][aria-label="Due date"]', d);
      if (!input) fail('The due date field was not found on the card.');
      const want = formatDate(iso);
      const digits = s => (s.match(/\d+/g) || []).map(Number).join('/');
      if (digits(input.value) === digits(want)) return;
      input.focus();
      setValue(input, want);
      key(input, 'Enter');
      input.blur();
      await sleep(500);
      const now = q('input[data-testid="date-picker"][aria-label="Due date"]', d)?.value || '';
      if (digits(now) !== digits(want)) fail(`Planner did not take the due date ${want} (shows "${now}").`);
   }

   async function setNotes(d, text) {
      const editor = q('[data-notes-content="true"]', d);
      if (!editor) fail('The notes box was not found on the card.');
      if (editor.innerText.replace(/\s+$/, '') === text) return;
      editor.focus();
      document.execCommand('selectAll', false);
      const lines = text.split('\n');
      lines.forEach((line, i) => {
         if (i) document.execCommand('insertParagraph', false);
         if (line) document.execCommand('insertText', false, line);
      });
      await sleep(200);
      editor.blur();
      await sleep(400);
      const show = q('[data-testid="task-editor-show-on-card-checkbox"]', d);
      if (show && !show.checked) {
         show.click();
         await sleep(300);
      }
   }

   async function setTitle(d, title) {
      const input = q('[data-testid="task-editor-title-input"]', d);
      if (!input || input.value === title) return;
      input.focus();
      setValue(input, title);
      input.blur();
      await sleep(300);
   }

   async function ensureAssigned(d) {
      const btn = q('[data-testid="assignment-control-button-assign"]', d);
      const name = me();
      if (!btn || !name || (btn.getAttribute('aria-label') || '').includes(name)) return;
      btn.click();
      const opt = await waitFor(() => qa('[data-testid="assignment-control-popover-surface"] [data-testid="user-suggestion"]').find(b => q('[role="img"]', b)?.getAttribute('aria-label') === name), 4000);
      if (opt) opt.click();
      await sleep(500);
      const pop = q('[data-testid="assignment-control-popover-surface"]');
      if (pop) {
         key(q('input', pop) || pop, 'Escape');
         await sleep(300);
      }
   }

   async function applyItem(it, statusLabels, onStep) {
      const w = it.want;
      let cardId = it.cardId;
      if (!cardId) {
         onStep('Creating card…');
         cardId = await createCard(w.title);
         await tracker('/api/planner/done', { itemId: it.itemId, cardId, hash: null, title: w.title });
      }
      onStep('Opening card…');
      const d = await openCard(cardId, [it.lastTitle, w.title]);
      const notes = [];
      await ensureAssigned(d);
      await setTitle(d, w.title);
      onStep('Bucket…');
      const bucket = await pickDropdown(d, 'Bucket', w.bucket === 'Pending' && w.projectLabel ? [`${w.projectLabel} - Pending`, 'Pending'] : [w.bucket]);
      if (!bucket) notes.push(`no "${w.bucket}" bucket`);
      onStep('Labels…');
      await loadKnownLabels(d);
      for (const l of cardLabels(d)) if (statusLabels.some(s => same(s, l)) && !same(l, w.statusLabel)) await removeLabel(d, l);
      if (w.statusLabel && !(await addLabel(d, w.statusLabel))) notes.push(`no "${w.statusLabel}" label`);
      if (w.projectLabel) await addLabel(d, w.projectLabel);
      document.activeElement?.blur?.();
      await sleep(300);
      if (!dialog()) fail('The card closed unexpectedly.');
      if (w.priority) {
         onStep('Priority…');
         if (!(await pickDropdown(d, 'Priority', [w.priority]))) notes.push(`priority not set`);
      }
      if (w.due) {
         onStep('Due date…');
         await setDue(d, w.due);
      }
      if (w.notes) {
         onStep('Notes…');
         await setNotes(d, w.notes);
      }
      // Last, because a completed card leaves the assignee's queue: Status "Completed" for closed items,
      // and back to "Not started" if the item was reopened in the tracker
      const progress = q('button[role="combobox"][aria-label="Status"]', d);
      if (w.progress) {
         onStep('Marking as completed…');
         if (!(await pickDropdown(d, 'Status', [w.progress]))) notes.push('status not set to Completed');
      } else if (progress && same(txt(progress), 'Completed')) {
         onStep('Reopening…');
         await pickDropdown(d, 'Status', ['Not started', 'In progress']);
      }
      await closeDialog();
      await tracker('/api/planner/done', { itemId: it.itemId, cardId, hash: it.hash, title: w.title });
      return { cardId, notes };
   }

   /* Panel */

   const css = `
      #${ID}{position:fixed;top:72px;right:20px;z-index:2147483000;width:min(560px,calc(100vw - 40px));max-height:calc(100vh - 100px);display:flex;flex-direction:column;background:#fff;border-radius:12px;box-shadow:0 16px 48px rgba(0,0,0,.28);font-family:"Segoe UI",system-ui,sans-serif;color:#242424;font-size:13px}
      #${ID} *{box-sizing:border-box}
      #${ID} .ttp-head{display:flex;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid #eee}
      #${ID} .ttp-head h2{margin:0;font-size:15px;font-weight:600;flex:1}
      #${ID} .ttp-x{border:0;background:none;font-size:20px;line-height:1;color:#666;cursor:pointer;padding:2px 6px}
      #${ID} .ttp-body{overflow:auto;padding:6px 16px}
      #${ID} .ttp-row{display:grid;grid-template-columns:20px 1fr auto;gap:8px;padding:10px 0;border-bottom:1px solid #f2f2f2;align-items:start}
      #${ID} .ttp-row:last-child{border-bottom:0}
      #${ID} .ttp-from{font-size:11px;color:#777}
      #${ID} .ttp-title{font-weight:600;margin:1px 0 4px}
      #${ID} .ttp-chips{display:flex;flex-wrap:wrap;gap:4px}
      #${ID} .ttp-chip{background:#f0f4fa;border-radius:4px;padding:1px 6px;font-size:11px;color:#333}
      #${ID} .ttp-chip.is-new{background:#e8f4ea;color:#155724}
      #${ID} .ttp-state{font-size:12px;color:#777;text-align:right;min-width:110px}
      #${ID} .ttp-state.is-ok{color:#107c10;font-weight:600}
      #${ID} .ttp-state.is-err{color:#c50f1f;text-align:left;grid-column:2/4}
      #${ID} .ttp-state.is-busy{color:#5b5fc7}
      #${ID} .ttp-foot{display:flex;align-items:center;gap:10px;padding:12px 16px;border-top:1px solid #eee;background:#fafafa;border-radius:0 0 12px 12px}
      #${ID} .ttp-foot span{flex:1;color:#555}
      #${ID} .ttp-btn{border:1px solid #d1d1d1;background:#fff;border-radius:6px;padding:6px 12px;font:inherit;cursor:pointer}
      #${ID} .ttp-btn.is-primary{background:#5b5fc7;border-color:#5b5fc7;color:#fff;font-weight:600}
      #${ID} .ttp-btn[disabled]{opacity:.5;cursor:default}
      #${ID} .ttp-msg{padding:18px 0;color:#666}
      #${ID} .ttp-msg.is-err{color:#c50f1f}
      #${ID} .ttp-fix{display:block;margin-top:6px;border:1px solid #5b5fc7;background:#fff;color:#5b5fc7;border-radius:6px;padding:4px 10px;font:inherit;font-size:12px;font-weight:600;cursor:pointer}
      #${ID} .ttp-toggle{font-size:12px;color:#555;display:flex;gap:6px;align-items:center;padding:8px 0 2px}
   `;

   function h(tag, attrs = {}, ...kids) {
      const el = document.createElement(tag);
      Object.entries(attrs).forEach(([k, v]) => {
         if (v == null || v === false) return;
         if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
         else if (k === 'class') el.className = v;
         else if (k in el) el[k] = v;
         else el.setAttribute(k, v === true ? '' : v);
      });
      kids.flat().forEach(c => c != null && c !== false && el.append(c.nodeType ? c : String(c)));
      return el;
   }

   let items = [];
   let statusLabels = [];
   let running = false;
   const rows = new Map();
   const body = h('div', { class: 'ttp-body' });
   const footText = h('span');
   const showAll = h('input', { type: 'checkbox', onchange: () => render() });
   const applyBtn = h('button', { class: 'ttp-btn is-primary', type: 'button', onclick: () => apply() }, 'Apply');
   const reorderBtn = h('button', { class: 'ttp-btn', type: 'button', title: 'Experimental: drags your Workdesk cards on this board into the order set in Workdesk. Only cards Workdesk created or linked move, each within its own column.', onclick: () => reorder() }, 'Reorder cards');
   const root = h('div', { id: ID },
      h('style', {}, css),
      h('div', { class: 'ttp-head' }, h('h2', {}, 'Update Planner from Workdesk'), h('button', { class: 'ttp-x', type: 'button', title: 'Close', onclick: () => !running && root.remove() }, '×')),
      body,
      h('div', { class: 'ttp-foot' }, footText, h('button', { class: 'ttp-btn', type: 'button', onclick: () => !running && load() }, 'Refresh'), reorderBtn, applyBtn));
   document.body.append(root);

   const message = (text, err) => {
      body.replaceChildren(h('div', { class: `ttp-msg${err ? ' is-err' : ''}` }, text));
      applyBtn.disabled = true;
      footText.textContent = '';
   };

   async function load() {
      if (!board()) return message('Open the plan\'s Board view, then click the bookmark again.', true);
      message('Loading…');
      try {
         const data = await tracker('/api/planner/items');
         // In progress first, then by priority (Urgent, Important, Medium, Low, none), then nearest due date
         const rank = it => (it.want.bucket === 'In Progress' ? 0 : 10) + (['Urgent', 'Important', 'Medium', 'Low'].indexOf(it.want.priority) + 1 || 5);
         // An order set by dragging in Workdesk (My work → On Planner) comes first
         const manual = it => (Number.isFinite(it.order) ? it.order : 1e9);
         items = data.items.filter(i => !i.finished).sort((a, b) => manual(a) - manual(b) || rank(a) - rank(b) || (a.want.due || '9999').localeCompare(b.want.due || '9999') || a.want.title.localeCompare(b.want.title));
         statusLabels = data.statusLabels;
      } catch (err) {
         return message(err.message, true);
      }
      render();
   }

   function render() {
      rows.clear();
      if (!items.length) return message('No work items are set to have a Planner card yet. In the tracker, open a work item and tick “Keep a card for this on Planner”.');
      const list = items.filter(i => showAll.checked || !i.synced);
      const kids = list.map(it => {
         const w = it.want;
         const check = h('input', { type: 'checkbox', checked: !it.synced, onchange: updateFoot });
         const state = h('div', { class: 'ttp-state' }, it.synced ? 'Up to date' : it.cardId ? 'Will update' : 'New card');
         if (it.synced) state.classList.add('is-ok');
         const chips = [
            !it.cardId ? h('span', { class: 'ttp-chip is-new' }, 'Create') : null,
            h('span', { class: 'ttp-chip' }, `Bucket: ${w.bucket}`),
            w.statusLabel ? h('span', { class: 'ttp-chip' }, w.statusLabel) : null,
            w.progress ? h('span', { class: 'ttp-chip' }, 'Status: Completed') : null,
            w.priority ? h('span', { class: 'ttp-chip' }, w.priority) : null,
            w.due ? h('span', { class: 'ttp-chip' }, `Due ${w.due}`) : null,
            w.notes ? h('span', { class: 'ttp-chip', title: w.notes }, w.notes.replace(/\n/g, ' · ').slice(0, 60)) : null
         ];
         const row = h('div', { class: 'ttp-row' }, check, h('div', {}, h('div', { class: 'ttp-from' }, it.projectName), h('div', { class: 'ttp-title' }, w.title), h('div', { class: 'ttp-chips' }, chips)), state);
         rows.set(it.itemId, { it, check, state });
         return row;
      });
      const synced = items.filter(i => i.synced).length;
      body.replaceChildren(...[
         ...(kids.length ? kids : [h('div', { class: 'ttp-msg' }, 'Everything is up to date on Planner.')]),
         synced ? h('label', { class: 'ttp-toggle' }, showAll, `Show the ${synced} card${synced > 1 ? 's' : ''} already up to date`) : null
      ].filter(Boolean));
      updateFoot();
   }

   function updateFoot() {
      const n = [...rows.values()].filter(r => r.check.checked).length;
      footText.textContent = n ? `${n} card${n > 1 ? 's' : ''} to update` : 'Nothing selected';
      applyBtn.disabled = running || !n;
      reorderBtn.disabled = running;
   }

   async function apply(only) {
      // Lowest priority first: Planner puts each new card on top, so the most urgent ends up highest
      const picked = only ? [only] : [...rows.values()].filter(r => r.check.checked).reverse();
      if (!picked.length || running) return;
      running = true;
      updateFoot();
      let failed = 0;
      for (const r of picked) {
         const set = (t, cls) => {
            r.state.className = `ttp-state${cls ? ` is-${cls}` : ''}`;
            r.state.textContent = t;
         };
         try {
            const res = await applyItem(r.it, statusLabels, t => set(t, 'busy'));
            r.it.cardId = res.cardId;
            r.it.synced = true;
            r.check.checked = false;
            set(res.notes.length ? `Done (${res.notes.join(', ')})` : 'Done', 'ok');
         } catch (err) {
            failed++;
            set(err instanceof Stop ? err.message : `Stopped: ${err.message}`, 'err');
            if (err instanceof Missing) {
               r.state.append(h('button', {
                  class: 'ttp-fix', type: 'button',
                  title: 'If it was only renamed in Planner, paste its link on the work item instead, or you will get a second card',
                  onclick: async () => {
                     if (running) return;
                     await tracker('/api/planner/forget', { itemIds: [r.it.itemId] });
                     Object.assign(r.it, { cardId: null, lastTitle: null, synced: false });
                     r.check.checked = true;
                     apply(r);
                  }
               }, 'Create a new card for it'));
            }
            await closeDialog().catch(() => {});
         }
         updateFoot();
      }
      await setFilter('').catch(() => {});
      running = false;
      updateFoot();
      footText.textContent = failed ? `${failed} could not be updated, see the red notes.` : 'All done.';
   }

   /* Reorder (experimental): Planner has no "move to position" command, so the card is dragged on the board the way
      you would with the mouse. Only cards Workdesk created or linked are moved, only within the column they are in,
      and each move is checked on the board; it stops at the first move Planner does not take. */

   const rectOf = id => document.getElementById(id)?.getBoundingClientRect() || null;
   const sameColumn = (a, b) => a && b && Math.abs(a.left - b.left) < 20;
   const isAbove = (a, b) => {
      const ra = rectOf(a);
      const rb = rectOf(b);
      return ra && rb && sameColumn(ra, rb) && ra.top < rb.top;
   };

   function html5Drag(src, target) {
      const dt = new DataTransfer();
      const s = src.getBoundingClientRect();
      const t = target.getBoundingClientRect();
      const at = (x, y) => ({ bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, dataTransfer: dt });
      const sx = s.left + s.width / 2;
      const sy = s.top + Math.min(20, s.height / 2);
      const tx = t.left + t.width / 2;
      const ty = t.top + 6; // the top edge of the target: drop before it
      src.dispatchEvent(new DragEvent('dragstart', at(sx, sy)));
      src.dispatchEvent(new DragEvent('drag', at(sx, sy)));
      const over = document.elementFromPoint(tx, ty) || target;
      over.dispatchEvent(new DragEvent('dragenter', at(tx, ty)));
      over.dispatchEvent(new DragEvent('dragover', at(tx, ty)));
      over.dispatchEvent(new DragEvent('drop', at(tx, ty)));
      src.dispatchEvent(new DragEvent('dragend', at(tx, ty)));
   }

   async function pointerDrag(src, target) {
      const s = src.getBoundingClientRect();
      const t = target.getBoundingClientRect();
      const sx = s.left + s.width / 2;
      const sy = s.top + Math.min(20, s.height / 2);
      const tx = t.left + t.width / 2;
      const ty = t.top + 6;
      const fire = (el, type, x, y, buttons) => {
         const init = { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, button: 0, buttons, pointerId: 1, pointerType: 'mouse', isPrimary: true };
         el.dispatchEvent(new PointerEvent(type.replace('mouse', 'pointer'), init));
         el.dispatchEvent(new MouseEvent(type, init));
      };
      fire(src, 'mousedown', sx, sy, 1);
      for (let i = 1; i <= 12; i++) {
         const x = sx + ((tx - sx) * i) / 12;
         const y = sy + ((ty - sy) * i) / 12;
         fire(document.elementFromPoint(x, y) || document.body, 'mousemove', x, y, 1);
         await sleep(30);
      }
      fire(document.elementFromPoint(tx, ty) || target, 'mouseup', tx, ty, 0);
   }

   // Drags card `id` just before card `beforeId`; true when the board shows it there afterwards
   async function moveBefore(id, beforeId) {
      const column = rectOf(beforeId);
      for (const attempt of [html5Drag, pointerDrag]) {
         const src = document.getElementById(id);
         const target = document.getElementById(beforeId);
         if (!src || !target) return false;
         try {
            await attempt(src, target);
         } catch {}
         await sleep(1500);
         await closeDialog().catch(() => {});
         if (isAbove(id, beforeId)) return true;
         // Landed in another column: stop here (the next "Apply" puts it back in its bucket)
         if (rectOf(id) && !sameColumn(rectOf(id), column)) throw new Stop('A card ended up in another column. Stopped; press Apply to put it back in its bucket.');
      }
      return false;
   }

   async function reorder() {
      if (running) return;
      await closeDialog().catch(() => {});
      await setFilter('').catch(() => {});
      await sleep(500);
      // Only Workdesk's own cards that are on the board right now, grouped by the column they are in
      const mine = items.filter(i => i.cardId && document.getElementById(i.cardId));
      const columns = new Map();
      mine.forEach(i => {
         const left = Math.round(rectOf(i.cardId).left / 20);
         (columns.get(left) || columns.set(left, []).get(left)).push(i.cardId);
      });
      const todo = [...columns.values()].filter(ids => ids.some((id, n) => n && !isAbove(ids[n - 1], id)));
      if (!todo.length) {
         footText.textContent = mine.length < 2 ? 'Fewer than two of your cards are on the board.' : 'Your cards are already in order.';
         return;
      }
      if (!confirm('Experimental: Workdesk will drag your cards on this board into the order set in Workdesk.\n\nOnly cards Workdesk created or linked are moved, each within its own column. It checks every move and stops at the first one Planner does not take.\n\nTry it?')) return;
      running = true;
      updateFoot();
      let moved = 0;
      let note = '';
      try {
         for (const ids of todo) {
            // Bottom up: put each card just before the one that should follow it
            for (let k = ids.length - 2; k >= 0; k--) {
               if (isAbove(ids[k], ids[k + 1])) continue;
               footText.textContent = `Moving card ${moved + 1}…`;
               if (!(await moveBefore(ids[k], ids[k + 1]))) {
                  note = moved ? `Moved ${moved}, then Planner did not take the next move. Stopped.` : 'Planner did not take the drag, so cards cannot be reordered from here. Nothing was changed.';
                  throw new Stop(note);
               }
               moved++;
            }
         }
         note = `Done: moved ${moved} card${moved === 1 ? '' : 's'}.`;
      } catch (err) {
         note = err instanceof Stop ? err.message : `Stopped: ${err.message}`;
      }
      running = false;
      updateFoot();
      footText.textContent = note;
   }

   load();
})();
