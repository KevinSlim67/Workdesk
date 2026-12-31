import { esc } from '../core/dom.js';
import { addDays, toISO } from '../core/format.js';
import { icons } from '../core/icons.js';
import { state, ui } from '../store.js';
import { modal } from '../ui/modal.js';
import { render } from '../ui/render.js';
import { toast } from '../ui/toast.js';

/* Outlook meetings from a published calendar (ICS link), read-only. The server keeps the link and downloads the
   feed; the page asks for the events of the range it shows and keeps them here. */

const HEADERS = { 'Content-Type': 'application/json', 'X-Tasks-Tracker': '1' };
const STALE_MS = 5 * 60000;

let feed = { connected: null, events: [], from: 0, to: 0, at: 0, error: null, host: null, fetchedAt: null };
let loading = null;

const dayStart = iso => new Date(`${iso}T00:00`).getTime();
const hm = ms => new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

export const calendarConnected = () => !!feed.connected;

// Starts loading meetings for [fromIso, toIso] when what is kept does not cover it (or is old); re-renders after
export function ensureMeetings(fromIso, toIso, { force = false } = {}) {
   const from = dayStart(fromIso);
   const to = dayStart(addDays(toIso, 1));
   const covered = feed.connected !== null && feed.from <= from && feed.to >= to && Date.now() - feed.at < STALE_MS;
   if ((covered && !force) || loading) return;
   // Load a little around the range, so moving one month does not always wait
   const wideFrom = Math.min(from, dayStart(addDays(fromIso, -7)));
   const wideTo = Math.max(to, dayStart(addDays(toIso, 7)));
   loading = fetch(`/api/calendar/events?from=${wideFrom}&to=${wideTo}${force ? '&refresh=1' : ''}`)
      .then(r => r.json())
      .then(data => {
         feed = { ...feed, connected: !!data.connected, events: data.events || [], from: wideFrom, to: wideTo, at: Date.now(), error: data.error || null, host: data.host || null, fetchedAt: data.fetchedAt || null };
      })
      .catch(() => {
         feed = { ...feed, connected: false, at: Date.now() };
      })
      .finally(() => {
         loading = null;
         // Show what came in, unless the user is busy in a window
         if (['calendar', 'brief', 'data'].includes(ui.view) && !modal.open) render();
      });
}

// Meetings on a local day: timed ones that overlap it, all-day ones that include it
export function meetingsOn(iso) {
   const from = dayStart(iso);
   const to = dayStart(addDays(iso, 1));
   return feed.events.filter(e => (e.allDay ? e.startDay <= iso && e.endDay > iso : e.start < to && e.end > from)).sort((a, b) => Number(b.allDay) - Number(a.allDay) || a.start - b.start);
}

export const meetingTime = e => (e.allDay ? 'All day' : `${hm(e.start)}–${hm(e.end)}`);

export function meetingRow(e, now = Date.now()) {
   const live = !e.allDay && e.start <= now && e.end > now;
   const past = !e.allDay && e.end <= now;
   return `
      <div class="brief-row meeting-row${live ? ' is-live' : ''}${past ? ' is-past' : ''}${e.busy ? '' : ' is-free'}">
         <span class="meeting-icon">${icons.calendar}</span>
         <span class="meeting-title">
            <span class="meeting-when tabular">${esc(meetingTime(e))}${live ? '<span class="meeting-now">Now</span>' : ''}</span>
            <strong>${esc(e.title)}</strong>
            ${e.location ? `<small>${esc(e.location)}</small>` : ''}
         </span>
      </div>`;
}

// Free stretches of the working day around the busy meetings: "09:00–10:00, 11:30–18:00"
export function freeTime(iso) {
   const [sh, sm] = (state.settings.dayStart || '09:00').split(':').map(Number);
   const [eh, em] = (state.settings.dayEnd || '18:00').split(':').map(Number);
   const start = new Date(`${iso}T00:00`).setHours(sh, sm);
   const end = new Date(`${iso}T00:00`).setHours(eh, em);
   const busy = meetingsOn(iso).filter(e => !e.allDay && e.busy).map(e => [Math.max(start, e.start), Math.min(end, e.end)]).filter(([a, b]) => b > a).sort((a, b) => a[0] - b[0]);
   const free = [];
   let at = start;
   busy.forEach(([a, b]) => {
      if (a - at >= 15 * 60000) free.push([at, a]);
      at = Math.max(at, b);
   });
   if (end - at >= 15 * 60000) free.push([at, end]);
   return free;
}

