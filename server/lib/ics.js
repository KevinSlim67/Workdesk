'use strict';

// A small iCalendar (.ics) reader for a published Outlook calendar: events, recurrence (RRULE with
// FREQ/INTERVAL/COUNT/UNTIL/BYDAY/BYMONTHDAY/BYMONTH), EXDATE, moved or cancelled occurrences (RECURRENCE-ID),
// all-day events, and time zones (the feed's own VTIMEZONE blocks, or IANA names through Intl).

const DAY = 86400000;
const WEEKDAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

// Lines folded with a leading space or tab belong to the line before
function unfold(text) {
   return String(text).replace(/\r\n/g, '\n').replace(/\n[ \t]/g, '').split('\n').filter(Boolean);
}

// "DTSTART;TZID=Romance Standard Time:20261231T090000" -> { name, params, value }
function parseLine(line) {
   let i = 0;
   let inQuote = false;
   for (; i < line.length; i++) {
      if (line[i] === '"') inQuote = !inQuote;
      if (line[i] === ':' && !inQuote) break;
   }
   const head = line.slice(0, i);
   const value = line.slice(i + 1);
   const [name, ...rest] = head.split(';');
   const params = {};
   rest.forEach(p => {
      const eq = p.indexOf('=');
      if (eq > 0) params[p.slice(0, eq).toUpperCase()] = p.slice(eq + 1).replace(/^"|"$/g, '');
   });
   return { name: name.toUpperCase(), params, value };
}

const unescapeText = v => v.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1').trim();

// Nested BEGIN/END blocks as { type, props: [{name, params, value}], children: [] }
function parseBlocks(text) {
   const root = { type: 'ROOT', props: [], children: [] };
   const stack = [root];
   unfold(text).forEach(raw => {
      const line = parseLine(raw);
      const top = stack[stack.length - 1];
      if (line.name === 'BEGIN') {
         const block = { type: line.value.toUpperCase(), props: [], children: [] };
         top.children.push(block);
         stack.push(block);
      } else if (line.name === 'END') {
         if (stack.length > 1) stack.pop();
      } else top.props.push(line);
   });
   return root;
}

const prop = (block, name) => block.props.find(p => p.name === name);
const props = (block, name) => block.props.filter(p => p.name === name);

// "20261231T090000" -> local wall-clock parts
function parseStamp(value) {
   const m = String(value).match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/);
   if (!m) return null;
   return { y: +m[1], mo: +m[2], d: +m[3], h: +(m[4] || 0), mi: +(m[5] || 0), s: +(m[6] || 0), utc: !!m[7], dateOnly: !m[4] };
}

const wallMs = p => Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi, p.s); // wall time read as if it were UTC
const offsetMin = v => {
   const m = String(v).match(/^([+-])(\d{2})(\d{2})/);
   return m ? (m[1] === '-' ? -1 : 1) * (+m[2] * 60 + +m[3]) : 0;
};

// The n-th weekday of a month (n < 0 counts from the end), as a day of the month
function nthWeekday(y, mo, weekday, n) {
   if (n > 0) {
      const first = new Date(Date.UTC(y, mo - 1, 1)).getUTCDay();
      return 1 + ((weekday - first + 7) % 7) + (n - 1) * 7;
   }
   const lastDay = new Date(Date.UTC(y, mo, 0)).getUTCDate();
   const last = new Date(Date.UTC(y, mo - 1, lastDay)).getUTCDay();
   return lastDay - ((last - weekday + 7) % 7) + (n + 1) * 7;
}

