import { connectionCard } from '../ui/connection-card.js';
import { $, esc } from '../core/dom.js';
import { todayISO } from '../core/format.js';
import { icons } from '../core/icons.js';
import { createTask } from '../domain/tasks.js';
import { commit, state, ui, weekdayTabForDate, tabById } from '../store.js';
import { modal } from '../ui/modal.js';
import { render } from '../ui/render.js';
import { toast } from '../ui/toast.js';

/* AI helpers (optional): summary, action items and a reply draft for an attached email, through the Claude API.
   Off until an API key is saved on the Data page; the key stays on the server. */

const HEADERS = { 'Content-Type': 'application/json', 'X-Tasks-Tracker': '1' };
let status = null;

async function loadStatus() {
   try {
      status = await (await fetch('/api/ai')).json();
   } catch {
      status = { configured: false };
   }
   if (ui.view === 'data' && !modal.open) render();
}

export const aiReady = () => !!status?.configured;
// Loaded once at start, so the email window knows whether to offer the helpers
export const initAiHelpers = () => {
   loadStatus();
   document.addEventListener('click', onClick, true);
   document.addEventListener('submit', onSubmit, true);
};

async function post(url, body) {
   const res = await fetch(url, { method: 'POST', headers: HEADERS, body: JSON.stringify(body || {}) });
   const data = await res.json().catch(() => ({}));
   if (!res.ok) throw new Error(data.error || 'Something went wrong');
   return data;
}

/* Data page card */

export function aiCard() {
   const base = { id: 'ai', icon: icons.sun, title: 'AI helpers <span class="muted small">(optional)</span>', summary: 'Summarize, Action items and Draft reply on attached emails, using Claude.' };
   if (!status) {
      loadStatus();
      return connectionCard({ ...base, status: 'Loading…' });
   }
   const steps = `
      <p class="small">Get an API key at console.anthropic.com → <strong>API keys</strong>. With a work email you may be asked to join Born Interactive's organization: its admin has to approve you first.</p>
      <p class="muted small">Uses ${esc(status.model || 'Claude')}; usage is billed to the key. The key stays on this computer, in the app's data folder, and is not included in backups or exports.</p>`;
   const warning = `<p class="small ai-warning">${icons.bell} Using a helper sends that email's text to Anthropic's Claude API. Check this is fine with your agency first.</p>`;
   if (status.configured) {
      return connectionCard({
         ...base, status: 'On', on: true,
         body: `<p class="small">Key ${esc(status.keyHint || '')}. Open an attached email to use the helpers.</p>${warning}`,
         foot: `<button class="btn btn-outline btn-sm" type="button" data-ai-act="remove-key">Turn off</button>`,
         steps
      });
   }
   return connectionCard({
      ...base, status: 'Off',
      body: `
         ${warning}
         <form class="conn-form" data-ai-form>
            <input class="input input-sm" name="apiKey" type="password" placeholder="Claude API key (sk-ant-…)" autocomplete="off" spellcheck="false" aria-label="Claude API key">
            <button class="btn btn-primary btn-sm" type="submit">Turn on</button>
         </form>`,
      steps
   });
}

/* Email window: the helpers and their results */

export function aiEmailSection(emailId) {
   if (!aiReady()) return '';
   return `
      <div class="ai-box" data-ai-email="${esc(emailId)}">
         <div class="ai-actions">
            <span class="ai-label">${icons.sun} AI</span>
            <button type="button" class="btn btn-outline btn-xs" data-ai-act="summary">Summarize</button>
            <button type="button" class="btn btn-outline btn-xs" data-ai-act="actions">Action items</button>
            <button type="button" class="btn btn-outline btn-xs" data-ai-act="reply-open">Draft reply</button>
         </div>
         <div class="ai-reply-ask" hidden>
            <input class="input input-sm" data-ai-instructions placeholder="Optional: what the reply should say, e.g. confirm Friday, ask for the logo files" autocomplete="off">
            <button type="button" class="btn btn-sm" data-ai-act="reply">Draft</button>
         </div>
         <div class="ai-result" hidden></div>
      </div>`;
}

// The task or work item this email is attached to (for "Add as task")
function emailOwner(emailId) {
   const task = state.tasks.find(t => (t.emails || []).some(e => e.id === emailId));
   if (task) return { projectId: task.projectId, itemId: task.itemId };
   const item = state.items.find(i => (i.emails || []).some(e => e.id === emailId));
   if (item) return { projectId: item.projectId, itemId: item.id };
   return { projectId: null, itemId: null };
}

let lastItems = [];
let lastReply = '';

