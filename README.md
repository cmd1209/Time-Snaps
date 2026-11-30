# Time Snaps

Small React + TypeScript + Vite app for fetching, parsing, and displaying public Apple/iCloud calendar feeds with `ical.js`.

## Run locally

```bash
npm install
npm run dev
```

Paste a public iCloud calendar sharing URL (`webcal://...` or `https://...`), let the app detect its name, save it, then select it from the saved-calendar dropdown. Add more fields for multiple feeds.

The browser first tries the feed directly. If that fails (for example because of CORS), it posts the URL to `/api/calendar`. Locally, the existing Vite development proxy handles this request. On Vercel, `api/calendar.js` handles it as a Node function.

## Deploy on Vercel

Deploy the repository root, including the `api` directory, through the existing GitHub-connected Vercel project:

- Framework preset: Vite
- Build command: `npm run build`
- Output directory: `dist`
- Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` before building. Redeploy after changing them.

Push the changes to the branch connected to Vercel to trigger its deployment. Uploading only `dist` will not deploy the calendar function. `npm run preview` also does not run Vercel functions.

The public endpoint accepts only HTTPS public feeds under `/published/` on iCloud calendar hosts (`calendars.icloud.com`, `caldav.icloud.com`, and their `pXX-` variants). It validates redirect destinations, allows up to three redirects, times out after ten seconds, limits feeds to 3 MB, and returns `Cache-Control: no-store`. It does not require or store Apple passwords.

## Verify

```bash
node --test tests/calendar.test.js
npm run build
```

After deployment, paste a public Apple calendar URL and load it. Verify the detected name, per-calendar totals in Settings, and dashboard charts. When the direct fetch is blocked by CORS, the Network panel should show a successful POST to `/api/calendar`. An ordinary GET to that endpoint should return 405, not 404.

## Current limits

- Calendars must be publicly shared. Anyone with the feed URL can access the published data.
- Calendar names and public URLs are saved per account when you click **Save calendar**. Events are fetched on demand and remain in memory. Unsaved edits reset on refresh.
- Repeating event definitions are parsed but not expanded into individual occurrences.
- Apple can still return unavailable, revoked, or slow feeds; the app shows an error for each failed calendar.

## Supabase setup

1. Create a Supabase project and enable email/password authentication. Keep email confirmation enabled.
2. In Authentication → URL Configuration, set the Site URL to `https://time-snaps.vercel.app` and allow `https://time-snaps.vercel.app/` and `http://localhost:5173/` as redirect URLs.
3. Run `supabase/migrations/001_create_calendars.sql` once in the SQL Editor for a new project. It has already been applied to the initial project; do not rerun it there.
4. Copy `.env.example` to `.env.local` and enter the project URL and publishable key. Add those same variables in Vercel for Production (and Preview if used). Never use a secret/service-role key here.
5. Run `npm install` and `npm run dev`. Sign up, confirm your email, then log in.

The SDK persists the Supabase session in browser localStorage. Passwords are submitted only to Supabase Auth. Calendar metadata lives in `public.calendars`, protected by ownership RLS; there is no profile table. Public feed URLs are visible to their owner, and the underlying published feed remains public. The public calendar-fetch endpoint remains available without login and does not read the database.

Use the **Save calendar** button on an individual calendar after adding it or editing its URL or color. Only that calendar is validated and saved; other unsaved drafts stay untouched. The trash icon asks for confirmation before removing that calendar from Time Snaps (not Apple). Failed saves or removals keep the draft and show an error next to its button. **Refresh** fetches fresh events for the selected calendar.

### Account verification

- Sign up and confirm email; check invalid-password feedback.
- Save a calendar, refresh, and verify that both session and saved URL return.
- Update a URL, save, refresh; remove the final calendar, save, refresh.
- Log out and check the viewer disappears; log in again and check saved data returns.
- Use two test accounts to verify ownership, including direct API reads, inserts, updates, and deletes. The integration test below exercises those checks using existing accounts; it never creates accounts or sends email.

