import { $, esc } from '../core/dom.js';
import { fmtDate, fmtShort, parseISO, toISO } from '../core/format.js';
import { icons } from '../core/icons.js';
import { copyText } from '../core/util.js';
import { allStatuses, statusOf } from '../domain/status.js';
import { fileOwner } from './files.js';
import { collectPeople } from './people.js';
import { commit, projectName, state, taskLabel } from '../store.js';
import { closeModal, modalError, openModal } from '../ui/modal.js';
import { toast } from '../ui/toast.js';

/* Waiting on others: while a task or work item has a "Pending…" status it keeps obj.waiting = { status, since, on,
   followedUp }. The Daily brief flags it after N days without a follow-up (settings.followUpDays). */

export const isWaiting = o => statusOf(o?.status)?.group === 'waiting';
export const followUpDays = () => state.settings.followUpDays ?? 3;
export const DAY_MS = 86400000;
export const waitAge = (o, now = Date.now()) => (o.waiting ? now - Math.max(o.waiting.since, o.waiting.followedUp || 0) : 0);
export const needsFollowUp = (o, now = Date.now()) => isWaiting(o) && o.waiting && followUpDays() > 0 && waitAge(o, now) >= followUpDays() * DAY_MS;
export const fmtDays = ms => {
   const d = Math.floor(ms / DAY_MS);
   return d < 1 ? 'today' : d === 1 ? '1 day' : `${d} days`;
};

export function trackWaiting() {
   const now = Date.now();
   const first = !state.settings.waitingTracked;
   [...state.tasks, ...state.items].forEach(o => {
      if (isWaiting(o)) {
         if (!o.waiting) o.waiting = { status: o.status, since: first ? o.updatedAt || o.createdAt || now : now, on: null, followedUp: null };
         else if (o.waiting.status !== o.status) Object.assign(o.waiting, { status: o.status, since: now, followedUp: null });
      } else if (o.waiting) delete o.waiting;
   });
   state.settings.waitingTracked = true;
}

