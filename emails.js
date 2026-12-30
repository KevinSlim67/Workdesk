'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const MAX_EARLIER_BODY = 6000;

function decodeCharset(buf, charset) {
   const cs = String(charset || 'utf-8').toLowerCase().replace(/^"|"$/g, '').trim();
   try {
      return new TextDecoder(cs === 'utf8' ? 'utf-8' : cs).decode(buf);
   } catch {
      return buf.toString('latin1');
   }
}

function decodeQP(str) {
   const s = str.replace(/=\r?\n/g, '');
   const bytes = [];
   for (let i = 0; i < s.length; i++) {
      if (s[i] === '=' && /^[0-9A-Fa-f]{2}$/.test(s.slice(i + 1, i + 3))) {
         bytes.push(parseInt(s.slice(i + 1, i + 3), 16));
         i += 2;
      } else {
         bytes.push(s.charCodeAt(i) & 0xff);
      }
   }
   return Buffer.from(bytes);
}

function decodeWords(s) {
   return s
      .replace(/(=\?[^?]+\?[bBqQ]\?[^?]*\?=)\s+(?==\?)/g, '$1')
      .replace(/=\?([^?]+)\?([bBqQ])\?([^?]*)\?=/g, (_, cs, enc, txt) => {
         const buf = enc.toUpperCase() === 'B' ? Buffer.from(txt, 'base64') : decodeQP(txt.replace(/_/g, ' '));
         return decodeCharset(buf, cs.split('*')[0]);
      });
}

function headerText(v) {
   let out = v || '';
   try {
      out = new TextDecoder('utf-8', { fatal: true }).decode(Buffer.from(out, 'latin1'));
   } catch {}
   return decodeWords(out).trim();
}

function splitHead(str) {
   const m = /\r?\n\r?\n/.exec(str);
   if (!m) return [str, ''];
   return [str.slice(0, m.index), str.slice(m.index + m[0].length)];
}

function parseHeaders(head) {
   const h = {};
   head.replace(/\r\n/g, '\n').replace(/\n[ \t]+/g, ' ').split('\n').forEach(line => {
      const i = line.indexOf(':');
      if (i < 1) return;
      const k = line.slice(0, i).trim().toLowerCase();
      (h[k] = h[k] || []).push(line.slice(i + 1).trim());
   });
   return h;
}

const hget = (h, k) => (h[k] || [])[0] || '';