// A VTIMEZONE: offset (minutes east of UTC) in effect at a wall-clock moment
function makeZone(block) {
   const rules = block.children.filter(c => c.type === 'STANDARD' || c.type === 'DAYLIGHT').map(c => {
      const start = parseStamp(prop(c, 'DTSTART')?.value);
      const rrule = parseRule(prop(c, 'RRULE')?.value);
      return { start, to: offsetMin(prop(c, 'TZOFFSETTO')?.value), from: offsetMin(prop(c, 'TZOFFSETFROM')?.value), rrule };
   }).filter(r => r.start);
   if (!rules.length) return null;
   // When each rule starts in a given year (wall time)
   const onsetIn = (r, y) => {
      if (!r.rrule) return r.start.y <= y ? wallMs({ ...r.start, y: r.start.y }) : null;
      const mo = r.rrule.bymonth?.[0] || r.start.mo;
      let d = r.start.d;
      const byday = r.rrule.byday?.[0];
      if (byday) d = nthWeekday(y, mo, byday.day, byday.n || 1);
      return y >= r.start.y ? wallMs({ y, mo, d, h: r.start.h, mi: r.start.mi, s: r.start.s }) : null;
   };
   return wall => {
      const y = new Date(wall).getUTCFullYear();
      let best = null;
      for (const yy of [y - 1, y]) {
         rules.forEach(r => {
            const at = onsetIn(r, yy);
            if (at !== null && at <= wall && (!best || at > best.at)) best = { at, r };
         });
      }
      return (best ? best.r : rules[0]).to;
   };
}

