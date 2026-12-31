import { aiEmailSection } from './ai-helpers.js';
import { $, esc } from '../core/dom.js';
import { icons } from '../core/icons.js';
import { commit, scheduleSave } from '../store.js';
import { openModal } from '../ui/modal.js';
import { toast } from '../ui/toast.js';
import { tipify } from '../ui/tooltips.js';

/* Emails */

export const fmtDateTime = iso => new Date(iso).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
export const fmtSize = n => (n < 1024 ? `${n} B` : n < 1048576 ? `${Math.round(n / 1024)} KB` : `${(n / 1048576).toFixed(1)} MB`);
export const personName = p => (p ? p.name || p.email : 'Unknown sender');
export const hasFiles = e => [...(e.dataTransfer?.types || [])].includes('Files');

export async function uploadEmails(files) {
   const out = [];
   for (const f of files) {
      if (!/\.(eml|msg)$/i.test(f.name) && f.type !== 'message/rfc822') {
         toast(`“${f.name}” is not an email file. In Outlook use ••• → Save as, then drop the .eml file.`, { error: true });
         continue;
      }
      try {
         const res = await fetch('/api/emails', { method: 'POST', headers: { 'X-Filename': encodeURIComponent(f.name), 'Content-Type': 'application/octet-stream' }, body: f });
         const data = await res.json();
         if (!res.ok) throw new Error(data.error || 'Could not read the email');
         out.push(data);
      } catch (err) {
         toast(err.message, { error: true });
      }
   }
   return out;
}

export function attachEmails(owner, summaries) {
   owner.emails = owner.emails || [];
   let added = 0;
   summaries.forEach(s => {
      if (owner.emails.some(e => e.id === s.id)) return;
      owner.emails.push(s);
      added++;
   });
   owner.updatedAt = Date.now();
   return added;
}

export function emailRows(list) {
   if (!list?.length) return '<div class="log-empty">No emails attached yet.</div>';
   return `<div class="email-list">${list.map(e => `
      <div class="email-row">
         <button type="button" class="email-open" data-modal-action="open-email" data-email-id="${e.id}">
            <span class="email-icon">${icons.mail}</span>
            <span class="email-main"><strong>${esc(e.subject)}</strong><span>${esc(personName(e.from))}${e.date ? ` · ${esc(fmtDateTime(e.date))}` : ''}</span></span>
            ${e.earlier ? `<span class="email-badge" title="Messages in this thread">${e.earlier + 1} msgs</span>` : ''}
            ${e.attachments ? `<span class="email-badge" title="Attachments">${icons.paperclip}${e.attachments}</span>` : ''}
         </button>
         <button type="button" class="icon-btn icon-btn-sm is-danger" data-modal-action="remove-email" data-email-id="${e.id}" title="Remove from here" aria-label="Remove email">${icons.close}</button>
      </div>`).join('')}</div>`;
}

export function emailBox(list) {
   return `
      <div class="email-box">
         <div class="email-box-list">${emailRows(list)}</div>
         <label class="email-drop" data-email-drop>${icons.mail}<span>Drop emails here (.eml files), or <u>choose files</u></span><input type="file" accept=".eml,message/rfc822" multiple hidden data-email-input></label>
      </div>`;
}

export function wireEmailBox(form, owner) {
   const box = $('.email-box', form);
   if (!box) return () => {};
   const refresh = () => {
      $('.email-box-list', box).innerHTML = emailRows(owner.emails);
      tipify(box);
   };
   const add = async files => {
      const drop = $('[data-email-drop]', box);
      drop.classList.add('is-busy');
      const summaries = await uploadEmails(files);
      drop.classList.remove('is-busy');
      const added = attachEmails(owner, summaries);
      if (!added) return;
      scheduleSave();
      refresh();
      toast(`Attached ${added} email${added === 1 ? '' : 's'}.`);
   };
   $('[data-email-input]', box).addEventListener('change', e => {
      add([...e.target.files]);
      e.target.value = '';
   });
   const drop = $('[data-email-drop]', box);
   drop.addEventListener('dragover', e => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      drop.classList.add('is-over');
   });
   drop.addEventListener('dragleave', () => drop.classList.remove('is-over'));
   drop.addEventListener('drop', e => {
      e.preventDefault();
      e.stopPropagation();
      drop.classList.remove('is-over');
      add([...e.dataTransfer.files]);
   });
   return refresh;
}