async function run(box, task) {
   const result = $('.ai-result', box);
   result.hidden = false;
   result.innerHTML = '<p class="muted small ai-busy">Asking Claude…</p>';
   $$buttons(box).forEach(b => (b.disabled = true));
   try {
      const instructions = $('[data-ai-instructions]', box)?.value || '';
      const data = await post('/api/ai/email', { emailId: box.dataset.aiEmail, task, instructions });
      const cut = data.cut ? '<p class="muted small">The thread was very long, so only its first part was used.</p>' : '';
      if (task === 'summary') result.innerHTML = `<div class="ai-head"><strong>Summary</strong><button type="button" class="link-btn" data-ai-act="copy-summary">Copy</button></div><div class="ai-text" data-ai-text>${esc(data.summary)}</div>${cut}`;
      if (task === 'actions') {
         lastItems = data.items || [];
         result.innerHTML = lastItems.length ? `
            <div class="ai-head"><strong>Action items</strong><button type="button" class="link-btn" data-ai-act="add-mine">Add mine as tasks</button></div>
            <div class="ai-items">${lastItems.map((it, n) => `
               <div class="ai-item">
                  <span class="ai-item-main"><strong>${esc(it.title)}</strong><small>${esc([it.owner === 'me' ? 'You' : it.owner, it.due].filter(Boolean).join(' · '))}</small></span>
                  <button type="button" class="btn btn-outline btn-xs" data-ai-act="add-task" data-n="${n}">${icons.plus} Task</button>
               </div>`).join('')}</div>${cut}` : `<p class="muted small">No action items in this email.</p>${cut}`;
      }
      if (task === 'reply') {
         lastReply = data.reply;
         result.innerHTML = `
            <div class="ai-head"><strong>Reply draft</strong><span class="spacer"></span><button type="button" class="link-btn" data-ai-act="copy-reply">Copy</button></div>
            <textarea class="textarea ai-reply" rows="9" data-ai-reply>${esc(data.reply)}</textarea>
            <p class="muted small">Check it before sending: Claude can get details wrong.</p>${cut}`;
      }
   } catch (err) {
      result.innerHTML = `<p class="small cloud-error">${esc(err.message)}</p>`;
   }
   $$buttons(box).forEach(b => (b.disabled = false));
}

const $$buttons = box => [...box.querySelectorAll('.ai-actions button, .ai-reply-ask button')];

function addTask(it, owner) {
   const today = todayISO();
   const tab = weekdayTabForDate(today) || tabById(ui.tabId) || state.tabs[0];
   if (!tab) return toast('Create a tab on the Board first.');
   createTask({ title: it.title + (it.due ? ` (due ${it.due})` : ''), projectId: owner.projectId, itemId: owner.itemId, tabId: tab.id, date: today });
}

async function onClick(e) {
   const btn = e.target.closest('[data-ai-act]');
   if (!btn) return;
   e.preventDefault();
   e.stopPropagation();
   const act = btn.dataset.aiAct;
   if (act === 'remove-key') {
      if (!window.confirm('Turn off the AI helpers and remove the API key from this computer?')) return;
      status = await post('/api/ai/key/remove');
      toast('AI helpers turned off.');
      return render();
   }
   const box = btn.closest('[data-ai-email]');
   if (!box) return;
   if (act === 'summary' || act === 'actions' || act === 'reply') return run(box, act);
   if (act === 'reply-open') {
      const ask = $('.ai-reply-ask', box);
      ask.hidden = !ask.hidden;
      if (!ask.hidden) $('[data-ai-instructions]', ask).focus();
      return;
   }
   const copy = async text => {
      try {
         await navigator.clipboard.writeText(text);
         toast('Copied.');
      } catch {
         toast('Could not copy to the clipboard.', { error: true });
      }
   };
   if (act === 'copy-summary') return copy($('[data-ai-text]', box).textContent);
   if (act === 'copy-reply') return copy($('[data-ai-reply]', box)?.value || lastReply);
   const owner = emailOwner(box.dataset.aiEmail);
   if (act === 'add-task') {
      const it = lastItems[Number(btn.dataset.n)];
      if (!it) return;
      addTask(it, owner);
      commit();
      btn.disabled = true;
      btn.textContent = 'Added';
      toast(`Added “${it.title}” to today.`);
   }
   if (act === 'add-mine') {
      const mine = lastItems.filter(it => it.owner === 'me');
      if (!mine.length) return toast('None of these are yours.');
      mine.forEach(it => addTask(it, owner));
      commit();
      toast(`Added ${mine.length} task${mine.length === 1 ? '' : 's'} to today.`);
   }
}

async function onSubmit(e) {
   const form = e.target.closest?.('[data-ai-form]');
   if (!form) return;
   e.preventDefault();
   e.stopPropagation();
   const btn = form.querySelector('button[type="submit"]');
   btn.disabled = true;
   btn.textContent = 'Checking…';
   try {
      status = await post('/api/ai/key', { apiKey: form.apiKey.value });
      toast('AI helpers are on. Open an attached email to use them.');
   } catch (err) {
      toast(err.message, { error: true, duration: 9000 });
   }
   render();
}
