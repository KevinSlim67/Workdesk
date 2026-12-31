import { DEFAULT_COLORS, PROJECT_COLORS } from '../core/constants.js';
import { $, esc, uid } from '../core/dom.js';
import { icons } from '../core/icons.js';
import { deleteItem, moveItem } from '../domain/items.js';
import { byName, childrenOf, commit, parentOf, projectById, projectItems, state, topProjects, ui } from '../store.js';
import { confirmModal, modalError, openModal } from '../ui/modal.js';

/* Project modal */

export function openProjectModal(project, presetParentId = null) {
   const used = new Set(state.projects.map(p => p.color));
   const presetParent = projectById(presetParentId);
   const color = project?.color || presetParent?.color || [...DEFAULT_COLORS, ...PROJECT_COLORS].find(c => !used.has(c)) || PROJECT_COLORS[0];
   const hasChildren = !!project && childrenOf(project.id).length > 0;
   const parentId = project ? project.parentId || '' : presetParentId || '';
   const parentChoices = topProjects().filter(p => p !== project).sort(byName);
   const isCustom = !PROJECT_COLORS.includes(color);
   const customValue = isCustom ? color : '#6b7280';
   openModal({
      title: project ? (parentOf(project) ? 'Edit subproject' : 'Edit project') : presetParent ? `New subproject of ${esc(presetParent.name)}` : 'New project',
      body: `
         <label class="field"><span class="field-label">Name</span><input class="input" name="name" value="${esc(project?.name)}" placeholder="${presetParent ? 'e.g. Hub Support' : 'e.g. SITA'}" autocomplete="off" autofocus required></label>
         <label class="field"><span class="field-label">Parent project</span>
            <select class="select" name="parentId" data-search${hasChildren ? ' disabled' : ''}>
               <option value="">None: a main project</option>
               ${parentChoices.map(p => `<option value="${p.id}"${p.id === parentId ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}
            </select>
         </label>
         ${hasChildren ? '<p class="muted small">This project has subprojects, so it stays a main project.</p>' : '<p class="muted small">Pick a parent to make this a subproject. In reports its tasks appear under the parent, as “Subproject - Task”.</p>'}
         <div class="field"><span class="field-label">Colour</span>
            <div class="color-swatches">${PROJECT_COLORS.map(c => `<label class="color-swatch" style="--swatch:${c}" title="${c}"><input type="radio" name="color" value="${c}"${c === color ? ' checked' : ''}><span class="sr-only">${c}</span></label>`).join('')}
               <label class="color-swatch is-custom" style="--swatch:${customValue}" title="Pick any colour"><input type="radio" name="color" value="${customValue}" data-custom${isCustom ? ' checked' : ''}><span class="sr-only">Custom colour</span><input class="color-custom-input" type="color" value="${customValue}" aria-label="Pick any colour"></label>
            </div>
         </div>`,
      onInput: (e, form) => {
         if (!e.target.classList.contains('color-custom-input')) return;
         const radio = $('[data-custom]', form);
         radio.value = e.target.value;
         radio.checked = true;
         radio.closest('.color-swatch').style.setProperty('--swatch', e.target.value);
      },
      foot: `${project ? `<button class="btn btn-danger btn-sm" type="button" data-modal-action="delete">${icons.trash} Delete</button><span class="spacer"></span>` : ''}
         <button class="btn btn-outline btn-sm" type="button" data-close>Cancel</button>
         <button class="btn btn-primary btn-sm" type="submit">${project ? 'Save' : 'Create project'}</button>`,
      onSubmit: form => {
         const name = form.name.value.trim();
         if (!name) return modalError(form, 'Give the project a name.');
         const newParent = hasChildren ? null : form.parentId.value || null;
         if (state.projects.some(p => p !== project && (p.parentId || null) === newParent && p.name.toLowerCase() === name.toLowerCase())) return modalError(form, newParent ? 'This parent already has a subproject with this name.' : 'A main project with this name already exists.');
         const chosen = form.querySelector('[name=color]:checked')?.value || color;
         if (project) {
            Object.assign(project, { name, color: chosen });
            if (newParent) project.parentId = newParent;
            else delete project.parentId;
         } else {
            const p = { id: uid(), name, color: chosen };
            if (newParent) p.parentId = newParent;
            state.projects.push(p);
            ui.lastProjectId = p.id;
         }
         commit();
      },
      onClick: async action => {
         if (action !== 'delete') return;
         const count = state.tasks.filter(t => t.projectId === project.id).length;
         const parent = parentOf(project);
         const subs = childrenOf(project.id);
         const ok = await confirmModal(parent ? 'Delete subproject?' : 'Delete project?', `“${esc(project.name)}” will be removed.${count ? ` Its ${count} task${count === 1 ? '' : 's'} and their time are kept and moved to <strong>${esc(parent ? parent.name : 'No project')}</strong>.` : ''}${subs.length ? ` Its ${subs.length} subproject${subs.length === 1 ? ' becomes a main project' : 's become main projects'}.` : ''}${projectItems(project.id).length ? ` Its work items ${parent ? `move to ${esc(parent.name)}` : 'and their notes are deleted'}.` : ''}${project.notion?.pageId ? ' The linked Notion page is not touched.' : ''}`);
         if (!ok) return;
         projectItems(project.id, { includeArchived: true }).forEach(i => {
            if (parent) moveItem(i, parent.id);
            else deleteItem(i);
         });
         state.tasks.forEach(t => {
            if (t.projectId === project.id) t.projectId = parent ? parent.id : null;
         });
         subs.forEach(p => delete p.parentId);
         state.projects = state.projects.filter(p => p !== project);
         if (ui.projectId === project.id) ui.view = 'board';
         commit();
      }
   });
}

