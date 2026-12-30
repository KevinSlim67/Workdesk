const http = require('http');
const fs = require('fs');
const path = require('path');
const notion = require('./notion');
const emails = require('./emails');
const { showToast } = require('./notify');

const PORT = Number(process.env.PORT) || 4877; // not 4321: that is the SharePoint (heft start) dev server port
const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'public');
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(ROOT, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const BACKUP_DIR = path.join(DATA_DIR, 'backups');
const PREV_FILE = path.join(DATA_DIR, 'db.prev.json');
const HEARTBEAT_FILE = path.join(DATA_DIR, 'heartbeat.json');
const NOTION_FILE = path.join(DATA_DIR, 'notion.json');
const EMAIL_DIR = path.join(DATA_DIR, 'emails');
const emailStore = emails.createStore(EMAIL_DIR);
const MAX_EMAIL = 60 * 1024 * 1024;
const FIRED_FILE = path.join(DATA_DIR, 'reminders-fired.json');
const BIPM_FILE = path.join(DATA_DIR, 'bipm.json');
const PLANNER_FILE = path.join(DATA_DIR, 'planner.json');
const BACKUPS_TO_KEEP = 30;
const MAX_BODY = 20 * 1024 * 1024;

const MIME = {
   '.html': 'text/html; charset=utf-8',
   '.css': 'text/css; charset=utf-8',
   '.js': 'text/javascript; charset=utf-8',
   '.json': 'application/json; charset=utf-8',
   '.svg': 'image/svg+xml',
   '.woff2': 'font/woff2',
   '.ico': 'image/x-icon',
   '.png': 'image/png',
   '.webmanifest': 'application/manifest+json; charset=utf-8'
};

function emptyState() {
   return { version: 0, tabs: [], projects: [], tasks: [], settings: {} };
}

function writeFileDurable(file, text) {
   const tmp = `${file}.tmp`;
   const fd = fs.openSync(tmp, 'w');
   try {
      fs.writeSync(fd, text);
      fs.fsyncSync(fd);
   } finally {
      fs.closeSync(fd);
   }
   fs.renameSync(tmp, file);
}

function parseStateFile(file) {
   try {
      const state = JSON.parse(fs.readFileSync(file, 'utf8'));
      return isValidState(state) ? state : null;
   } catch {
      return null;
   }
}

function backupFilesNewestFirst() {
   try {
      return fs.readdirSync(BACKUP_DIR).filter(f => /^db-\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().reverse().map(f => path.join(BACKUP_DIR, f));
   } catch {
      return [];
   }
}

function readState() {
   const main = parseStateFile(DB_FILE);
   if (main) return main;

   const mainExists = fs.existsSync(DB_FILE);
   const candidates = [`${DB_FILE}.tmp`, PREV_FILE, ...backupFilesNewestFirst()];
   const best = candidates
      .map(file => ({ file, state: parseStateFile(file) }))
      .filter(c => c.state)
      .sort((a, b) => (b.state.version || 0) - (a.state.version || 0))[0];
   if (best) {
      const { file, state: recovered } = best;
      if (mainExists) {
         const quarantine = path.join(DATA_DIR, `db.corrupt-${Date.now()}.json`);
         fs.renameSync(DB_FILE, quarantine);
         console.warn(`Data file was damaged. Kept it as ${quarantine}.`);
      }
      writeFileDurable(DB_FILE, JSON.stringify(recovered, null, 2));
      console.warn(`Restored data from ${file}.`);
      return recovered;
   }

   if (mainExists) throw new Error(`The data file ${DB_FILE} is damaged and no good copy was found. It was left untouched.`);
   return emptyState();
}

/* Cloud backup: once per local day, the data file as it stood at the start of the day is copied into a folder
   of the user's choice (e.g. OneDrive, which then uploads it). Only db.json: the Notion token never leaves data/. */

const CLOUD_FILE = path.join(DATA_DIR, 'cloud-backup.json');
const CLOUD_TO_KEEP = 60;

function readCloud() {
   try {
      return JSON.parse(fs.readFileSync(CLOUD_FILE, 'utf8'));
   } catch {
      return {};
   }
}

function writeCloud(cfg) {
   fs.mkdirSync(DATA_DIR, { recursive: true });
   writeFileDurable(CLOUD_FILE, JSON.stringify(cfg, null, 2));
}

const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function cloudFiles(dir) {
   try {
      return fs.readdirSync(dir).filter(f => /^(workdesk|tasks-tracker)-\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().reverse();
   } catch {
      return [];
   }
}

function cloudBackup({ force = false } = {}) {
   const cfg = readCloud();
   if (!cfg.dir) return { skipped: 'off' };
   const day = localDay();
   const file = path.join(cfg.dir, `workdesk-${day}.json`);
   if (!force && fs.existsSync(file)) return { skipped: 'done' };
   const state = parseStateFile(DB_FILE);
   if (!state) return { skipped: 'nodata' };
   try {
      fs.mkdirSync(cfg.dir, { recursive: true });
      writeFileDurable(file, JSON.stringify(state, null, 2));
      cloudFiles(cfg.dir).slice(CLOUD_TO_KEEP).forEach(f => fs.unlinkSync(path.join(cfg.dir, f)));
      writeCloud({ ...cfg, last: Date.now(), lastFile: file, error: null });
      return { ok: true, file };
   } catch (err) {
      writeCloud({ ...cfg, error: err.message, errorAt: Date.now() });
      return { error: err.message };
   }
}

function cloudSuggestions() {
   const home = process.env.USERPROFILE || '';
   const roots = [process.env.OneDriveCommercial, process.env.OneDrive, process.env.OneDriveConsumer].filter(Boolean);
   try {
      fs.readdirSync(home).filter(n => /^OneDrive( - .+)?$/.test(n)).forEach(n => roots.push(path.join(home, n)));
   } catch {}
   // Work OneDrive ("OneDrive - Company") first, then the personal one
   return [...new Set(roots)].filter(r => fs.existsSync(r))
      .sort((a, b) => Number(/OneDrive - /.test(path.basename(b))) - Number(/OneDrive - /.test(path.basename(a))))
      .map(r => path.join(r, 'Workdesk backups'));
}

function handleCloud(req, res, pathname) {
   if (pathname === '/api/backup' && req.method === 'GET') {
      const cfg = readCloud();
      return send(res, 200, { ...cfg, count: cfg.dir ? cloudFiles(cfg.dir).length : 0, suggestions: cloudSuggestions() });
   }
   if (pathname === '/api/backup' && req.method === 'POST') {
      return readBody(req).then(body => {
         const { dir } = JSON.parse(body || '{}');
         if (!dir) {
            writeCloud({ ...readCloud(), dir: null });
            return send(res, 200, { ok: true });
         }
         const full = path.resolve(String(dir));
         if (!path.isAbsolute(String(dir))) return send(res, 400, { error: 'Use a full folder path, like C:\\Users\\you\\OneDrive\\Workdesk backups.' });
         if (path.resolve(full).toLowerCase().startsWith(path.resolve(DATA_DIR).toLowerCase())) return send(res, 400, { error: 'Pick a folder outside the app’s data folder.' });
         try {
            fs.mkdirSync(full, { recursive: true });
            fs.accessSync(full, fs.constants.W_OK);
         } catch (err) {
            return send(res, 400, { error: `Cannot write to that folder: ${err.message}` });
         }
         writeCloud({ ...readCloud(), dir: full, error: null });
         return send(res, 200, { ok: true, ...cloudBackup() });
      });
   }
   if (pathname === '/api/backup/now' && req.method === 'POST') {
      const r = cloudBackup({ force: true });
      return send(res, r.error || r.skipped ? 400 : 200, r.skipped === 'off' ? { error: 'Pick a backup folder first.' } : r);
   }
   return send(res, 404, { error: 'Not found' });
}

function writeState(state) {
   fs.mkdirSync(DATA_DIR, { recursive: true });
   cloudBackup(); // first save of a new day: copy yesterday's final state before it changes
   if (parseStateFile(DB_FILE)) fs.copyFileSync(DB_FILE, PREV_FILE);
   writeFileDurable(DB_FILE, JSON.stringify(state, null, 2));
   backupOncePerDay(state);
}

function backupOncePerDay(state) {
   fs.mkdirSync(BACKUP_DIR, { recursive: true });
   const day = new Date().toISOString().slice(0, 10);
   writeFileDurable(path.join(BACKUP_DIR, `db-${day}.json`), JSON.stringify(state));
   backupFilesNewestFirst().slice(BACKUPS_TO_KEEP).forEach(f => fs.unlinkSync(f));
}

function readNotionConfig() {
   try {
      const cfg = JSON.parse(fs.readFileSync(NOTION_FILE, 'utf8'));
      return cfg && cfg.token ? cfg : null;
   } catch {
      return null;
   }
}

const syncLocks = new Set();

async function handleNotion(req, res, pathname) {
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
         fs.mkdirSync(DATA_DIR, { recursive: true });
         writeFileDurable(NOTION_FILE, JSON.stringify({ token, databaseId: db.id, databaseTitle: db.title, databaseUrl: db.url }, null, 2));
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
      try {
         fs.unlinkSync(NOTION_FILE);
      } catch {}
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

function readHeartbeat() {
   try {
      return JSON.parse(fs.readFileSync(HEARTBEAT_FILE, 'utf8')).at || null;
   } catch {
      return null;
   }
}

function isValidState(s) {
   return s && typeof s === 'object' && Array.isArray(s.tabs) && Array.isArray(s.projects) && Array.isArray(s.tasks);
}

function send(res, status, body, type = 'application/json; charset=utf-8') {
   res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
   res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

function readRaw(req, limit) {
   return new Promise((resolve, reject) => {
      let size = 0;
      const chunks = [];
      req.on('data', c => {
         size += c.length;
         if (size > limit) {
            reject(Object.assign(new Error('That file is too large (over 60 MB).'), { status: 413 }));
            req.destroy();
            return;
         }
         chunks.push(c);
      });
      req.on('end', () => resolve(Buffer.concat(chunks)));
      req.on('error', reject);
   });
}

async function handleEmails(req, res, pathname, searchParams) {
   if (pathname === '/api/emails' && req.method === 'POST') {
      let buf;
      try {
         buf = await readRaw(req, MAX_EMAIL);
      } catch (err) {
         return send(res, err.status || 400, { error: err.message });
      }
      const name = decodeURIComponent(req.headers['x-filename'] || 'email.eml');
      if (/\.msg$/i.test(name) || buf.subarray(0, 8).equals(Buffer.from('d0cf11e0a1b11ae1', 'hex'))) {
         return send(res, 400, { error: `“${name}” is an Outlook .msg file. In Outlook, use Save as → .eml (or drag from New Outlook), then drop that file.` });
      }
      if (!/^(from|to|subject|date|received|return-path|message-id|mime-version|x-[\w-]+|delivered-to|content-type|thread-topic)\s*:/im.test(buf.subarray(0, 8000).toString('latin1'))) {
         return send(res, 400, { error: `“${name}” doesn't look like an email (.eml) file.` });
      }
      try {
         return send(res, 200, emailStore.store(buf, name));
      } catch (err) {
         console.error('Email import failed:', err);
         return send(res, 500, { error: `Could not read “${name}”: ${err.message}` });
      }
   }

   const m = pathname.match(/^\/api\/emails\/([0-9a-f-]{36})(?:\/(att)\/(\d+)|\/(eml))?$/);
   if (!m) return send(res, 404, { error: 'Not found' });
   const id = m[1];

   if (req.method === 'DELETE' && !m[2] && !m[4]) {
      emailStore.remove(id);
      return send(res, 200, { ok: true });
   }

   const meta = emailStore.read(id);
   if (!meta) return send(res, 404, { error: 'That email is no longer stored.' });

   if (!m[2] && !m[4]) return send(res, 200, meta);

   const download = (file, name, type, attach) => {
      fs.readFile(file, (err, data) => {
         if (err) return send(res, 404, { error: 'File missing' });
         res.writeHead(200, {
            'Content-Type': type || 'application/octet-stream',
            'Content-Disposition': `${attach ? 'attachment' : 'inline'}; filename*=UTF-8''${encodeURIComponent(name)}`,
            'Cache-Control': 'private, max-age=3600'
         });
         res.end(data);
      });
   };

   if (m[4]) return download(emailStore.filePath(id, 'email.eml'), `${meta.subject.replace(/[\\/:*?"<>|]+/g, ' ').slice(0, 80)}.eml`, 'message/rfc822', true);
   const att = meta.attachments.find(a => a.n === Number(m[3]));
   if (!att) return send(res, 404, { error: 'Attachment not found' });
   return download(emailStore.filePath(id, `att-${att.n}`), att.name, att.type, searchParams.has('download'));
}

/* Attached files: copied into data/files, in folders named after what they belong to, so they are easy to find by hand:
     files/<Project>/[<Subproject>/]            files of the project itself
     files/<Project>/.../Work items/<Item>/     files of a work item
     files/<Project>/.../Tasks/<date> <Task>/   files of a task
   The app keeps only the relative path of each file. "Linked" paths (a folder elsewhere on the PC) are never copied. */

const FILES_DIR = path.join(DATA_DIR, 'files');
const MAX_FILE = 500 * 1024 * 1024;
const FILE_TYPES = { '.pdf': 'application/pdf', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8', '.csv': 'text/plain; charset=utf-8', '.json': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8', '.log': 'text/plain; charset=utf-8', '.mp4': 'video/mp4', '.mp3': 'audio/mpeg' };

function safeName(s, fallback = 'Untitled') {
   let out = String(s || '').replace(/[<>:"/\\|?*\x00-\x1f]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/[. ]+$/, '').slice(0, 80).trim();
   if (/^(con|prn|aux|nul|com\d|lpt\d)(\..*)?$/i.test(out)) out = `_${out}`;
   return out || fallback;
}

function ownerSegments(state, kind, id) {
   const project = pid => state.projects.find(p => p.id === pid);
   const projectPath = pid => {
      const p = project(pid);
      if (!p) return ['No project'];
      const parent = p.parentId ? project(p.parentId) : null;
      return parent ? [safeName(parent.name), safeName(p.name)] : [safeName(p.name)];
   };
   if (kind === 'project') return project(id) ? projectPath(id) : null;
   if (kind === 'item') {
      const it = (state.items || []).find(i => i.id === id);
      return it ? [...projectPath(it.projectId), 'Work items', safeName(it.title)] : null;
   }
   if (kind === 'task') {
      const t = state.tasks.find(x => x.id === id);
      if (!t) return null;
      const it = t.itemId ? (state.items || []).find(i => i.id === t.itemId) : null;
      const title = [it && it.title, t.title].filter(Boolean).join(' - ') || 'Task';
      return [...projectPath(t.projectId), 'Tasks', safeName(`${t.date} ${title}`)];
   }
   return null;
}

// Absolute path for a stored relative path, refusing anything outside data/files
function filesPath(rel) {
   const full = path.resolve(FILES_DIR, String(rel || ''));
   return full.startsWith(FILES_DIR + path.sep) ? full : null;
}

const toRel = full => path.relative(FILES_DIR, full).split(path.sep).join('/');

function uniquePath(dir, name) {
   const ext = path.extname(name);
   const base = name.slice(0, name.length - ext.length);
   let full = path.join(dir, name);
   for (let n = 2; fs.existsSync(full); n++) full = path.join(dir, `${base} (${n})${ext}`);
   return full;
}

function removeEmptyParents(dir) {
   while (dir.startsWith(FILES_DIR + path.sep)) {
      try {
         if (fs.readdirSync(dir).length) return;
         fs.rmdirSync(dir);
      } catch {
         return;
      }
      dir = path.dirname(dir);
   }
}

function explorer(args) {
   const { spawn } = require('child_process');
   spawn('explorer.exe', args, { detached: true, stdio: 'ignore', windowsVerbatimArguments: true }).unref();
}

function streamToFile(req, full, limit) {
   return new Promise((resolve, reject) => {
      const tmp = `${full}.part`;
      const out = fs.createWriteStream(tmp);
      let size = 0;
      let failed = false;
      const fail = err => {
         if (failed) return;
         failed = true;
         out.destroy();
         fs.rm(tmp, { force: true }, () => reject(err));
      };
      req.on('data', c => {
         size += c.length;
         if (size > limit) {
            req.destroy();
            fail(Object.assign(new Error('That file is too large (over 500 MB).'), { status: 413 }));
         }
      });
      req.on('error', fail);
      out.on('error', fail);
      out.on('finish', () => {
         if (failed) return;
         fs.rename(tmp, full, err => (err ? fail(err) : resolve(size)));
      });
      req.pipe(out);
   });
}

async function handleFiles(req, res, pathname, searchParams) {
   // Changes and Explorer launches only from the app itself (a custom header cannot be sent by other sites without CORS)
   if (req.method !== 'GET' && req.headers['x-tasks-tracker'] !== '1') return send(res, 403, { error: 'Not allowed' });

   if (pathname === '/api/files/raw' && req.method === 'GET') {
      const full = filesPath(searchParams.get('rel'));
      if (!full || !fs.existsSync(full) || !fs.statSync(full).isFile()) return send(res, 404, { error: 'That file is no longer there.' });
      const name = path.basename(full);
      const type = FILE_TYPES[path.extname(name).toLowerCase()];
      res.writeHead(200, {
         'Content-Type': type || 'application/octet-stream',
         'Content-Disposition': `${type && !searchParams.has('download') ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(name)}`,
         'Content-Length': fs.statSync(full).size,
         'X-Content-Type-Options': 'nosniff',
         // An SVG can carry scripts: show it, but sandboxed (a sandbox would stop Chrome's PDF viewer, so only for SVG)
         ...(/\.svg$/i.test(name) ? { 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox" } : {}),
         'Cache-Control': 'private, no-cache'
      });
      return fs.createReadStream(full).pipe(res);
   }

   // Upload one file. To the owner's folder, or (dir=…) into a folder created by /api/files/folder, keeping its subfolders (sub=…)
   if (pathname === '/api/files/upload' && req.method === 'POST') {
      const name = safeName(searchParams.get('name'), 'file');
      let dir;
      if (searchParams.get('dir')) {
         dir = filesPath(searchParams.get('dir'));
         if (!dir) return send(res, 400, { error: 'Bad folder' });
         const sub = String(searchParams.get('sub') || '').split(/[\\/]+/).filter(Boolean).map(s => safeName(s, '_'));
         dir = path.join(dir, ...sub);
      } else {
         const seg = ownerSegments(readState(), searchParams.get('kind'), searchParams.get('id'));
         if (!seg) return send(res, 404, { error: 'Save first: the task, work item or project was not found.' });
         dir = path.join(FILES_DIR, ...seg);
      }
      fs.mkdirSync(dir, { recursive: true });
      const full = uniquePath(dir, name);
      try {
         const size = await streamToFile(req, full, MAX_FILE);
         return send(res, 200, { rel: toRel(full), name: path.basename(full), size });
      } catch (err) {
         return send(res, err.status || 500, { error: err.message });
      }
   }

   const body = req.method === 'POST' ? JSON.parse((await readBody(req)) || '{}') : {};

   // A new (uniquely named) folder in the owner's folder, for uploading a whole folder into
   if (pathname === '/api/files/folder' && req.method === 'POST') {
      const seg = ownerSegments(readState(), body.kind, body.id);
      if (!seg) return send(res, 404, { error: 'Save first: the task, work item or project was not found.' });
      const parent = path.join(FILES_DIR, ...seg);
      fs.mkdirSync(parent, { recursive: true });
      const full = uniquePath(parent, safeName(body.name, 'Folder'));
      fs.mkdirSync(full);
      return send(res, 200, { rel: toRel(full), name: path.basename(full) });
   }

   // Where a stored file or a linked path is: rel (inside data/files) or path (absolute, linked by the user)
   const target = () => {
      if (body.rel) return filesPath(body.rel);
      const p = String(body.path || '');
      return path.isAbsolute(p) ? path.normalize(p) : null;
   };

   if (pathname === '/api/files/stat' && req.method === 'POST') {
      const full = target();
      if (!full || !fs.existsSync(full)) return send(res, 200, { exists: false });
      const st = fs.statSync(full);
      return send(res, 200, { exists: true, dir: st.isDirectory(), size: st.size, name: path.basename(full) });
   }

   // Open with the default app (folders open in Explorer)
   if (pathname === '/api/files/open' && req.method === 'POST') {
      const full = target();
      if (!full || !fs.existsSync(full)) return send(res, 404, { error: 'That file or folder is no longer there.' });
      explorer([`"${full}"`]);
      return send(res, 200, { ok: true });
   }

   // Show in Explorer with the file selected
   if (pathname === '/api/files/reveal' && req.method === 'POST') {
      const full = target();
      if (!full || !fs.existsSync(full)) return send(res, 404, { error: 'That file or folder is no longer there.' });
      explorer([`/select,"${full}"`]);
      return send(res, 200, { ok: true });
   }

   // Open the folder of a task / work item / project (created if needed)
   if (pathname === '/api/files/owner' && req.method === 'POST') {
      const seg = ownerSegments(readState(), body.kind, body.id);
      if (!seg) return send(res, 404, { error: 'Not found' });
      const dir = path.join(FILES_DIR, ...seg);
      fs.mkdirSync(dir, { recursive: true });
      explorer([`"${dir}"`]);
      return send(res, 200, { ok: true, rel: toRel(dir) });
   }

   // Delete a stored file or folder (never a linked path)
   if (pathname === '/api/files/delete' && req.method === 'POST') {
      const full = filesPath(body.rel);
      if (!full) return send(res, 400, { error: 'Bad path' });
      fs.rmSync(full, { recursive: true, force: true });
      removeEmptyParents(path.dirname(full));
      return send(res, 200, { ok: true });
   }

   return send(res, 404, { error: 'Not found' });
}

/* BIPM timesheet: the bookmark on bipm.borninteractive.net reads the day from here and reports what it entered */

const BIPM_ORIGIN = 'https://bipm.borninteractive.net';

function readBipm() {
   try {
      const b = JSON.parse(fs.readFileSync(BIPM_FILE, 'utf8'));
      return { map: b.map || {}, sent: b.sent || {} };
   } catch {
      return { map: {}, sent: {} };
   }
}

function writeBipm(b) {
   fs.mkdirSync(DATA_DIR, { recursive: true });
   writeFileDurable(BIPM_FILE, JSON.stringify(b, null, 1));
}

// Same rounding as the report: whole quarters, 7+ minutes past a quarter rounds up, never below 15m.
function quarterHours(ms) {
   const mins = Math.floor(ms / 60000);
   if (ms > 0 && mins < 15) return 0.25;
   const rest = mins % 15;
   return (mins - rest + (rest >= 7 ? 15 : 0)) / 60;
}

// "Entered" is recorded per task and day, since a task continued the next day is entered on both days.
// (Older records were keyed by task only and carry their date.)
const bipmSentKey = (taskId, date) => `${taskId}|${date}`;
const bipmSent = (bipm, taskId, date) => bipm.sent[bipmSentKey(taskId, date)] || (bipm.sent[taskId] && bipm.sent[taskId].date === date ? bipm.sent[taskId] : null);

// Time tracked on one local calendar day: sessions are cut at midnight, adjustments count on the task's own date.
function msOnDay(t, date, now = Date.now()) {
   const from = new Date(`${date}T00:00:00`);
   const to = new Date(from);
   to.setDate(to.getDate() + 1);
   const ms = (t.sessions || []).reduce((s, x) => s + Math.max(0, Math.min(x.end || now, to.getTime()) - Math.max(x.start, from.getTime())), 0);
   return Math.max(0, ms + (t.date === date ? (t.adjustments || []).reduce((s, a) => s + a.ms, 0) : 0));
}

function bipmDay(state, date, bipm) {
   const now = Date.now();
   const projects = new Map(state.projects.map(p => [p.id, p]));
   const items = new Map((state.items || []).map(i => [i.id, i]));
   const notesText = n => (Array.isArray(n) ? n.map(b => b.text || '').filter(Boolean).join('\n') : String(n || '')).trim();
   return state.tasks
      .filter(t => t.date === date || msOnDay(t, date, now) > 0)
      .sort((a, b) => (a.order || 0) - (b.order || 0))
      .map(t => {
         const ms = msOnDay(t, date, now);
         const own = projects.get(t.projectId) || null;
         const root = own && own.parentId ? projects.get(own.parentId) || own : own;
         const item = items.get(t.itemId);
         const title = item ? (t.title ? `${item.title} - ${t.title}` : item.title) : t.title || 'Untitled task';
         return {
            taskId: t.id,
            title,
            description: notesText(t.notes),
            hours: quarterHours(ms),
            running: (t.sessions || []).some(x => !x.end),
            projectId: own ? own.id : null,
            projectName: own ? (root !== own ? `${root.name} › ${own.name}` : own.name) : 'No project',
            bipmProjectId: (own && (bipm.map[own.id] || (root && bipm.map[root.id]))) || null,
            sent: bipmSent(bipm, t.id, date)
         };
      })
      .filter(r => r.hours > 0 || r.sent);
}

async function handleBipm(req, res, pathname, searchParams) {
   const cors = {
      'Access-Control-Allow-Origin': BIPM_ORIGIN,
      'Access-Control-Allow-Methods': 'GET, POST',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Allow-Private-Network': 'true',
      Vary: 'Origin'
   };
   const origin = req.headers.origin;
   if (origin && origin !== BIPM_ORIGIN) return send(res, 403, { error: 'Not allowed' });
   if (req.method === 'OPTIONS') {
      res.writeHead(204, cors);
      return res.end();
   }
   const reply = (status, body) => {
      res.writeHead(status, { ...cors, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(body));
   };
   const body = async () => {
      try {
         return JSON.parse(await readBody(req));
      } catch {
         return null;
      }
   };

   if (pathname === '/api/bipm/day' && req.method === 'GET') {
      const date = searchParams.get('date') || '';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return reply(400, { error: 'Bad date' });
      return reply(200, { date, rows: bipmDay(readState(), date, readBipm()) });
   }

   // Recent days (last 3 weeks, up to today) that still have tracked tasks not entered in BIPM.
   if (pathname === '/api/bipm/pending' && req.method === 'GET') {
      const state = readState();
      const bipm = readBipm();
      const today = searchParams.get('today') || new Date().toISOString().slice(0, 10);
      const from = new Date(`${today}T12:00:00`);
      from.setDate(from.getDate() - 21);
      const dates = [];
      for (let d = new Date(`${today}T12:00:00`); d >= from; d.setDate(d.getDate() - 1)) {
         dates.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
      }
      const days = dates.map(date => {
         const open = bipmDay(state, date, bipm).filter(r => !r.sent || r.sent.stage === 'created');
         return { date, count: open.length, hours: open.reduce((s, r) => s + r.hours, 0) };
      }).filter(d => d.count);
      return reply(200, { days });
   }

   if (pathname === '/api/bipm/map' && req.method === 'POST') {
      const b = await body();
      if (!b || typeof b.projectId !== 'string') return reply(400, { error: 'Bad request' });
      const bipm = readBipm();
      if (b.bipmProjectId) bipm.map[b.projectId] = String(b.bipmProjectId);
      else delete bipm.map[b.projectId];
      writeBipm(bipm);
      return reply(200, { ok: true });
   }

   if (pathname === '/api/bipm/sent' && req.method === 'POST') {
      const b = await body();
      if (!b || typeof b.taskId !== 'string') return reply(400, { error: 'Bad request' });
      const bipm = readBipm();
      const date = String(b.date || '');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return reply(400, { error: 'Bad date' });
      if (bipm.sent[b.taskId] && bipm.sent[b.taskId].date === date) delete bipm.sent[b.taskId];
      if (b.clear) delete bipm.sent[bipmSentKey(b.taskId, date)];
      else {
         bipm.sent[bipmSentKey(b.taskId, date)] = {
            date: String(b.date || ''),
            requestId: String(b.requestId || ''),
            stage: ['created', 'saved', 'closed'].includes(b.stage) ? b.stage : 'created',
            hours: Number(b.hours) || 0,
            title: String(b.title || '').slice(0, 300),
            at: Date.now()
         };
      }
      writeBipm(bipm);
      return reply(200, { ok: true });
   }

   if (pathname === '/api/bipm/status' && req.method === 'GET') {
      return reply(200, readBipm());
   }

   return reply(404, { error: 'Not found' });
}

/* Microsoft Planner: the bookmark on planner.cloud.microsoft reads what each linked work item's card should
   look like, applies it through Planner's own screens, then reports back here. One-way: tracker → Planner. */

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

function readPlanner() {
   try {
      const p = JSON.parse(fs.readFileSync(PLANNER_FILE, 'utf8'));
      return { cards: p.cards || {} };
   } catch {
      return { cards: {} };
   }
}

function writePlanner(p) {
   fs.mkdirSync(DATA_DIR, { recursive: true });
   writeFileDurable(PLANNER_FILE, JSON.stringify(p, null, 1));
}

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
         const hash = require('crypto').createHash('sha1').update(JSON.stringify(want)).digest('hex').slice(0, 16);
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
            hash,
            want
         };
      });
}

async function handlePlanner(req, res, pathname) {
   const cors = {
      'Access-Control-Allow-Origin': PLANNER_ORIGIN,
      'Access-Control-Allow-Methods': 'GET, POST',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Allow-Private-Network': 'true',
      Vary: 'Origin'
   };
   const origin = req.headers.origin;
   if (origin && origin !== PLANNER_ORIGIN && origin !== `http://localhost:${PORT}`) return send(res, 403, { error: 'Not allowed' });
   if (req.method === 'OPTIONS') {
      res.writeHead(204, cors);
      return res.end();
   }
   const reply = (status, body) => {
      res.writeHead(status, { ...cors, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(body));
   };

   if (pathname === '/api/planner/items' && req.method === 'GET') {
      return reply(200, { items: plannerWanted(readState(), readPlanner()), statusLabels: PLANNER_STATUS_LABELS });
   }

   // Forget the card link of some items (e.g. the cards were deleted in Planner): the next run creates new cards.
   if (pathname === '/api/planner/forget' && req.method === 'POST') {
      let b;
      try {
         b = JSON.parse(await readBody(req));
      } catch {
         return reply(400, { error: 'Bad request' });
      }
      const state = readState();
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

function readBody(req) {
   return new Promise((resolve, reject) => {
      let size = 0;
      const chunks = [];
      req.on('data', c => {
         size += c.length;
         if (size > MAX_BODY) {
            reject(Object.assign(new Error('Payload too large'), { status: 413 }));
            req.destroy();
            return;
         }
         chunks.push(c);
      });
      req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
      req.on('error', reject);
   });
}

async function handleApi(req, res) {
   const { pathname, searchParams } = new URL(req.url, 'http://x');

   if (pathname === '/api/info' && req.method === 'GET') {
      return send(res, 200, { dataFile: DB_FILE, backupDir: BACKUP_DIR, lastSeen: readHeartbeat() });
   }

   if (pathname === '/api/heartbeat' && req.method === 'POST') {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      writeFileDurable(HEARTBEAT_FILE, JSON.stringify({ at: Date.now() }));
      return send(res, 200, { ok: true });
   }

   if (pathname.startsWith('/api/notion')) return handleNotion(req, res, pathname);
   if (pathname === '/api/emails' || pathname.startsWith('/api/emails/')) return handleEmails(req, res, pathname, searchParams);

   if (pathname.startsWith('/api/bipm/')) return handleBipm(req, res, pathname, searchParams);
   if (pathname.startsWith('/api/planner/')) return handlePlanner(req, res, pathname);
   if (pathname === '/api/backup' || pathname === '/api/backup/now') return handleCloud(req, res, pathname);
   if (pathname.startsWith('/api/files/')) return handleFiles(req, res, pathname, searchParams);

   if (pathname === '/api/notify/test' && req.method === 'POST') {
      const ok = await showToast('Workdesk · test', 'Reminders will notify you like this, 30, 15 and 5 minutes before.');
      return send(res, ok ? 200 : 500, ok ? { ok: true } : { error: 'Windows did not accept the notification.' });
   }

   if (pathname === '/api/state' && req.method === 'GET') {
      return send(res, 200, readState());
   }

   if (pathname === '/api/state' && req.method === 'PUT') {
      let incoming;
      try {
         incoming = JSON.parse(await readBody(req));
      } catch (err) {
         return send(res, err.status || 400, { error: err.status ? err.message : 'Invalid JSON' });
      }
      if (!isValidState(incoming)) return send(res, 400, { error: 'State must contain tabs, projects and tasks arrays' });

      const current = readState();
      const force = searchParams.has('force');
      if (!force && incoming.version !== current.version) {
         return send(res, 409, { error: 'Data was changed in another window', state: current });
      }
      incoming.version = current.version + 1;
      incoming.savedAt = new Date().toISOString();
      writeState(incoming);
      return send(res, 200, { version: incoming.version, savedAt: incoming.savedAt });
   }

   send(res, 404, { error: 'Not found' });
}

function serveStatic(req, res) {
   const urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
   const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
   const file = path.normalize(path.join(PUBLIC_DIR, rel));
   if (!file.startsWith(PUBLIC_DIR + path.sep)) return send(res, 403, 'Forbidden', 'text/plain');

   fs.readFile(file, (err, data) => {
      if (err) return send(res, 404, 'Not found', 'text/plain');
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      res.end(data);
   });
}

const server = http.createServer((req, res) => {
   if (req.url.startsWith('/api/')) {
      handleApi(req, res).catch(err => {
         console.error(err);
         send(res, 500, { error: 'Server error: ' + err.message });
      });
      return;
   }
   serveStatic(req, res);
});

try {
   readState();
} catch (err) {
   console.error(err.message);
}

/* Reminder notifications (run here so they fire even when the browser is closed) */

const reminderOffsets = r => (['urgent', 'high', 'moderate'].includes(r.priority) ? [30, 15, 5] : [15, 5]);

function reminderTarget(state, r) {
   const project = id => state.projects.find(p => p.id === id);
   const projectName = id => {
      const p = project(id);
      if (!p) return '';
      const parent = p.parentId ? project(p.parentId) : null;
      return parent ? `${parent.name} › ${p.name}` : p.name;
   };
   if (r.targetKind === 'project') return projectName(r.targetId);
   if (r.targetKind === 'item') {
      const it = (state.items || []).find(i => i.id === r.targetId);
      return it ? [projectName(it.projectId), it.title].filter(Boolean).join(' › ') : '';
   }
   if (r.targetKind === 'task') {
      const t = state.tasks.find(x => x.id === r.targetId);
      return t ? [projectName(t.projectId), t.title].filter(Boolean).join(' › ') : '';
   }
   return '';
}

let checkingReminders = false;

async function checkReminders() {
   if (checkingReminders) return;
   checkingReminders = true;
   try {
      const state = readState();
      if (state.settings?.windowsNotifications === false) return;
      let fired = {};
      try {
         fired = JSON.parse(fs.readFileSync(FIRED_FILE, 'utf8'));
      } catch {}
      const now = Date.now();
      let changed = false;
      for (const r of state.reminders || []) {
         if (r.done || !r.at) continue;
         const offsets = reminderOffsets(r);
         const due = offsets.filter(o => now >= r.at - o * 60000 && now < r.at);
         if (!due.length) continue;
         const o = Math.min(...due);
         if (fired[`${r.id}:${r.rev || 0}:${o}`]) continue;
         offsets.filter(x => x >= o).forEach(x => (fired[`${r.id}:${r.rev || 0}:${x}`] = now));
         changed = true;
         const time = new Date(r.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
         const target = reminderTarget(state, r);
         await showToast(`In ${o} min (${time}): ${r.title}`, [target, r.notes].filter(Boolean).join(' · ') || 'Reminder from Workdesk');
      }
      const cutoff = now - 3 * 86400000;
      Object.keys(fired).forEach(k => {
         if (fired[k] < cutoff) {
            delete fired[k];
            changed = true;
         }
      });
      if (changed) {
         fs.mkdirSync(DATA_DIR, { recursive: true });
         writeFileDurable(FIRED_FILE, JSON.stringify(fired));
      }
   } catch (err) {
      console.error('Reminder check failed:', err.message);
   } finally {
      checkingReminders = false;
   }
}

setInterval(checkReminders, 20000);
setTimeout(checkReminders, 3000);

// Daily cloud backup: on start, then every 15 minutes (catches midnight while the app keeps running)
setTimeout(() => cloudBackup(), 5000);
setInterval(() => cloudBackup(), 15 * 60 * 1000);

server.listen(PORT, '127.0.0.1', () => {
   console.log(`Workdesk running at http://localhost:${PORT}`);
   console.log(`Data file: ${DB_FILE}`);
});