function parseParams(str) {
   const parts = [];
   let cur = '';
   let quoted = false;
   for (const ch of str || '') {
      if (ch === '"') quoted = !quoted;
      if (ch === ';' && !quoted) {
         parts.push(cur);
         cur = '';
      } else cur += ch;
   }
   parts.push(cur);
   const value = (parts.shift() || '').trim().toLowerCase();
   const groups = {};
   parts.forEach(p => {
      const i = p.indexOf('=');
      if (i < 0) return;
      const key = p.slice(0, i).trim().toLowerCase();
      let v = p.slice(i + 1).trim();
      if (v.startsWith('"') && v.endsWith('"')) v = v.slice(1, -1).replace(/\\(.)/g, '$1');
      const m = key.match(/^([^*]+)(?:\*(\d+))?(\*)?$/);
      if (!m) return;
      (groups[m[1]] = groups[m[1]] || []).push({ n: m[2] ? Number(m[2]) : 0, enc: !!m[3], v });
   });
   const params = {};
   Object.entries(groups).forEach(([name, list]) => {
      list.sort((a, b) => a.n - b.n);
      let charset = null;
      let text = '';
      list.forEach(p => {
         let v = p.v;
         if (p.enc) {
            if (p.n === 0) {
               const m = v.match(/^([^']*)'[^']*'(.*)$/);
               if (m) {
                  charset = m[1] || 'utf-8';
                  v = m[2];
               }
            }
            text += v.replace(/%([0-9a-f]{2})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
         } else text += v;
      });
      params[name] = charset ? decodeCharset(Buffer.from(text, 'latin1'), charset) : headerText(text);
   });
   return { value, params };
}

function decodeBody(body, enc) {
   if (enc === 'base64') return Buffer.from(body.replace(/[^A-Za-z0-9+/=]/g, ''), 'base64');
   if (enc === 'quoted-printable') return decodeQP(body);
   return Buffer.from(body, 'latin1');
}

function splitMultipart(body, boundary) {
   const segs = body.split(`--${boundary}`);
   segs.shift();
   const out = [];
   for (const s of segs) {
      if (s.startsWith('--')) break;
      out.push(s.replace(/^\r?\n/, '').replace(/\r?\n$/, ''));
   }
   return out;
}

function parsePart(str, out, depth = 0) {
   if (depth > 12) return;
   const [head, body] = splitHead(str);
   const h = parseHeaders(head);
   const ct = parseParams(hget(h, 'content-type') || 'text/plain; charset=us-ascii');
   const cd = parseParams(hget(h, 'content-disposition'));
   const enc = hget(h, 'content-transfer-encoding').toLowerCase();
   if (ct.value.startsWith('multipart/')) {
      if (!ct.params.boundary) return;
      splitMultipart(body, ct.params.boundary).forEach(p => parsePart(p, out, depth + 1));
      return;
   }
   const buf = decodeBody(body, enc);
   const cid = hget(h, 'content-id').replace(/^<|>$/g, '');
   let filename = cd.params.filename || ct.params.name;
   if (ct.value === 'message/rfc822' && !filename) {
      const inner = parseHeaders(splitHead(buf.toString('latin1'))[0]);
      filename = `${headerText(hget(inner, 'subject')) || 'Attached email'}.eml`;
   }
   const isText = ct.value === 'text/plain' || ct.value === 'text/html';
   const isAttachment = cd.value === 'attachment' || (!isText && (filename || cid || ct.value === 'message/rfc822')) || (isText && cd.value === 'attachment');
   if (!isAttachment && ct.value === 'text/plain' && out.text == null) out.text = decodeCharset(buf, ct.params.charset);
   else if (!isAttachment && ct.value === 'text/html' && out.html == null) out.html = decodeCharset(buf, ct.params.charset);
   else if (isAttachment || filename) {
      out.attachments.push({
         name: filename || (cid ? `inline-image-${out.attachments.length + 1}` : `attachment-${out.attachments.length + 1}`),
         type: ct.value,
         size: buf.length,
         cid: cid || null,
         inline: !!cid && cd.value !== 'attachment',
         data: buf
      });
   }
}

function splitAddressList(v) {
   const out = [];
   let cur = '';
   let quoted = false;
   let angle = 0;
   for (const ch of v || '') {
      if (ch === '"') quoted = !quoted;
      if (!quoted && ch === '<') angle++;
      if (!quoted && ch === '>') angle = Math.max(0, angle - 1);
      if ((ch === ',' || ch === ';') && !quoted && !angle) {
         out.push(cur);
         cur = '';
      } else cur += ch;
   }
   out.push(cur);
   return out.map(s => s.trim()).filter(Boolean);
}

function parseAddresses(v) {
   return splitAddressList(headerText(v)).map(s => {
      const m = s.match(/^(.*?)<([^>]*)>\s*$/);
      if (m) return { name: m[1].trim().replace(/^"|"$/g, '').trim(), email: m[2].trim() };
      const bracket = s.match(/^(.*?)\[(?:mailto:)?([^\]]+@[^\]]+)\]\s*$/i);
      if (bracket) return { name: bracket[1].trim(), email: bracket[2].trim() };
      return s.includes('@') && !/\s/.test(s) ? { name: '', email: s } : { name: s.replace(/^"|"$/g, ''), email: '' };
   }).filter(a => a.name || a.email);
}

function htmlToText(html) {
   return html
      .replace(/<(style|script|head)[\s\S]*?<\/\1>/gi, '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|tr|li|h[1-6]|table|blockquote)>/gi, '\n')
      .replace(/<hr[^>]*>/gi, '\n________________________________\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
      .replace(/\r/g, '')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
}

const FROM_RE = /^\s*\*?(From|De|Von|Da|Van|Från|Fra|Od|Från)\s*:\*?\s*(.+)$/i;
const SENT_RE = /^\s*\*?(Sent|Date|Envoyé|Gesendet|Inviato|Verzonden|Skickat|Sendt|Enviado|Wysłano)\s*:\*?\s*(.+)$/i;
const WROTE_RE = /^\s*On (.+?),? (.+?) wrote:\s*$/i;

function splitThread(text) {
   const lines = text.replace(/\r/g, '').split('\n');
   const starts = [];
   for (let i = 0; i < lines.length; i++) {
      if (FROM_RE.test(lines[i]) && lines.slice(i + 1, i + 6).some(l => SENT_RE.test(l))) starts.push({ i, kind: 'outlook' });
      else if (WROTE_RE.test(lines[i])) starts.push({ i, kind: 'wrote' });
   }
   if (!starts.length) return { main: text.trim(), earlier: [] };
   const cut = idx => {
      let j = idx;
      while (j > 0 && /^\s*(_{5,}|-{5,}.*|-+\s*Original Message\s*-+)?\s*$/i.test(lines[j - 1])) j--;
      return j;
   };
   const main = lines.slice(0, cut(starts[0].i)).join('\n').trim();
   const earlier = starts.map((s, k) => {
      const end = k + 1 < starts.length ? cut(starts[k + 1].i) : lines.length;
      const block = lines.slice(s.i, end);
      const msg = { from: null, sent: '', to: [], cc: [], subject: '', body: '' };
      if (s.kind === 'wrote') {
         const m = block[0].match(WROTE_RE);
         msg.sent = m[1];
         msg.from = parseAddresses(m[2])[0] || { name: m[2], email: '' };
         msg.body = block.slice(1).map(l => l.replace(/^>\s?/, '')).join('\n').trim();
      } else {
         let j = 0;
         let lastKey = null;
         for (; j < block.length; j++) {
            const line = block[j];
            if (!line.trim()) break;
            const m = line.match(/^\s*\*?([A-Za-zÀ-ÿ ]+?)\s*:\*?\s*(.*)$/);
            if (m) {
               const key = m[1].toLowerCase();
               lastKey = key;
               if (FROM_RE.test(line)) msg.from = parseAddresses(m[2])[0] || { name: m[2], email: '' };
               else if (SENT_RE.test(line)) msg.sent = m[2];
               else if (/^(to|à|an|a|aan|till|til|do)$/.test(key)) msg.to = parseAddresses(m[2]);
               else if (/^(cc|kopie|copie)$/.test(key)) msg.cc = parseAddresses(m[2]);
               else if (/^(subject|objet|betreff|oggetto|onderwerp|ämne|emne|asunto|temat)$/.test(key)) msg.subject = m[2];
            } else if (lastKey === 'to' || lastKey === 'cc') {
               msg[lastKey] = msg[lastKey].concat(parseAddresses(line));
            }
         }
         msg.body = block.slice(j).join('\n').trim();
      }
      if (msg.body.length > MAX_EARLIER_BODY) msg.body = `${msg.body.slice(0, MAX_EARLIER_BODY)}\n…`;
      return msg;
   });
   return { main, earlier };
}

function people(meta) {
   const seen = new Map();
   const add = (p, role) => {
      if (!p) return;
      const key = (p.email || p.name).toLowerCase();
      if (!key) return;
      const cur = seen.get(key);
      if (cur) {
         if (!cur.name && p.name) cur.name = p.name;
         if (!cur.roles.includes(role)) cur.roles.push(role);
         cur.count++;
      } else seen.set(key, { name: p.name, email: p.email, roles: [role], count: 1 });
   };
   add(meta.from, 'from');
   meta.to.forEach(p => add(p, 'to'));
   meta.cc.forEach(p => add(p, 'cc'));
   meta.earlier.forEach(e => {
      add(e.from, 'from');
      e.to.forEach(p => add(p, 'to'));
      e.cc.forEach(p => add(p, 'cc'));
   });
   return [...seen.values()].sort((a, b) => b.count - a.count);
}

function parseEml(buffer) {
   const str = buffer.toString('latin1');
   const [head] = splitHead(str);
   const h = parseHeaders(head);
   const out = { text: null, html: null, attachments: [] };
   parsePart(str, out);
   const text = out.text != null ? out.text : out.html ? htmlToText(out.html) : '';
   const { main, earlier } = splitThread(text);
   const dateRaw = hget(h, 'date');
   const date = dateRaw && !Number.isNaN(Date.parse(dateRaw)) ? new Date(dateRaw).toISOString() : null;
   const meta = {
      subject: headerText(hget(h, 'subject')) || '(no subject)',
      from: parseAddresses(hget(h, 'from'))[0] || null,
      to: parseAddresses((h.to || []).join(', ')),
      cc: parseAddresses((h.cc || []).join(', ')),
      replyTo: parseAddresses(hget(h, 'reply-to')),
      date,
      messageId: hget(h, 'message-id').replace(/[<>]/g, '') || null,
      conversation: headerText(hget(h, 'thread-topic')) || null,
      html: out.html,
      text: main,
      earlier
   };
   meta.people = people(meta);
   return { meta, attachments: out.attachments };
}

/* Storage */

function createStore(dir) {
   const metaPath = id => path.join(dir, id, 'meta.json');
   const valid = id => /^[0-9a-f-]{36}$/.test(id);

   function findByMessageId(messageId) {
      if (!messageId || !fs.existsSync(dir)) return null;
      for (const id of fs.readdirSync(dir)) {
         if (!valid(id)) continue;
         try {
            const m = JSON.parse(fs.readFileSync(metaPath(id), 'utf8'));
            if (m.messageId === messageId) return m;
         } catch {}
      }
      return null;
   }

   function summary(m) {
      return {
         id: m.id,
         subject: m.subject,
         from: m.from,
         date: m.date,
         attachments: m.attachments.filter(a => !a.inline).length,
         people: m.people.length,
         earlier: m.earlier.length
      };
   }

   function store(buffer, filename) {
      const { meta, attachments } = parseEml(buffer);
      const existing = findByMessageId(meta.messageId);
      if (existing) return summary(existing);
      const id = crypto.randomUUID();
      const folder = path.join(dir, id);
      fs.mkdirSync(folder, { recursive: true });
      fs.writeFileSync(path.join(folder, 'email.eml'), buffer);
      meta.attachments = attachments.map((a, n) => {
         fs.writeFileSync(path.join(folder, `att-${n}`), a.data);
         return { n, name: a.name, type: a.type, size: a.size, cid: a.cid, inline: a.inline };
      });
      if (meta.html) {
         meta.html = meta.html.replace(/cid:([^"'\s)>]+)/gi, (match, cid) => {
            const att = meta.attachments.find(a => a.cid && a.cid.toLowerCase() === cid.toLowerCase());
            return att ? `/api/emails/${id}/att/${att.n}` : match;
         });
      }
      Object.assign(meta, { id, filename: filename || 'email.eml', importedAt: new Date().toISOString() });
      fs.writeFileSync(metaPath(id), JSON.stringify(meta));
      return summary(meta);
   }

   function read(id) {
      if (!valid(id)) return null;
      try {
         return JSON.parse(fs.readFileSync(metaPath(id), 'utf8'));
      } catch {
         return null;
      }
   }

   function filePath(id, name) {
      return valid(id) ? path.join(dir, id, name) : null;
   }

   function remove(id) {
      if (valid(id)) fs.rmSync(path.join(dir, id), { recursive: true, force: true });
   }

   return { store, read, filePath, remove };
}

module.exports = { parseEml, createStore };
