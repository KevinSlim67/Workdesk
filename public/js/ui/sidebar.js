import { $ } from '../core/dom.js';
import { saveUi, ui } from '../store.js';
import { renderHeader, tick } from './render.js';

/* Sidebar resize */

export const SIDEBAR_MIN = 200;
export const SIDEBAR_MAX = 560;
export const resizer = $('#sidebar-resizer');

export function setSidebarWidth(width) {
   ui.sidebarWidth = Math.round(Math.min(SIDEBAR_MAX, Math.max(SIDEBAR_MIN, width)));
   document.documentElement.style.setProperty('--sidebar-width', `${ui.sidebarWidth}px`);
   resizer.setAttribute('aria-valuenow', ui.sidebarWidth);
}

export function initSidebar() {
   resizer.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      e.preventDefault();
      resizer.setPointerCapture(e.pointerId);
      document.body.classList.add('is-resizing');
      const move = ev => setSidebarWidth(ev.clientX);
      const up = () => {
         resizer.removeEventListener('pointermove', move);
         document.body.classList.remove('is-resizing');
         saveUi();
      };
      resizer.addEventListener('pointermove', move);
      resizer.addEventListener('pointerup', up, { once: true });
      resizer.addEventListener('pointercancel', up, { once: true });
   });

   resizer.addEventListener('dblclick', () => {
      setSidebarWidth(260);
      saveUi();
   });

   resizer.addEventListener('keydown', e => {
      const step = e.key === 'ArrowLeft' ? -16 : e.key === 'ArrowRight' ? 16 : 0;
      if (!step) return;
      e.preventDefault();
      setSidebarWidth(ui.sidebarWidth + step);
      saveUi();
   });

   setSidebarWidth(ui.sidebarWidth || 260);

   document.addEventListener('click', e => {
      if (!ui.runningMenu || !e.target.isConnected || e.target.closest('.header-running')) return;
      ui.runningMenu = false;
      renderHeader();
      tick();
   });

}

