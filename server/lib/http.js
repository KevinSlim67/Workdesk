'use strict';

const fs = require('fs');
const path = require('path');
const { MAX_BODY, PUBLIC_DIR } = require('../config');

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

// Old bookmark addresses, from before the bookmark scripts moved to /bookmarklets/
const ALIASES = { 'bipm.js': 'bookmarklets/bipm.js', 'planner.js': 'bookmarklets/planner.js' };

function send(res, status, body, type = 'application/json; charset=utf-8') {
   res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
   res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

// The request body as a Buffer, refusing anything over `limit` bytes
function readRaw(req, limit, tooLarge = 'That file is too large (over 60 MB).') {
   return new Promise((resolve, reject) => {
      let size = 0;
      const chunks = [];
      req.on('data', c => {
         size += c.length;
         if (size > limit) {
            reject(Object.assign(new Error(tooLarge), { status: 413 }));
            req.destroy();
            return;
         }
         chunks.push(c);
      });
      req.on('end', () => resolve(Buffer.concat(chunks)));
      req.on('error', reject);
   });
}

const readBody = req => readRaw(req, MAX_BODY, 'Payload too large').then(buf => buf.toString('utf8'));

// The JSON body, or `fallback` when it is empty or not JSON
async function readJson(req, fallback = {}) {
   try {
      return JSON.parse((await readBody(req)) || 'null') ?? fallback;
   } catch {
      return fallback;
   }
}

// For the bookmarks that run on another site (BIPM, Planner): CORS for that one origin only
function crossOrigin(req, res, allowed) {
   const headers = {
      'Access-Control-Allow-Origin': allowed[0],
      'Access-Control-Allow-Methods': 'GET, POST',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Allow-Private-Network': 'true',
      Vary: 'Origin'
   };
   const origin = req.headers.origin;
   const reply = (status, body) => {
      res.writeHead(status, { ...headers, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(body));
   };
   if (origin && !allowed.includes(origin)) {
      send(res, 403, { error: 'Not allowed' });
      return null;
   }
   if (req.method === 'OPTIONS') {
      res.writeHead(204, headers);
      res.end();
      return null;
   }
   return reply;
}

function serveStatic(req, res) {
   const urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
   let rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
   rel = ALIASES[rel] || rel;
   const file = path.normalize(path.join(PUBLIC_DIR, rel));
   if (!file.startsWith(PUBLIC_DIR + path.sep)) return send(res, 403, 'Forbidden', 'text/plain');

   fs.readFile(file, (err, data) => {
      if (err) return send(res, 404, 'Not found', 'text/plain');
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      res.end(data);
   });
}

module.exports = { send, readRaw, readBody, readJson, crossOrigin, serveStatic };
