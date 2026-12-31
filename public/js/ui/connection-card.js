import { ui } from '../store.js';

/* One layout for every connection on the Data page: icon, name, one-line summary and a status pill on top, then the
   controls, then the setup steps folded away under "How to set up" (remembered open or closed). */

export function connectionCard({ id, icon = '', title, summary, status, on = false, body = '', steps = '', foot = '', wide = false }) {
   const open = (ui.openSteps || []).includes(id);
   return `
      <section class="card conn-card${wide ? ' is-wide' : ''}" data-conn="${id}">
         <header class="conn-head">
            ${icon ? `<span class="conn-icon">${icon}</span>` : ''}
            <div class="conn-title">
               <h2>${title}</h2>
               <p>${summary}</p>
            </div>
            ${status ? `<span class="conn-status${on ? ' is-on' : ''}">${status}</span>` : ''}
         </header>
         ${body ? `<div class="conn-body">${body}</div>` : ''}
         ${steps ? `<details class="conn-steps" data-steps="${id}"${open ? ' open' : ''}><summary>How to set up</summary><div class="conn-steps-body">${steps}</div></details>` : ''}
         ${foot ? `<div class="conn-foot">${foot}</div>` : ''}
      </section>`;
}

// Keeps "How to set up" open or closed across re-renders
export function initConnectionCards() {
   document.addEventListener('toggle', e => {
      const id = e.target.dataset?.steps;
      if (!id) return;
      const set = new Set(ui.openSteps || []);
      if (e.target.open) set.add(id);
      else set.delete(id);
      ui.openSteps = [...set];
   }, true);
}
