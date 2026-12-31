'use strict';

// AI helpers (optional): set up the Claude API key, and summary / action items / reply draft for an attached email.

const config = require('../config');
const { createStore } = require('../lib/email-store');
const { store } = require('../state-store');
const { send, readJson } = require('../lib/http');
const { emailHelp } = require('../ai-assistant');

const emails = createStore(config.EMAIL_DIR);

function createAiRoutes({ ai }) {
   return async function handleAi(req, res, { pathname }) {
      // Changes and API calls only from the app itself (another site cannot send this header without CORS)
      if (req.method !== 'GET' && req.headers['x-tasks-tracker'] !== '1') return send(res, 403, { error: 'Not allowed' });

      if (pathname === '/api/ai' && req.method === 'GET') return send(res, 200, ai.status());

      if (pathname === '/api/ai/key' && req.method === 'POST') {
         const { apiKey } = await readJson(req, {});
         try {
            await ai.setKey(apiKey);
            return send(res, 200, ai.status());
         } catch (err) {
            return send(res, err.status || 400, { error: err.message });
         }
      }

      if (pathname === '/api/ai/key/remove' && req.method === 'POST') {
         ai.removeKey();
         return send(res, 200, ai.status());
      }

      if (pathname === '/api/ai/email' && req.method === 'POST') {
         const { emailId, task, instructions } = await readJson(req, {});
         const meta = /^[0-9a-f-]{36}$/.test(String(emailId)) ? emails.read(emailId) : null;
         if (!meta) return send(res, 404, { error: 'That email is no longer stored.' });
         const me = store.read().settings?.signature || 'Kevin';
         try {
            return send(res, 200, await emailHelp(ai, meta, task, { me, instructions: String(instructions || '').slice(0, 1000) }));
         } catch (err) {
            return send(res, err.status || 502, { error: err.message });
         }
      }

      return send(res, 404, { error: 'Not found' });
   };
}

module.exports = { createAiRoutes };
