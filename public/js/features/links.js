import { $, esc, uid } from '../core/dom.js';
import { icons } from '../core/icons.js';
import { copyText } from '../core/util.js';
import { fileOwner } from './files.js';
import { parentOf, projectById, scheduleSave } from '../store.js';
import { modal, openModal } from '../ui/modal.js';
import { render } from '../ui/render.js';
import { toast } from '../ui/toast.js';
import { tipify } from '../ui/tooltips.js';

/* Links on projects and work items: owner.links = [{ id, label, url }]. A project linked to Notion also gets its
   Notion page as a link (not stored).
   Links are inherited down: project, then subproject, then work item. A link of its own with the same label (e.g.
   "Staging") overrides the inherited one; an inherited link can be hidden on the item (owner.linksHidden = [label keys]). */

export const LINK_GUESS = [
   [/github\.com\/[^/]+\/[^/]+\/pull\/\d+|\/pullrequest\/\d+|bitbucket\.org\/.+\/pull-requests\/\d+|gitlab\..+\/merge_requests\/\d+/i, 'PR'],
   [/github\.com|gitlab\.|bitbucket\.org|dev\.azure\.com|visualstudio\.com/i, 'Repo'],
   [/figma\.com/i, 'Figma'],
   [/notion\.(so|site)/i, 'Notion'],
   [/atlassian\.net|jira\./i, 'Jira'],
   [/\/(admin|cms|umbraco|kentico|sitecore|wp-admin|_layouts|_admin)(\/|$|\?)/i, 'CMS admin'],
   [/\/\/(www\.)?(staging|stage|stg|uat|qa|dev|test|preprod)[.-]|[.-](staging|stage|stg|uat|qa|dev|test|preprod)\./i, 'Staging'],
   [/sharepoint\.com/i, 'SharePoint']
];

export function normalizeUrl(raw) {
   let v = String(raw || '').trim();
   if (!v) return null;
   if (!/^[a-z][a-z0-9+.-]*:/i.test(v)) v = `https://${v}`;
   try {
      const u = new URL(v);
      return /^https?:$/.test(u.protocol) ? u.href : null;
   } catch {
      return null;
   }
}

export const urlHost = url => {
   try {
      return new URL(url).host.replace(/^www\./, '');
   } catch {
      return url;
   }
};
export const guessLinkLabel = url => (LINK_GUESS.find(([re]) => re.test(url)) || [null, urlHost(url)])[1];

const labelKey = l => l.label.trim().toLowerCase();

// The links set on this project or work item itself
function ownLinks(kind, owner) {
   const auto = kind === 'project' && owner.notion?.pageId ? [{ id: 'notion', label: 'Notion page', url: owner.notion.url || `https://www.notion.so/${owner.notion.pageId.replace(/-/g, '')}`, auto: true }] : [];
   return [...auto, ...(owner.links || [])];
}

// What a project passes down: its parent's links, then its own (the same label lower down wins)
function inheritedLinks(kind, owner) {
   const project = kind === 'item' ? projectById(owner.projectId) : kind === 'project' ? parentOf(owner) : null;
   if (!project) return [];
   const fromProject = l => ({ ...l, inherited: true, from: project.name });
   return [...inheritedLinks('project', project), ...ownLinks('project', project).map(fromProject)];
}

// Everything that applies here: inherited links first, then its own; overridden and hidden ones left out
export function ownerLinks(kind, owner, { withHidden = false } = {}) {
   const own = ownLinks(kind, owner);
   const ownKeys = new Set(own.map(labelKey));
   const hidden = new Set(owner.linksHidden || []);
   const seen = new Map();
   inheritedLinks(kind, owner).forEach(l => seen.set(labelKey(l), l)); // a subproject's link replaces its parent's
   const inherited = [...seen.values()].filter(l => !ownKeys.has(labelKey(l)) && (withHidden || !hidden.has(labelKey(l))));
   return [...inherited, ...own];
}

const hiddenLinks = (kind, owner) => ownerLinks(kind, owner, { withHidden: true }).filter(l => l.inherited && (owner.linksHidden || []).includes(labelKey(l)));

export const linkChip = l => `<a class="link-chip" href="${esc(l.url)}" target="_blank" rel="noopener" title="${esc(l.url)}">${icons.external}<span>${esc(l.label)}</span></a>`;

/* Branch: set by hand (owner.branch). A work item uses its own, else its project's (a subproject's, else its parent's).
   Nothing is made up from titles: with no branch set anywhere, there is none. */

function projectBranch(project) {
   if (!project) return null;
   if (project.branch) return { name: project.branch, from: project.name };
   return projectBranch(parentOf(project));
}

