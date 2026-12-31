'use strict';

// The app's data file (data/db.json): read with recovery from the last good copy, written durably with a
// previous copy and one backup per day.

const fs = require('fs');
const path = require('path');
const config = require('./config');
const { writeFileDurable } = require('./lib/json-file');

const emptyState = () => ({ version: 0, tabs: [], projects: [], tasks: [], settings: {} });
const isValidState = s => !!s && typeof s === 'object' && Array.isArray(s.tabs) && Array.isArray(s.projects) && Array.isArray(s.tasks);

class StateStore {
   constructor({ file = config.DB_FILE, prevFile = config.PREV_FILE, backupDir = config.BACKUP_DIR, keep = config.BACKUPS_TO_KEEP } = {}) {
      this.file = file;
      this.prevFile = prevFile;
      this.backupDir = backupDir;
      this.keep = keep;
      this.beforeWrite = []; // callbacks run before each write (the cloud backup copies yesterday's state first)
   }

   parse(file) {
      try {
         const state = JSON.parse(fs.readFileSync(file, 'utf8'));
         return isValidState(state) ? state : null;
      } catch {
         return null;
      }
   }

   backupsNewestFirst() {
      try {
         return fs.readdirSync(this.backupDir).filter(f => /^db-\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().reverse().map(f => path.join(this.backupDir, f));
      } catch {
         return [];
      }
   }

   // The current state. A damaged file is set aside and replaced by the newest good copy.
   read() {
      const main = this.parse(this.file);
      if (main) return main;

      const mainExists = fs.existsSync(this.file);
      const best = [`${this.file}.tmp`, this.prevFile, ...this.backupsNewestFirst()]
         .map(file => ({ file, state: this.parse(file) }))
         .filter(c => c.state)
         .sort((a, b) => (b.state.version || 0) - (a.state.version || 0))[0];
      if (best) {
         if (mainExists) {
            const quarantine = path.join(path.dirname(this.file), `db.corrupt-${Date.now()}.json`);
            fs.renameSync(this.file, quarantine);
            console.warn(`Data file was damaged. Kept it as ${quarantine}.`);
         }
         writeFileDurable(this.file, JSON.stringify(best.state, null, 2));
         console.warn(`Restored data from ${best.file}.`);
         return best.state;
      }

      if (mainExists) throw new Error(`The data file ${this.file} is damaged and no good copy was found. It was left untouched.`);
      return emptyState();
   }

   write(state) {
      fs.mkdirSync(path.dirname(this.file), { recursive: true });
      this.beforeWrite.forEach(fn => fn());
      if (this.parse(this.file)) fs.copyFileSync(this.file, this.prevFile);
      writeFileDurable(this.file, JSON.stringify(state, null, 2));
      this.backupOncePerDay(state);
   }

   backupOncePerDay(state) {
      fs.mkdirSync(this.backupDir, { recursive: true });
      const day = new Date().toISOString().slice(0, 10);
      writeFileDurable(path.join(this.backupDir, `db-${day}.json`), JSON.stringify(state));
      this.backupsNewestFirst().slice(this.keep).forEach(f => fs.unlinkSync(f));
   }
}

const store = new StateStore();

module.exports = { StateStore, store, isValidState, emptyState };
