'use strict';

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { FILES_DIR, MAX_FILE } = require('../config');
const { store } = require('../state-store');
const { send, readBody } = require('../lib/http');

/* Attached files: copied into data/files, in folders named after what they belong to, so they are easy to find by hand:
     files/<Project>/[<Subproject>/]            files of the project itself
     files/<Project>/.../Work items/<Item>/     files of a work item
     files/<Project>/.../Tasks/<date> <Task>/   files of a task
   The app keeps only the relative path of each file. "Linked" paths (a folder elsewhere on the PC) are never copied. */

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

async function handleFiles(req, res, { pathname, searchParams }) {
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
         const seg = ownerSegments(store.read(), searchParams.get('kind'), searchParams.get('id'));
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
      const seg = ownerSegments(store.read(), body.kind, body.id);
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
      const seg = ownerSegments(store.read(), body.kind, body.id);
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

module.exports = { handleFiles };
