import { $, $$ } from '../core/dom.js';

/* Tooltips */

export const tip = $('#tip');
export let tipTimer = null;
export let tipTarget = null;

export const tipOpen = () => {
   try {
      return tip.matches(':popover-open');
   } catch {
      return false;
   }
};

export function tipify(root) {
   $$('[title]', root).forEach(el => {
      if (el.closest('.select2-container, .datepicker')) return;
      el.dataset.tip = el.getAttribute('title');
      el.removeAttribute('title');
   });
}

export function hideTip() {
   clearTimeout(tipTimer);
   tipTarget = null;
   tip.classList.remove('is-visible');
   if (tipOpen()) tip.hidePopover();
}

export function showTip(el) {
   tip.textContent = el.dataset.tip;
   if (tip.showPopover && !tipOpen()) tip.showPopover();
   const r = el.getBoundingClientRect();
   const t = tip.getBoundingClientRect();
   const top = r.top - t.height - 8 < 4 ? r.bottom + 8 : r.top - t.height - 8;
   const left = Math.min(Math.max(4, r.left + r.width / 2 - t.width / 2), innerWidth - t.width - 4);
   tip.style.top = `${top}px`;
   tip.style.left = `${left}px`;
   tip.classList.add('is-visible');
}

export function initTooltips() {
   document.addEventListener('pointerover', e => {
      const el = e.target.closest?.('[data-tip]');
      if (el === tipTarget) return;
      hideTip();
      if (!el || e.pointerType === 'touch') return;
      tipTarget = el;
      tipTimer = setTimeout(() => {
         if (tipTarget === el && el.isConnected) showTip(el);
      }, 120);
   });

   ['pointerdown', 'scroll', 'keydown'].forEach(type => document.addEventListener(type, hideTip, true));

}

