import { $, $$ } from '../core/dom.js';
import { toISO } from '../core/format.js';
import { modal } from './modal.js';

/* Select2 and date pickers */

export const jq = window.jQuery;
export const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const pickerFormat = {
   toDisplay: d => `${DAY_NAMES[d.getUTCDay()]} ${d.getUTCDate()} ${MONTH_NAMES[d.getUTCMonth()]} ${d.getUTCFullYear()}`,
   toValue: s => {
      const m = /(\d{1,2}) ([A-Za-z]{3}) (\d{4})/.exec(s || '');
      return m ? new Date(Date.UTC(Number(m[3]), MONTH_NAMES.indexOf(m[2]), Number(m[1]))) : new Date(NaN);
   }
};

export const displayDate = iso => (iso ? pickerFormat.toDisplay(new Date(Date.UTC(...iso.split('-').map((n, i) => Number(n) - (i === 1 ? 1 : 0))))) : '');

export function attachPicker(view, container, onPick) {
   jq(view)
      .datepicker({ format: pickerFormat, weekStart: 1, autoclose: true, todayHighlight: true, todayBtn: 'linked', orientation: 'bottom left', container, maxViewMode: 2 })
      .on('changeDate', e => {
         if (e.date) onPick(toISO(e.date));
      });
}

export function enhanceDate(input, container) {
   const view = document.createElement('input');
   view.type = 'text';
   view.readOnly = true;
   view.className = `${input.className} date-view`;
   view.setAttribute('aria-label', input.getAttribute('aria-label') || 'Date');
   if (input.style.cssText) view.style.cssText = input.style.cssText;
   view.value = displayDate(input.value);
   input.type = 'hidden';
   input.before(view);
   attachPicker(view, container, iso => {
      input.value = iso;
      input.dispatchEvent(new Event('change', { bubbles: true }));
   });
}

export function enhanceDateTime(input, container) {
   const [datePart = '', timePart = ''] = (input.value || '').split('T');
   let date = datePart;
   const wrap = document.createElement('div');
   wrap.className = 'dt-pair';
   const view = document.createElement('input');
   view.type = 'text';
   view.readOnly = true;
   view.className = 'input input-sm date-view';
   view.placeholder = input.placeholder || 'Date';
   view.setAttribute('aria-label', 'Date');
   view.value = displayDate(date);
   const time = document.createElement('input');
   time.type = 'time';
   time.step = 1;
   time.className = 'input input-sm';
   time.setAttribute('aria-label', 'Time');
   time.value = timePart;
   const sync = () => {
      if (date && !time.value) time.value = new Date().toTimeString().slice(0, 8);
      input.value = date && time.value ? `${date}T${time.value.length === 5 ? `${time.value}:00` : time.value}` : '';
   };
   time.addEventListener('input', sync);
   input.type = 'hidden';
   input.before(wrap);
   wrap.append(view, time);
   attachPicker(view, container, iso => {
      date = iso;
      sync();
   });
}

export function enhance(root) {
   if (!root || !jq?.fn?.select2 || !jq.fn.datepicker) return;
   const inModal = !!root.closest?.('#modal');
   const parent = inModal ? modal : document.body;
   const container = inModal ? '#modal' : 'body';

   $$('select.select', root).forEach(select => {
      if (select.classList.contains('select2-hidden-accessible')) return;
      const size = select.classList.contains('input-sm') ? ' is-sm' : '';
      const tags = select.dataset.itemPicker !== undefined;
      jq(select)
         .select2({
            width: select.dataset.width || '100%',
            minimumResultsForSearch: select.dataset.search !== undefined || tags ? 0 : 10,
            selectionCssClass: `select2-kettaneh${size}`,
            dropdownCssClass: `select2-kettaneh${size}`,
            dropdownParent: jq(parent),
            tags,
            createTag: params => {
               const term = (params.term || '').trim();
               return term ? { id: `__new__${term}`, text: term, newTag: true } : null;
            },
            insertTag: (data, tag) => data.unshift(tag),
            templateResult: data => {
               const color = data.element?.dataset?.color;
               if (color) return jq('<span class="prio-opt"></span>').css('--prio', color).text(data.text);
               if (data.newTag) return jq('<span class="select2-new"></span>').text(`+ New ${select.dataset.newLabel || 'work item'} “${data.text}”`);
               const sub = data.element?.dataset?.sub;
               if (!sub) return data.text;
               return jq('<span class="select2-sub"></span>').text(sub).append(jq('<small></small>').text(data.element.dataset.parent || ''));
            }
         })
         .on('select2:select', () => select.dispatchEvent(new Event('change', { bubbles: true })));
      const label = select.closest('label');
      if (label && !label.dataset.select2) {
         label.dataset.select2 = '1';
         label.addEventListener('click', e => {
            if (e.target === select) return;
            e.preventDefault();
            if (!e.target.closest('.select2-container')) jq(select).select2('open');
         });
      }
      jq(select)
         .on('select2:open', () => setTimeout(() => {
            const field = $('.select2-container--open .select2-search__field');
            if (!field) return;
            field.placeholder = tags ? `Search or type a new ${select.dataset.newLabel || 'work item'}…` : select.dataset.searchHint || (select.dataset.search !== undefined ? 'Search projects…' : 'Search…');
            field.focus();
         }));
   });

   $$('input[data-date]:not([data-enhanced])', root).forEach(input => {
      input.dataset.enhanced = '1';
      enhanceDate(input, container);
   });

   $$('input[data-datetime]:not([data-enhanced])', root).forEach(input => {
      input.dataset.enhanced = '1';
      enhanceDateTime(input, container);
   });
}

