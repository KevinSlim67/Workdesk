(() => {
   'use strict';

   const URL_RE = /\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<]+[^\s<.,;:!?)\]'"])/g;
   const LIST_TYPES = new Set(['bullet', 'number', 'todo']);
   const CAN_NEST = new Set(['p', 'bullet', 'number', 'todo', 'quote', 'toggle']);
   const TEXT_TYPES = new Set(['p', 'h1', 'h2', 'h3', 'bullet', 'number', 'todo', 'quote', 'toggle', 'bookmark']);
   const MAX_INDENT = 6;

   const COMMANDS = [
      { type: 'p', label: 'Text', hint: 'Plain text', keys: 'text paragraph plain' },
      { type: 'h1', label: 'Heading 1', hint: '#', keys: 'heading title h1 big' },
      { type: 'h2', label: 'Heading 2', hint: '##', keys: 'heading subtitle h2' },
      { type: 'h3', label: 'Heading 3', hint: '###', keys: 'heading h3 small' },
      { type: 'bullet', label: 'Bulleted list', hint: '-', keys: 'bullet list unordered' },
      { type: 'number', label: 'Numbered list', hint: '1.', keys: 'number list ordered' },
      { type: 'todo', label: 'To-do', hint: '[]', keys: 'todo checkbox check task' },
      { type: 'toggle', label: 'Toggle', hint: '▸', keys: 'toggle collapse fold details' },
      { type: 'quote', label: 'Quote', hint: '>', keys: 'quote' },
      { type: 'divider', label: 'Divider', hint: '---', keys: 'divider line separator hr' },
      { type: 'bookmark', label: 'Link', hint: 'URL', keys: 'link url bookmark web' }
   ];

   const UNSUPPORTED_ICONS = { child_page: '📄', child_database: '🗂', link_to_page: '↗', image: '🖼', video: '🎬', file: '📎', pdf: '📎', audio: '🎵', embed: '🔗', link_preview: '🔗', table: '▦', column_list: '▥', toggle: '▸', callout: '💡', code: '‹›', synced_block: '⟳', equation: '∑' };

   const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
   const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

   function parseInline(text) {
      const segs = [];
      let last = 0;
      URL_RE.lastIndex = 0;
      let m;
      while ((m = URL_RE.exec(text))) {
         if (m.index > last) segs.push({ text: text.slice(last, m.index), raw: text.slice(last, m.index) });
         if (m[1]) segs.push({ text: m[1], url: m[2], raw: m[0] });
         else segs.push({ text: m[3], url: m[3], raw: m[3] });
         last = m.index + m[0].length;
      }
      if (last < text.length) segs.push({ text: text.slice(last), raw: text.slice(last) });
      return segs;
   }

   const renderInline = text => parseInline(text || '').map(s => (s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener" data-href="${esc(s.url)}">${esc(s.text)}</a>` : esc(s.text))).join('');

   function renderedToRaw(text, offset) {
      let r = 0;
      let raw = 0;
      for (const s of parseInline(text || '')) {
         const len = s.text.length;
         if (offset <= r + len) return s.url && s.raw !== s.text ? raw + 1 + (offset - r) : raw + (offset - r);
         r += len;
         raw += s.raw.length;
      }
      return (text || '').length;
   }

   function caretOffset(el) {
      const sel = getSelection();
      if (!sel.rangeCount) return 0;
      const range = sel.getRangeAt(0);
      if (!el.contains(range.startContainer)) return 0;
      const pre = document.createRange();
      pre.selectNodeContents(el);
      pre.setEnd(range.startContainer, range.startOffset);
      return pre.toString().length;
   }

   function placeCaret(el, offset) {
      const sel = getSelection();
      const range = document.createRange();
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let remaining = Math.max(0, offset);
      let node;
      while ((node = walker.nextNode())) {
         if (remaining <= node.length) {
            range.setStart(node, remaining);
            range.collapse(true);
            sel.removeAllRanges();
            sel.addRange(range);
            return;
         }
         remaining -= node.length;
      }
      range.selectNodeContents(el);
      range.collapse(false);
      sel.removeAllRanges();
      sel.addRange(range);
   }

   function caretLine(el) {
      const sel = getSelection();
      if (!sel.rangeCount) return { first: true, last: true };
      const rects = sel.getRangeAt(0).getClientRects();
      const box = el.getBoundingClientRect();
      const lh = parseFloat(getComputedStyle(el).lineHeight) || 22;
      if (!rects.length) return { first: true, last: true };
      const r = rects[0];
      return { first: r.top - box.top < lh * 0.8, last: box.bottom - r.bottom < lh * 0.8 };
   }

   function parseLine(line) {
      const lead = (line.match(/^[ \t]*/) || [''])[0].replace(/\t/g, '    ').length;
      const indent = Math.min(MAX_INDENT, Math.floor(lead / 2));
      const s = line.trim();
      let m;
      if (/^-{3,}$/.test(s)) return { type: 'divider', text: '', indent };
      if ((m = /^###\s+(.*)$/.exec(s))) return { type: 'h3', text: m[1], indent: 0 };
      if ((m = /^##\s+(.*)$/.exec(s))) return { type: 'h2', text: m[1], indent: 0 };
      if ((m = /^#\s+(.*)$/.exec(s))) return { type: 'h1', text: m[1], indent: 0 };
      if ((m = /^(?:[-*•]\s+)?\[( |x|X)?\]\s+(.*)$/.exec(s))) return { type: 'todo', text: m[2], checked: /x/i.test(m[1] || ''), indent };
      if ((m = /^[-*•]\s+(.*)$/.exec(s))) return { type: 'bullet', text: m[1], indent };
      if ((m = /^\d+[.)]\s+(.*)$/.exec(s))) return { type: 'number', text: m[1], indent };
      if ((m = /^>\s+(.*)$/.exec(s))) return { type: 'quote', text: m[1], indent };
      return { type: 'p', text: s, indent };
   }

   const SHORTCUTS = [
      [/^#\s$/, 'h1'],
      [/^##\s$/, 'h2'],
      [/^###\s$/, 'h3'],
      [/^[-*]\s$/, 'bullet'],
      [/^1[.)]\s$/, 'number'],
      [/^\[\s?\]\s$/, 'todo'],
      [/^>\s$/, 'quote']
   ];

   class BlockEditor {
      constructor(root, options) {
         this.root = root;
         this.blocks = options.blocks;
         this.onChange = options.onChange || (() => {});
         this.onRemove = options.onRemove || (() => {});
         this.isReadOnly = options.readOnly || (() => false);
         this.onOpenPage = options.onOpenPage || null;
         this.placeholder = options.placeholder || "Write something, or type '/' for blocks…";
         this.menu = null;
         this.changeTimer = null;
         this.selected = new Set();
         this.drag = null;
         root.tabIndex = -1;
         root.classList.add('blocks');
         root.innerHTML = '';
         this.listEl = document.createElement('div');
         this.listEl.className = 'blocks-list';
         this.tail = document.createElement('div');
         this.tail.className = 'blocks-tail';
         root.append(this.listEl, this.tail);
         this.bind();
         this.bindSelection();
         this.render();
      }

      rowAtY(y) {
         const rows = [...this.listEl.querySelectorAll('.blk[data-id]')].filter(r => r.dataset.id !== '__virtual');
         for (const r of rows) {
            if (y < r.getBoundingClientRect().bottom) return r;
         }
         return rows[rows.length - 1] || null;
      }

      paintSelection() {
         this.listEl.querySelectorAll('.blk').forEach(r => r.classList.toggle('is-selected', this.selected.has(r.dataset.id)));
         this.root.classList.toggle('has-selection', this.selected.size > 0);
      }

      clearSelection() {
         if (!this.selected.size) return;
         this.selected.clear();
         this.paintSelection();
      }

      selectAll() {
         if (document.activeElement && this.root.contains(document.activeElement) && document.activeElement !== this.root) document.activeElement.blur();
         getSelection().removeAllRanges();
         this.selected = new Set(this.visible().map(b => b.id));
         this.paintSelection();
         this.root.focus({ preventScroll: true });
      }

      selectionText() {
         const list = this.visible();
         return list.filter(b => this.selected.has(b.id)).map(b => {
            const pad = '  '.repeat(b.indent || 0);
            const text = b.text || '';
            switch (b.type) {
               case 'h1': return `# ${text}`;
               case 'h2': return `## ${text}`;
               case 'h3': return `### ${text}`;
               case 'bullet': return `${pad}- ${text}`;
               case 'number': return `${pad}${this.numberFor(list, list.indexOf(b))}. ${text}`;
               case 'todo': return `${pad}- [${b.checked ? 'x' : ' '}] ${text}`;
               case 'quote': return `${pad}> ${text}`;
               case 'toggle': return `${pad}▸ ${text}`;
               case 'divider': return '---';
               case 'unsupported': return `${pad}${text}${b.url ? ` (${b.url})` : ''}`;
               default: return `${pad}${text}`;
            }
         }).join('\n');
      }

      copySelection() {
         const text = this.selectionText();
         if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).catch(() => {});
      }

      deleteSelection() {
         if (this.readOnly || !this.selected.size) return;
         const list = this.visible();
         list.forEach((b, i) => {
            if (b.type !== 'toggle' || b.open || !this.selected.has(b.id)) return;
            for (let j = i + 1; j < list.length && (list[j].indent || 0) > (b.indent || 0); j++) this.selected.add(list[j].id);
         });
         const lastIndex = Math.max(...list.map((b, i) => (this.selected.has(b.id) ? i : -1)));
         const doomed = list.filter(b => this.selected.has(b.id) && b.type !== 'unsupported');
         doomed.forEach(b => this.remove(b));
         this.selected.clear();
         if (doomed[0]) this.touch(doomed[0]);
         const remaining = this.visible();
         const after = list.slice(lastIndex + 1).find(b => remaining.includes(b) && TEXT_TYPES.has(b.type));
         const before = [...list.slice(0, lastIndex)].reverse().find(b => remaining.includes(b) && TEXT_TYPES.has(b.type));
         const target = after || before;
         this.render(target ? { id: target.id, offset: after ? 0 : 'end' } : undefined);
         this.root.classList.remove('has-selection');
      }

      bindSelection() {
         this.root.addEventListener('mousedown', e => {
            if (e.button !== 0 || this.readOnly) return;
            this.dragged = false;
            if (this.selected.size) this.clearSelection();
            if (e.target.closest('[data-check], [data-fold], [data-open-page], .blk-menu, .blk-ext')) return;
            const row = e.target.closest('.blk');
            this.drag = { startId: row && row.dataset.id !== '__virtual' ? row.dataset.id : null, y: e.clientY, inText: !!e.target.closest('.blk-text'), block: false };
         });

         document.addEventListener('mousemove', e => {
            const d = this.drag;
            if (!d) return;
            if (!(e.buttons & 1)) {
               this.drag = null;
               return;
            }
            const row = this.rowAtY(e.clientY);
            if (!row) return;
            if (!d.block) {
               const moved = Math.abs(e.clientY - d.y) > 6;
               if (!moved || (d.inText && row.dataset.id === d.startId)) return;
               d.block = true;
               this.dragged = true;
               if (!d.startId) d.startId = this.rowAtY(d.y)?.dataset.id;
               const active = document.activeElement;
               if (active && this.root.contains(active)) active.blur();
               this.root.classList.add('is-selecting');
            }
            getSelection().removeAllRanges();
            const ids = this.visible().map(b => b.id);
            const a = ids.indexOf(d.startId);
            const b = ids.indexOf(row.dataset.id);
            if (a < 0 || b < 0) return;
            this.selected = new Set(ids.slice(Math.min(a, b), Math.max(a, b) + 1));
            this.paintSelection();
            e.preventDefault();
         });

         document.addEventListener('mouseup', () => {
            const d = this.drag;
            this.drag = null;
            if (!d || !d.block) return;
            this.root.classList.remove('is-selecting');
            getSelection().removeAllRanges();
            this.root.focus({ preventScroll: true });
         });

         this.root.addEventListener('keydown', e => {
            if (e.target !== this.root || !this.selected.size) return;
            const mod = e.ctrlKey || e.metaKey;
            const key = e.key.toLowerCase();
            if (mod && key === 'c') {
               e.preventDefault();
               this.copySelection();
            } else if (mod && key === 'x') {
               e.preventDefault();
               this.copySelection();
               this.deleteSelection();
            } else if (mod && key === 'a') {
               e.preventDefault();
               this.selectAll();
            } else if (e.key === 'Backspace' || e.key === 'Delete') {
               e.preventDefault();
               this.deleteSelection();
            } else if (e.key === 'Escape') {
               e.preventDefault();
               e.stopPropagation();
               this.clearSelection();
            }
         });

         this.root.addEventListener('focusout', e => {
            if (!this.drag && !this.root.contains(e.relatedTarget)) this.clearSelection();
         });
      }

      get readOnly() {
         return !!this.isReadOnly();
      }

      visible() {
         return this.blocks.filter(b => b.type !== 'anchor');
      }

      // Blocks inside a closed toggle
      hiddenIds(list = this.visible()) {
         const hidden = new Set();
         let foldAt = null;
         for (const b of list) {
            const indent = b.indent || 0;
            if (foldAt !== null && indent > foldAt) {
               hidden.add(b.id);
               continue;
            }
            foldAt = b.type === 'toggle' && !b.open ? indent : null;
         }
         return hidden;
      }

      lastDescendant(block) {
         const list = this.visible();
         let i = list.indexOf(block);
         while (i + 1 < list.length && (list[i + 1].indent || 0) > (block.indent || 0)) i++;
         return list[i];
      }

      find(id) {
         return this.blocks.find(b => b.id === id);
      }

      editableNeighbour(block, dir) {
         const list = this.visible();
         const hidden = this.hiddenIds(list);
         let i = list.indexOf(block) + dir;
         while (i >= 0 && i < list.length) {
            if (TEXT_TYPES.has(list[i].type) && !hidden.has(list[i].id)) return list[i];
            i += dir;
         }
         return null;
      }

      touch(block) {
         block.updatedAt = Date.now();
         clearTimeout(this.changeTimer);
         this.changeTimer = setTimeout(() => this.onChange(this.blocks), 350);
      }

      flushChange() {
         if (!this.changeTimer) return;
         clearTimeout(this.changeTimer);
         this.changeTimer = null;
         this.onChange(this.blocks);
      }

      setReadOnly() {
         this.render();
      }

      newBlock(type, text = '', indent = 0) {
         return { id: uid(), type, text, indent, checked: type === 'todo' ? false : undefined, updatedAt: Date.now() };
      }

      insertAfter(ref, block) {
         const i = ref ? this.blocks.indexOf(ref) : this.blocks.length - 1;
         this.blocks.splice(i + 1, 0, block);
         return block;
      }

      remove(block) {
         const i = this.blocks.indexOf(block);
         if (i >= 0) this.blocks.splice(i, 1);
         if (block.notionId) this.onRemove(block);
      }

      numberFor(list, index) {
         const b = list[index];
         let n = 1;
         for (let i = index - 1; i >= 0; i--) {
            const p = list[i];
            if ((p.indent || 0) < (b.indent || 0)) break;
            if ((p.indent || 0) > (b.indent || 0)) continue;
            if (p.type !== 'number') break;
            n++;
         }
         return n;
      }

      blockHtml(b, list, index, hidden) {
         if (hidden && hidden.has(b.id)) return '';
         const ro = this.readOnly;
         const indent = Math.min(MAX_INDENT, b.indent || 0);
         if (b.type === 'divider') return `<div class="blk is-divider" data-id="${b.id}" style="--indent:${indent}"><hr></div>`;
         if (b.type === 'unsupported') {
            const icon = UNSUPPORTED_ICONS[b.notionType] || '◇';
            const label = esc(b.text || b.notionType);
            if (b.notionType === 'child_page' && b.notionId && this.onOpenPage) {
               return `<div class="blk is-unsupported" data-id="${b.id}" style="--indent:${indent}"><button type="button" class="blk-ext" data-open-page title="View this page here"><span>${icon}</span>${label}</button><a class="blk-note blk-open" href="${esc(b.url || '#')}" target="_blank" rel="noopener">Open in Notion ↗</a></div>`;
            }
            return `<div class="blk is-unsupported" data-id="${b.id}" style="--indent:${indent}"><a class="blk-ext" href="${esc(b.url || '#')}" target="_blank" rel="noopener"><span>${icon}</span>${label}</a><span class="blk-note">Notion only</span></div>`;
         }
         const marker = b.type === 'bullet' ? '<span class="blk-marker" contenteditable="false">•</span>'
            : b.type === 'number' ? `<span class="blk-marker" contenteditable="false">${this.numberFor(list, index)}.</span>`
               : b.type === 'todo' ? `<button type="button" class="blk-check${b.checked ? ' is-checked' : ''}" data-check aria-pressed="${!!b.checked}" aria-label="Done" ${ro ? 'disabled' : ''}></button>`
                  : b.type === 'toggle' ? `<button type="button" class="blk-fold${b.open ? ' is-open' : ''}" data-fold aria-expanded="${!!b.open}" aria-label="${b.open ? 'Close' : 'Open'} toggle"></button>`
                     : '';
         const ph = b.type === 'toggle' ? 'Toggle' : b.type === 'h1' ? 'Heading 1' : b.type === 'h2' ? 'Heading 2' : b.type === 'h3' ? 'Heading 3' : b.type === 'bookmark' ? 'Paste a link' : b.type === 'p' ? this.placeholder : 'List';
         const emptyToggle = b.type === 'toggle' && b.open && !((list[index + 1]?.indent || 0) > (b.indent || 0));
         return `<div class="blk is-${b.type}${b.checked ? ' is-done' : ''}" data-id="${b.id}" style="--indent:${indent}">${marker}<div class="blk-text" ${ro ? '' : 'contenteditable="plaintext-only"'} spellcheck="true" data-placeholder="${esc(ph)}">${renderInline(b.text)}</div></div>${emptyToggle ? `<div class="blk-toggle-empty" style="--indent:${indent + 1}">Empty toggle${ro ? '' : '. Press Enter at the end of the line to add something inside.'}</div>` : ''}`;
      }

      render(focus) {
         const list = this.visible();
         const ro = this.readOnly;
         this.root.classList.toggle('is-readonly', ro);
         if (!list.length) {
            this.listEl.innerHTML = ro ? '<div class="blocks-empty">No notes yet.</div>' : `<div class="blk is-p is-virtual" data-id="__virtual" style="--indent:0"><div class="blk-text" contenteditable="plaintext-only" data-placeholder="${esc(this.placeholder)}"></div></div>`;
         } else {
            const hidden = this.hiddenIds(list);
            this.listEl.innerHTML = list.map((b, i) => this.blockHtml(b, list, i, hidden)).join('');
         }
         if (focus) this.focus(focus.id, focus.offset);
      }

      textEl(id) {
         return this.listEl.querySelector(`.blk[data-id="${CSS.escape(id)}"] .blk-text`);
      }

      focus(id, offset = 0) {
         const el = this.textEl(id);
         if (!el) return;
         const block = this.find(id);
         if (block && !el.dataset.raw) {
            el.textContent = block.text || '';
            el.dataset.raw = '1';
         }
         el.focus();
         placeCaret(el, offset === 'end' ? (block?.text || '').length : offset);
      }

      blockOf(el) {
         const row = el.closest('.blk');
         if (!row) return null;
         if (row.dataset.id === '__virtual') {
            const b = this.newBlock('p');
            this.blocks.push(b);
            row.dataset.id = b.id;
            row.classList.remove('is-virtual');
            return b;
         }
         return this.find(row.dataset.id);
      }

      bind() {
         const r = this.listEl;

         r.addEventListener('mousedown', e => {
            const a = e.target.closest('a[data-href]');
            const text = e.target.closest('.blk-text');
            this.linkDown = null;
            if (a && text && !text.dataset.raw) {
               e.preventDefault();
               this.linkDown = a;
            }
         });

         r.addEventListener('click', e => {
            const a = e.target.closest('a[data-href]');
            if (!a) return;
            e.preventDefault();
            if (a === this.linkDown && !this.dragged) window.open(a.dataset.href, '_blank', 'noopener');
            this.linkDown = null;
         });

         r.addEventListener('click', e => {
            const open = e.target.closest('[data-open-page]');
            if (open) {
               const block = this.find(open.closest('.blk').dataset.id);
               if (block && this.onOpenPage) this.onOpenPage(block);
               return;
            }
            const fold = e.target.closest('[data-fold]');
            if (fold) {
               const block = this.find(fold.closest('.blk').dataset.id);
               if (block) {
                  block.open = !block.open;
                  this.render();
               }
               return;
            }
            const check = e.target.closest('[data-check]');
            if (!check || this.readOnly) return;
            const block = this.find(check.closest('.blk').dataset.id);
            if (!block) return;
            block.checked = !block.checked;
            this.touch(block);
            this.render();
         });

         r.addEventListener('focusin', e => {
            const el = e.target.closest('.blk-text');
            if (!el) return;
            if (this.readOnly) {
               el.blur();
               return;
            }
            if (el.dataset.raw) return;
            const block = this.find(el.closest('.blk').dataset.id);
            const rendered = caretOffset(el);
            const text = block ? block.text || '' : '';
            el.textContent = text;
            el.dataset.raw = '1';
            placeCaret(el, renderedToRaw(text, rendered));
         });

         r.addEventListener('focusout', e => {
            const el = e.target.closest('.blk-text');
            if (!el) return;
            const row = el.closest('.blk');
            const block = row && this.find(row.dataset.id);
            delete el.dataset.raw;
            if (block) el.innerHTML = renderInline(block.text);
            if (this.menu && !this.root.contains(e.relatedTarget)) this.closeMenu();
            this.flushChange();
         });

         r.addEventListener('input', e => {
            const el = e.target.closest('.blk-text');
            if (!el) return;
            const block = this.blockOf(el);
            if (!block) return;
            const text = el.textContent;
            block.text = text;
            this.touch(block);
            if (block.type === 'p' && e.inputType === 'insertText' && e.data === ' ') {
               const off = caretOffset(el);
               const head = text.slice(0, off);
               for (const [re, type] of SHORTCUTS) {
                  if (re.test(head)) {
                     block.type = type;
                     block.text = text.slice(off);
                     if (type === 'todo') block.checked = false;
                     if (type.startsWith('h')) block.indent = 0;
                     this.render({ id: block.id, offset: 0 });
                     return;
                  }
               }
            }
            if (e.inputType === 'insertText' && e.data === '/') {
               const off = caretOffset(el);
               const before = text.slice(0, off - 1);
               if (!before || /\s$/.test(before)) this.openMenu(block, el, off - 1);
            } else if (this.menu && this.menu.blockId === block.id) {
               this.updateMenu(el);
            }
         });

         r.addEventListener('keydown', e => this.onKey(e));
         r.addEventListener('paste', e => this.onPaste(e));

         this.tail.addEventListener('mousedown', e => {
            if (this.readOnly) return;
            e.preventDefault();
            const list = this.visible();
            const last = list[list.length - 1];
            if (last && TEXT_TYPES.has(last.type) && !last.text) return this.focus(last.id, 0);
            if (!list.length) return this.textEl('__virtual')?.focus();
            const b = this.insertAfter(null, this.newBlock('p'));
            this.touch(b);
            this.render({ id: b.id, offset: 0 });
         });
      }

      onKey(e) {
         const el = e.target.closest('.blk-text');
         if (!el || this.readOnly) return;

         if (this.menu) {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
               e.preventDefault();
               this.moveMenu(e.key === 'ArrowDown' ? 1 : -1);
               return;
            }
            if (e.key === 'Enter' || e.key === 'Tab') {
               e.preventDefault();
               this.applyMenu();
               return;
            }
            if (e.key === 'Escape') {
               e.preventDefault();
               e.stopPropagation();
               this.closeMenu();
               return;
            }
         }

         const block = this.blockOf(el);
         if (!block) return;
         if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
            const len = (block.text || '').length;
            if (!len || getSelection().toString().length >= len) {
               e.preventDefault();
               this.selectAll();
            }
            return;
         }
         const off = caretOffset(el);
         const sel = getSelection();
         const collapsed = sel.isCollapsed;

         if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
            e.preventDefault();
            this.onEnter(block, el, off);
            return;
         }

         if (e.key === 'Backspace' && collapsed && off === 0) {
            e.preventDefault();
            this.onBackspace(block);
            return;
         }

         if (e.key === 'Delete' && collapsed && off === (block.text || '').length) {
            const next = this.editableNeighbour(block, 1);
            const list = this.visible();
            const direct = list[list.indexOf(block) + 1];
            if (direct && direct.type === 'divider') {
               e.preventDefault();
               this.remove(direct);
               this.touch(block);
               this.render({ id: block.id, offset: off });
            } else if (next && direct === next) {
               e.preventDefault();
               block.text = (block.text || '') + (next.text || '');
               this.remove(next);
               this.touch(block);
               this.render({ id: block.id, offset: off });
            }
            return;
         }

         if (e.key === 'Tab') {
            e.preventDefault();
            this.shiftIndent(block, e.shiftKey ? -1 : 1);
            this.render({ id: block.id, offset: off });
            return;
         }

         if (e.key === 'ArrowUp' && caretLine(el).first) {
            const prev = this.editableNeighbour(block, -1);
            if (prev) {
               e.preventDefault();
               this.focus(prev.id, 'end');
            }
            return;
         }

         if (e.key === 'ArrowDown' && caretLine(el).last) {
            const next = this.editableNeighbour(block, 1);
            if (next) {
               e.preventDefault();
               this.focus(next.id, Math.min(off, (next.text || '').length));
            }
         }
      }

      shiftIndent(block, delta) {
         const list = this.visible();
         const i = list.indexOf(block);
         const cur = block.indent || 0;
         let target = Math.max(0, cur + delta);
         if (delta > 0) {
            const prev = list[i - 1];
            if (!prev) return;
            const max = CAN_NEST.has(prev.type) ? (prev.indent || 0) + 1 : prev.indent || 0;
            target = Math.min(target, max, MAX_INDENT);
         }
         if (target === cur || block.type.startsWith('h')) return;
         const shift = target - cur;
         if (delta > 0) {
            const host = [...list.slice(0, i)].reverse().find(b => (b.indent || 0) < target);
            if (host && host.type === 'toggle') host.open = true; // moving a line into a closed toggle opens it so the line stays in view
         }
         block.indent = target;
         this.touch(block);
         for (let j = i + 1; j < list.length && (list[j].indent || 0) > cur; j++) {
            list[j].indent = Math.max(0, (list[j].indent || 0) + shift);
            this.touch(list[j]);
         }
      }

      onEnter(block, el, off) {
         const text = block.text || '';
         if (block.type === 'p' && text.trim() === '---') {
            block.type = 'divider';
            block.text = '';
            const nb = this.insertAfter(block, this.newBlock('p', '', block.indent || 0));
            this.touch(nb);
            this.render({ id: nb.id, offset: 0 });
            return;
         }
         if (block.type === 'toggle' && text && off === text.length) {
            // Open toggle: the new line goes inside it. Closed: after everything it holds.
            const nb = block.open ? this.insertAfter(block, this.newBlock('p', '', (block.indent || 0) + 1)) : this.insertAfter(this.lastDescendant(block), this.newBlock('toggle', '', block.indent || 0));
            this.touch(nb);
            this.render({ id: nb.id, offset: 0 });
            return;
         }
         if (!text && (LIST_TYPES.has(block.type) || block.type === 'quote' || block.type === 'toggle')) {
            if ((block.indent || 0) > 0) this.shiftIndent(block, -1);
            else block.type = 'p';
            this.touch(block);
            this.render({ id: block.id, offset: 0 });
            return;
         }
         if (off === 0 && text) {
            const nb = this.newBlock('p', '', block.indent || 0);
            this.blocks.splice(this.blocks.indexOf(block), 0, nb);
            this.touch(nb);
            this.render({ id: block.id, offset: 0 });
            return;
         }
         block.text = text.slice(0, off);
         this.touch(block);
         const nextType = LIST_TYPES.has(block.type) ? block.type : 'p';
         const nb = this.insertAfter(block, this.newBlock(nextType, text.slice(off), block.type.startsWith('h') ? 0 : block.indent || 0));
         this.touch(nb);
         this.render({ id: nb.id, offset: 0 });
      }

      onBackspace(block) {
         if (block.type !== 'p') {
            block.type = 'p';
            delete block.checked;
            this.touch(block);
            this.render({ id: block.id, offset: 0 });
            return;
         }
         if ((block.indent || 0) > 0) {
            this.shiftIndent(block, -1);
            this.render({ id: block.id, offset: 0 });
            return;
         }
         const list = this.visible();
         const prevDirect = list[list.indexOf(block) - 1];
         if (!prevDirect) return;
         if (prevDirect.type === 'divider') {
            this.remove(prevDirect);
            this.touch(block);
            this.render({ id: block.id, offset: 0 });
            return;
         }
         if (!TEXT_TYPES.has(prevDirect.type)) return;
         const pos = (prevDirect.text || '').length;
         prevDirect.text = (prevDirect.text || '') + (block.text || '');
         this.remove(block);
         this.touch(prevDirect);
         this.render({ id: prevDirect.id, offset: pos });
      }

      onPaste(e) {
         const el = e.target.closest('.blk-text');
         if (!el || this.readOnly) return;
         const text = (e.clipboardData.getData('text/plain') || '').replace(/\r\n?/g, '\n');
         if (!text) return;
         e.preventDefault();
         const block = this.blockOf(el);
         const sel = getSelection();
         const selected = sel.toString();
         const url = text.trim();
         if (/^https?:\/\/\S+$/.test(url) && selected && !selected.includes('\n')) {
            document.execCommand('insertText', false, `[${selected}](${url})`);
            return;
         }
         const lines = text.split('\n');
         if (lines.length === 1) {
            document.execCommand('insertText', false, text);
            return;
         }
         const off = caretOffset(el);
         const cur = block.text || '';
         const head = cur.slice(0, off);
         const tail = cur.slice(off);
         const parsed = lines.map(parseLine);
         while (parsed.length && !parsed[parsed.length - 1].text && parsed[parsed.length - 1].type === 'p') parsed.pop();
         if (!parsed.length) return;
         const first = parsed.shift();
         if (!head && block.type === 'p') {
            block.type = first.type;
            block.text = first.text;
            if (first.type === 'todo') block.checked = first.checked;
         } else {
            block.text = head + first.text;
         }
         this.touch(block);
         let prev = block;
         const base = block.indent || 0;
         parsed.forEach(p => {
            const nb = this.newBlock(p.type, p.text, p.type.startsWith('h') ? 0 : base + p.indent);
            if (p.type === 'todo') nb.checked = p.checked;
            prev = this.insertAfter(prev, nb);
            this.touch(nb);
         });
         const lastLen = (prev.text || '').length;
         prev.text = (prev.text || '') + tail;
         this.render({ id: prev.id, offset: lastLen });
      }

      openMenu(block, el, start) {
         this.closeMenu();
         const menu = document.createElement('div');
         menu.className = 'blk-menu';
         this.root.append(menu);
         this.menu = { el: menu, blockId: block.id, start, active: 0, items: COMMANDS };
         this.updateMenu(el);
      }

      updateMenu(el) {
         const m = this.menu;
         if (!m) return;
         const block = this.find(m.blockId);
         const off = caretOffset(el);
         const text = block?.text || '';
         if (!block || off <= m.start || text[m.start] !== '/') return this.closeMenu();
         const query = text.slice(m.start + 1, off).toLowerCase();
         if (/\s/.test(query) || query.length > 20) return this.closeMenu();
         m.items = COMMANDS.filter(c => !query || c.label.toLowerCase().includes(query) || c.keys.includes(query));
         if (!m.items.length) return this.closeMenu();
         m.active = Math.min(m.active, m.items.length - 1);
         m.el.innerHTML = `<div class="blk-menu-head">Blocks</div>${m.items.map((c, i) => `<button type="button" class="blk-menu-item${i === m.active ? ' is-active' : ''}" data-i="${i}"><span>${esc(c.label)}</span><small>${esc(c.hint)}</small></button>`).join('')}`;
         m.el.querySelectorAll('.blk-menu-item').forEach(btn => {
            btn.addEventListener('mousedown', ev => {
               ev.preventDefault();
               m.active = Number(btn.dataset.i);
               this.applyMenu();
            });
         });
         const caret = getSelection().rangeCount ? getSelection().getRangeAt(0).getBoundingClientRect() : el.getBoundingClientRect();
         const box = this.root.getBoundingClientRect();
         const rowBox = el.getBoundingClientRect();
         m.el.style.left = `${Math.max(0, (caret.left || rowBox.left) - box.left)}px`;
         m.el.style.top = `${(caret.bottom || rowBox.bottom) - box.top + 6}px`;
      }

      moveMenu(dir) {
         const m = this.menu;
         m.active = (m.active + dir + m.items.length) % m.items.length;
         m.el.querySelectorAll('.blk-menu-item').forEach((b, i) => b.classList.toggle('is-active', i === m.active));
         m.el.querySelectorAll('.blk-menu-item')[m.active]?.scrollIntoView({ block: 'nearest' });
      }

      applyMenu() {
         const m = this.menu;
         if (!m) return;
         const cmd = m.items[m.active];
         const block = this.find(m.blockId);
         const el = this.textEl(m.blockId);
         const off = el ? caretOffset(el) : m.start + 1;
         this.closeMenu();
         if (!block || !cmd) return;
         const text = block.text || '';
         block.text = text.slice(0, m.start) + text.slice(off);
         if (cmd.type === 'divider') {
            let target = block;
            if (block.text) target = this.insertAfter(block, this.newBlock('divider'));
            else {
               block.type = 'divider';
               block.text = '';
            }
            const nb = this.insertAfter(target, this.newBlock('p', '', block.indent || 0));
            this.touch(block);
            this.touch(nb);
            this.render({ id: nb.id, offset: 0 });
            return;
         }
         block.type = cmd.type;
         if (cmd.type === 'todo') block.checked = false;
         else delete block.checked;
         if (cmd.type.startsWith('h')) block.indent = 0;
         this.touch(block);
         this.render({ id: block.id, offset: m.start });
      }

      closeMenu() {
         if (!this.menu) return;
         this.menu.el.remove();
         this.menu = null;
      }
   }

   window.BlockEditor = BlockEditor;
})();