// What it inherits (from the project above it), or null
export const inheritedBranch = (kind, owner) => projectBranch(kind === 'item' ? projectById(owner.projectId) : kind === 'project' ? parentOf(owner) : null);

// The branch that applies here: { name, from } (from is null when it is its own), or null
export function branchFor(kind, owner) {
   if (owner.branch) return { name: owner.branch, from: null };
   return inheritedBranch(kind, owner);
}

export function linkRows(kind, owner) {
   const list = ownerLinks(kind, owner);
   const hidden = hiddenLinks(kind, owner);
   const hiddenNote = hidden.length ? `<p class="muted small links-hidden">Hidden here: ${esc(hidden.map(l => l.label).join(', '))}. <button type="button" class="link-btn" data-link-act="unhide">Show again</button></p>` : '';
   if (!list.length) return `<div class="log-empty">No links yet. Paste a repo, PR, staging or prod URL, Figma file or CMS admin below.</div>${hiddenNote}`;
   return `<div class="files-list">${list.map(l => {
      const actions = l.inherited
         ? `<button type="button" class="icon-btn icon-btn-sm is-danger" data-link-act="hide" data-key="${esc(labelKey(l))}" title="Hide here (it stays on ${esc(l.from)})" aria-label="Hide">${icons.close}</button>`
         : l.auto
            ? ''
            : `<button type="button" class="icon-btn icon-btn-sm" data-link-act="rename" data-lid="${l.id}" title="Rename" aria-label="Rename">${icons.edit}</button>
         <button type="button" class="icon-btn icon-btn-sm is-danger" data-link-act="remove" data-lid="${l.id}" title="Remove" aria-label="Remove">${icons.close}</button>`;
      return `
      <div class="file-row link-row${l.inherited ? ' is-inherited' : ''}">
         <a class="file-open" href="${esc(l.url)}" target="_blank" rel="noopener" title="Open in a new tab">
            <span class="file-icon">${icons.external}</span>
            <span class="file-main"><strong>${esc(l.label)}${l.inherited ? `<em class="link-from">from ${esc(l.from)}</em>` : ''}</strong><span>${esc(l.url)}</span></span>
         </a>
         <button type="button" class="icon-btn icon-btn-sm" data-link-act="copy" data-url="${esc(l.url)}" title="Copy the URL" aria-label="Copy URL">${icons.copy}</button>
         ${actions}
      </div>`;
   }).join('')}</div>${hiddenNote}`;
}

export function linksBox(kind, owner) {
   return `
      <div class="files-box links-box" data-links-owner data-kind="${kind}" data-id="${owner.id}">
         <div class="links-box-list">${linkRows(kind, owner)}</div>
         ${kind === 'item' || parentOf(owner) ? `<p class="muted small links-hint">Links from the ${kind === 'item' ? 'project' : 'parent project'} show here too. Add one with the same label (e.g. Staging) to use a different address here.</p>` : ''}
         <div class="people-add">
            <input class="input input-sm" data-link-url placeholder="Paste a URL" autocomplete="off" spellcheck="false" aria-label="URL">
            <input class="input input-sm links-label" data-link-label placeholder="Label (optional)" autocomplete="off" aria-label="Label">
            <button type="button" class="btn btn-sm" data-link-act="add">${icons.plus} Add</button>
         </div>
      </div>`;
}

function branchHint(kind, owner) {
   const inherited = inheritedBranch(kind, owner);
   const below = kind === 'project' ? 'Its work items use it unless they have their own.' : '';
   if (owner.branch && inherited) return `Used here instead of ${esc(inherited.name)} from ${esc(inherited.from)}. Clear it to use that again.`;
   if (owner.branch) return below;
   if (inherited) return `Uses ${esc(inherited.name)} from ${esc(inherited.from)}. Type a branch to use a different one here.`;
   return kind === 'project' ? 'No branch. Set one if the project has a branch its work items share.' : 'No branch. Type one only if this work item needs it.';
}

// Branch field: type to set this one's own branch, empty to use the project's (or none)
export function branchBox(kind, owner) {
   const current = branchFor(kind, owner);
   const inherited = inheritedBranch(kind, owner);
   return `
      <div class="branch-field" data-branch-box data-kind="${kind}" data-id="${owner.id}">
         <div class="branch-box">
            <input class="input input-sm branch-input" data-branch-input value="${esc(owner.branch || '')}" placeholder="${inherited ? esc(inherited.name) : 'e.g. feature/lms-calendar'}" autocomplete="off" spellcheck="false" aria-label="Branch">
            <button type="button" class="btn btn-outline btn-sm" data-link-act="branch"${current ? '' : ' disabled'}>${icons.copy} Copy</button>
         </div>
         <p class="muted small branch-hint">${branchHint(kind, owner)}</p>
      </div>`;
}

