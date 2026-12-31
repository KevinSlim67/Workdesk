import { $$ } from '../core/dom.js';
import { addTomb, markNotionDirty, syncing } from '../integrations/notion.js';
import { openNotionPreview } from '../modals/notion-modals.js';
import { itemById, projectById, scheduleSave, ui } from '../store.js';
import { render } from './render.js';

/* Editors */

export const editors = new Set();

export function editorsFor(projectId) {
   return [...editors].filter(e => e.el.isConnected && e.projectId() === projectId);
}

export function editorFocused(projectId) {
   return editorsFor(projectId).some(e => e.el.contains(document.activeElement));
}

export function mountEditor(el) {
   const [kind, id] = el.dataset.editor.split(':');
   const owner = kind === 'project' ? projectById(id) : itemById(id);
   if (!owner || !window.BlockEditor) return;
   if (!Array.isArray(owner.notes)) owner.notes = [];
   const projectId = () => (kind === 'project' ? owner.id : owner.projectId);
   for (const e of [...editors]) if (e.el === el || !e.el.isConnected) editors.delete(e);
   const ed = new window.BlockEditor(el, {
      blocks: owner.notes,
      placeholder: kind === 'project' ? "Notes, checklists, links… type '/' for blocks" : "Notes for this work item… type '/' for blocks",
      readOnly: () => syncing.has(projectId()),
      onChange: () => {
         owner.updatedAt = Date.now();
         scheduleSave();
         markNotionDirty(projectId());
      },
      onRemove: block => addTomb(projectById(projectId()), block),
      onOpenPage: block => openNotionPreview(block.notionId, block.text)
   });
   editors.add({ el, ed, projectId });
}

export function mountEditors(root) {
   if (root) $$('[data-editor]', root).forEach(mountEditor);
}

export function refreshNotionUi(projectId) {
   editorsFor(projectId).forEach(e => {
      if (e.el.closest('#modal')) mountEditor(e.el);
   });
   const p = projectById(projectId);
   const viewing = ui.view === 'project' && (ui.projectId === projectId || p?.parentId === ui.projectId);
   const typing = document.activeElement?.closest?.('#main .blocks, #main input, #main textarea');
   if ((viewing && !typing) || ui.view === 'data') render();
}