```bash
# Set TEST_USER_A_EMAIL, TEST_USER_A_PASSWORD, TEST_USER_B_EMAIL,
# and TEST_USER_B_PASSWORD privately in your shell, then run:
node --env-file=.env.local --test tests/supabase.integration.test.js
```

The integration test creates temporary calendar rows and deletes them afterward. Without the four test-account variables it is skipped.

## Viewing saved calendars and Settings

The main menu contains **Dashboard**, **Calendar**, **Settings**, and **Refresh**. After login or refresh, the newest saved calendar loads automatically. Use the dashboard calendar dropdown to select another calendar.

**Settings** combines calendar management with each calendar's total time and event count. It opens automatically for accounts with no saved calendars. Add, edit, save, color, and remove controls work as before, and switching views preserves unsaved drafts. **Add Calendar** inserts a new draft at the top; saved calendars are restored newest first.

Each calendar shows totals for all events available in its current feed, independent of the dashboard chart period. Event count includes all-day events, while total time excludes them. Totals load automatically when Settings opens or a URL is resolved. **Refresh** reloads the selected calendar, dashboard comparisons, and totals in Settings; a failed total also has its own **Retry totals** button. Failed loads display unavailable values instead of zero.

The former Details page and date-filtered event list have been replaced by **Calendar**.

Check the existing date-filtering utilities with `node --test tests/event-view.test.js` (Node 22.18+).

## Calendar view

Open **Calendar** from the main menu to browse all saved calendars together. A color legend identifies each calendar; there is no calendar selector in this view. **Week** is the default, weeks start on Monday, and **Month / Week / Day** switch the layout without losing the current date. Use **Today**, previous/next, or the date picker to navigate. Clicking a date in Month or a day heading in Week opens that Day.

Month shows titled entries on their dates. Week and Day place entries on an hourly timeline, with overlapping entries beside each other and overnight entries split across dates. All-day entries appear above the hourly timeline. Narrow screens can scroll horizontally through Month and Week, and the timeline scrolls vertically through all 24 hours.

Click an entry to open its title, calendar, dates, duration, description, and location. Close with the close button or Escape. Entries without a valid date remain accessible below the calendar. Empty periods, loading, and failed fetches have separate messages; **Refresh** reloads all feeds in Calendar. If a feed fails, its error appears while successful calendars remain visible.

Dates and times use the viewer's local time zone. This is a read-only view of recorded time; recurring definitions are not expanded. Each entry uses its source calendar's saved color, and its details name that calendar.

Check date placement, overlap lanes, overnight clipping, and calendar navigation with `node --test tests/calendar-layout.test.js`.

## Editing styles with Tailwind

Tailwind CSS v4 is installed through `@tailwindcss/vite` in `vite.config.ts`. Run `npm run dev` and edit React `className` values to see changes locally. Structural layout (containers, flex/grid, gaps, positioning, and responsive sizing) lives in JSX utilities. `src/styles.css` keeps theme colors, typography and text spacing, control appearance and internal padding, and interaction states.

The header's inner container and main in `src/App.tsx` both use `mx-auto max-w-[1240px] px-5`. Change those matching utilities together to adjust the page width or horizontal gutters. The header background spans the viewport; its content aligns with main at every width.

Good starting points:

- `src/components/Card.tsx`: shared card heading, color, and header spacing.
- `src/components/EventListCard.tsx`: event duration badge.
- `src/styles.css`: the `@theme` block at the top defines the shared colors. Change `--color-accent` to change the main button color. Tokens also expose utilities such as `bg-accent`, `bg-accent-soft`, `text-muted`, and `border-line`.

For example, change `gap-3` to `gap-4` for more spacing, or `bg-accent-soft` to `bg-emerald-100` for a green duration badge. For responsive spacing, try `p-4 sm:p-6`. Use complete class names in source code so Tailwind can detect them.

