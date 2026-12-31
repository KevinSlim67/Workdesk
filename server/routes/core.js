'use strict';

// The app's own endpoints: its data, the heartbeat (with away detection), Windows notifications and the cloud backup.

const fs = require('fs');
const config = require('../config');
const { store, isValidState } = require('../state-store');
const { JsonFile } = require('../lib/json-file');
const { send, readBody, readJson } = require('../lib/http');
const { showToast } = require('../lib/notify');

const heartbeatFile = new JsonFile(config.HEARTBEAT_FILE, { indent: 0 });
const lastSeen = () => heartbeatFile.read({}).at || null;

function createCoreRoutes({ idle, cloud }) {
   return async function handleCore(req, res, { pathname, searchParams }) {
      if (pathname === '/api/info' && req.method === 'GET') {
         return send(res, 200, { dataFile: config.DB_FILE, backupDir: config.BACKUP_DIR, lastSeen: lastSeen() });
      }

      if (pathname === '/api/heartbeat' && req.method === 'POST') {
         heartbeatFile.write({ at: Date.now() });
         idle.heartbeat(await readJson(req, {}));
         return send(res, 200, { ok: true, activity: idle.snapshot() });
      }

      if (pathname === '/api/activity' && req.method === 'GET') return send(res, 200, idle.snapshot());

      // A Windows notification from the page (e.g. a long-running timer while the page is in the background)
      if (pathname === '/api/notify' && req.method === 'POST') {
         if (req.headers['x-tasks-tracker'] !== '1') return send(res, 403, { error: 'Missing header' });
         const body = await readJson(req, {});
         const ok = await showToast(String(body.title || 'Workdesk').slice(0, 120), String(body.body || '').slice(0, 300));
         return send(res, ok ? 200 : 500, { ok });
      }

      if (pathname === '/api/notify/test' && req.method === 'POST') {
         const ok = await showToast('Workdesk · test', 'Reminders will notify you like this, 30, 15 and 5 minutes before.');
         return send(res, ok ? 200 : 500, ok ? { ok: true } : { error: 'Windows did not accept the notification.' });
      }

      if (pathname === '/api/backup' && req.method === 'GET') {
         const cfg = cloud.config;
         return send(res, 200, { ...cfg, count: cfg.dir ? cloud.files(cfg.dir).length : 0, suggestions: cloud.suggestions() });
      }

      if (pathname === '/api/backup' && req.method === 'POST') {
         const { dir } = await readJson(req, {});
         const error = cloud.setFolder(dir);
         if (error) return send(res, 400, { error });
         return send(res, 200, dir ? { ok: true, ...cloud.run() } : { ok: true });
      }

      if (pathname === '/api/backup/now' && req.method === 'POST') {
         const r = cloud.run({ force: true });
         return send(res, r.error || r.skipped ? 400 : 200, r.skipped === 'off' ? { error: 'Pick a backup folder first.' } : r);
      }

      if (pathname === '/api/state' && req.method === 'GET') return send(res, 200, store.read());

      if (pathname === '/api/state' && req.method === 'PUT') {
         let incoming;
         try {
            incoming = JSON.parse(await readBody(req));
         } catch (err) {
            return send(res, err.status || 400, { error: err.status ? err.message : 'Invalid JSON' });
         }
         if (!isValidState(incoming)) return send(res, 400, { error: 'State must contain tabs, projects and tasks arrays' });
         const current = store.read();
         // Another window saved in between: refuse, and send the newer data back
         if (!searchParams.has('force') && incoming.version !== current.version) {
            return send(res, 409, { error: 'Data was changed in another window', state: current });
         }
         incoming.version = current.version + 1;
         incoming.savedAt = new Date().toISOString();
         store.write(incoming);
         return send(res, 200, { version: incoming.version, savedAt: incoming.savedAt });
      }

      return send(res, 404, { error: 'Not found' });
   };
}

// Make sure the data folder exists before the first heartbeat or save
fs.mkdirSync(config.DATA_DIR, { recursive: true });

module.exports = { createCoreRoutes };
