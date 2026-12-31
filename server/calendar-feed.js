'use strict';

// A published Outlook calendar (ICS link), shown read-only on the Calendar page.
// The link works like a password, so it stays in data/calendar.json: never sent to the page, never in backups.

const path = require('path');
const config = require('./config');
const { JsonFile } = require('./lib/json-file');
const { eventsBetween } = require('./lib/ics');

const REFRESH_MS = 15 * 60000;
const MAX_BYTES = 15 * 1024 * 1024;

class CalendarFeed {
   constructor({ file = path.join(config.DATA_DIR, 'calendar.json') } = {}) {
      this.settings = new JsonFile(file);
      this.text = null; // the last feed downloaded (kept in memory only)
      this.fetchedAt = 0;
      this.error = null;
      this.loading = null;
   }

   get url() {
      return this.settings.read({}).url || null;
   }

   // What the page may see: whether it is set up, the host, and how fresh it is (not the link itself)
   status() {
      const url = this.url;
      return { connected: !!url, host: url ? new URL(url).host : null, fetchedAt: this.fetchedAt || null, error: this.error };
   }

   static normalize(raw) {
      let v = String(raw || '').trim();
      if (/^webcals?:\/\//i.test(v)) v = v.replace(/^webcals?:/i, 'https:');
      let u;
      try {
         u = new URL(v);
      } catch {
         return null;
      }
      // Tests run a local feed over plain http (TT_TEST_ICS); real links are always https
      if (process.env.TT_TEST_ICS && u.protocol === 'http:' && u.hostname === '127.0.0.1') return u.href;
      return u.protocol === 'https:' ? u.href : null;
   }

   async download(url) {
      const res = await fetch(url, { headers: { Accept: 'text/calendar, */*' }, redirect: 'follow', signal: AbortSignal.timeout(20000) });
      if (!res.ok) throw new Error(res.status === 404 ? 'That calendar link no longer works (404). Publish the calendar again and paste the new ICS link.' : `The calendar server answered ${res.status}.`);
      const text = await res.text();
      if (text.length > MAX_BYTES) throw new Error('That calendar is too large.');
      if (!/BEGIN:VCALENDAR/i.test(text)) throw new Error('That link did not return a calendar. Use the ICS link (ending in .ics), not the HTML one.');
      return text;
   }

   // Checks the link by downloading it, then keeps it. Returns the number of events found nearby.
   async connect(raw) {
      const url = CalendarFeed.normalize(raw);
      if (!url) throw new Error('Paste the ICS link of your published calendar (it starts with https:// and ends in .ics).');
      const text = await this.download(url);
      this.settings.write({ url });
      this.text = text;
      this.fetchedAt = Date.now();
      this.error = null;
      const now = Date.now();
      return eventsBetween(text, now - 30 * 86400000, now + 60 * 86400000).length;
   }

   disconnect() {
      this.settings.remove();
      this.text = null;
      this.fetchedAt = 0;
      this.error = null;
   }

   // Downloads again when the copy is older than 15 minutes (or when forced); one download at a time
   async refresh(force = false) {
      const url = this.url;
      if (!url) return;
      if (!force && this.text && Date.now() - this.fetchedAt < REFRESH_MS) return;
      if (!this.loading) {
         this.loading = this.download(url)
            .then(text => {
               this.text = text;
               this.fetchedAt = Date.now();
               this.error = null;
            })
            .catch(err => {
               this.error = err.name === 'TimeoutError' ? 'The calendar did not answer in time.' : err.message;
            })
            .finally(() => (this.loading = null));
      }
      await this.loading;
   }

   async events(from, to, { force = false } = {}) {
      await this.refresh(force);
      return this.text ? eventsBetween(this.text, from, to) : [];
   }
}

module.exports = { CalendarFeed };
