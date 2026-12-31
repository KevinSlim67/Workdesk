'use strict';

// Emails attached to tasks and work items: .eml files are parsed and stored in data/emails/<id>/.

const fs = require('fs');
const config = require('../config');
const { createStore } = require('../lib/email-store');
const { send, readRaw } = require('../lib/http');

const MAX_EMAIL = config.MAX_EMAIL;
const emailStore = createStore(config.EMAIL_DIR);

async function handleEmails(req, res, { pathname, searchParams }) {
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

module.exports = { handleEmails };
