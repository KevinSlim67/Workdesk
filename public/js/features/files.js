import { $, esc, uid } from '../core/dom.js';
import { fmtShort, toISO } from '../core/format.js';
import { icons } from '../core/icons.js';
import { fmtSize } from './emails.js';
import { flush, itemById, projectById, scheduleSave, setStatus, taskById, unsaved } from '../store.js';
import { toast } from '../ui/toast.js';
import { tipify } from '../ui/tooltips.js';

/* Attached files (stored by the server in data/files/<Project>/…, see server.js) */

export const FILE_HEADERS = { 'X-Tasks-Tracker': '1' };
export const VIEWABLE = /\.(pdf|png|jpe?g|gif|webp|svg|txt|csv|json|md|log|mp4|mp3)$/i;
export const fileUrl = rel => `/api/files/raw?rel=${encodeURIComponent(rel)}`;
export const fileOwner = (kind, id) => (kind === 'task' ? taskById(id) : kind === 'item' ? itemById(id) : projectById(id));

export async function filesApi(url, body) {
   const res = await fetch(url, { method: 'POST', headers: { ...FILE_HEADERS, 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
   const data = await res.json().catch(() => ({}));
   if (!res.ok) throw new Error(data.error || 'Something went wrong with that file.');
   return data;
}

export async function sendFile(file, params) {
   const res = await fetch(`/api/files/upload?${new URLSearchParams({ ...params, name: file.name })}`, { method: 'POST', headers: { ...FILE_HEADERS, 'Content-Type': 'application/octet-stream' }, body: file });
   const data = await res.json().catch(() => ({}));
   if (!res.ok) throw new Error(data.error || `Could not save “${file.name}”.`);
   return data;
}

// Everything dropped, folders included: [{ file, path: 'Folder/sub/name.pdf' or 'name.pdf' }]
export async function droppedFiles(dt) {
   const entries = [...(dt.items || [])].map(i => i.webkitGetAsEntry?.()).filter(Boolean);
   if (!entries.length) return [...dt.files].map(file => ({ file, path: file.name }));
   const out = [];
   const walk = async (entry, prefix) => {
      if (entry.isFile) {
         const file = await new Promise((res, rej) => entry.file(res, rej));
         out.push({ file, path: prefix + file.name });
      } else if (entry.isDirectory) {
         const reader = entry.createReader();
         let batch;
         do {
            batch = await new Promise((res, rej) => reader.readEntries(res, rej));
            for (const child of batch) await walk(child, `${prefix}${entry.name}/`);
         } while (batch.length);
      }
   };
   for (const entry of entries) await walk(entry, '');
   return out;
}

// Copies the files to the server and records them on the owner. Folders stay folders.
export async function attachFiles(kind, owner, list) {
   if (!list.length) return 0;
   if (unsaved) await flush();
   owner.files = owner.files || [];
   const folders = new Map();
   const singles = [];
   list.forEach(x => {
      const parts = x.path.split('/');
      if (parts.length > 1) (folders.get(parts[0]) || folders.set(parts[0], []).get(parts[0])).push({ file: x.file, sub: parts.slice(1, -1).join('/') });
      else singles.push(x.file);
   });
   let added = 0;
   setStatus('Saving files…');
   for (const file of singles) {
      try {
         const r = await sendFile(file, { kind, id: owner.id });
         owner.files.push({ id: uid(), kind: 'file', name: r.name, rel: r.rel, size: r.size, at: Date.now() });
         added++;
      } catch (err) {
         toast(err.message, { error: true });
      }
   }
   for (const [name, files] of folders) {
      try {
         const dir = await filesApi('/api/files/folder', { kind, id: owner.id, name });
         let size = 0;
         for (const f of files) size += (await sendFile(f.file, { dir: dir.rel, sub: f.sub })).size;
         owner.files.push({ id: uid(), kind: 'folder', name: dir.name, rel: dir.rel, count: files.length, size, at: Date.now() });
         added++;
      } catch (err) {
         toast(err.message, { error: true });
      }
   }
   if (added) {
      owner.updatedAt = Date.now();
      scheduleSave();
   } else setStatus('');
   return added;
}

export function fileRows(list) {
   if (!list?.length) return '<div class="log-empty">No files attached yet.</div>';
   return `<div class="files-list">${list.map(f => {
      const icon = f.kind === 'folder' || f.dir ? icons.folder : f.kind === 'link' ? icons.external : icons.paperclip;
      const meta = f.kind === 'link' ? `Linked · ${f.path}` : f.kind === 'folder' ? `Folder · ${f.count} file${f.count === 1 ? '' : 's'} · ${fmtSize(f.size || 0)}` : `${fmtSize(f.size || 0)} · added ${fmtShort(toISO(new Date(f.at)))}`;
      return `
         <div class="file-row">
            <button type="button" class="file-open" data-file-act="open" data-fid="${f.id}" title="${f.kind === 'link' ? esc(f.path) : f.kind === 'file' && VIEWABLE.test(f.name) ? 'Open in a new tab' : 'Open'}">
               <span class="file-icon">${icon}</span>
               <span class="file-main"><strong>${esc(f.name)}</strong><span>${esc(meta)}</span></span>
            </button>
            <button type="button" class="icon-btn icon-btn-sm" data-file-act="reveal" data-fid="${f.id}" title="Show in File Explorer" aria-label="Show in File Explorer">${icons.folder}</button>
            <button type="button" class="icon-btn icon-btn-sm is-danger" data-file-act="remove" data-fid="${f.id}" title="${f.kind === 'link' ? 'Remove the link (the folder stays where it is)' : 'Remove and delete the stored copy'}" aria-label="Remove">${icons.close}</button>
         </div>`;
   }).join('')}</div>`;
}

export function filesBox(kind, owner) {
   return `
      <div class="files-box" data-files-owner data-kind="${kind}" data-id="${owner.id}">
         <div class="files-box-list">${fileRows(owner.files)}</div>
         <div class="files-drop" data-files-drop>
            <span class="files-drop-text">${icons.paperclip}<span>Drop files or folders here</span></span>
            <span class="files-drop-actions">
               <label class="link-btn">Add files<input type="file" multiple hidden data-files-input></label>
               <label class="link-btn">Add a folder<input type="file" webkitdirectory hidden data-files-input></label>
               <button type="button" class="link-btn" data-file-act="link-toggle" title="Point to a folder or file somewhere else on this PC, without copying it">Link a path</button>
               <button type="button" class="link-btn" data-file-act="open-owner" title="Open this ${kind === 'item' ? 'work item' : kind}’s folder in File Explorer">Open its folder</button>
            </span>
         </div>
         <div class="files-link" hidden>
            <input class="input input-sm" data-files-link placeholder="Paste a folder or file path, e.g. C:\\Users\\you\\Documents\\Client brief" autocomplete="off" spellcheck="false">
            <button type="button" class="btn btn-sm" data-file-act="link-add">Link</button>
         </div>
      </div>`;
}

export const refreshFilesBox = box => {
   const owner = fileOwner(box.dataset.kind, box.dataset.id);
   if (owner) $('.files-box-list', box).innerHTML = fileRows(owner.files);
   tipify(box);
};

export async function addToFilesBox(box, list) {
   const owner = fileOwner(box.dataset.kind, box.dataset.id);
   if (!owner || !list.length) return;
   box.classList.add('is-busy');
   const added = await attachFiles(box.dataset.kind, owner, list);
   box.classList.remove('is-busy');
   refreshFilesBox(box);
   if (added) toast(`Attached ${added} item${added === 1 ? '' : 's'}.`);
}

export function initFiles() {
   document.addEventListener('click', async e => {
      const btn = e.target.closest('[data-file-act]');
      if (!btn) return;
      e.preventDefault();
      e.stopPropagation();
      const box = btn.closest('[data-files-owner]');
      const kind = box.dataset.kind;
      const owner = fileOwner(kind, box.dataset.id);
      if (!owner) return;
      const act = btn.dataset.fileAct;
      const f = (owner.files || []).find(x => x.id === btn.dataset.fid);
      const where = f ? (f.kind === 'link' ? { path: f.path } : { rel: f.rel }) : null;
      try {
         if (act === 'open' && f) {
            if (f.kind === 'file' && VIEWABLE.test(f.name)) window.open(fileUrl(f.rel), '_blank', 'noopener');
            else await filesApi('/api/files/open', where);
         } else if (act === 'reveal' && f) {
            await filesApi('/api/files/reveal', where);
         } else if (act === 'open-owner') {
            if (unsaved) await flush();
            await filesApi('/api/files/owner', { kind, id: owner.id });
         } else if (act === 'link-toggle') {
            const row = $('.files-link', box);
            row.hidden = !row.hidden;
            if (!row.hidden) $('[data-files-link]', row).focus();
         } else if (act === 'link-add') {
            const input = $('[data-files-link]', box);
            const p = input.value.trim().replace(/^"(.*)"$/, '$1');
            if (!p) return input.focus();
            const st = await filesApi('/api/files/stat', { path: p });
            if (!st.exists) throw new Error('Nothing found at that path. Copy it from the File Explorer address bar.');
            owner.files = owner.files || [];
            owner.files.push({ id: uid(), kind: 'link', name: st.name || p, path: p, dir: st.dir, at: Date.now() });
            owner.updatedAt = Date.now();
            input.value = '';
            $('.files-link', box).hidden = true;
            scheduleSave();
            refreshFilesBox(box);
         } else if (act === 'remove' && f) {
            if (f.kind !== 'link' && !window.confirm(`Remove “${f.name}”? The stored copy in the app's files folder is deleted.`)) return;
            if (f.kind !== 'link') await filesApi('/api/files/delete', { rel: f.rel });
            owner.files = owner.files.filter(x => x !== f);
            owner.updatedAt = Date.now();
            scheduleSave();
            refreshFilesBox(box);
         }
      } catch (err) {
         toast(err.message, { error: true });
      }
   }, true);

   document.addEventListener('change', e => {
      const input = e.target.closest?.('[data-files-input]');
      if (!input) return;
      const list = [...input.files].map(file => ({ file, path: file.webkitRelativePath || file.name }));
      input.value = '';
      addToFilesBox(input.closest('[data-files-owner]'), list);
   });

   document.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || !e.target.matches?.('[data-files-link]')) return;
      e.preventDefault();
      e.stopPropagation();
      e.target.closest('[data-files-owner]').querySelector('[data-file-act="link-add"]').click();
   }, true);

}

