# Workdesk feature backlog

Nothing open right now. The five ideas agreed on 2026-12-30 were built on 2026-12-31; notes below for checking them on the
real systems. See also `roadmap-desktop-mobile-sync.md` for the bigger platform steps.

## Built 2026-12-31

### Outlook calendar on the Calendar page
- Data page → **Outlook calendar**: paste the calendar's published ICS link (Outlook on the web → Settings → Calendar →
  Shared calendars → Publish a calendar). If "Publish a calendar" is missing or greyed out, the tenant has it turned off:
  then it cannot be used, and there is no other approved way in.
- Server: `server/lib/ics.js` (parser: RRULE, EXDATE, moved/cancelled occurrences, all-day, VTIMEZONE and IANA zones),
  `server/calendar-feed.js` (downloads at most every 15 min, keeps the link in `data/calendar.json`, never sent to the
  page or included in backups), `server/routes/calendar.js`.
- Page: `public/js/features/meetings.js`: meetings in the calendar cells, the day window (with free time between
  `dayStart` 09:00 and the working-day end set on the Data page) and a "Meetings today" card in the Daily brief.
- Tested against a sample feed; check on the real feed that times and recurring meetings look right.

### Timesheet reconciliation (BIPM)
- Every time the **Send to BIPM** bookmark opens (and after it sends entries), it reads the "Day totals" row of the last
  4 weeks from BIPM's timesheet grid and reports the hours to Workdesk (`POST /api/bipm/entered`).
- Daily brief → **Timesheet check**: past days where tracked hours (rounded to quarters, as entered) and entered hours
  differ by 15 min or more. Code: `public/js/features/timesheet-check.js`, `GET /api/bipm/reconcile`.
- Only tested against a mock of the grid: if the card keeps saying to run the bookmark, the real grid's HTML differs
  (see `dayTotals()` in `public/bookmarklets/bipm.js`; it matches columns by their 12/28-style date headers).

### AI helpers (optional)
- Data page → **AI helpers**: off until a Claude API key is saved (checked with the free models list, kept in
  `data/ai.json`, never sent to the page or included in backups). In an attached email: Summarize, Action items (add
  yours as tasks), Draft reply (optional instructions).
- `server/ai-assistant.js`: plain `fetch` to `POST /v1/messages` (no SDK, since the app has no npm dependencies),
  model `claude-opus-5-5`, structured output for action items, `fallbacks: "default"` (beta
  `server-side-fallback-2026-07-01`), refusal and error handling. Route: `server/routes/ai.js`.
- The email text goes to Anthropic when a helper is used: agency policy check is on the user.

### Dark mode
- Header button (moon / sun), the search palette, or Windows' own setting. Choice kept in this browser
  (`localStorage` "workdesk-theme"); applied before first paint by a line in `index.html`.
- Colours are tokens in `public/css/base.css` (light set, dark set for `prefers-color-scheme` and for
  `html[data-theme="dark"]`). Use `--color-heading` for navy text and `--color-secondary` for navy surfaces; use the
  tokens (`--color-hover`, `--color-surface-2`, `--color-*-tint`, `--mix-base`/`--mix-ink` for tinted chips) instead of
  hard-coded light colours. Code: `public/js/ui/theme.js`.

### Planner card order
- My work → On Planner: drag cards to set their order (saved as `plannerOrder` on the work items; "Automatic order"
  goes back to in progress first, then priority and due date). The order is not part of a card's change hash.
- Update Planner bookmark → **Reorder cards** (experimental): drags Workdesk's own cards on the Planner board into
  that order. Only cards Workdesk created or linked, only within their column; each move is checked and it stops at the
  first move Planner does not take ("Nothing was changed" when drags are not accepted at all).
- Tested on mock boards (browser drag-and-drop, mouse-driven, and neither). Try it on the real board with a test card
  first.
