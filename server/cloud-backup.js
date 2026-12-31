'use strict';

// Cloud backup: once per local day, the data file as it stood at the start of the day is copied into a folder of the
// user's choice (e.g. OneDrive, which then uploads it). Only db.json: the Notion token never leaves data/.

const fs = require('fs');
const path = require('path');
const config = require('./config');
const { JsonFile, writeFileDurable } = require('./lib/json-file');
const { localDay } = require('./lib/time');

class CloudBackup {
   constructor(store, { settingsFile = config.CLOUD_FILE, keep = config.CLOUD_TO_KEEP } = {}) {
      this.store = store;
      this.settings = new JsonFile(settingsFile);
      this.keep = keep;
   }

   get config() {
      return this.settings.read({});
   }

   update(changes) {
      this.settings.write({ ...this.config, ...changes });
   }

   files(dir) {
      try {
         return fs.readdirSync(dir).filter(f => /^(workdesk|tasks-tracker)-\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().reverse();
      } catch {
         return [];
      }
   }

   // Copies today's file unless it is already there (force: copy again)
   run({ force = false } = {}) {
      const cfg = this.config;
      if (!cfg.dir) return { skipped: 'off' };
      const file = path.join(cfg.dir, `workdesk-${localDay()}.json`);
      if (!force && fs.existsSync(file)) return { skipped: 'done' };
      const state = this.store.parse(this.store.file);
      if (!state) return { skipped: 'nodata' };
      try {
         fs.mkdirSync(cfg.dir, { recursive: true });
         writeFileDurable(file, JSON.stringify(state, null, 2));
         this.files(cfg.dir).slice(this.keep).forEach(f => fs.unlinkSync(path.join(cfg.dir, f)));
         this.update({ last: Date.now(), lastFile: file, error: null });
         return { ok: true, file };
      } catch (err) {
         this.update({ error: err.message, errorAt: Date.now() });
         return { error: err.message };
      }
   }

   // Likely OneDrive folders: the work OneDrive ("OneDrive - Company") first, then the personal one
   suggestions() {
      const home = process.env.USERPROFILE || '';
      const roots = [process.env.OneDriveCommercial, process.env.OneDrive, process.env.OneDriveConsumer].filter(Boolean);
      try {
         fs.readdirSync(home).filter(n => /^OneDrive( - .+)?$/.test(n)).forEach(n => roots.push(path.join(home, n)));
      } catch {}
      return [...new Set(roots)].filter(r => fs.existsSync(r))
         .sort((a, b) => Number(/OneDrive - /.test(path.basename(b))) - Number(/OneDrive - /.test(path.basename(a))))
         .map(r => path.join(r, 'Workdesk backups'));
   }

   // Checks and sets the folder (null turns the backup off). Returns an error message, or null.
   setFolder(dir) {
      if (!dir) {
         this.update({ dir: null });
         return null;
      }
      if (!path.isAbsolute(String(dir))) return 'Use a full folder path, like C:\\Users\\you\\OneDrive\\Workdesk backups.';
      const full = path.resolve(String(dir));
      if (full.toLowerCase().startsWith(path.resolve(config.DATA_DIR).toLowerCase())) return 'Pick a folder outside the app’s data folder.';
      try {
         fs.mkdirSync(full, { recursive: true });
         fs.accessSync(full, fs.constants.W_OK);
      } catch (err) {
         return `Cannot write to that folder: ${err.message}`;
      }
      this.update({ dir: full, error: null });
      return null;
   }

   // On start, then every 15 minutes (catches midnight while the app keeps running)
   schedule() {
      setTimeout(() => this.run(), 5000);
      setInterval(() => this.run(), 15 * 60 * 1000).unref();
   }
}

module.exports = { CloudBackup };
