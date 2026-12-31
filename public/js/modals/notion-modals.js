import { $, esc } from '../core/dom.js';
import { icons } from '../core/icons.js';
import { notionInfo, stripNotion, syncProject } from '../integrations/notion.js';
import { commit, parentOf, projectItems, state } from '../store.js';
import { jq } from '../ui/enhance.js';
import { modal, modalError, openModal } from '../ui/modal.js';

/* Notion page preview */

export const previewStack = [];

export async function openNotionPreview(pageId, title, { push = true } = {}) {
   if (!pageId) return;
   if (push) previewStack.push({ pageId, title });
   const back = previewStack.length > 1 ? `<button class="btn btn-outline btn-sm" type="button" data-modal-action="back">${icons.left} Back</button>` : '';
   const foot = data => `${back}<span class="spacer"></span>${data?.page?.url ? `<a class="btn btn-outline btn-sm" href="${esc(data.page.url)}" target="_blank" rel="noopener">${icons.external} Open in Notion</a>` : ''}<button class="btn btn-primary btn-sm" type="button" data-close>Close</button>`;
   const onClick = action => {
      if (action !== 'back') return;
      previewStack.pop();
      const prev = previewStack[previewStack.length - 1];
      if (prev) openNotionPreview(prev.pageId, prev.title, { push: false });
   };
   openModal({ wide: true, title: `${icons.notion} ${esc(title || 'Notion page')}`, body: '<p class="muted">Loading from Notion…</p>', foot: foot(null), onClick });
   try {
      const res = await fetch(`/api/notion/page/${encodeURIComponent(pageId)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not load the page');
      if (previewStack[previewStack.length - 1]?.pageId !== pageId) return;
      const form = openModal({
         wide: true,
         title: `${icons.notion} ${esc(data.page.title || title || 'Notion page')}`,
         body: `<p class="muted small">Read-only view of this Notion page. Open it in Notion to edit it.</p><div class="editor-card is-preview"><div class="editor-preview"></div></div>`,
         foot: foot(data),
         onClick
      });
      const blocks = data.blocks.map(b => ({ ...b, id: b.notionId }));
      new window.BlockEditor($('.editor-preview', form), {
         blocks,
         readOnly: () => true,
         placeholder: '',
         onOpenPage: b => openNotionPreview(b.notionId, b.text)
      });
      if (!blocks.length) $('.editor-preview', form).innerHTML = '<div class="blocks-empty">This page is empty.</div>';
   } catch (err) {
      openModal({ wide: true, title: `${icons.notion} ${esc(title || 'Notion page')}`, body: `<p class="modal-error">${esc(err.message)}</p>`, foot: foot(null), onClick });
   }
}

/* Notion link modal */

export async function openNotionLinkModal(project) {
   openModal({ title: `${icons.notion} Link to Notion`, body: '<p class="muted">Loading the pages in your Notion database…</p>', foot: '<button class="btn btn-outline btn-sm" type="button" data-close>Cancel</button>' });
   let pages;
   try {
      const res = await fetch('/api/notion/pages');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not load pages');
      pages = data.pages;
   } catch (err) {
      openModal({ title: `${icons.notion} Link to Notion`, body: `<p class="modal-error">${esc(err.message)}</p>`, foot: '<button class="btn btn-outline btn-sm" type="button" data-close>Close</button>' });
      return;
   }
   const compactId = id => String(id || '').replace(/-/g, '');
   const taken = new Map(state.projects.filter(p => p !== project && p.notion?.pageId).map(p => [compactId(p.notion.pageId), p]));
   const parentPage = parentOf(project)?.notion?.pageId;
   const guess = pages.find(pg => pg.title.trim().toLowerCase() === project.name.trim().toLowerCase() && !taken.has(compactId(pg.id)))
      || pages.find(pg => parentPage && compactId(pg.id) === compactId(parentPage));
   const hasNotes = (project.notes || []).some(b => b.text) || projectItems(project.id).length;
   let subpages = [];

   const loadSubpages = async f => {
      const pg = pages.find(x => x.id === f.page.value);
      const sel = f.sub;
      const owner = pg && taken.get(compactId(pg.id));
      sel.innerHTML = `<option value="">${owner ? `Whole page (linked to ${esc(owner.name)})` : 'Whole page'}</option><option value="" disabled>Loading sub-pages…</option>`;
      sel.options[0].disabled = !!owner;
      jq(sel).trigger('change.select2');
      if (!pg) return;
      try {
         const res = await fetch(`/api/notion/subpages/${encodeURIComponent(pg.id)}`);
         const data = await res.json();
         if (!res.ok) throw new Error(data.error);
         if (f.page.value !== pg.id) return;
         subpages = data.pages;
         const match = subpages.find(s => s.title.trim().toLowerCase() === project.name.trim().toLowerCase() && !taken.has(compactId(s.id)));
         sel.innerHTML = `<option value="">${owner ? `Whole page (linked to ${esc(owner.name)})` : 'Whole page'}</option>` + subpages.map(s => {
            const subOwner = taken.get(compactId(s.id));
            return `<option value="${s.id}"${subOwner ? ' disabled' : ''}${match && match.id === s.id ? ' selected' : ''}>${'— '.repeat(s.depth)}📄 ${esc(s.title)}${subOwner ? ` (linked to ${esc(subOwner.name)})` : ''}</option>`;
         }).join('');
         sel.options[0].disabled = !!owner;
         if (owner && !match) {
            const firstFree = [...sel.options].find(o => !o.disabled);
            if (firstFree) sel.value = firstFree.value;
         }
         $('#sub-count', f).textContent = subpages.length ? `${subpages.length} sub-page${subpages.length === 1 ? '' : 's'} in this page.` : 'This page has no sub-pages.';
      } catch (err) {
         sel.innerHTML = `<option value="">${owner ? `Whole page (linked to ${esc(owner.name)})` : 'Whole page'}</option>`;
         $('#sub-count', f).textContent = `Could not load sub-pages: ${err.message}`;
      }
      jq(sel).trigger('change.select2');
   };

   openModal({
      title: `${icons.notion} Link “${esc(project.name)}” to Notion`,
      body: `
         <p class="muted small">Pick its page in <strong>${esc(notionInfo.databaseTitle || 'your database')}</strong>, or a sub-page inside it (e.g. “Card Payments” inside SITA). The page's content and this project's page sync both ways. Work items appear on the Notion page as a checklist under a “Work items” heading.</p>
         <label class="field"><span class="field-label">Notion page</span>
            <select class="select" name="page" data-search>
               ${pages.map(pg => {
                  const owner = taken.get(compactId(pg.id));
                  return `<option value="${pg.id}"${guess && guess.id === pg.id ? ' selected' : ''}>${esc(pg.icon ? `${pg.icon} ` : '')}${esc(pg.title)}${pg.status ? ` · ${esc(pg.status.name)}` : ''}${owner ? ` (linked to ${esc(owner.name)})` : ''}</option>`;
               }).join('')}
            </select>
         </label>
         <label class="field"><span class="field-label">Sync with</span>
            <select class="select" name="sub" data-search><option value="">Whole page</option></select>
         </label>
         <p class="muted small" id="sub-count"></p>
         ${hasNotes ? '<p class="muted small">What you already wrote here is added to the end of the Notion page on the first sync.</p>' : ''}
         ${pages.length ? '' : '<p class="modal-error">No pages found in that database.</p>'}`,
      foot: `<button class="btn btn-outline btn-sm" type="button" data-close>Cancel</button><button class="btn btn-primary btn-sm" type="submit">${icons.sync} Link &amp; sync</button>`,
      onOpen: f => loadSubpages(f),
      onInput: (e, f) => {
         if (e.target.name === 'page' && e.type === 'change') loadSubpages(f);
      },
      onSubmit: f => {
         const pg = pages.find(x => x.id === f.page.value);
         if (!pg) return modalError(f, 'Pick a page.');
         const sub = subpages.find(s => s.id === f.sub.value);
         const target = sub ? { id: sub.id, title: `${pg.title} › ${sub.title}`, url: `https://www.notion.so/${compactId(sub.id)}`, status: null } : { id: pg.id, title: pg.title, url: pg.url, status: pg.status };
         const owner = taken.get(compactId(target.id));
         if (owner) return modalError(f, `That page is already linked to ${owner.name}. Pick a sub-page, or unlink ${owner.name} first.`);
         if (project.notion?.pageId && compactId(project.notion.pageId) !== compactId(target.id)) stripNotion(project);
         project.notion = { pageId: target.id, title: target.title, url: target.url, status: target.status, tombs: [], lastSync: null, error: null, dirty: true };
         commit();
         syncProject(project);
      }
   });
}

export function initNotionModals() {
   modal.addEventListener('close', () => {
      previewStack.length = 0;
   });

}