function saveBranch(input) {
   const box = input.closest('[data-branch-box]');
   const owner = fileOwner(box.dataset.kind, box.dataset.id);
   if (!owner) return;
   const value = input.value.trim().replace(/\s+/g, '-');
   if ((owner.branch || '') === value) return;
   if (value) owner.branch = value;
   else delete owner.branch;
   owner.updatedAt = Date.now();
   scheduleSave();
   input.value = value;
   const current = branchFor(box.dataset.kind, owner);
   $('[data-link-act="branch"]', box).disabled = !current;
   $('.branch-hint', box).innerHTML = branchHint(box.dataset.kind, owner);
}

export const refreshLinksBox = box => {
   const owner = fileOwner(box.dataset.kind, box.dataset.id);
   if (owner) $('.links-box-list', box).innerHTML = linkRows(box.dataset.kind, owner);
   tipify(box);
};

export function openLinksModal(project) {
   openModal({
      wide: true,
      title: `Links · ${esc(project.name)}`,
      body: `${linksBox('project', project)}<p class="muted small">They show at the top of the project, one click to open. The label is guessed from the URL (Repo, PR, Figma, Staging, CMS admin…) when you leave it empty.</p>`,
      foot: '<span class="spacer"></span><button class="btn btn-primary btn-sm" type="button" data-close>Done</button>'
   });
   modal.addEventListener('close', () => render(), { once: true });
}

export function initLinks() {
   document.addEventListener('click', async e => {
      const btn = e.target.closest('[data-link-act]');
      if (!btn) return;
      e.preventDefault();
      e.stopPropagation();
      const act = btn.dataset.linkAct;
      if (act === 'branch') {
         const box = btn.closest('[data-branch-box]');
         const owner = fileOwner(box.dataset.kind, box.dataset.id);
         const current = owner && branchFor(box.dataset.kind, owner);
         return current && copyText(current.name, `Copied ${current.name}`);
      }
      if (act === 'copy') return copyText(btn.dataset.url, 'Copied the link.');
      if (act === 'copy-branch') return copyText(btn.dataset.name, `Copied ${btn.dataset.name}`);
      const box = btn.closest('[data-links-owner]');
      const owner = fileOwner(box.dataset.kind, box.dataset.id);
      if (!owner) return;
      owner.links = owner.links || [];
      const link = owner.links.find(l => l.id === btn.dataset.lid);
      if (act === 'add') {
         const urlIn = $('[data-link-url]', box);
         const labelIn = $('[data-link-label]', box);
         const url = normalizeUrl(urlIn.value);
         if (!url) {
            toast('Paste a web address (http or https).', { error: true });
            return urlIn.focus();
         }
         const label = labelIn.value.trim() || guessLinkLabel(url);
         const existing = ownerLinks(box.dataset.kind, owner).find(l => l.url === url);
         if (existing) return toast(existing.inherited ? `That link already comes from ${existing.from}.` : 'That link is already here.');
         const replaced = ownerLinks(box.dataset.kind, owner).find(l => l.inherited && labelKey(l) === label.toLowerCase());
         owner.links.push({ id: uid(), label, url });
         if (replaced) toast(`Uses this ${label} here instead of the one from ${replaced.from}.`);
         urlIn.value = '';
         labelIn.value = '';
         urlIn.focus();
      }
      if (act === 'rename' && link) {
         const label = window.prompt('Label for this link', link.label);
         if (label === null || !label.trim()) return;
         link.label = label.trim();
      }
      if (act === 'remove' && link) owner.links = owner.links.filter(l => l !== link);
      if (act === 'hide') owner.linksHidden = [...new Set([...(owner.linksHidden || []), btn.dataset.key])];
      if (act === 'unhide') delete owner.linksHidden;
      owner.updatedAt = Date.now();
      scheduleSave();
      refreshLinksBox(box);
   }, true);

   document.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || !e.target.matches?.('[data-link-url], [data-link-label]')) return;
      e.preventDefault();
      e.stopPropagation();
      e.target.closest('[data-links-owner]').querySelector('[data-link-act="add"]').click();
   }, true);

   document.addEventListener('change', e => {
      if (e.target.matches?.('[data-branch-input]')) saveBranch(e.target);
   });

   document.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || !e.target.matches?.('[data-branch-input]')) return;
      e.preventDefault();
      e.stopPropagation();
      saveBranch(e.target);
   }, true);

}

