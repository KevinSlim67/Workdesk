'use strict';

// Optional AI helpers for attached emails (summary, action items, reply draft), through the Claude API.
// Opt-in: nothing is sent anywhere until an API key is saved. The key stays in data/ai.json (never sent to the page,
// never in backups). Uses plain fetch on POST /v1/messages, since this app has no npm dependencies.

const path = require('path');
const config = require('./config');
const { JsonFile } = require('./lib/json-file');

const API = process.env.TT_ANTHROPIC_API || 'https://api.anthropic.com/v1'; // tests point this at a mock
const MODEL = 'claude-opus-5-5';
const MAX_CHARS = 400000; // a very long thread is cut here, and the page is told so

class AiError extends Error {
   constructor(message, status = 502) {
      super(message);
      this.status = status;
   }
}

class AiAssistant {
   constructor({ file = path.join(config.DATA_DIR, 'ai.json') } = {}) {
      this.settings = new JsonFile(file);
   }

   get apiKey() {
      return this.settings.read({}).apiKey || null;
   }

   status() {
      const key = this.apiKey;
      return { configured: !!key, model: MODEL, keyHint: key ? `…${key.slice(-4)}` : null };
   }

   headers(key = this.apiKey, extra = {}) {
      return { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json', ...extra };
   }

   // Checks the key with the (free) models list before keeping it
   async setKey(raw) {
      const key = String(raw || '').trim();
      if (!/^sk-ant-[\w-]{20,}$/.test(key)) throw new AiError('That does not look like a Claude API key (it starts with sk-ant-).', 400);
      const res = await fetch(`${API}/models?limit=1`, { headers: this.headers(key), signal: AbortSignal.timeout(15000) }).catch(() => null);
      if (!res) throw new AiError('Could not reach the Claude API. Check the internet connection.', 400);
      if (res.status === 401 || res.status === 403) throw new AiError('The Claude API did not accept that key.', 400);
      if (!res.ok) throw new AiError(`The Claude API answered ${res.status}. Try again later.`, 400);
      this.settings.write({ apiKey: key });
   }

   removeKey() {
      this.settings.remove();
   }

   // One request to the Messages API. Returns the text of the answer.
   async ask({ system, prompt, schema, maxTokens = 16000, effort = 'medium' }) {
      const key = this.apiKey;
      if (!key) throw new AiError('Turn on the AI helpers in Data & export first.', 400);
      const body = {
         model: MODEL,
         max_tokens: maxTokens,
         system,
         messages: [{ role: 'user', content: prompt }],
         output_config: { effort, ...(schema ? { format: { type: 'json_schema', schema } } : {}) },
         // A declined request is re-run on Anthropic's recommended fallback model instead of failing
         fallbacks: 'default'
      };
      let res;
      try {
         res = await fetch(`${API}/messages`, { method: 'POST', headers: this.headers(key, { 'anthropic-beta': 'server-side-fallback-2026-07-01' }), body: JSON.stringify(body), signal: AbortSignal.timeout(180000) });
      } catch (err) {
         throw new AiError(err.name === 'TimeoutError' ? 'The Claude API took too long. Try again.' : 'Could not reach the Claude API.');
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
         const msg = data?.error?.message || `error ${res.status}`;
         if (res.status === 401) throw new AiError('The Claude API key no longer works. Set it again in Data & export.', 400);
         if (res.status === 429) throw new AiError('The Claude API is busy or the usage limit was reached. Try again in a minute.', 429);
         if (res.status === 400 && /credit|billing/i.test(msg)) throw new AiError('Your Claude API account is out of credit.', 400);
         if (res.status >= 500) throw new AiError('The Claude API is having trouble right now. Try again shortly.');
         throw new AiError(`Claude API: ${msg}`);
      }
      if (data.stop_reason === 'refusal') throw new AiError('Claude declined to help with this email.', 422);
      if (data.stop_reason === 'max_tokens') throw new AiError('The answer was too long and got cut off.', 502);
      const text = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('').trim();
      if (!text) throw new AiError('Claude returned an empty answer.');
      return text;
   }
}

/* Prompts for an email (meta as stored by lib/email-store) */

const person = p => (p ? (p.name && p.email ? `${p.name} <${p.email}>` : p.name || p.email) : 'unknown');

function threadText(meta) {
   const parts = [
      `Subject: ${meta.subject}`,
      `From: ${person(meta.from)}`,
      meta.to?.length ? `To: ${meta.to.map(person).join(', ')}` : '',
      meta.cc?.length ? `Cc: ${meta.cc.map(person).join(', ')}` : '',
      meta.date ? `Date: ${meta.date}` : '',
      '',
      meta.text || ''
   ];
   (meta.earlier || []).forEach(e => {
      parts.push('', '----- Earlier message -----', `From: ${person(e.from)}`, e.sent ? `Sent: ${e.sent}` : '', e.subject ? `Subject: ${e.subject}` : '', '', e.body || '');
   });
   const text = parts.filter(l => l !== null).join('\n');
   return text.length > MAX_CHARS ? { text: text.slice(0, MAX_CHARS), cut: true } : { text, cut: false };
}

const ACTIONS_SCHEMA = {
   type: 'object',
   properties: {
      items: {
         type: 'array',
         items: {
            type: 'object',
            properties: {
               title: { type: 'string', description: 'The action, as a short task title starting with a verb' },
               owner: { type: 'string', description: 'Who is expected to do it: "me" for the user, else the person or company' },
               due: { type: 'string', description: 'Deadline as written in the email, or empty' }
            },
            required: ['title', 'owner', 'due'],
            additionalProperties: false
         }
      }
   },
   required: ['items'],
   additionalProperties: false
};

async function emailHelp(ai, meta, task, { me = 'Kevin', instructions = '' } = {}) {
   const { text, cut } = threadText(meta);
   const who = `${me}, a web developer at a digital agency (Born Interactive) who builds and maintains client websites`;
   if (task === 'summary') {
      const out = await ai.ask({
         system: `You help ${who} keep up with client email. Write plain text for a quick read in a side panel: short bullet lines starting with "• ", no headings, no preamble.`,
         prompt: `Summarize this email thread in 3 to 7 bullets: what is being asked or decided, open questions, and any deadlines or dates. Mention who said what only when it matters.\n\n<thread>\n${text}\n</thread>`,
         effort: 'low'
      });
      return { summary: out, cut };
   }
   if (task === 'actions') {
      const out = await ai.ask({
         system: `You help ${who} turn client email into tasks.`,
         prompt: `List the concrete action items in this email thread: things someone has to do. Owner is "me" when ${me} (or "you" addressed to him) is expected to do it. Leave out greetings, thanks and things already done. Return an empty list if there are none.\n\n<thread>\n${text}\n</thread>`,
         schema: ACTIONS_SCHEMA,
         effort: 'low'
      });
      let items = [];
      try {
         items = JSON.parse(out).items || [];
      } catch {
         throw new AiError('Claude returned something that was not a list.');
      }
      return { items, cut };
   }
   if (task === 'reply') {
      const out = await ai.ask({
         system: `You draft email replies for ${who}. Match the language and tone of the thread (professional, friendly, concise). Plain text only: no subject line, no markdown, no placeholders in brackets unless information is genuinely missing. Sign as ${me}.`,
         prompt: `Draft a reply to the latest message in this thread.${instructions ? `\n\nWhat the reply should say: ${instructions}` : ''}\n\n<thread>\n${text}\n</thread>`,
         effort: 'medium'
      });
      return { reply: out, cut };
   }
   throw new AiError('Unknown task', 400);
}

module.exports = { AiAssistant, AiError, emailHelp };
