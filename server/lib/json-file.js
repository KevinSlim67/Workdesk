'use strict';

const fs = require('fs');
const path = require('path');

// Write to a temp file, flush it to disk, then swap it in: a crash never leaves a half-written file
function writeFileDurable(file, text) {
   const tmp = `${file}.tmp`;
   const fd = fs.openSync(tmp, 'w');
   try {
      fs.writeSync(fd, text);
      fs.fsyncSync(fd);
   } finally {
      fs.closeSync(fd);
   }
   fs.renameSync(tmp, file);
}

// A small JSON file in the data folder (settings, sync bookkeeping). Reading a missing or broken file gives the fallback.
class JsonFile {
   constructor(file, { indent = 2 } = {}) {
      this.file = file;
      this.indent = indent;
   }

   read(fallback = {}) {
      try {
         return JSON.parse(fs.readFileSync(this.file, 'utf8'));
      } catch {
         return typeof fallback === 'function' ? fallback() : fallback;
      }
   }

   write(value) {
      fs.mkdirSync(path.dirname(this.file), { recursive: true });
      writeFileDurable(this.file, JSON.stringify(value, null, this.indent || undefined));
   }

   remove() {
      fs.rmSync(this.file, { force: true });
   }
}

module.exports = { JsonFile, writeFileDurable };
