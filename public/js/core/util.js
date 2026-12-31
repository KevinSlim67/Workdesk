import { toast } from '../ui/toast.js';

export function download(filename, content, type) {
   const url = URL.createObjectURL(new Blob([content], { type }));
   const a = Object.assign(document.createElement('a'), { href: url, download: filename });
   document.body.append(a);
   a.click();
   a.remove();
   setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function copyRich(html, text) {
   try {
      await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([text], { type: 'text/plain' }) })]);
   } catch {
      await navigator.clipboard.writeText(text);
   }
}

export function scrollToTop() {
   window.scrollTo(0, 0);
}

export async function copyText(text, done) {
   try {
      await navigator.clipboard.writeText(text);
      if (done) toast(done);
      return true;
   } catch {
      toast('Could not copy to the clipboard.', { error: true });
      return false;
   }
}

export const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export const slugify = s => fold(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');