export function removeEmail(owner, emailId) {
   const removed = (owner.emails || []).find(e => e.id === emailId);
   owner.emails = (owner.emails || []).filter(e => e.id !== emailId);
   scheduleSave();
   if (removed) {
      toast(`Removed “${removed.subject}”.`, {
         action: {
            label: 'Undo',
            run: () => {
               attachEmails(owner, [removed]);
               commit();
            }
         }
      });
   }
}

export async function openEmailModal(id, { onBack } = {}) {
   const foot = data => `${onBack ? `<button class="btn btn-outline btn-sm" type="button" data-modal-action="back">${icons.left} Back</button>` : ''}<span class="spacer"></span>${data ? `<a class="btn btn-outline btn-sm" href="/api/emails/${id}/eml" download>${icons.download} Download .eml</a>` : ''}<button class="btn btn-primary btn-sm" type="button" data-close>Close</button>`;
   const onClick = action => {
      if (action === 'back' && onBack) onBack();
   };
   openModal({ wide: true, title: `${icons.mail} Email`, body: '<p class="muted">Loading…</p>', foot: foot(null), onClick });
   let data;
   try {
      const res = await fetch(`/api/emails/${id}`);
      data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not open the email');
   } catch (err) {
      openModal({ wide: true, title: `${icons.mail} Email`, body: `<p class="modal-error">${esc(err.message)}</p>`, foot: foot(null), onClick });
      return;
   }
   const person = p => (p ? `<a class="person" href="mailto:${esc(p.email || '')}" title="${esc(p.email || p.name)}">${esc(p.name || p.email)}</a>` : '');
   const atts = data.attachments.filter(a => !a.inline);
   const form = openModal({
      wide: true,
      title: `${icons.mail} ${esc(data.subject)}`,
      body: `
         <div class="email-headers">
            <span>From</span><div class="people">${person(data.from) || '<span class="muted">Unknown</span>'}</div>
            ${data.date ? `<span>Date</span><div>${esc(fmtDateTime(data.date))}</div>` : ''}
            ${data.to.length ? `<span>To</span><div class="people">${data.to.map(person).join('')}</div>` : ''}
            ${data.cc.length ? `<span>Cc</span><div class="people">${data.cc.map(person).join('')}</div>` : ''}
         </div>
         ${atts.length ? `<div class="section-label">Attachments · ${atts.length}</div><div class="email-atts">${atts.map(a => `<a class="email-att" href="/api/emails/${id}/att/${a.n}?download=1" download="${esc(a.name)}">${icons.paperclip}<span>${esc(a.name)}</span><small>${fmtSize(a.size)}</small></a>`).join('')}</div>` : ''}
         ${aiEmailSection(id)}
         <div class="section-label">Message</div>
         ${data.html ? '<iframe class="email-frame" sandbox="allow-popups allow-popups-to-escape-sandbox" title="Email content"></iframe><p class="muted small">Pictures from the internet are blocked for privacy; attached pictures show.</p>' : `<pre class="email-text">${esc(data.text || '(empty)')}</pre>`}
         ${data.earlier.length ? `
         <details class="history email-thread">
            <summary>Earlier in this thread <span class="muted">· ${data.earlier.length} message${data.earlier.length === 1 ? '' : 's'}</span></summary>
            <div class="thread-list">${data.earlier.map(m => `
               <div class="thread-msg">
                  <div class="thread-head"><strong>${esc(personName(m.from))}</strong><span>${esc(m.sent)}</span></div>
                  ${m.to.length || m.cc.length ? `<div class="thread-meta">${m.to.length ? `To: ${esc(m.to.map(personName).join(', '))}` : ''}${m.cc.length ? ` · Cc: ${esc(m.cc.map(personName).join(', '))}` : ''}</div>` : ''}
                  <pre class="email-text">${esc(m.body)}</pre>
               </div>`).join('')}</div>
         </details>` : ''}
         <div class="section-label">People involved · ${data.people.length}</div>
         <div class="people">${data.people.map(p => `${person(p)}`).join('')}</div>`,
      foot: foot(data),
      onClick
   });
   const frame = $('.email-frame', form);
   if (frame) {
      frame.srcdoc = `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${location.origin} data:; style-src 'unsafe-inline'; font-src data:"><base target="_blank"><style>body{font-family:'Segoe UI',Arial,sans-serif;font-size:14px;line-height:1.5;color:#171a1f;margin:16px;overflow-wrap:anywhere}img{max-width:100%;height:auto}</style>${data.html}`;
   }
}