export const fmtFree = ranges => ranges.map(([a, b]) => `${hm(a)}–${hm(b)}`).join(', ');

// Calendar page cell: short meeting entries (time and title)
export const meetingEntries = iso => meetingsOn(iso).map(e => `<span class="cal-entry is-meeting${e.busy ? '' : ' is-free'}" title="${esc(`${meetingTime(e)} · ${e.title}${e.location ? ` · ${e.location}` : ''}`)}">${e.allDay ? icons.calendar : `<b>${esc(hm(e.start))}</b>`} ${esc(e.title)}</span>`);

/* Data page: set up or remove the link */

let status = null;
async function loadStatus() {
   try {
      status = await (await fetch('/api/calendar')).json();
   } catch {
      status = { connected: false, missing: true };
   }
   if (ui.view === 'data' && !modal.open) render();
}

export function calendarCard() {
   if (!status) {
      loadStatus();
      return '<section class="card data-card"><h2 class="card-title">Outlook calendar</h2><p class="muted">Loading…</p></section>';
   }
   return `
      <section class="card data-card">
         <h2 class="card-title">Outlook calendar</h2>
         <p class="muted">Shows your meetings on the Calendar page and in the Daily brief, read-only, so you can see your free time. Uses your calendar's published ICS link: no sign-in or app registration.</p>
         ${status.connected ? `
            <p class="small">Connected to <strong>${esc(status.host)}</strong>${status.fetchedAt ? ` · updated ${esc(hm(status.fetchedAt))}` : ''}.</p>
            ${status.error ? `<p class="small cloud-error">${esc(status.error)}</p>` : ''}
            <div class="btn-group">
               <button class="btn btn-outline btn-sm" type="button" data-cal-act="refresh">${icons.sync} Refresh now</button>
               <button class="btn btn-outline btn-sm" type="button" data-cal-act="disconnect">Remove</button>
            </div>` : `
            <ol class="steps">
               <li>In Outlook on the web: <strong>Settings → Calendar → Shared calendars → Publish a calendar</strong>.</li>
               <li>Pick your calendar and <strong>Can view all details</strong> (or titles only), then <strong>Publish</strong>.</li>
               <li>Copy the <strong>ICS</strong> link and paste it here.</li>
            </ol>
            <p class="muted small">If "Publish a calendar" is missing or greyed out, your company has turned it off. Then this cannot be used.</p>
            <form class="cloud-form" data-cal-form>
               <input class="input" name="icsUrl" placeholder="https://outlook.office365.com/owa/calendar/…/calendar.ics" autocomplete="off" spellcheck="false" aria-label="ICS link">
               <div class="btn-group"><button class="btn btn-primary btn-sm" type="submit">Connect</button></div>
            </form>`}
         <p class="muted small">The link works like a password: it stays on this computer, in the app's data folder, and is not included in backups or exports.</p>
      </section>`;
}

async function post(url, body) {
   const res = await fetch(url, { method: 'POST', headers: HEADERS, body: JSON.stringify(body || {}) });
   const data = await res.json();
   if (!res.ok) throw new Error(data.error || 'Something went wrong');
   return data;
}

export function initMeetings() {
   document.addEventListener('submit', async e => {
      const form = e.target.closest?.('[data-cal-form]');
      if (!form) return;
      e.preventDefault();
      e.stopPropagation();
      const btn = form.querySelector('button[type="submit"]');
      btn.disabled = true;
      btn.textContent = 'Checking…';
      try {
         const data = await post('/api/calendar', { url: form.icsUrl.value });
         status = data;
         feed = { ...feed, connected: null, at: 0 };
         toast(`Calendar connected: ${data.count} meeting${data.count === 1 ? '' : 's'} in the coming weeks.`);
      } catch (err) {
         toast(err.message, { error: true, duration: 10000 });
      }
      render();
   }, true);

   document.addEventListener('click', async e => {
      const btn = e.target.closest('[data-cal-act]');
      if (!btn) return;
      e.preventDefault();
      if (btn.dataset.calAct === 'disconnect') {
         if (!window.confirm('Remove the calendar link? Meetings stop showing in Workdesk (your Outlook calendar is not changed).')) return;
         status = await post('/api/calendar/disconnect');
         feed = { connected: false, events: [], from: 0, to: 0, at: Date.now(), error: null };
         toast('Calendar removed.');
      }
      if (btn.dataset.calAct === 'refresh') {
         const today = toISO(new Date());
         feed.at = 0;
         ensureMeetings(addDays(today, -40), addDays(today, 40), { force: true });
         await loadStatus();
         return;
      }
      render();
   });
}
