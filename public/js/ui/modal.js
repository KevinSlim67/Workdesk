import { $, $$, esc } from '../core/dom.js';
import { icons } from '../core/icons.js';
import { enhance } from './enhance.js';
import { tipify } from './tooltips.js';

/* Modal */

export const modal = $('#modal');
export let modalResolve = null;

// Tabs inside a modal: modalTabs([[key, label, countSelector?]], active) + modalPane(key, active, html).
// A countSelector keeps the tab's badge equal to the number of matching elements in its pane.
export const modalTabs = (tabs, active) => `<div class="modal-tabs" role="tablist">${tabs.map(([k, label, count]) => `<button type="button" class="modal-tab${k === active ? ' is-active' : ''}" data-mtab="${k}" role="tab" aria-selected="${k === active}"${count ? ` data-count="${esc(count)}"` : ''}>${label}${count ? '<span class="tab-count"></span>' : ''}</button>`).join('')}</div>`;
export const modalPane = (key, active, html) => `<div class="modal-pane" data-pane="${key}"${key === active ? '' : ' hidden'}>${html}</div>`;

export function showModalTab(form, key) {
   $$('[data-mtab]', form).forEach(b => {
      b.classList.toggle('is-active', b.dataset.mtab === key);
      b.setAttribute('aria-selected', b.dataset.mtab === key);
   });
   $$('[data-pane]', form).forEach(p => (p.hidden = p.dataset.pane !== key));
   $('.modal-body', form).scrollTop = 0;
}

export function wireModalTabs(form) {
   $$('[data-mtab][data-count]', form).forEach(btn => {
      const pane = $(`[data-pane="${btn.dataset.mtab}"]`, form);
      const badge = $('.tab-count', btn);
      const recount = () => {
         const n = $$(btn.dataset.count, pane).length;
         badge.textContent = n || '';
         badge.hidden = !n;
      };
      recount();
      new MutationObserver(recount).observe(pane, { childList: true, subtree: true });
   });
}

export function openModal({ title, body, foot, wide = false, onSubmit, onClick, onInput, onOpen }) {
   modal.classList.toggle('is-wide', wide);
   modal.innerHTML = `
      <form class="modal-form" novalidate>
         <div class="modal-head">
            <h2 class="modal-title">${title}</h2>
            <button class="icon-btn" type="button" data-close aria-label="Close">${icons.close}</button>
         </div>
         <div class="modal-body">${body}<div class="modal-error" role="alert"></div></div>
         <div class="modal-foot">${foot}</div>
      </form>`;
   const form = $('form', modal);
   tipify(form);
   enhance(form);
   wireModalTabs(form);
   form.addEventListener('submit', e => {
      e.preventDefault();
      if (!onSubmit) return closeModal();
      $('.modal-error', form).textContent = '';
      if (onSubmit(form, e.submitter) !== false) closeModal();
   });
   form.addEventListener('click', e => {
      if (e.target.closest('[data-close]')) return closeModal();
      const tab = e.target.closest('[data-mtab]');
      if (tab) return showModalTab(form, tab.dataset.mtab);
      const el = e.target.closest('[data-modal-action]');
      if (el && onClick) onClick(el.dataset.modalAction, el, form);
   });
   form.addEventListener('keydown', e => {
      const trigger = e.key === 'Enter' && e.target.dataset?.enter;
      if (!trigger) return;
      e.preventDefault();
      $(`[data-modal-action="${trigger}"]`, form)?.click();
   });
   if (onInput) {
      form.addEventListener('input', e => onInput(e, form));
      form.addEventListener('change', e => onInput(e, form));
   }
   if (!modal.open) modal.showModal();
   onOpen?.(form);
   const auto = $('[autofocus]', form);
   if (auto) auto.focus();
   return form;
}

export function modalError(form, message) {
   $('.modal-error', form).textContent = message;
   return false;
}

export function closeModal(value) {
   if (modal.open) modal.close();
   if (modalResolve) {
      const r = modalResolve;
      modalResolve = null;
      r(value);
   }
}

export function choiceModal({ title, message, choices }) {
   return new Promise(resolve => {
      openModal({
         title: esc(title),
         body: message,
         foot: `<button class="btn btn-outline btn-sm" type="button" data-close>Cancel</button>` + choices.map(c => `<button class="btn ${c.cls || ''} btn-sm" type="button" data-modal-action="choose" data-value="${c.value}">${esc(c.label)}</button>`).join(''),
         onClick: (action, el) => {
            if (action === 'choose') closeModal(el.dataset.value);
         }
      });
      modalResolve = resolve;
   });
}

export function confirmModal(title, message, okLabel = 'Delete', danger = true) {
   return choiceModal({ title, message: `<p>${message}</p>`, choices: [{ value: 'ok', label: okLabel, cls: danger ? 'btn-danger' : 'btn-primary' }] }).then(v => v === 'ok');
}

export function initModal() {
   modal.addEventListener('close', () => {
      if (modalResolve) {
         const r = modalResolve;
         modalResolve = null;
         r(undefined);
      }
   });

   modal.addEventListener('mousedown', e => {
      if (e.target === modal) closeModal();
   });

}

