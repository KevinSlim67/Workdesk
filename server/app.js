'use strict';

// Builds the HTTP server: /api/* goes to the route for its prefix, everything else is a file from public/.

const http = require('http');
const config = require('./config');
const { store } = require('./state-store');
const { CloudBackup } = require('./cloud-backup');
const { IdleWatcher } = require('./idle-watcher');
const { ReminderNotifier } = require('./reminders');
const { CalendarFeed } = require('./calendar-feed');
const { AiAssistant } = require('./ai-assistant');
const { send, serveStatic } = require('./lib/http');
const { createCoreRoutes } = require('./routes/core');
const { handleNotion } = require('./routes/notion');
const { handleEmails } = require('./routes/emails');
const { handleFiles } = require('./routes/files');
const { handleBipm } = require('./routes/bipm');
const { handlePlanner } = require('./routes/planner');
const { createCalendarRoutes } = require('./routes/calendar');
const { createAiRoutes } = require('./routes/ai');

function createApp() {
   const cloud = new CloudBackup(store);
   const idle = new IdleWatcher();
   const reminders = new ReminderNotifier(store);
   const calendar = new CalendarFeed();
   const ai = new AiAssistant();
   // The first save of a new day copies yesterday's final state to the cloud folder before it changes
   store.beforeWrite.push(() => cloud.run());

   // First matching prefix wins
   const routes = [
      ['/api/notion', handleNotion],
      ['/api/emails', handleEmails],
      ['/api/files/', handleFiles],
      ['/api/bipm/', handleBipm],
      ['/api/planner/', handlePlanner],
      ['/api/calendar', createCalendarRoutes({ calendar })],
      ['/api/ai', createAiRoutes({ ai })],
      ['/api/', createCoreRoutes({ idle, cloud })]
   ];

   const server = http.createServer((req, res) => {
      if (!req.url.startsWith('/api/')) return serveStatic(req, res);
      const url = new URL(req.url, 'http://x');
      const handler = routes.find(([prefix]) => url.pathname.startsWith(prefix))[1];
      Promise.resolve(handler(req, res, { pathname: url.pathname, searchParams: url.searchParams })).catch(err => {
         console.error(err);
         if (!res.headersSent) send(res, 500, { error: 'Server error: ' + err.message });
      });
   });

   return {
      server,
      start() {
         try {
            store.read(); // recovers a damaged data file at start, rather than on the first request
         } catch (err) {
            console.error(err.message);
         }
         reminders.schedule();
         cloud.schedule();
         server.listen(config.PORT, '127.0.0.1', () => {
            console.log(`Workdesk running at http://localhost:${config.PORT}`);
            console.log(`Data file: ${config.DB_FILE}`);
         });
      }
   };
}

module.exports = { createApp };
