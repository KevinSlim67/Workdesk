'use strict';

const NOTION_VERSION = '2022-06-28';
const API_BASE = process.env.NOTION_API_BASE || 'https://api.notion.com/v1';
const MIN_GAP_MS = 350;
const MAX_TEXT = 1900;

const EDITABLE = {
   paragraph: 'p',
   heading_1: 'h1',
   heading_2: 'h2',
   heading_3: 'h3',
   bulleted_list_item: 'bullet',
   numbered_list_item: 'number',
   to_do: 'todo',
   quote: 'quote',
   toggle: 'toggle',
   divider: 'divider',
   bookmark: 'bookmark'
};
const TO_NOTION = Object.fromEntries(Object.entries(EDITABLE).map(([k, v]) => [v, k]));
const RECURSE = new Set(['paragraph', 'bulleted_list_item', 'numbered_list_item', 'to_do', 'quote', 'toggle']);
const CAN_HAVE_CHILDREN = new Set(['p', 'bullet', 'number', 'todo', 'quote', 'toggle']);
const ITEMS_HEADING = 'work items';
const URL_RE = /\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<]+[^\s<.,;:!?)\]'"])/g;

class NotionError extends Error {
   constructor(message, status, code) {
      super(message);
      this.status = status;
      this.code = code;
   }
}

const sleep = ms => new Promise(r => setTimeout(r, ms));
const compact = id => String(id || '').replace(/-/g, '');
const dashed = id => {
   const c = compact(id);
   return c.length === 32 ? `${c.slice(0, 8)}-${c.slice(8, 12)}-${c.slice(12, 16)}-${c.slice(16, 20)}-${c.slice(20)}` : id;
};

