# Workdesk roadmap: desktop app, mobile, database and sync

Planning notes from 2026-12-30. Nothing below step 1 is built yet. Read this before starting any of it.

## Where things stand

| Step | What | Status |
|---|---|---|
| 1 | Installable desktop app (PWA) | **Done 2026-12-30** |
| 1b | Server starts hidden at Windows sign-in (`workdesk-server.vbs` + Startup-folder shortcut "Workdesk (background)"; `Stop Workdesk.cmd` stops it; log in `data/server.log`) | **Done 2026-12-31** |
| 1c | Electron/Tauri wrapper (tray icon, installer) | Optional, probably not needed now |
| 2 | Mobile access | Not started |
| 3 | Real database, accounts, sync across devices | Not started |

## How the app works today (what any change has to respect)

- Node 22 HTTP server, no dependencies: `server.js` starts `server/app.js` (routes in `server/routes/`, see `docs/architecture.md`). Port **4877** (`PORT` env). Do not use 4321 (SharePoint `heft start`).
- Client is a vanilla JS single-page app made of ES modules in `public/js/` (entry `main.js`), styles in `public/css/`, no build step.
- **Storage is local JSON** in `data/` (`db.json` = the whole state, plus `notion.json` with the Notion token, `emails/`, `files/`, `cloud-backup.json`). `data/` is git-ignored.
- **The client saves the whole state in one `PUT /api/state`** (`public/js/store.js` → `server/routes/core.js`). Last writer wins. This is the main thing that has to change for multi-device sync.
- Records already carry `updatedAt` (tasks, items), which helps a per-record sync.
- Started by `Start Workdesk.cmd` (desktop shortcut "Workdesk"). The launcher only kills its own `node server.js`.
- Security rules to preserve: the Notion token never goes to the browser, exports or backups; non-GET `/api/files/*` need the `X-Tasks-Tracker: 1` header; files are served only from inside `FILES_DIR`.

## Step 1: installable desktop app (done)

Added: `public/manifest.webmanifest`, `public/icons/*` (SVG + PNG, from the favicon), `public/sw.js`, `public/offline.html`, manifest/theme-color/service-worker lines in `public/index.html`, `.png` and `.webmanifest` types in `server.js`.

- In Chrome/Edge: install icon in the address bar (or menu, Cast/save/share, Install page as app). Gets its own window, taskbar and Start menu entry.
- The service worker caches **only** `offline.html`, so updates come straight from the server (a refresh is still enough). If the server is not running, the installed app shows "Workdesk isn't running" and reloads itself once it is up.
- The server must still be running (Workdesk shortcut). Until step 1b, that stays a minimized terminal window.

### Step 1b (optional): Electron or Tauri wrapper, ~1-2 days
- Starts `server.js` itself, opens the window, tray icon, start with Windows, installer. Replaces the `.cmd` launcher and the minimized window.
- Electron is about +100 MB; Tauri is lighter but needs Rust tooling. App code does not change.
- Needs `npm install electron`: check that IT allows it first.
- A no-dependency alternative: a Startup-folder shortcut that starts the server hidden (then the installed PWA just works). Needs a way to stop it (tray or a "Stop Workdesk" shortcut).

## Step 2: mobile

- **Cheapest (hours):** keep everything on the PC, reach it from the phone over Tailscale (private network), install as a PWA on the phone. Only works while the PC is on. Use this to find out whether phone use is worth more investment.
- **Real mobile use:** the UI is desktop-first (wide modals, board, sidebar, drag and drop). Needs responsive work, roughly 3-5 days: collapsible sidebar, full-screen modals, touch-friendly board, bigger tap targets.
- **Notifications:** phone reminders need HTTPS + service worker + web push. On iPhone this only works when the PWA is added to the home screen (iOS 16.4+). The current Windows toasts (`notify.js`) are desktop only.
- Native iOS/Android apps are not worth it for a personal tool; a PWA covers it.

## Step 3: real database, accounts, sync (the big one, ~1-2 weeks)

### Sync model (the hard part)
- Replace whole-state PUT with per-record saves and incremental updates (changes since a timestamp / version).
- Record deletions (tombstones), otherwise a deleted task comes back from the other device.
- Conflict rule per record: last write wins on `updatedAt` is fine for tasks/items/projects. Rich notes (editor blocks) can be last-write-wins per work item.
- **Timers are the tricky case:** a session started on the phone and stopped on the PC must merge. Treat a session as its own record (start, end) and sync those individually; only one running timer at a time.
- Offline use on the phone (queue changes, send later) is a further step; skip it at first.

### Database
- **SQLite** is the best fit for one user. Node 22 has `node:sqlite` built in, so still no dependencies.
- Alternative: hosted Postgres (e.g. Supabase). More moving parts, only worth it if multi-user.
- Migration is a one-time script from `db.json` to tables: projects, subprojects, items, tasks, sessions, adjustments, reminders, tabs, settings, email metadata, file records. The client code barely changes if the API shape stays similar.

### Accounts
- One login for you: easy (password or passkey, session cookie).
- Real multi-user accounts (teams, per-user Notion tokens, permissions, tenancy): a much bigger project. Use a hosted auth service rather than building it.

### Hosting
- Always-on server with HTTPS, about $5-10 a month (small VPS or Fly.io/Render).
- Attachments (up to 500 MB each) and stored `.eml` emails need cloud file storage (S3-compatible) instead of `data/files` and `data/emails`.
- Notion sync would run on the server, so it syncs even when the PC is off (an improvement).

### What breaks or changes when it leaves the PC
- **Local-only features:** "Open in File Explorer" / "Show in folder" (spawn `explorer.exe`), linked paths such as `C:\...`, Windows toasts, the OneDrive backup. Keep them working through a small local helper, or hide them on non-desktop clients.
- **Bookmarklets** (BIPM timesheet, Planner sync) currently call `localhost:4877` from the work PC browser. They would need to call the hosted URL and authenticate, and need CORS + the CSRF header handled.
- Rewrite the cloud-backup idea as server-side DB backups.

### Open question to settle BEFORE hosting anything
The app holds Born Interactive client and project names and a Notion token. IT already blocks Azure app registrations. Storing work data on a personal server is probably a policy question: ask first. The answer decides where the server may live (agency-approved hosting vs personal).

### Cheap alternative to the whole project
Put `db.json` in a synced folder (OneDrive or Syncthing). Covers two PCs, not a phone, and simultaneous edits can conflict and corrupt it. Not recommended as a long-term answer.

## Suggested order
1. Step 1 (done), then optionally 1b.
2. Try mobile cheaply with Tailscale + PWA; see if it gets used.
3. Settle the hosting/policy question.
4. Then step 3, starting with SQLite and the per-record API on the PC (no hosting yet), then sync + hosting, then responsive mobile UI.