export const personLabel = p => (p ? (p.name && p.email ? `${p.name} <${p.email}>` : p.name || p.email) : '');
export function parsePerson(text) {
   const v = String(text || '').trim();
   if (!v) return null;
   const m = v.match(/^(.*?)\s*<([^>]+@[^>]+)>$/) || (v.includes('@') && !/\s/.test(v) ? [v, '', v] : null);
   return m ? { name: m[1].replace(/^["']|["']$/g, '').trim(), email: m[2].trim() } : { name: v, email: '' };
}

export function waitingFields(kind, owner) {
   const w = owner.waiting;
   return `
      <div class="waiting-fields is-wide" data-waiting-fields${isWaiting(owner) ? '' : ' hidden'}>
         <label class="field"><span class="field-label">Waiting on</span><input class="input" name="waitingOn" list="people-${owner.id}" value="${esc(personLabel(w?.on))}" placeholder="Who you are waiting on (from the People tab, or type a name)" autocomplete="off"><datalist id="people-${owner.id}" data-people-list data-kind="${kind}" data-id="${owner.id}"></datalist></label>
         <label class="field"><span class="field-label">Since</span><input class="input" type="text" data-date name="waitingSince" value="${toISO(new Date(w?.since || Date.now()))}"></label>
      </div>`;
}

export async function fillPeopleList(form) {
   const list = $('[data-people-list]', form);
   if (!list) return;
   const owner = fileOwner(list.dataset.kind, list.dataset.id);
   if (!owner) return;
   const { shown } = await collectPeople(list.dataset.kind, owner);
   list.innerHTML = shown.map(p => `<option value="${esc(personLabel(p))}"></option>`).join('');
}

// Reads the Waiting on / Since fields into owner.waiting (call after the status is applied)
export function readWaitingFields(form, owner) {
   trackWaiting();
   if (!owner.waiting || !form.waitingOn) return;
   owner.waiting.on = parsePerson(form.waitingOn.value);
   // The date only counts when it was changed here (it starts as the stored day, and a status change restarts the clock)
   const input = form.waitingSince;
   if (input.value && input.value !== input.defaultValue && toISO(new Date(owner.waiting.since)) !== input.value) owner.waiting.since = parseISO(input.value).getTime();
}

export const showWaitingFields = (form, statusValue) => {
   const box = $('[data-waiting-fields]', form);
   if (box) box.hidden = statusOf(resolveStatusKey(statusValue))?.group !== 'waiting';
};
export const resolveStatusKey = v => (allStatuses().some(s => s.key === v) ? v : null);

export const WAITING_PHRASE = {
   pending_client: 'your feedback',
   pending_approval: 'your approval',
   pending_content: 'the content',
   pending_info: 'a bit more information',
   pending_access: 'the access / credentials',
   pending_briefing: 'the briefing',
   pending_go_live: 'the go-ahead to go live',
   pending_third_party: 'an update from the third party',
   pending_designer: 'the designs',
   pending_frontend: 'the frontend',
   pending_backend: 'the backend'
};

export function waitingMeta(o) {
   if (!o.waiting) return '';
   const late = needsFollowUp(o);
   const who = o.waiting.on ? o.waiting.on.name || o.waiting.on.email : '';
   const followed = o.waiting.followedUp ? ` · followed up ${fmtDays(Date.now() - o.waiting.followedUp)} ago` : '';
   return `<span class="wait-chip${late ? ' is-late' : ''}" title="Waiting since ${esc(fmtShort(toISO(new Date(o.waiting.since))))}${esc(followed)}">${esc(fmtDays(Date.now() - o.waiting.since))}${who ? ` · ${esc(who)}` : ''}</span>`;
}

export async function openFollowUpModal(kind, obj) {
   if (!obj) return;
   trackWaiting();
   const owner = obj;
   const title = kind === 'item' ? obj.title : taskLabel(obj);
   const ownDomain = (state.settings.ownDomain || 'borninteractive.com').toLowerCase();
   const { shown } = await collectPeople(kind, owner);
   const on = obj.waiting?.on;
   const people = [...shown];
   if (on?.email && !people.some(p => p.email.toLowerCase() === on.email.toLowerCase())) people.unshift({ key: on.email.toLowerCase(), name: on.name, email: on.email, roles: [], emails: new Set() });
   const pick = p => (on?.email ? p.email.toLowerCase() === on.email.toLowerCase() : !!p.email && !p.email.toLowerCase().endsWith(`@${ownDomain}`));
   const firstName = list => {
      const names = list.map(p => (p.name || '').split(/[\s,]+/)[0]).filter(Boolean);
      return names.length === 1 ? names[0] : names.length === 2 ? `${names[0]} and ${names[1]}` : 'all';
   };
   const since = obj.waiting ? fmtDate(toISO(new Date(obj.waiting.since)), { weekday: 'long', day: 'numeric', month: 'long' }) : '';
   const what = WAITING_PHRASE[obj.status] || 'an update';
   const subject = `Follow-up: ${title}`;
   const message = list => `Hi ${firstName(list)},\n\nJust following up on “${title}” (${projectName(obj.projectId)}). We’ve been waiting on ${what}${since ? ` since ${since}` : ''}.\n\nCould you let me know when we can expect it, or if there’s anything you need from our side?\n\nThanks,\n${state.settings.signature || 'Kevin'}`;
   const chosen = f => people.filter((p, n) => p.email && f[`fu-${n}`]?.checked);
   const form = openModal({
      wide: true,
      title: `Follow up · ${esc(title)}`,
      body: `
         <p class="muted small">${esc(statusOf(obj.status)?.label || 'Waiting')} · waiting ${esc(fmtDays(Date.now() - (obj.waiting?.since || Date.now())))}${obj.waiting?.followedUp ? ` · last followed up ${esc(fmtShort(toISO(new Date(obj.waiting.followedUp))))}` : ''}</p>
         <div class="section-label">To</div>
         ${people.some(p => p.email) ? `<div class="fu-people">${people.map((p, n) => (p.email ? `<label class="fu-person"><input type="checkbox" name="fu-${n}"${pick(p) ? ' checked' : ''}><span><strong>${esc(p.name || p.email)}</strong><small>${esc(p.email)}</small></span></label>` : '')).join('')}</div>` : '<p class="muted small">No email addresses yet. Attach the client’s emails to it (Attachments tab), or add people on its People tab.</p>'}
         <label class="field"><span class="field-label">Message</span><textarea class="textarea fu-message" name="message" rows="9">${esc(message(people.filter(p => pick(p))))}</textarea></label>
         <p class="muted small">Copying the message or opening it in your email app marks it as followed up, so the reminder starts again.</p>`,
      foot: `<button class="btn btn-outline btn-sm" type="button" data-modal-action="snooze" title="Mark as followed up without sending anything from here">Mark followed up</button>
         <span class="spacer"></span>
         <button class="btn btn-outline btn-sm" type="button" data-modal-action="copy-to">${icons.copy} Copy To</button>
         <button class="btn btn-outline btn-sm" type="button" data-modal-action="copy-msg">${icons.copy} Copy message</button>
         <button class="btn btn-primary btn-sm" type="button" data-modal-action="mailto">${icons.mail} Open in email</button>`,
      onInput: (e, f) => {
         // Changing who is ticked updates the greeting, as long as the message was not edited by hand
         if (!e.target.name?.startsWith('fu-') || f.message.dataset.edited) return;
         f.message.value = message(chosen(f));
      },
      onClick: async (action, el, f) => {
         const to = chosen(f).map(p => p.email);
         const done = () => {
            if (obj.waiting) obj.waiting.followedUp = Date.now();
            obj.updatedAt = Date.now();
            commit();
         };
         if (action === 'copy-to') {
            if (!to.length) return modalError(f, 'Tick at least one person.');
            return copyText(to.join('; '), `Copied ${to.length} address${to.length === 1 ? '' : 'es'}.`);
         }
         if (action === 'copy-msg') {
            if (await copyText(f.message.value, 'Copied the message. Marked as followed up.')) done();
            return;
         }
         if (action === 'mailto') {
            const href = `mailto:${to.map(encodeURIComponent).join(';')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(f.message.value)}`;
            window.location.href = href;
            done();
            return closeModal();
         }
         if (action === 'snooze') {
            done();
            closeModal();
            toast('Marked as followed up.');
         }
      }
   });
   form.message.addEventListener('input', () => (form.message.dataset.edited = '1'));
}

