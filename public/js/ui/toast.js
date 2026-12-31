import { $, esc } from '../core/dom.js';

/* Toasts */

export function toast(message, { error = false, action, duration } = {}) {
   const el = document.createElement('div');
   el.className = 'toast' + (error ? ' is-error' : '');
   el.innerHTML = `<span>${esc(message)}</span>`;
   if (action) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = action.label;
      b.addEventListener('click', () => {
         action.run();
         el.remove();
      });
      el.append(b);
   }
   $('#toasts').append(el);
   setTimeout(() => el.remove(), duration || (error ? 8000 : action ? 7000 : 3500));
}

