'use strict';

// Notion: connect a database, list and read pages, two-way sync of a project page. The token stays in data/notion.json.

const config = require('../config');
const notion = require('../lib/notion-client');
const { JsonFile } = require('../lib/json-file');
const { send, readBody } = require('../lib/http');

const notionFile = new JsonFile(config.NOTION_FILE);

function readNotionConfig() {
   const cfg = notionFile.read(null);
   return cfg && cfg.token ? cfg : null;
}

const syncLocks = new Set();

async function handleNotion(req, res, { pathname }) {
   if (pathname === '/api/notion' && req.method === 'GET') {
      const cfg = readNotionConfig();
      return send(res, 200, cfg ? { connected: true, databaseId: cfg.databaseId, databaseTitle: cfg.databaseTitle, databaseUrl: cfg.databaseUrl } : { connected: false });
   }

   if (pathname === '/api/notion/connect' && req.method === 'POST') {
      const body = JSON.parse(await readBody(req) || '{}');
      const token = String(body.token || '').trim();
      const raw = String(body.database || '').trim();
      const settingsLink = /\/developers\/|\/profile\/integrations|\/my-integrations/i.test(raw);
      const databaseId = settingsLink ? null : notion.parseNotionId(raw);
      if (!token) return send(res, 400, { error: 'Paste your Notion API token.' });
      const client = notion.createClient(token);
      const save = db => {
         notionFile.write({ token, databaseId: db.id, databaseTitle: db.title, databaseUrl: db.url });
         return send(res, 200, { connected: true, databaseId: db.id, databaseTitle: db.title, databaseUrl: db.url });
      };
      let linkProblem = settingsLink ? 'That link was your connection’s settings page, not the database. ' : '';
      if (databaseId) {
         try {
            return save(await notion.getDatabase(client, databaseId));
         } catch (err) {
            if (err.status === 401) return send(res, 400, { error: notion.friendlyError(err) });
            linkProblem = `That link didn’t open as a database (Notion said: “${err.message}”). `;
         }
      }
      try {
         const { dbs, visiblePages } = await notion.listDatabases(client);
         if (!dbs.length && !visiblePages) return send(res, 400, { error: `${linkProblem}Your token works, but your Notion connection has not been given access to anything yet. In Notion, open your Projects & Tasks database as a full page → ••• (top right) → Connections → find your connection → Confirm. Then press Connect again.` });
         if (!dbs.length) return send(res, 400, { error: `${linkProblem}Your token works and the connection can see ${visiblePages} page${visiblePages === 1 ? '' : 's'}, but no database. Share the database itself: open Projects & Tasks as a full page → ••• → Connections → your connection. Then press Connect again.` });
         if (dbs.length === 1) return save(dbs[0]);
         return send(res, 200, { choose: dbs, note: linkProblem ? `${linkProblem}Pick your database below.` : null });
      } catch (err) {
         return send(res, 400, { error: notion.friendlyError(err) });
      }
   }

   if (pathname === '/api/notion/disconnect' && req.method === 'POST') {
      notionFile.remove();
      return send(res, 200, { connected: false });
   }

   const cfg = readNotionConfig();
   if (!cfg) return send(res, 400, { error: 'Notion is not connected. Connect it in Data & export.' });
   const client = notion.createClient(cfg.token);

   if (pathname === '/api/notion/pages' && req.method === 'GET') {
      try {
         return send(res, 200, { pages: await notion.listDatabasePages(client, cfg.databaseId) });
      } catch (err) {
         return send(res, 502, { error: notion.friendlyError(err) });
      }
   }

   const pageMatch = pathname.match(/^\/api\/notion\/(page|subpages)\/([0-9a-f-]{32,36})$/i);
   if (pageMatch && req.method === 'GET') {
      try {
         if (pageMatch[1] === 'page') return send(res, 200, await notion.readPage(client, pageMatch[2]));
         return send(res, 200, { pages: await notion.listSubpages(client, pageMatch[2]) });
      } catch (err) {
         return send(res, 502, { error: notion.friendlyError(err) });
      }
   }

   if (pathname === '/api/notion/sync' && req.method === 'POST') {
      const body = JSON.parse(await readBody(req) || '{}');
      const pageId = notion.parseNotionId(body.pageId);
      if (!pageId) return send(res, 400, { error: 'No Notion page is linked.' });
      if (syncLocks.has(pageId)) return send(res, 409, { error: 'This page is already syncing.' });
      syncLocks.add(pageId);
      try {
         return send(res, 200, await notion.syncPage(client, { ...body, pageId }));
      } catch (err) {
         console.error('Notion sync failed:', err.message);
         return send(res, 502, { error: notion.friendlyError(err) });
      } finally {
         syncLocks.delete(pageId);
      }
   }

   send(res, 404, { error: 'Not found' });
}

module.exports = { handleNotion };
