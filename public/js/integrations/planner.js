import { $, $$, esc } from '../core/dom.js';
import { parseISO, todayISO } from '../core/format.js';
import { icons } from '../core/icons.js';
import { commit, flush, itemById, state, ui, unsaved } from '../store.js';
import { renderMain } from '../ui/render.js';
import { toast } from '../ui/toast.js';

export const PLANNER_BOARD_URL = 'https://planner.cloud.microsoft/ui/web/plan/2mDQPXUoPUSDXwcYWHDePZYABfWw/view/board?tid=5be18714-ea3b-44d9-b837-844c1244428a';
export const plannerCardUrl = id => PLANNER_BOARD_URL.replace('/view/board?', `/view/board/task/${id}?`);
export const parsePlannerCard = v => {
   const s = String(v || '').trim();
   const m = s.match(/\/task\/([A-Za-z0-9_-]{20,40})/) || s.match(/^([A-Za-z0-9_-]{24,40})$/) || s.match(/[?&]taskId=([A-Za-z0-9_-]{20,40})/i);
   return m ? m[1] : null;
};
export const plannerCardText = item => [String(item.plannerNote || '').trim(), item.estimate ? `${item.estimate}h` : ''].filter(Boolean).join('\n');

/* Planner preview tab: what the "Update Planner" bookmark will make the cards look like */

