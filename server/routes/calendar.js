'use strict';

// Outlook calendar (published ICS link): set up, remove, and read events for a date range.

const { send, readJson } = require('../lib/http');

const DAY = 86400000;

function createCalendarRoutes({ calendar }) {
   return async function handleCalendar(req, res, { pathname, searchParams }) {
      // Changes only from the app itself (another site cannot send this header without CORS)
      if (req.method !== 'GET' && req.headers['x-tasks-tracker'] !== '1') return send(res, 403, { error: 'Not allowed' });

      if (pathname === '/api/calendar' && req.method === 'GET') return send(res, 200, calendar.status());

      if (pathname === '/api/calendar' && req.method === 'POST') {
         const { url } = await readJson(req, {});
         try {
            const count = await calendar.connect(url);
            return send(res, 200, { ...calendar.status(), count });
         } catch (err) {
            return send(res, 400, { error: err.name === 'TimeoutError' ? 'The calendar did not answer in time. Check the link and try again.' : err.message });
         }
      }

      if (pathname === '/api/calendar/disconnect' && req.method === 'POST') {
         calendar.disconnect();
         return send(res, 200, calendar.status());
      }

      if (pathname === '/api/calendar/events' && req.method === 'GET') {
         const from = Number(searchParams.get('from'));
         const to = Number(searchParams.get('to'));
         if (!from || !to || to <= from || to - from > 400 * DAY) return send(res, 400, { error: 'Bad range' });
         if (!calendar.url) return send(res, 200, { connected: false, events: [] });
         const events = await calendar.events(from, to, { force: searchParams.has('refresh') });
         return send(res, 200, { ...calendar.status(), events });
      }

      return send(res, 404, { error: 'Not found' });
   };
}

module.exports = { createCalendarRoutes };