// An IANA zone ("Europe/Paris"): offset through Intl
function ianaZone(name) {
   try {
      const fmt = new Intl.DateTimeFormat('en-US', { timeZone: name, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
      return moment => {
         const parts = Object.fromEntries(fmt.formatToParts(new Date(moment)).map(p => [p.type, p.value]));
         const asWall = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour % 24, +parts.minute, +parts.second);
         return Math.round((asWall - moment) / 60000);
      };
   } catch {
      return null;
   }
}

// A stamp to a real moment (ms), given the zones of the feed
function toMoment(p, tzid, zones) {
   if (!p) return null;
   if (p.utc) return wallMs(p);
   if (p.dateOnly) return wallMs(p); // all-day: kept as a date, read as UTC midnight
   const wall = wallMs(p);
   if (tzid && zones[tzid]) return wall - zones[tzid](wall) * 60000; // the feed's own zone rules work on wall time
   const iana = tzid && ianaZone(tzid);
   if (iana) {
      // Intl gives the offset at a moment: guess, then re-check at the guessed moment (right across change-overs)
      const guess = wall - iana(wall) * 60000;
      return wall - iana(guess) * 60000;
   }
   return wall + new Date(wall).getTimezoneOffset() * 60000; // no zone: this computer's local time
}

function parseRule(value) {
   if (!value) return null;
   const r = {};
   value.split(';').forEach(part => {
      const [k, v] = part.split('=');
      if (!k || v === undefined) return;
      const key = k.toUpperCase();
      if (key === 'FREQ') r.freq = v.toUpperCase();
      if (key === 'INTERVAL') r.interval = Math.max(1, parseInt(v, 10) || 1);
      if (key === 'COUNT') r.count = parseInt(v, 10);
      if (key === 'UNTIL') r.until = parseStamp(v);
      if (key === 'BYMONTH') r.bymonth = v.split(',').map(Number);
      if (key === 'BYMONTHDAY') r.bymonthday = v.split(',').map(Number);
      if (key === 'BYSETPOS') r.bysetpos = v.split(',').map(Number);
      if (key === 'BYDAY') {
         r.byday = v.split(',').map(x => {
            const m = x.match(/^([+-]?\d+)?(SU|MO|TU|WE|TH|FR|SA)$/i);
            return m ? { n: m[1] ? parseInt(m[1], 10) : 0, day: WEEKDAYS.indexOf(m[2].toUpperCase()) } : null;
         }).filter(Boolean);
      }
   });
   r.interval = r.interval || 1;
   return r.freq ? r : null;
}

// Wall-clock start stamps of a recurring event, up to `untilWall` (and at most `limit` of them)
function expand(start, rule, untilWall, limit = 2000) {
   const out = [];
   const base = wallMs(start);
   const timeOfDay = base - Date.UTC(start.y, start.mo - 1, start.d);
   // UNTIL is often in UTC while occurrences are wall times: allow a day here, the caller checks the real moment
   const ruleUntil = rule.until ? wallMs(rule.until) + DAY : Infinity;
   const stop = Math.min(untilWall, ruleUntil);
   let count = 0;
   const push = dayMs => {
      const at = dayMs + timeOfDay;
      if (at < base) return true;
      if (at > stop || (rule.count && count >= rule.count) || out.length >= limit) return false;
      out.push(at);
      count++;
      return true;
   };
   const startDay = Date.UTC(start.y, start.mo - 1, start.d);
   if (rule.freq === 'DAILY') {
      for (let d = startDay; ; d += rule.interval * DAY) if (!push(d)) break;
   } else if (rule.freq === 'WEEKLY') {
      const days = (rule.byday?.length ? rule.byday.map(b => b.day) : [new Date(startDay).getUTCDay()]).sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
      // Weeks start on Monday (Outlook's default WKST)
      const weekStart = startDay - (((new Date(startDay).getUTCDay() + 6) % 7) * DAY);
      outer: for (let w = weekStart; ; w += rule.interval * 7 * DAY) {
         for (const wd of days) {
            const d = w + (((wd + 6) % 7) * DAY);
            if (d < startDay) continue;
            if (!push(d)) break outer;
         }
         if (w > stop) break;
      }
   } else if (rule.freq === 'MONTHLY' || rule.freq === 'YEARLY') {
      const step = rule.freq === 'MONTHLY' ? rule.interval : rule.interval * 12;
      outer: for (let i = 0; i < 1200; i += step) {
         const y = start.y + Math.floor((start.mo - 1 + i) / 12);
         const months = rule.freq === 'YEARLY' && rule.bymonth ? rule.bymonth : [((start.mo - 1 + i) % 12) + 1];
         for (const mo of months) {
            let days = [];
            if (rule.byday?.length) {
               rule.byday.forEach(b => {
                  if (b.n) days.push(nthWeekday(y, mo, b.day, b.n));
                  else for (let n = 1; n <= 5; n++) {
                     const d = nthWeekday(y, mo, b.day, n);
                     if (d <= new Date(Date.UTC(y, mo, 0)).getUTCDate()) days.push(d);
                  }
               });
               if (rule.bysetpos) {
                  days.sort((a, b) => a - b);
                  days = rule.bysetpos.map(pos => (pos > 0 ? days[pos - 1] : days[days.length + pos])).filter(Boolean);
               }
            } else if (rule.bymonthday?.length) {
               const last = new Date(Date.UTC(y, mo, 0)).getUTCDate();
               days = rule.bymonthday.map(d => (d < 0 ? last + d + 1 : d)).filter(d => d >= 1 && d <= last);
            } else {
               const last = new Date(Date.UTC(y, mo, 0)).getUTCDate();
               if (start.d <= last) days = [start.d];
            }
            for (const d of days.sort((a, b) => a - b)) if (!push(Date.UTC(y, mo - 1, d))) break outer;
         }
         if (Date.UTC(y, 0, 1) > stop) break;
      }
   }
   return out;
}

// Events (and occurrences of recurring ones) overlapping [from, to): { id, title, start, end, allDay, location, busy }
function eventsBetween(text, from, to) {
   const root = parseBlocks(text);
   const cal = root.children.find(c => c.type === 'VCALENDAR') || root;
   const zones = {};
   cal.children.filter(c => c.type === 'VTIMEZONE').forEach(z => {
      const id = prop(z, 'TZID')?.value;
      const zone = id && makeZone(z);
      if (zone) zones[id] = zone;
   });
   const events = cal.children.filter(c => c.type === 'VEVENT');
   // Moved or cancelled single occurrences, by series UID and original start
   const overrides = new Map();
   events.filter(e => prop(e, 'RECURRENCE-ID')).forEach(e => {
      const rid = prop(e, 'RECURRENCE-ID');
      const at = toMoment(parseStamp(rid.value), rid.params.TZID, zones);
      overrides.set(`${prop(e, 'UID')?.value}|${at}`, e);
   });

   const out = [];
   const add = (e, start, end, allDay, key) => {
      if (start >= to || end <= from) return;
      if ((prop(e, 'STATUS')?.value || '').toUpperCase() === 'CANCELLED') return;
      const title = unescapeText(prop(e, 'SUMMARY')?.value || '(no title)');
      if (/^canceled:|^cancelled:/i.test(title)) return;
      const day = ms => new Date(ms).toISOString().slice(0, 10);
      out.push({
         id: key,
         title,
         start,
         end,
         allDay,
         // All-day events are dates, not moments: first day and the day after the last (as in the feed)
         ...(allDay ? { startDay: day(start), endDay: day(end) } : {}),
         location: unescapeText(prop(e, 'LOCATION')?.value || ''),
         busy: !['TRANSPARENT'].includes((prop(e, 'TRANSP')?.value || '').toUpperCase()) && !/^FREE$/i.test(prop(e, 'X-MICROSOFT-CDO-BUSYSTATUS')?.value || '')
      });
   };
   const times = e => {
      const ds = prop(e, 'DTSTART');
      const p = parseStamp(ds?.value);
      if (!p) return null;
      const allDay = p.dateOnly || ds.params.VALUE === 'DATE';
      const start = toMoment(p, ds.params.TZID, zones);
      const de = prop(e, 'DTEND');
      let end;
      if (de) end = toMoment(parseStamp(de.value), de.params.TZID, zones);
      else {
         const dur = String(prop(e, 'DURATION')?.value || '').match(/P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?/);
         const ms = dur ? ((+dur[1] || 0) * 7 * DAY + (+dur[2] || 0) * DAY + (+dur[3] || 0) * 3600000 + (+dur[4] || 0) * 60000 + (+dur[5] || 0) * 1000) : 0;
         end = start + (ms || (allDay ? DAY : 0));
      }
      return { p, ds, start, end: Math.max(end, start), allDay };
   };

   events.forEach(e => {
      if (prop(e, 'RECURRENCE-ID')) return; // handled through its series
      const t = times(e);
      if (!t) return;
      const uid = prop(e, 'UID')?.value || `${t.start}`;
      const rule = parseRule(prop(e, 'RRULE')?.value);
      if (!rule) return add(e, t.start, t.end, t.allDay, `${uid}|${t.start}`);
      const length = t.end - t.start;
      const excluded = new Set();
      props(e, 'EXDATE').forEach(x => x.value.split(',').forEach(v => excluded.add(toMoment(parseStamp(v), x.params.TZID || t.ds.params.TZID, zones))));
      // Expand in wall time (so a 9:00 meeting stays at 9:00 across daylight saving), then convert each
      const untilWall = to + 2 * DAY;
      const untilMoment = rule.until ? toMoment(rule.until, rule.until.utc ? null : t.ds.params.TZID, zones) : Infinity;
      expand(t.p, rule, untilWall + 14 * 3600000).forEach(wall => {
         const d = new Date(wall);
         const stamp = { y: d.getUTCFullYear(), mo: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours(), mi: d.getUTCMinutes(), s: d.getUTCSeconds(), utc: t.p.utc, dateOnly: t.allDay };
         const start = toMoment(stamp, t.ds.params.TZID, zones);
         if (start > untilMoment || excluded.has(start)) return;
         const moved = overrides.get(`${uid}|${start}`);
         if (moved) {
            const mt = times(moved);
            if (mt) add(moved, mt.start, mt.end, mt.allDay, `${uid}|${start}`);
            return;
         }
         add(e, start, start + length, t.allDay, `${uid}|${start}`);
      });
   });
   return out.sort((a, b) => a.start - b.start);
}

module.exports = { eventsBetween, parseRule, parseBlocks };