// Buckets and labels as they exist on the plan (read from the board on 23 Dec 2026)
export const PLANNER_BUCKETS = ['No bucket', 'SITA - Pending', 'Pending', 'In Progress', 'Pending Go Live', 'Completed'];
export const PLANNER_LABEL_COLORS = {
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
export const plannerPreview = { items: null, key: null, loading: false, error: null };

export async function loadPlannerPreview() {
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

export async function forgetPlannerLinks(body) {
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

export function plannerCardHtml(it, groupBy) {
   const w = it.want;
   const bucket = w.bucket === 'Pending' && w.projectLabel && PLANNER_BUCKETS.includes(`${w.projectLabel} - Pending`) ? `${w.projectLabel} - Pending` : w.bucket;
   const labels = [w.statusLabel, PLANNER_LABEL_COLORS[w.projectLabel] ? w.projectLabel : null].filter(Boolean);
   const today = todayISO();
   const due = w.due ? `<span class="pl-due${w.due < today ? ' is-late' : ''}">${icons.calendar}${esc(parseISO(w.due).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit' }))}</span>` : '';
   const prio = w.priority ? `<span class="pl-prio is-${w.priority.toLowerCase()}">${esc(w.priority)}</span>` : '';
   const state = it.synced ? ['ok', 'Up to date'] : w.progress ? ['update', 'Will complete'] : it.cardId ? ['update', 'Will update'] : ['new', 'New card'];
   return `
      <button type="button" class="pl-card is-${state[0]}" data-action="open-item" data-id="${it.itemId}" draggable="true" data-pl-drag="${it.itemId}" title="${esc(it.projectName)} · click to edit the work item, drag to change the order">
         <span class="pl-state">${state[1]}</span>
         ${labels.length ? `<span class="pl-labels">${labels.map(l => { const c = PLANNER_LABEL_COLORS[l] || ['#e1e1e1', '#333']; return `<span class="pl-label" style="background:${c[0]};color:${c[1]}">${esc(l)}</span>`; }).join('')}</span>` : ''}
         <span class="pl-title"><span class="pl-circle"></span>${esc(w.title)}</span>
         ${groupBy === 'person' ? `<span class="pl-bucket">${esc(bucket)}</span>` : ''}
         ${w.notes ? `<span class="pl-notes">${esc(w.notes)}</span>` : ''}
         ${due || prio ? `<span class="pl-indicators">${due}${prio}</span>` : ''}
         <span class="pl-foot">${it.cardId ? `<span class="pl-forget" role="button" tabindex="0" data-action="planner-forget" data-id="${it.itemId}" title="Use this if the card was deleted in Planner: the next update creates a new one">Forget card link</span>` : ''}<span class="pl-avatar">Me</span></span>
      </button>`;
}

export function plannerTab() {
   const key =`${state.version}${unsaved ? '*' : ''}`;
   if (!plannerPreview.loading && plannerPreview.key !== key) loadPlannerPreview();
   const groupBy = ui.plannerGroup || 'person';
   // Completed items whose card is already marked Completed on Planner are no longer shown
   const finished = (plannerPreview.items || []).filter(i => i.finished).length;
   const items = (plannerPreview.items || []).filter(i => !i.finished);
   // In progress first, then by priority (Urgent, Important, Medium, Low, none), then nearest due date: the order the cards should have on Planner
   const rank = it => (it.want.bucket === 'In Progress' ? 0 : 10) + (['Urgent', 'Important', 'Medium', 'Low'].indexOf(it.want.priority) + 1 || 5);
   // An order set by dragging comes first; the rest keep the automatic order
   const manual = it => itemById(it.itemId)?.plannerOrder ?? 1e9;
   const shown = (ui.plannerChangesOnly ? items.filter(i => !i.synced) : [...items])
      .sort((a, b) => manual(a) - manual(b) || rank(a) - rank(b) || (a.want.due || '9999').localeCompare(b.want.due || '9999') || a.want.title.localeCompare(b.want.title));
   plannerShownOrder = shown.map(i => i.itemId);
   const hasManual = items.some(i => Number.isFinite(itemById(i.itemId)?.plannerOrder));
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
               <div class="pl-col-body" data-pl-col>${c.list.map(it => plannerCardHtml(it, groupBy)).join('') || '<p class="pl-empty">No cards</p>'}</div>
            </section>`).join('')}</div>`;
   return {
      title: 'On Planner',
      sub: `How your cards will look on Microsoft Planner after the next <strong>Update Planner</strong>: ${counts.new} new · ${counts.update} to update · ${counts.ok} up to date${finished ? ` · ${finished} completed and hidden` : ''}. Completed work items are set to Status “Completed” on Planner, then drop off this list. Click a card to edit its work item; drag cards to set their order${hasManual ? ' (order set by hand)' : ' (now automatic: in progress first, then priority and due date)'}.`,
      body: board,
      tools: `
            <div class="segmented" role="group" aria-label="Group by">
               <button type="button" class="${groupBy === 'person' ? 'is-active' : ''}" data-action="planner-group" data-group="person">Assigned to</button>
               <button type="button" class="${groupBy === 'bucket' ? 'is-active' : ''}" data-action="planner-group" data-group="bucket">Bucket</button>
            </div>
            <button type="button" class="btn btn-outline btn-sm${ui.plannerChangesOnly ? ' is-active' : ''}" data-action="planner-changes" aria-pressed="${!!ui.plannerChangesOnly}">${ui.plannerChangesOnly ? 'Showing changes only' : 'Only changes'}</button>
            <button type="button" class="btn btn-outline btn-sm" data-action="planner-refresh">${icons.sync} Refresh</button>
            ${hasManual ? '<button type="button" class="btn btn-outline btn-sm" data-pl-order-reset title="Back to the automatic order: in progress first, then priority and due date">Automatic order</button>' : ''}
            ${items.some(i => i.cardId) ? `<button type="button" class="btn btn-outline btn-sm" data-action="planner-forget-all" title="Use this after deleting the cards in Planner">${icons.unlink} Forget card links</button>` : ''}
            <a class="btn btn-primary btn-sm" href="${PLANNER_BOARD_URL}" target="_blank" rel="noopener">${icons.external} Open Planner</a>`
   };
}

// Card order: drag a card onto another to put it just before that one. Saved as plannerOrder on the work items
// (0, 1, 2… across all shown cards), sent to the Planner bookmark, which can reorder the cards on Planner.
let plannerShownOrder = [];
const PL_TYPE = 'text/x-workdesk-planner-card';

export function initPlannerOrder() {
   let dragging = null;
   const clear = () => $$('.pl-card.is-drop-before').forEach(el => el.classList.remove('is-drop-before'));
   document.addEventListener('dragstart', e => {
      const card = e.target.closest?.('[data-pl-drag]');
      if (!card) return;
      dragging = card.dataset.plDrag;
      e.dataTransfer.setData(PL_TYPE, dragging);
      e.dataTransfer.effectAllowed = 'move';
      card.classList.add('is-dragging');
      e.stopPropagation();
   }, true);
   document.addEventListener('dragend', e => {
      if (!e.target.closest?.('[data-pl-drag]')) return;
      e.target.closest('[data-pl-drag]').classList.remove('is-dragging');
      dragging = null;
      clear();
   }, true);
   document.addEventListener('dragover', e => {
      if (!dragging || !e.target.closest?.('[data-pl-col]')) return;
      e.preventDefault();
      e.stopPropagation();
      e.dataTransfer.dropEffect = 'move';
      clear();
      const over = e.target.closest('[data-pl-drag]');
      if (over && over.dataset.plDrag !== dragging) over.classList.add('is-drop-before');
   }, true);
   document.addEventListener('drop', e => {
      if (!dragging || !e.target.closest?.('[data-pl-col]')) return;
      e.preventDefault();
      e.stopPropagation();
      clear();
      const over = e.target.closest('[data-pl-drag]');
      const col = e.target.closest('[data-pl-col]');
      const order = plannerShownOrder.filter(id => id !== dragging);
      // Before the card it was dropped on, or after the last card of that column
      let at = over ? order.indexOf(over.dataset.plDrag) : -1;
      if (at < 0) {
         const last = [...col.querySelectorAll('[data-pl-drag]')].map(el => el.dataset.plDrag).filter(id => id !== dragging).pop();
         at = last ? order.indexOf(last) + 1 : order.length;
      }
      order.splice(at, 0, dragging);
      order.forEach((id, n) => {
         const item = itemById(id);
         if (item) item.plannerOrder = n;
      });
      dragging = null;
      commit();
   }, true);
   document.addEventListener('click', e => {
      if (!e.target.closest?.('[data-pl-order-reset]')) return;
      state.items.forEach(i => delete i.plannerOrder);
      commit();
      toast('Back to the automatic order.');
   });
}

export function updatePlannerPreview(f, item) {
   const el = $('#planner-preview', f);
   if (!el) return;
   const text = plannerCardText(item);
   el.innerHTML = text
      ? `Card notes will read: <strong>${esc(text).replace(/\n/g, ' · ')}</strong>. Labels, bucket, priority and due date follow the status, priority and due date above.`
      : 'Add a note or an estimate to show text on the card. Labels, bucket, priority and due date follow the status, priority and due date above.';
}

