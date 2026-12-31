'use strict';

/* Microsoft Planner: the bookmark on planner.cloud.microsoft reads what each linked work item's card should
   look like, applies it through Planner's own screens, then reports back here. One-way: Workdesk → Planner. */

const crypto = require('crypto');
const config = require('../config');
const { store } = require('../state-store');
const { JsonFile } = require('../lib/json-file');
const { crossOrigin, readBody } = require('../lib/http');

const PLANNER_ORIGIN = 'https://planner.cloud.microsoft';

// Status → bucket ("Pending" may become "<project label> - Pending" when such a bucket exists, decided on the page)
const PLANNER_BUCKET = {
   in_progress: 'In Progress', internal_review: 'In Progress', qa: 'In Progress', client_review: 'In Progress',
   pending_go_live: 'Pending Go Live',
   live: 'Completed', completed: 'Completed', cancelled: 'Completed'
};
// Status → status label. Only these labels are ever removed from a card; any other label stays.
const PLANNER_LABEL = {
   pending: 'Pending', pending_frontend: 'Pending',
   pending_client: 'Pending Client', pending_approval: 'Pending Client', pending_content: 'Pending Client',
   pending_designer: 'Pending Designers', pending_backend: 'Pending Backend', pending_third_party: 'Pending Third-Party',
   pending_briefing: 'Missing Info', pending_info: 'Missing Info', pending_access: 'Missing Info',
   pending_go_live: 'Pending Go Live',
   in_progress: 'In Progress', internal_review: 'In Progress', qa: 'In Progress', client_review: 'In Progress',
   on_hold: 'On Hold', live: 'Live', completed: 'Done'
};
const PLANNER_STATUS_LABELS = [...new Set(Object.values(PLANNER_LABEL))];
const PLANNER_PRIORITY = { urgent: 'Urgent', high: 'Important', moderate: 'Medium', low: 'Low' };

const plannerFile = new JsonFile(config.PLANNER_FILE, { indent: 1 });
const readPlanner = () => ({ cards: plannerFile.read({}).cards || {} });
const writePlanner = p => plannerFile.write(p);

function plannerWanted(state, planner) {
   const projects = new Map(state.projects.map(p => [p.id, p]));
   const custom = new Map(((state.settings && state.settings.customStatuses) || []).map(s => [s.key, s]));
   return (state.items || [])
      .filter(i => i.planner && i.planner.on && !i.archived)
      .map(i => {
         const own = projects.get(i.projectId) || null;
         const root = own && own.parentId ? projects.get(own.parentId) || own : own;
         let status = i.status || (i.done ? 'completed' : null);
         if (status && custom.has(status)) status = custom.get(status).group === 'closed' ? 'completed' : custom.get(status).group === 'active' ? 'in_progress' : 'pending';
         // Card title starts with the (sub)project name, e.g. "Hub Support - Bravo & Kudos", unless it already does
         const base = String(i.title || 'Untitled').trim();
         const prefix = own ? own.name.trim() : '';
         const want = {
            title: prefix && !base.toLowerCase().startsWith(`${prefix.toLowerCase()} - `) && base.toLowerCase() !== prefix.toLowerCase() ? `${prefix} - ${base}` : base,
            bucket: PLANNER_BUCKET[status] || 'Pending',
            statusLabel: PLANNER_LABEL[status] || null,
            projectLabel: root ? root.name : null,
            priority: PLANNER_PRIORITY[i.priority] || null,
            due: i.due || null,
            notes: [String(i.plannerNote || '').trim(), i.estimate ? `${i.estimate}h` : ''].filter(Boolean).join('\n'),
            // Closed items get Planner's own Status "Completed", which takes the card out of the assignee's queue.
            // Only added when true, so the hash of open items stays what it was.
            ...(PLANNER_BUCKET[status] === 'Completed' ? { progress: 'Completed' } : {})
         };
         const hash = crypto.createHash('sha1').update(JSON.stringify(want)).digest('hex').slice(0, 16);
         const link = planner.cards[i.id] || {};
         // A pasted link that was later forgotten is ignored until a different one is pasted
         const pasted = i.planner && i.planner.cardId && i.planner.cardId !== link.forgot ? i.planner.cardId : null;
         const cardId = pasted || link.cardId || null;
         const synced = !!cardId && !!link.hash && link.hash === hash && link.cardId === cardId;
         return {
            itemId: i.id,
            projectName: own ? (root !== own ? `${root.name} › ${own.name}` : own.name) : 'No project',
            cardId,
            lastTitle: link.title || null,
            synced,
            syncedAt: link.at || null,
            // Completed and already marked so on Planner (or it never had a card): nothing left to show or do
            finished: !!want.progress && (synced || !cardId),
            // Order set by dragging on My work → On Planner (null: automatic order)
            order: Number.isFinite(i.plannerOrder) ? i.plannerOrder : null,
            hash,
            want
         };
      });
}

async function handlePlanner(req, res, { pathname }) {
   const reply = crossOrigin(req, res, [PLANNER_ORIGIN, `http://localhost:${config.PORT}`]);
   if (!reply) return;

   if (pathname === '/api/planner/items' && req.method === 'GET') {
      return reply(200, { items: plannerWanted(store.read(), readPlanner()), statusLabels: PLANNER_STATUS_LABELS });
   }

   // Forget the card link of some items (e.g. the cards were deleted in Planner): the next run creates new cards.
   if (pathname === '/api/planner/forget' && req.method === 'POST') {
      let b;
      try {
         b = JSON.parse(await readBody(req));
      } catch {
         return reply(400, { error: 'Bad request' });
      }
      const state = store.read();
      const ids = b && b.all ? state.items.map(i => i.id) : Array.isArray(b && b.itemIds) ? b.itemIds.map(String) : null;
      if (!ids) return reply(400, { error: 'Bad request' });
      const p = readPlanner();
      ids.forEach(id => {
         const item = state.items.find(i => i.id === id);
         const pasted = item && item.planner && item.planner.cardId;
         if (pasted) p.cards[id] = { forgot: pasted };
         else delete p.cards[id];
      });
      writePlanner(p);
      return reply(200, { ok: true, count: ids.length });
   }

   if (pathname === '/api/planner/done' && req.method === 'POST') {
      let b;
      try {
         b = JSON.parse(await readBody(req));
      } catch {
         return reply(400, { error: 'Bad request' });
      }
      if (!b || typeof b.itemId !== 'string' || !/^[A-Za-z0-9_-]{10,60}$/.test(String(b.cardId || ''))) return reply(400, { error: 'Bad request' });
      const p = readPlanner();
      const forgot = p.cards[b.itemId] && p.cards[b.itemId].forgot;
      p.cards[b.itemId] = { ...(forgot && forgot !== b.cardId ? { forgot } : {}), cardId: b.cardId, hash: b.hash ? String(b.hash).slice(0, 40) : null, title: String(b.title || '').slice(0, 300), at: Date.now() };
      writePlanner(p);
      return reply(200, { ok: true });
   }

   return reply(404, { error: 'Not found' });
}

module.exports = { handlePlanner, plannerWanted };
