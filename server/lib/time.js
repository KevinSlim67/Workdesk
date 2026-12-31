'use strict';

const pad = n => String(n).padStart(2, '0');

// YYYY-MM-DD in local time
const localDay = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// Time tracked on one local calendar day: sessions are cut at midnight, adjustments count on the task's own date.
function msOnDay(t, date, now = Date.now()) {
   const from = new Date(`${date}T00:00:00`);
   const to = new Date(from);
   to.setDate(to.getDate() + 1);
   const ms = (t.sessions || []).reduce((s, x) => s + Math.max(0, Math.min(x.end || now, to.getTime()) - Math.max(x.start, from.getTime())), 0);
   return Math.max(0, ms + (t.date === date ? (t.adjustments || []).reduce((s, a) => s + a.ms, 0) : 0));
}

// Same rounding as the report: whole quarters, 7+ minutes past a quarter rounds up, never below 15m.
function quarterHours(ms) {
   const mins = Math.floor(ms / 60000);
   if (ms > 0 && mins < 15) return 0.25;
   const rest = mins % 15;
   return (mins - rest + (rest >= 7 ? 15 : 0)) / 60;
}

// "Parent › Child" for a project id, or '' when it is not found
function projectPath(state, id) {
   const find = pid => state.projects.find(p => p.id === pid);
   const p = find(id);
   if (!p) return '';
   const parent = p.parentId ? find(p.parentId) : null;
   return parent ? `${parent.name} › ${p.name}` : p.name;
}

module.exports = { localDay, msOnDay, quarterHours, projectPath };
