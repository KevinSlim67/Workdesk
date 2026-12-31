/* Light / dark: follows Windows until switched with the header button; the choice is kept in this browser.
   index.html applies a saved choice before the page paints, so there is no white flash. */

const KEY = 'workdesk-theme';
const media = window.matchMedia('(prefers-color-scheme: dark)');

export const isDark = () => document.documentElement.dataset.theme === 'dark' || (!document.documentElement.dataset.theme && media.matches);

function sync() {
   const dark = isDark();
   document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0b0e1a' : '#191c34');
   const btn = document.querySelector('[data-action="toggle-theme"]');
   if (btn) {
      btn.title = dark ? 'Light mode' : 'Dark mode';
      btn.setAttribute('aria-label', btn.title);
   }
}

export function toggleTheme() {
   const next = isDark() ? 'light' : 'dark';
   // Back to following Windows when the choice matches it
   if ((next === 'dark') === media.matches) delete document.documentElement.dataset.theme;
   else document.documentElement.dataset.theme = next;
   try {
      if (document.documentElement.dataset.theme) localStorage.setItem(KEY, next);
      else localStorage.removeItem(KEY);
   } catch {}
   sync();
}

export function initTheme() {
   media.addEventListener('change', sync);
   sync();
}
