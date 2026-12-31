'use strict';

// BIPM timesheet: the bookmark on bipm.borninteractive.net reads the day from here and reports what it entered.

const config = require('../config');
const { store } = require('../state-store');
const { JsonFile } = require('../lib/json-file');
const { crossOrigin, readJson } = require('../lib/http');
const { msOnDay, quarterHours } = require('../lib/time');

const BIPM_ORIGIN = 'https://bipm.borninteractive.net';

const bipmFile = new JsonFile(config.BIPM_FILE, { indent: 1 });

function readBipm() {
   const b = bipmFile.read({});
   return { map: b.map || {}, sent: b.sent || {}, entered: b.entered || {}, checkedAt: b.checkedAt || null };
}

const writeBipm = b => bipmFile.write(b);

// "Entered" is recorded per task and day, since a task continued the next day is entered on both days.
// (Older records were keyed by task only and carry their date.)
const bipmSentKey = (taskId, date) => `${taskId}|${date}`;
const bipmSent = (bipm, taskId, date) => bipm.sent[bipmSentKey(taskId, date)] || (bipm.sent[taskId] && bipm.sent[taskId].date === date ? bipm.sent[taskId] : null);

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

async function handleBipm(req, res, { pathname, searchParams }) {
   const reply = crossOrigin(req, res, [BIPM_ORIGIN]);
   if (!reply) return;
   const body = () => readJson(req, null);

   if (pathname === '/api/bipm/day' && req.method === 'GET') {
      const date = searchParams.get('date') || '';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return reply(400, { error: 'Bad date' });
      return reply(200, { date, rows: bipmDay(store.read(), date, readBipm()) });
   }

   // Recent days (last 3 weeks, up to today) that still have tracked tasks not entered in BIPM.
   if (pathname === '/api/bipm/pending' && req.method === 'GET') {
      const state = store.read();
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

   // Hours already entered in BIPM per day, read by the bookmark from the timesheet's "Day totals" row
   if (pathname === '/api/bipm/entered' && req.method === 'POST') {
      const b = await body();
      if (!b || typeof b.days !== 'object') return reply(400, { error: 'Bad request' });
      const bipm = readBipm();
      const at = Date.now();
      Object.entries(b.days).forEach(([date, hours]) => {
         if (/^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Number(hours))) bipm.entered[date] = { hours: Math.round(Number(hours) * 100) / 100, at };
      });
      // Keep the last 90 days
      const cutoff = new Date(Date.now() - 90 * 86400000).toISOString().slice(0, 10);
      Object.keys(bipm.entered).forEach(d => d < cutoff && delete bipm.entered[d]);
      bipm.checkedAt = at;
      writeBipm(bipm);
      return reply(200, { ok: true });
   }

   // Tracked (rounded the way it is entered) next to entered, for the last 3 weeks of working days
   if (pathname === '/api/bipm/reconcile' && req.method === 'GET') {
      const state = store.read();
      const bipm = readBipm();
      const today = searchParams.get('today') || new Date().toISOString().slice(0, 10);
      const days = [];
      for (let d = new Date(`${today}T12:00:00`), n = 0; n < 21; n++, d.setDate(d.getDate() - 1)) {
         const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
         const tracked = bipmDay(state, date, bipm).reduce((s, r) => s + r.hours, 0);
         const entered = bipm.entered[date] ? bipm.entered[date].hours : null;
         if (!tracked && !entered) continue;
         days.push({ date, tracked, entered });
      }
      return reply(200, { checkedAt: bipm.checkedAt, days });
   }

   return reply(404, { error: 'Not found' });
}

module.exports = { handleBipm };
