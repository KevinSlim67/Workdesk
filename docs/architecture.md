# Workdesk code structure

No build step and no npm dependencies: the browser loads native ES modules, the server is plain Node (CommonJS).

## Server (`server.js` → `server/`)

`server.js` only starts the app (the launchers look for the `node server.js` command line, so keep that file).

| File | What it does |
|---|---|
| `server/app.js` | Creates the HTTP server, wires the services, routes `/api/*` by prefix, serves `public/` |
| `server/config.js` | Port, data paths, size limits (`DATA_DIR` env points tests at a copy) |
| `server/state-store.js` | `StateStore`: reads `data/db.json` (recovers from the last good copy), writes it durably with daily backups |
| `server/cloud-backup.js` | `CloudBackup`: daily copy of `db.json` into a OneDrive folder |
| `server/idle-watcher.js` | `IdleWatcher`: Windows "no input" time while a timer runs (away detection) |
| `server/reminders.js` | `ReminderNotifier`: Windows notifications before reminders |
| `server/calendar-feed.js` | `CalendarFeed`: the published Outlook calendar (ICS link kept server-side, cached 15 min) |
| `server/ai-assistant.js` | `AiAssistant`: optional Claude API helpers for emails (key kept server-side) |
| `server/routes/core.js` | State, info, heartbeat/activity, notifications, cloud backup endpoints |
| `server/routes/notion.js`, `emails.js`, `files.js`, `bipm.js`, `planner.js`, `calendar.js`, `ai.js` | One file per integration / feature area |
| `server/lib/json-file.js` | `JsonFile` (small JSON settings files) and `writeFileDurable` |
| `server/lib/http.js` | `send`, `readBody`/`readJson`/`readRaw`, `crossOrigin` (bookmark CORS), static files |
| `server/lib/notion-client.js`, `email-store.js`, `notify.js`, `time.js`, `ics.js` | Notion API client, .eml parsing/storage, Windows toasts, date/time helpers, iCalendar parser |

Adding an endpoint: put it in the route file for its area (or a new `server/routes/x.js` exporting a handler `(req, res, { pathname, searchParams })`) and add its prefix in `server/app.js`.

## Browser (`public/`)

- `index.html` loads the vendor scripts (jQuery, select2, datepicker), `js/block-editor.js` (classic script, defines `window.BlockEditor`) and then the module entry `js/main.js`.
- `css/app.css` `@import`s the style files in order. Colours come from the tokens in `css/base.css` (light and dark sets): use `--color-heading` for navy text, `--color-secondary` for navy surfaces, and the tint/hover tokens rather than hard-coded light colours, so dark mode keeps working. Later files build on earlier ones, so add new styles to the file for that area (or a new file listed at the right place).
- `bookmarklets/` are the scripts the BIPM and Planner bookmarks inject into those sites (they must stay self-contained). `/bipm.js` and `/planner.js` still work for old bookmarks.

`public/js/`:

| Folder | Contents |
|---|---|
| `core/` | No app state: `dom` ($, esc, uid), `format` (dates, durations), `constants` (statuses, priorities, colours), `icons`, `util` (clipboard, download, slugs) |
| `store.js` | The app state (`state`, `ui`, `info`), lookups (taskById, projectName…), saving (`commit`, `scheduleSave`, `flush`). Replace state only with `setState()` |
| `domain/` | Rules on the data: tasks and timers, work items, statuses (item → task rules, project status), seed data |
| `features/` | Self-contained features: emails, files, people, links, waiting/follow-ups, standup, timer safety, palette, shortcuts, reminders, report building, meetings (Outlook calendar), timesheet check, AI helpers |
| `integrations/` | Notion sync and the Planner preview |
| `ui/` | Rendering shell (`render.js`: header, sidebar, `tick`), modal/toast/tooltip primitives, light/dark theme (`theme.js`), select2/datepicker setup, shared components (task card, option lists), drag and drop, sidebar resize, editors |
| `views/` | One file per page: board, brief, calendar, my work, project, report, data |
| `modals/` | One file per window: task, work item, project, tab, transfer, Notion |
| `events.js` | The `actions` table behind every `data-action="…"` button, and the global form/input handlers |
| `main.js` | Imports everything, runs each module's `init…()` (listeners, timers) in order, then loads the data |

Conventions:
- Modules only declare things when they load; anything that registers listeners or timers goes in an exported `initX()` that `main.js` calls. That keeps load order from mattering.
- `core/` modules must not import app modules (they are loaded first by everything).
- Buttons use `data-action="name"`; add the handler to `actions` in `events.js` (or a feature's own delegated listener, as links/people/files do).