function parseNotionId(input) {
   const s = String(input || '').trim();
   const dashedMatch = s.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
   if (dashedMatch) return dashedMatch[0].toLowerCase();
   const pathPart = s.split(/[?#]/)[0];
   const all = pathPart.match(/[0-9a-f]{32}/gi);
   return all ? dashed(all[all.length - 1].toLowerCase()) : null;
}

function createClient(token) {
   let last = 0;
   let chain = Promise.resolve();

   async function run(method, path, body, version) {
      for (let attempt = 0; ; attempt++) {
         const wait = last + MIN_GAP_MS - Date.now();
         if (wait > 0) await sleep(wait);
         last = Date.now();
         let res;
         try {
            res = await fetch(API_BASE + path, {
               method,
               headers: { Authorization: `Bearer ${token}`, 'Notion-Version': version || NOTION_VERSION, 'Content-Type': 'application/json' },
               body: body ? JSON.stringify(body) : undefined
            });
         } catch (err) {
            if (attempt < 3) {
               await sleep(1000 * (attempt + 1));
               continue;
            }
            throw new NotionError(`Could not reach Notion: ${err.message}`, 0, 'network');
         }
         if ((res.status === 429 || res.status >= 500) && attempt < 4) {
            const retryAfter = Number(res.headers.get('retry-after'));
            await sleep(retryAfter ? retryAfter * 1000 : 1000 * 2 ** attempt);
            continue;
         }
         const data = await res.json().catch(() => ({}));
         if (!res.ok) throw new NotionError(data.message || res.statusText, res.status, data.code);
         return data;
      }
   }

   return {
      request(method, path, body, version) {
         const p = chain.then(() => run(method, path, body, version));
         chain = p.catch(() => {});
         return p;
      }
   };
}

function friendlyError(err) {
   if (err.status === 401) return 'Notion rejected the API token. Copy it again from the connection’s Configuration tab (the eye icon shows it, the copy icon copies it).';
   if (err.status === 404 || err.code === 'object_not_found') return 'Notion could not find that page or database. In Notion, open it, then ••• → Connections → add your integration.';
   if (err.status === 403) return 'The integration does not have access. In Notion, open the database, then ••• → Connections → add your integration.';
   return err.message || 'Notion request failed.';
}

/* Rich text */

function plain(rich = []) {
   return rich.map(r => r.plain_text || '').join('');
}

function richToText(rich = []) {
   return rich.map(r => {
      const text = r.plain_text || '';
      if (r.type === 'mention' && r.mention?.type === 'page') return `[${text}](https://www.notion.so/${compact(r.mention.page.id)})`;
      let href = r.href || r.text?.link?.url || null;
      if (href && href.startsWith('/')) href = `https://www.notion.so${href}`;
      if (!href) return text;
      return text === href ? href : `[${text}](${href})`;
   }).join('');
}

function chunk(content, link) {
   const out = [];
   for (let i = 0; i < content.length; i += MAX_TEXT) out.push({ type: 'text', text: { content: content.slice(i, i + MAX_TEXT), link: link ? { url: link } : null } });
   return out;
}

function textToRich(text = '') {
   const out = [];
   let last = 0;
   URL_RE.lastIndex = 0;
   let m;
   while ((m = URL_RE.exec(text))) {
      if (m.index > last) out.push(...chunk(text.slice(last, m.index)));
      if (m[1]) out.push(...chunk(m[1], m[2]));
      else out.push(...chunk(m[3], m[3]));
      last = m.index + m[0].length;
   }
   if (last < text.length) out.push(...chunk(text.slice(last)));
   return out;
}

/* Blocks */

function blockUrl(b, pageId) {
   if (b.type === 'child_page' || b.type === 'child_database') return `https://www.notion.so/${compact(b.id)}`;
   if (b.type === 'link_to_page') {
      const target = b.link_to_page?.page_id || b.link_to_page?.database_id;
      if (target) return `https://www.notion.so/${compact(target)}`;
   }
   return `https://www.notion.so/${compact(pageId)}#${compact(b.id)}`;
}

function describe(b) {
   const d = b[b.type] || {};
   switch (b.type) {
      case 'child_page':
         return d.title || 'Untitled page';
      case 'child_database':
         return d.title || 'Database';
      case 'toggle':
      case 'heading_1':
      case 'heading_2':
      case 'heading_3':
         return richToText(d.rich_text) || 'Toggle';
      case 'callout':
         return `${d.icon?.emoji ? `${d.icon.emoji} ` : ''}${richToText(d.rich_text)}`;
      case 'code':
         return plain(d.rich_text).split('\n')[0] || 'Code';
      case 'image':
      case 'video':
      case 'audio':
      case 'file':
      case 'pdf':
         return plain(d.caption) || d.name || b.type[0].toUpperCase() + b.type.slice(1);
      case 'embed':
      case 'link_preview':
         return d.url || 'Embed';
      case 'equation':
         return d.expression || 'Equation';
      case 'link_to_page':
         return 'Linked page';
      case 'table':
         return 'Table';
      case 'column_list':
         return 'Columns';
      case 'synced_block':
         return 'Synced block';
      default:
         return b.type.replace(/_/g, ' ');
   }
}

function blockToApp(b, pageId) {
   const t = b.type;
   const d = b[t] || {};
   const toggleHeading = t.startsWith('heading_') && d.is_toggleable;
   if (EDITABLE[t] && !toggleHeading) {
      if (t === 'divider') return { type: 'divider', text: '' };
      if (t === 'bookmark') return { type: 'bookmark', text: d.url || '' };
      const out = { type: EDITABLE[t], text: richToText(d.rich_text) };
      if (t === 'to_do') out.checked = !!d.checked;
      return out;
   }
   return { type: 'unsupported', notionType: t, text: describe(b), url: blockUrl(b, pageId) };
}

const hashOf = n => JSON.stringify([n.type, n.text || '', !!n.checked, n.indent || 0]);

function blockBody(v) {
   if (v.type === 'divider') return { type: 'divider', divider: {} };
   if (v.type === 'bookmark') {
      const url = (v.text || '').trim();
      if (/^https?:\/\/\S+$/.test(url)) return { type: 'bookmark', bookmark: { url } };
      return { type: 'paragraph', paragraph: { rich_text: textToRich(v.text) } };
   }
   const nt = TO_NOTION[v.type] || 'paragraph';
   const data = { rich_text: textToRich(v.text) };
   if (nt === 'to_do') data.checked = !!v.checked;
   return { type: nt, [nt]: data };
}

function updateBody(v) {
   const body = blockBody(v);
   return { [body.type]: body[body.type] };
}

async function listChildren(client, id) {
   const all = [];
   let cursor = null;
   do {
      const q = `?page_size=100${cursor ? `&start_cursor=${cursor}` : ''}`;
      const r = await client.request('GET', `/blocks/${id}/children${q}`);
      all.push(...r.results);
      cursor = r.has_more ? r.next_cursor : null;
   } while (cursor);
   return all;
}

async function fetchFlat(client, pageId) {
   const out = [];
   async function walk(parentId, depth) {
      const kids = await listChildren(client, parentId);
      for (const b of kids) {
         if (b.archived || b.in_trash) continue;
         const app = blockToApp(b, pageId);
         const node = { id: b.id, parentId, depth, edited: Date.parse(b.last_edited_time) || 0, app, protect: false };
         out.push(node);
         if (b.has_children && app.type !== 'unsupported' && RECURSE.has(b.type)) await walk(b.id, depth + 1);
      }
   }
   await walk(pageId, 0);
   const byId = new Map(out.map(n => [n.id, n]));
   out.filter(n => n.app.type === 'unsupported').forEach(n => {
      let p = byId.get(n.parentId);
      while (p) {
         p.protect = true;
         p = byId.get(p.parentId);
      }
   });
   return out;
}

function splitPage(flat) {
   const top = flat.filter(n => n.depth === 0);
   const anchorIdx = top.findIndex(n => /^h[123]$/.test(n.app.type) && n.app.text.trim().toLowerCase() === ITEMS_HEADING);
   const anchor = anchorIdx >= 0 ? top[anchorIdx] : null;
   const itemIds = new Set();
   if (anchor) for (let i = anchorIdx + 1; i < top.length && top[i].app.type === 'todo'; i++) itemIds.add(top[i].id);

   const toBlock = (n, indent) => ({
      ...n.app,
      indent,
      notionId: n.id,
      base: n.app.type === 'unsupported' ? null : hashOf({ ...n.app, indent: n.depth }),
      updatedAt: n.edited
   });

   const notes = [];
   const items = [];
   let inItem = false;
   for (const n of flat) {
      if (n.depth === 0) inItem = itemIds.has(n.id);
      if (anchor && n.id === anchor.id) {
         notes.push({ type: 'anchor', level: n.app.type, text: n.app.text, indent: 0, notionId: n.id, base: hashOf({ type: n.app.type, text: n.app.text, indent: 0 }) });
         continue;
      }
      if (inItem && n.depth === 0) {
         items.push({ notionId: n.id, title: n.app.text, done: !!n.app.checked, base: hashOf({ ...n.app, indent: 0 }), updatedAt: n.edited, notes: [] });
         continue;
      }
      if (inItem) {
         items[items.length - 1].notes.push(toBlock(n, n.depth - 1));
         continue;
      }
      notes.push(toBlock(n, n.depth));
   }
   return { notes, items };
}

function buildVirtual(payload, existingAnchor) {
   const V = [];
   const items = payload.items || [];
   let anchorSeen = false;
   const pushItems = anchor => {
      V.push({ kind: 'anchor', type: anchor?.level || 'h2', text: anchor?.text || 'Work items', indent: 0, notionId: anchor?.notionId || null, base: anchor?.base || null, updatedAt: 0 });
      for (const it of items) {
         V.push({ kind: 'item', ref: it.id, type: 'todo', text: it.title || '', checked: !!it.done, indent: 0, notionId: it.notionId || null, base: it.base || null, updatedAt: it.updatedAt || 0 });
         for (const b of it.notes || []) {
            if (b.type === 'anchor') continue;
            V.push({ kind: 'itemnote', ref: b.id, ...b, indent: (b.indent || 0) + 1 });
         }
      }
   };
   for (const b of payload.notes || []) {
      if (b.type === 'anchor') {
         if (anchorSeen) continue;
         anchorSeen = true;
         if (items.length || b.notionId) pushItems(b);
         continue;
      }
      V.push({ kind: 'note', ref: b.id, ...b, indent: b.indent || 0 });
   }
   if (!anchorSeen && items.length) pushItems(existingAnchor);

   const stack = [];
   let lastKind = null;
   for (const v of V) {
      if (v.kind === 'note' && (lastKind === 'item' || lastKind === 'itemnote' || lastKind === 'anchor')) stack.length = 0;
      lastKind = v.kind;
      while (stack.length && stack[stack.length - 1].indent >= v.indent) stack.pop();
      let parent = stack[stack.length - 1] || null;
      while (parent && !CAN_HAVE_CHILDREN.has(parent.type)) parent = parent.parent;
      v.parent = parent;
      v.indent = parent ? parent.indent + 1 : 0;
      stack.push(v);
   }
   return V;
}

async function syncPage(client, payload) {
   const pageId = dashed(payload.pageId);
   const page = await client.request('GET', `/pages/${pageId}`);
   if (page.archived || page.in_trash) throw new NotionError('This Notion page is in the trash.', 410, 'archived');

   const T1 = await fetchFlat(client, pageId);
   const t1 = new Map(T1.map(n => [n.id, n]));
   const knownAnchor = (payload.notes || []).some(b => b.type === 'anchor');
   const notionAnchor = knownAnchor ? null : T1.find(n => n.depth === 0 && /^h[123]$/.test(n.app.type) && n.app.text.trim().toLowerCase() === ITEMS_HEADING);
   const V = buildVirtual(payload, notionAnchor ? { level: notionAnchor.app.type, text: notionAnchor.app.text, notionId: notionAnchor.id, base: hashOf({ type: notionAnchor.app.type, text: notionAnchor.app.text, indent: 0 }) } : null);
   const created = {};
   const warnings = [];

   const effParent = v => {
      let p = v.parent;
      while (p && p.dropped) p = p.parent;
      return p;
   };
   const parentNotionId = v => {
      const p = effParent(v);
      return p ? p.notionId : pageId;
   };

   const deletes = new Set();
   const updates = [];

   for (const v of V) {
      if (v.type === 'unsupported') {
         v.exists = !!(v.notionId && t1.has(v.notionId));
         if (!v.exists) v.dropped = true;
         continue;
      }
      v.hash = hashOf(v);
      if (v.notionId && t1.has(v.notionId)) {
         const t = t1.get(v.notionId);
         const appChanged = v.hash !== v.base;
         if (!appChanged) {
            const p = effParent(v);
            const movedUnderNew = p && !p.notionId && t.depth === v.indent && !t.protect && t.app.type !== 'unsupported';
            if (!movedUnderNew) {
               v.exists = true;
               continue;
            }
            deletes.add(t.id);
            v.notionId = null;
            continue;
         }
         const tHash = t.app.type === 'unsupported' ? null : hashOf({ ...t.app, indent: t.depth });
         const notionChanged = tHash !== v.base;
         if (notionChanged && tHash !== v.hash && t.edited > (v.updatedAt || 0)) {
            v.exists = true;
            continue;
         }
         const structural = !tHash || t.app.type !== v.type || t.depth !== v.indent || t.parentId !== parentNotionId(v);
         if (structural) {
            if (t.protect || t.app.type === 'unsupported') {
               v.exists = true;
               warnings.push('A block that contains Notion-only content was not moved; edit it in Notion.');
               continue;
            }
            deletes.add(t.id);
            v.notionId = null;
         } else {
            updates.push(v);
            v.exists = true;
         }
      } else if (v.notionId) {
         if (v.hash !== v.base) v.notionId = null;
         else v.dropped = true;
      }
   }

   for (const tomb of payload.tombs || []) {
      const t = t1.get(tomb.notionId);
      if (!t || t.app.type === 'unsupported' || t.protect) continue;
      if (hashOf({ ...t.app, indent: t.depth }) === tomb.base) deletes.add(t.id);
   }
   V.forEach(v => {
      if (v.exists && v.notionId) deletes.delete(v.notionId);
   });

   const childrenInT1 = new Map();
   T1.forEach(n => {
      if (!childrenInT1.has(n.parentId)) childrenInT1.set(n.parentId, []);
      childrenInT1.get(n.parentId).push(n);
   });
   const doomed = new Set();
   const markDoomed = id => {
      doomed.add(id);
      (childrenInT1.get(id) || []).forEach(c => markDoomed(c.id));
   };
   deletes.forEach(markDoomed);
   V.forEach(v => {
      if (v.notionId && doomed.has(v.notionId) && !deletes.has(v.notionId)) {
         v.notionId = null;
         v.exists = false;
      }
   });

   const topDeletes = [...deletes].filter(id => {
      let p = t1.get(t1.get(id)?.parentId);
      while (p) {
         if (deletes.has(p.id)) return false;
         p = t1.get(p.parentId);
      }
      return true;
   });

   let applyError = null;
   try {
      for (const id of topDeletes) {
         const t = t1.get(id);
         if (!t || t.app.type === 'unsupported' || t.protect) continue;
         await client.request('DELETE', `/blocks/${id}`);
      }

      for (const v of updates) {
         if (!v.notionId || v.type === 'divider') continue;
         await client.request('PATCH', `/blocks/${v.notionId}`, updateBody(v));
      }

      const known = new Set(T1.map(n => n.id).filter(id => !doomed.has(id)));
      const kidsOf = new Map();
      for (const v of V) {
         if (v.dropped) continue;
         const p = effParent(v);
         if (!kidsOf.has(p)) kidsOf.set(p, []);
         kidsOf.get(p).push(v);
      }
      const actualParent = v => (created[`node:${V.indexOf(v)}`] ? created[`node:${V.indexOf(v)}`] : t1.get(v.notionId)?.parentId);

      const processLevel = async (parentId, list) => {
         let prevId = null;
         let run = [];
         const flushRun = async () => {
            if (!run.length) return;
            const body = { children: run.map(blockBody) };
            if (prevId) body.after = prevId;
            const res = await client.request('PATCH', `/blocks/${parentId}/children`, body);
            let ids = (res.results || []).map(r => r.id).filter(id => !known.has(id));
            if (ids.length !== run.length) {
               const now = await listChildren(client, parentId);
               ids = now.map(r => r.id).filter(id => !known.has(id));
            }
            run.forEach((v, i) => {
               if (!ids[i]) return;
               v.notionId = ids[i];
               v.exists = true;
               known.add(ids[i]);
               created[`node:${V.indexOf(v)}`] = parentId;
               if (v.ref) created[v.ref] = ids[i];
            });
            prevId = run[run.length - 1].notionId || prevId;
            run = [];
         };
         for (const v of list) {
            if (v.notionId && v.exists) {
               if (actualParent(v) === parentId) {
                  await flushRun();
                  prevId = v.notionId;
               }
            } else if (!v.notionId && v.type !== 'unsupported') {
               run.push(v);
            }
         }
         await flushRun();
         for (const v of list) {
            const kids = kidsOf.get(v);
            if (v.notionId && kids && kids.length) await processLevel(v.notionId, kids);
         }
      };
      await processLevel(pageId, kidsOf.get(null) || []);
   } catch (err) {
      applyError = err;
   }

   if (payload.status && STATUS_MATCH[payload.status]) {
      try {
         const note = await setPageStatus(client, page, payload.status);
         if (note) warnings.push(note);
      } catch (err) {
         warnings.push(`The Notion status was not updated: ${friendlyError(err)}`);
      }
   }

   const T2 = await fetchFlat(client, pageId);
   const result = splitPage(T2);
   const fresh = await client.request('GET', `/pages/${pageId}`).catch(() => page);
   const createdRefs = {};
   Object.keys(created).forEach(k => {
      if (!k.startsWith('node:')) createdRefs[k] = created[k];
   });
   return {
      ...result,
      created: createdRefs,
      page: pageSummary(fresh),
      warnings: [...new Set(warnings)],
      error: applyError ? friendlyError(applyError) : null
   };
}

/* Page status: the tracker's project status (in_progress / pending / completed) written to the page's Status
   property, using whichever of the database's own options matches best. Pages outside a database are left alone. */

const STATUS_MATCH = {
   in_progress: { label: 'In progress', patterns: [/in ?progress/i, /doing|started|active|ongoing/i] },
   pending: { label: 'Pending', patterns: [/pending/i, /waiting|on ?hold|blocked/i, /not started|to ?do|backlog/i] },
   completed: { label: 'Completed', patterns: [/^(done|completed?)$/i, /complete|finished|done|closed/i, /live/i] }
};

async function setPageStatus(client, page, key) {
   const props = page.properties || {};
   const name = Object.keys(props).find(n => props[n].type === 'status') || Object.keys(props).find(n => props[n].type === 'select' && /status/i.test(n));
   const dbId = page.parent?.database_id;
   if (!name || !dbId) return null;
   const type = props[name].type;
   const current = props[name][type]?.name || '';
   const { label, patterns } = STATUS_MATCH[key];
   if (current && patterns.some(re => re.test(current))) return null;
   const db = await client.request('GET', `/databases/${dbId}`);
   const options = db.properties?.[name]?.[type]?.options || [];
   let option = null;
   for (const re of patterns) if (!option) option = options.find(o => re.test(o.name));
   if (!option) return `Notion’s “${name}” has no option like “${label}”, so it was left as “${current || 'empty'}”.`;
   await client.request('PATCH', `/pages/${page.id}`, { properties: { [name]: { [type]: { name: option.name } } } });
   return null;
}

/* Databases and pages */

function pageSummary(page) {
   const props = page.properties || {};
   let title = '';
   let status = null;
   for (const p of Object.values(props)) {
      if (p.type === 'title') title = plain(p.title);
      if (!status && p.type === 'status' && p.status) status = { name: p.status.name, color: p.status.color };
   }
   if (!status) {
      for (const [name, p] of Object.entries(props)) {
         if (p.type === 'select' && /status/i.test(name) && p.select) status = { name: p.select.name, color: p.select.color };
      }
   }
   return {
      id: page.id,
      title: title || 'Untitled',
      status,
      url: page.url || `https://www.notion.so/${compact(page.id)}`,
      icon: page.icon?.type === 'emoji' ? page.icon.emoji : null
   };
}

async function getDatabase(client, id) {
   const db = await client.request('GET', `/databases/${id}`);
   return { id: db.id, title: plain(db.title) || 'Untitled database', url: db.url };
}

async function readPage(client, pageId) {
   const id = dashed(pageId);
   const page = await client.request('GET', `/pages/${id}`);
   const flat = await fetchFlat(client, id);
   return { page: pageSummary(page), blocks: flat.map(n => ({ ...n.app, indent: n.depth, notionId: n.id })) };
}

async function listSubpages(client, pageId) {
   const flat = await fetchFlat(client, dashed(pageId));
   return flat.filter(n => n.app.notionType === 'child_page').map(n => ({ id: n.id, title: n.app.text, depth: n.depth }));
}

async function searchAll(client, body, version) {
   const out = [];
   let cursor = null;
   do {
      const r = await client.request('POST', '/search', { ...body, page_size: 100, ...(cursor ? { start_cursor: cursor } : {}) }, version);
      out.push(...r.results);
      cursor = r.has_more ? r.next_cursor : null;
   } while (cursor && out.length < 1000);
   return out;
}

async function listDatabases(client) {
   const found = new Map();
   const add = (id, title, url) => {
      if (id && !found.has(id)) found.set(id, { id, title: title || 'Untitled database', url: url || `https://www.notion.so/${compact(id)}` });
   };
   (await searchAll(client, { filter: { property: 'object', value: 'database' } }))
      .filter(d => !d.archived && !d.in_trash)
      .forEach(d => add(d.id, plain(d.title), d.url));

   if (!found.size) {
      try {
         (await searchAll(client, { filter: { property: 'object', value: 'data_source' } }, '2025-09-03'))
            .filter(d => !d.archived && !d.in_trash)
            .forEach(d => add(d.parent?.database_id || d.database_parent?.database_id, plain(d.title), d.url));
      } catch {}
   }

   let visiblePages = 0;
   if (!found.size) {
      const any = await searchAll(client, {});
      visiblePages = any.filter(r => r.object === 'page').length;
      any.filter(r => r.object === 'database').forEach(d => add(d.id, plain(d.title), d.url));
      any.filter(r => r.object === 'page' && r.parent?.type === 'database_id').forEach(p => add(p.parent.database_id, null, null));
   }

   for (const db of found.values()) {
      if (db.title !== 'Untitled database') continue;
      try {
         const full = await getDatabase(client, db.id);
         db.title = full.title;
         db.url = full.url;
      } catch {}
   }
   const dbs = [...found.values()].sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base', numeric: true }));
   return { dbs, visiblePages };
}

async function listDatabasePages(client, id) {
   const pages = [];
   let cursor = null;
   do {
      const body = { page_size: 100 };
      if (cursor) body.start_cursor = cursor;
      const r = await client.request('POST', `/databases/${id}/query`, body);
      pages.push(...r.results.filter(p => !p.archived && !p.in_trash).map(pageSummary));
      cursor = r.has_more ? r.next_cursor : null;
   } while (cursor);
   return pages.sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base', numeric: true }));
}

module.exports = { setPageStatus, createClient, parseNotionId, getDatabase, listDatabases, listDatabasePages, readPage, listSubpages, syncPage, friendlyError, NotionError };