Existing styles are in `@layer components`, allowing Tailwind utilities to override them. Tailwind's Preflight reset is intentionally omitted to preserve the app's current headings, form controls, and native details markers. When styling a new border with utilities, include `border-solid` as well as `border` and a color. No separate Tailwind configuration file or PostCSS dependency is needed.

The TypeScript build regenerates the existing `vite.config.js` from `vite.config.ts`; edit the TypeScript source. Test locally before pushing `main` yourself to trigger Vercel.

## Dashboard layout (layout branch)

The signed-in app opens on **Dashboard**, following the Figma mockup. Use the header calendar selector to choose the primary calendar. **Settings** opens the existing add/edit/remove form; switching views preserves unsaved edits. **Refresh** reloads the primary calendar and enabled comparisons.

- The four headline statistics apply only to the selected primary calendar.
- **Total** includes all timed event durations available in that feed, including future scheduled events.
- **Current month** and **Current week** use event start dates in the viewer's local time zone. Weeks run Monday–Sunday; these totals include scheduled events later in the period.
- **Monthly average** is the primary calendar's hours across the displayed 6 or 12 months divided by that month count, including empty months and the current month.
- Add saved calendars with **Compare calendar**. Remove them with their chip's X button. Comparison choices last for the current signed-in app session; no additional Supabase columns are needed.
- Bars stack calendar hours per month; lines show each calendar separately. Hover a mark for exact hours, or open **View chart data** for the accessible table.
- All-day events are excluded. Recurring series are still not expanded by the existing parser, as noted on the dashboard.
- Per-calendar event counts and all-date time totals are available in **Settings**. Open **Calendar** to browse individual entries.
- Choose **Events** beside **Charts** below the selected calendar's statistics to see individual events, newest start date first (undated entries last). **Export CSV** downloads only that project's events across all dates, including titles, start/end timestamps, durations, all-day status, locations, and descriptions. Comparison calendars and the chart period do not affect the list or export. All-day events have no timed duration in the export.

`src/views/Dashboard.tsx` contains the dashboard controls, `src/components/DashboardCharts.tsx` the SVG charts, and `src/utils/dashboard.ts` the tested calculations. Only `lucide-react` was added; the charts do not require a library. Edit `--color-dashboard-header` and the `--color-calendar-*` tokens in `src/styles.css` to adjust the Figma colors, and use Tailwind classes for spacing.

Local checks: `npm run build` and `node --test tests/calendar.test.js tests/event-view.test.js tests/dashboard.test.js`. No GitHub push or Vercel deployment is part of local testing.

## Custom calendar colors

Run `supabase/migrations/002_calendar_color.sql` once in the Supabase SQL Editor before using this version. It adds an optional hex color to each calendar; the existing ownership policies continue to protect the row.

In **Settings**, use the color picker beside the calendar name and click that calendar’s **Save calendar** button. The color is restored on login and used for that calendar's dashboard chip and both charts. Chip text switches between dark and light for readability. No event or Apple-calendar data is modified.


## Account avatars

Run `supabase/migrations/003_avatars.sql` once in the Supabase SQL Editor. This creates a private `avatars` Storage bucket and policies restricting each signed-in user to their own `<user-id>/avatar` object. No profile table, public URL, service-role key, or new environment variable is needed. The bucket enforces a 2 MB limit and JPEG, PNG, or WebP content types.

Open the account menu in the top-right corner and choose **Upload avatar**. Uploads save immediately; **Change avatar** replaces the existing image and **Remove avatar** restores the initial. The app downloads the image through the authenticated Storage client on login, displays a temporary browser blob URL, and releases it on replacement or unmount. Failed operations keep the previous avatar and show an error.

After applying the SQL, verify upload, replacement, refresh/login persistence, and removal using your test account. Verify a second account cannot read or overwrite the first account's avatar. Live Storage checks require the migration and authenticated test accounts.
