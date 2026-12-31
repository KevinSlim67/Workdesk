'use strict';

// Paths and limits used across the server. DATA_DIR can point elsewhere (tests run on a copy).

const path = require('path');

const ROOT = path.join(__dirname, '..');
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(ROOT, 'data');
const data = name => path.join(DATA_DIR, name);

module.exports = {
   PORT: Number(process.env.PORT) || 4877, // not 4321: that is the SharePoint (heft start) dev server port
   ROOT,
   PUBLIC_DIR: path.join(ROOT, 'public'),
   DATA_DIR,
   DB_FILE: data('db.json'),
   PREV_FILE: data('db.prev.json'),
   BACKUP_DIR: data('backups'),
   HEARTBEAT_FILE: data('heartbeat.json'),
   NOTION_FILE: data('notion.json'),
   EMAIL_DIR: data('emails'),
   FILES_DIR: data('files'),
   FIRED_FILE: data('reminders-fired.json'),
   BIPM_FILE: data('bipm.json'),
   PLANNER_FILE: data('planner.json'),
   CLOUD_FILE: data('cloud-backup.json'),
   BACKUPS_TO_KEEP: 30,
   CLOUD_TO_KEEP: 60,
   MAX_BODY: 20 * 1024 * 1024,
   MAX_EMAIL: 60 * 1024 * 1024,
   MAX_FILE: 500 * 1024 * 1024
};
