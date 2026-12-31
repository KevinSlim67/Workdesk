import { $, $$, esc, uid } from '../core/dom.js';
import { icons } from '../core/icons.js';
import { fileOwner } from './files.js';
import { scheduleSave, state, taskItem } from '../store.js';
import { toast } from '../ui/toast.js';
import { tipify } from '../ui/tooltips.js';

/* People involved: everyone on the attached emails (From/To/Cc, earlier thread messages too), plus people added by hand.
   A task also counts its work item's emails, and a work item its tasks' emails. One row per person: rows are merged by
   email address, and a name-only entry joins the entry with the same name. owner.people = people added by hand,
   owner.peopleHidden = keys of email people removed from the list. */

export const emailPeople = new Map(); // email id -> Promise of its people list
export const peopleOf = id => {
   if (!emailPeople.has(id)) {
      emailPeople.set(id, fetch(`/api/emails/${id}`).then(r => (r.ok ? r.json() : null)).then(m => m?.people || []).catch(() => {
         emailPeople.delete(id);
         return [];
      }));
   }
   return emailPeople.get(id);
};
export const normName = s => String(s || '').toLowerCase().replace(/\s*\(.*?\)\s*/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
export const personKey = p => (p.email ? p.email.trim().toLowerCase() : `name:${normName(p.name)}`);
export const ROLE_LABEL = { from: 'From', to: 'To', cc: 'Cc' };

export function peopleEmails(kind, owner) {
   const sets = [owner.emails || []];
   if (kind === 'task' && taskItem(owner)) sets.push(taskItem(owner).emails || []);
   if (kind === 'item') state.tasks.filter(t => t.itemId === owner.id).forEach(t => sets.push(t.emails || []));
   return [...new Map(sets.flat().map(e => [e.id, e])).values()];
}

export async function collectPeople(kind, owner) {
   const byKey = new Map();
   const merge = (raw, src) => {
      if (!raw || !(raw.email || raw.name)) return;
      // Quoted Outlook threads give names like “Jane Doe <jane@x.com<mailto:jane@x.com>>”: take the address out of the name
      const p = { ...raw };
      const found = !p.email && String(p.name || '').match(/[^\s<>[\]():;,"']+@[^\s<>[\]():;,"']+\.[a-z]{2,}/i);
      if (found) {
         p.email = found[0].replace(/^mailto:/i, '');
         p.name = p.name.split(/\s*[<[(]/)[0].replace(/^["'\s]+|["'\s]+$/g, '');
         if (p.name.includes('@')) p.name = '';
      }
      let key = personKey(p);
      // A name-only entry (from a quoted thread) joins the person with that name and an address
      if (!p.email) {
         const n = normName(p.name);
         const match = [...byKey.values()].find(x => x.email && normName(x.name) === n);
         if (match) key = personKey(match);
      }
      const cur = byKey.get(key);
      if (!cur) {
         byKey.set(key, { key, name: p.name || '', email: p.email || '', roles: [...(p.roles || [])], emails: new Set(src.email ? [src.email] : []), manual: src.manual || null });
         return;
      }
      if (src.manual) {
         cur.manual = src.manual;
         if (p.name) cur.name = p.name;
      } else if (!cur.name && p.name) cur.name = p.name;
      if (!cur.email && p.email) cur.email = p.email;
      (p.roles || []).forEach(r => !cur.roles.includes(r) && cur.roles.push(r));
      if (src.email) cur.emails.add(src.email);
   };
   const lists = await Promise.all(peopleEmails(kind, owner).map(e => peopleOf(e.id).then(list => [e.id, list])));
   lists.forEach(([id, list]) => list.forEach(p => merge(p, { email: id })));
   // Name-only entries that came before their addressed twin: fold them in now
   [...byKey.values()].filter(x => !x.email).forEach(x => {
      const twin = [...byKey.values()].find(y => y.email && normName(y.name) === normName(x.name));
      if (!twin) return;
      x.emails.forEach(id => twin.emails.add(id));
      x.roles.forEach(r => !twin.roles.includes(r) && twin.roles.push(r));
      byKey.delete(x.key);
   });
   (owner.people || []).forEach(p => merge(p, { manual: p.id }));
   const hidden = new Set(owner.peopleHidden || []);
   const all = [...byKey.values()];
   const shown = all.filter(p => p.manual || !hidden.has(p.key));
   shown.sort((a, b) => b.emails.size - a.emails.size || (a.name || a.email).localeCompare(b.name || b.email));
   return { shown, hidden: all.filter(p => !p.manual && hidden.has(p.key)) };
}

export const initials = p => {
   const words = normName(p.name || p.email.split('@')[0]).split(' ').filter(Boolean);
   return ((words[0]?.[0] || '?') + (words.length > 1 ? words[words.length - 1][0] : '')).toUpperCase();
};

export function personRows(shown, emailCount) {
   if (!shown.length) return `<div class="log-empty">${emailCount ? 'Nobody left on the list.' : 'No people yet. Attach emails (Attachments tab) and everyone on them shows up here, or add someone below.'}</div>`;
   return `<div class="files-list">${shown.map(p => {
      const meta = [
         p.email ? `<a href="mailto:${esc(p.email)}">${esc(p.email)}</a>` : '<span>No email address</span>',
         p.roles.length ? `<span>${p.roles.map(r => ROLE_LABEL[r] || r).join(' · ')}</span>` : '',
         p.emails.size ? `<span>${p.emails.size} email${p.emails.size === 1 ? '' : 's'}</span>` : '',
         p.manual ? '<span>Added by you</span>' : ''
      ].filter(Boolean).join('<i>·</i>');
      return `
         <div class="file-row person-row">
            <div class="file-open">
               <span class="file-icon person-avatar">${esc(initials(p))}</span>
               <span class="file-main"><strong>${esc(p.name || p.email)}</strong><span class="person-meta">${meta}</span></span>
            </div>
            ${p.email ? `<button type="button" class="icon-btn icon-btn-sm" data-people-act="copy" data-email="${esc(p.email)}" title="Copy email address" aria-label="Copy email address">${icons.copy}</button>` : ''}
            <button type="button" class="icon-btn icon-btn-sm is-danger" data-people-act="remove" data-key="${esc(p.key)}" data-manual="${p.manual || ''}" title="${p.manual ? 'Remove' : 'Hide from this list (the email stays attached)'}" aria-label="Remove">${icons.close}</button>
         </div>`;
   }).join('')}</div>`;
}

export function peopleBox(kind, owner) {
   return `
      <div class="files-box people-box" data-people-owner data-kind="${kind}" data-id="${owner.id}">
         <div class="people-box-list"><div class="log-empty">Loading…</div></div>
         <div class="people-add">
            <input class="input input-sm" data-people-name placeholder="Name" autocomplete="off" aria-label="Name">
            <input class="input input-sm" data-people-email type="email" placeholder="Email (optional)" autocomplete="off" aria-label="Email">
            <button type="button" class="btn btn-sm" data-people-act="add">${icons.plus} Add</button>
         </div>
         <p class="muted small people-hidden" hidden></p>
         <div class="people-copy"><button type="button" class="btn btn-outline btn-sm" data-people-act="copy-all" title="Copy every email address, separated by semicolons, ready to paste into To or Cc">${icons.copy} Copy all emails</button></div>
      </div>`;
}

export async function refreshPeopleBox(box) {
   const owner = fileOwner(box.dataset.kind, box.dataset.id);
   if (!owner) return;
   const { shown, hidden } = await collectPeople(box.dataset.kind, owner);
   $('.people-box-list', box).innerHTML = personRows(shown, peopleEmails(box.dataset.kind, owner).length);
   const note = $('.people-hidden', box);
   note.hidden = !hidden.length;
   note.innerHTML = hidden.length ? `${hidden.length} hidden: ${esc(hidden.map(p => p.name || p.email).join(', '))}. <button type="button" class="link-btn" data-people-act="unhide">Show them again</button>` : '';
   tipify(box);
}

export function initPeople() {
   document.addEventListener('click', async e => {
      const btn = e.target.closest('[data-people-act]');
      if (btn) {
         e.preventDefault();
         e.stopPropagation();
      }
      // Opening the People tab picks up emails attached meanwhile
      const tab = btn ? null : e.target.closest('[data-mtab="people"]');
      if (tab) return $$('[data-people-owner]', tab.closest('form')).forEach(refreshPeopleBox);
      if (!btn) return;
      const box = btn.closest('[data-people-owner]');
      const owner = fileOwner(box.dataset.kind, box.dataset.id);
      if (!owner) return;
      const act = btn.dataset.peopleAct;
      if (act === 'copy') {
         try {
            await navigator.clipboard.writeText(btn.dataset.email);
            toast(`Copied ${btn.dataset.email}.`);
         } catch {
            toast('Could not copy to the clipboard.', { error: true });
         }
         return;
      }
      if (act === 'copy-all') {
         const { shown } = await collectPeople(box.dataset.kind, owner);
         const emails = [...new Set(shown.map(p => p.email).filter(Boolean))];
         if (!emails.length) return toast('There are no email addresses to copy yet.', { error: true });
         try {
            await navigator.clipboard.writeText(emails.join('; '));
            toast(`Copied ${emails.length} email address${emails.length === 1 ? '' : 'es'}.`);
         } catch {
            toast('Could not copy to the clipboard.', { error: true });
         }
         return;
      }
      if (act === 'add') {
         const nameIn = $('[data-people-name]', box);
         const emailIn = $('[data-people-email]', box);
         const name = nameIn.value.trim();
         const email = emailIn.value.trim().replace(/^mailto:/i, '');
         if (!name && !email) return nameIn.focus();
         if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            toast('That email address doesn’t look right.', { error: true });
            return emailIn.focus();
         }
         const { shown, hidden } = await collectPeople(box.dataset.kind, owner);
         const key = personKey({ name, email });
         const n = normName(name);
         const same = p => p.key === key || (!email && n && normName(p.name) === n) || (email && !p.email && n && normName(p.name) === n);
         const back = hidden.find(same);
         if (back) {
            owner.peopleHidden = owner.peopleHidden.filter(k => k !== back.key);
            toast(`${back.name || back.email} is back on the list.`);
         } else if (shown.some(same)) {
            toast(`${name || email} is already on the list.`);
            return;
         } else {
            owner.people = owner.people || [];
            owner.people.push({ id: uid(), name, email });
         }
         nameIn.value = '';
         emailIn.value = '';
         nameIn.focus();
      }
      if (act === 'remove') {
         if (btn.dataset.manual) owner.people = (owner.people || []).filter(p => p.id !== btn.dataset.manual);
         // Someone who is on the emails too would come straight back, so hide them as well
         if (!btn.dataset.manual || peopleEmails(box.dataset.kind, owner).length) owner.peopleHidden = [...new Set([...(owner.peopleHidden || []), btn.dataset.key])];
      }
      if (act === 'unhide') owner.peopleHidden = [];
      owner.updatedAt = Date.now();
      scheduleSave();
      refreshPeopleBox(box);
   }, true);

   document.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || !e.target.matches?.('[data-people-name], [data-people-email]')) return;
      e.preventDefault();
      e.stopPropagation();
      e.target.closest('[data-people-owner]').querySelector('[data-people-act="add"]').click();
   }, true);

}

