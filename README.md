# Landshark Triathlon Club

A club site where members connect their Strava account, show up on a
leaderboard, and give each other in-app kudos. Built with Next.js
(App Router), NextAuth, Prisma, and Postgres.

## How it works

- Members sign in with **"Connect with Strava"**, which is a normal OAuth
  flow (`read,activity:read` scope). We store their access/refresh tokens.
- We register **one Strava webhook subscription** for the whole app.
  Whenever a connected member creates, updates, or deletes an activity,
  Strava POSTs an event to `/api/strava/webhook`. We look up the member by
  their Strava athlete id, fetch the activity detail, and upsert it into
  our own database.
- There is **no historical backfill** — only activities recorded after a
  member connects will show up. This keeps the app well within Strava's
  API rate limits (200 requests/15 min, 2,000/day per app) even at 300+
  members, since steady-state traffic is roughly one API call per new
  activity. If backfill is wanted later, it should be done as a
  rate-limited background job, staggered across users, not a bulk sync.
- The dashboard totals each period in the database (grouped by member and sport) rather than loading every activity,
  and the recent activity feed shows 10 at a time with Newer/Older paging.
- **Share all disciplines:** on the dashboard's Total tab, a **Share all disciplines** button makes one 1080x1350 card
  with the top 5 for Run, Bike and Swim stacked together (initials instead of photos, to fit fifteen rows) and one
  caption with all three lists. It uses the same `/api/share/top5` route with `sport=all`.
- **Share top 5:** on the dashboard's Run, Bike and Swim leaderboard tabs, a **Share top 5** button opens a preview of a
  1080x1350 card (logo, the top five with first name and last initial, profile photos or initials, and the distance, or
  feet climbed when ranking by Climbing) plus a Facebook caption. Members save or share the image, copy the caption and
  paste both into a new post, since Facebook can't be pre-filled from a website. The image comes from
  `/api/share/top5` (members only, drawn by Next's `ImageResponse` with the bundled Liberation Sans Bold font in
  `public/fonts`, OFL licensed); photos are fetched server side from https hosts only and fall back to initials.
- The dashboard aggregates stored activities into a leaderboard
  (this week / this month / all time) and a recent activity feed where
  members can give kudos.

## Setup

### 1. Create a Strava API application

Go to https://www.strava.com/settings/api and create an app. Note the
**Client ID** and **Client Secret**. Set the "Authorization Callback
Domain" to your deployed domain (e.g. `landshark.example.com`), or
`localhost` while developing locally.

### 2. Configure environment variables

Copy `.env.example` to `.env` and fill in:

- `DATABASE_URL` — a Postgres connection string.
- `NEXTAUTH_URL` / `NEXTAUTH_SECRET` — `NEXTAUTH_SECRET` can be generated
  with `openssl rand -base64 32`.
- `STRAVA_CLIENT_ID` / `STRAVA_CLIENT_SECRET` — from step 1.
- `STRAVA_WEBHOOK_VERIFY_TOKEN` — any random string you choose.
- `APP_URL` — only needed for the webhook subscription scripts (step 5);
  must be a publicly reachable HTTPS URL.

### 3. Install dependencies and set up the database

```bash
npm install
npm run prisma:migrate
```

### 4. Run the app

```bash
npm run dev
```

### 5. Register the webhook subscription (one-time, per environment)

Strava allows exactly one push subscription per app, and it validates the
callback URL by calling it, so the app needs to be reachable first. Once
deployed (or tunneled locally with something like `ngrok http 3000`, using
that URL as `APP_URL`):

```bash
npm run webhook:create   # registers the subscription
npm run webhook:view     # confirms it and shows its id
npm run webhook:delete <id>   # only if you need to re-register
```

Once deployed, **Admin → Strava sync** shows whether the subscription exists and points at this site, when the last
activity arrived, and warns after two days with no new activities. If the subscription is missing, its **Register
with Strava** button registers it again (the same as `webhook:create`, using `APP_URL`, else `NEXTAUTH_URL`).

## Deploying

Any Next.js host works. The path of least resistance is **Vercel** (for the
app) + a managed Postgres like **Neon** or **Supabase** (for `DATABASE_URL`) —
both have generous free tiers, which is plenty for a club this size. Set the
env vars from `.env.example` in your host's dashboard, then run
`npm run prisma:deploy` against the production database before (or as part
of) your first deploy.

## Mobile

Most members will use this from their phones, so the UI is built mobile-first
with Tailwind: single-column layouts, no fixed-width elements, and touch
targets (kudos button, range filters, connect button) sized at 44px or more.
On phones the top navigation collapses into a hamburger menu (a dropdown with 48px rows that closes on
link tap, backdrop tap, or Escape); from 640px up the links sit inline.
Test locally with your browser's device toolbar (e.g. Chrome DevTools →
Toggle device toolbar) at common widths like 375px (iPhone SE) and 390px
(iPhone 12/13/14).

### Sharing the site and installing the app
**Share site** (in the hamburger menu, and inline in the nav on wider screens) opens a dialog with a QR code of the
site address to scan, the link to copy, a **Share...** button on phones that have a share sheet, and a **Get the app**
section. A website can't install itself without a tap, so there is no true auto-download: where Chrome or Edge allows
it, an **Install app** button appears in the menu and the dialog (a root-layout script saves the browser's install
event so it isn't missed); everywhere else the dialog shows the steps for iPhone (Safari, Add to Home Screen), Android
and desktop. The QR code is drawn by `uqr` in `src/lib/qr.ts`; install logic is in `src/components/useInstallPrompt.ts`.
Putting the app in the Play Store or App Store would need a paid developer account and a wrapper app, which this does
not do.

## Admin, achievements and year in review

### Making the first admin
Admins are a flag in the database (`User.isAdmin`). Bootstrap the first one, then
promote others from **Admin > Manage admins** in the app:

```bash
npx prisma studio   # open the User table, tick isAdmin on your own row
```

Admins get an **Admin** link in the nav bar with:
- **Club metrics and exports** (`/admin/metrics`): totals, monthly trends, active and new members,
  top members by sport, race popularity, yearly trophy counts, year-over-year, inactive members.
- **CSV exports** (members, activities, races, race signups) for any year. Files open directly in
  Excel or Google Sheets. They contain member names but never OAuth tokens or Strava athlete IDs, and
  text that looks like a spreadsheet formula is neutralized.
- **Monthly totals workbook** (`/api/admin/export/monthly?year=YYYY`, the first button under Export on the metrics page):
  a real Excel (.xlsx) file with January to December club totals (activities, active members, distance split into run,
  bike, swim and other, moving hours, elevation with run and bike climbing) and a Total row, a sheet with every member's
  distance by month, and a notes sheet. Totals are Excel formulas. Built with `write-excel-file`.
- **Activity log** (`/admin/activity`): members in join order (newest first) with join time, city, and how many
  activities have synced, plus joined-in-7/30-days counts. Read from `User.createdAt`, so it needs no extra table. Members whose saved Strava scopes lack `activity:read` (they unticked the
  permission on Strava's consent screen, so nothing they record can sync) get a warning badge and a summary banner.
- **Recompute trophies**: re-checks everyone's stored activity. New activity is checked
  automatically by the Strava webhook; run this after deploying or changing thresholds.
- **Finalize a year**: freezes every member's totals for that year into `AthleteYearSummary`.
  Strava deletes remove activities from our database, so finalize after the year ends to keep
  year-over-year results stable. Re-running refreshes the snapshot.

### Achievements
There are about 80 lifetime achievements in 26 ladders, grouped in the trophy case: distance and time (total, run, ride,
swim, activities, time on feet, climber), big days (longest single ride, run, swim), consistency (daily, weekly and
weekend streaks, comeback, monthly challenges), triathlon (all three sports, brick, triple brick), habits (early bird,
night owl, four seasons, variety), holidays (a separate trophy with its own icon and colors for each of 12
holidays: New Year's Day, Valentine's Day, St. Patrick's Day, Easter, Derby Day, Memorial Day, Independence Day, Labor
Day, Halloween, Thanksgiving, Christmas, New Year's Eve, plus collector trophies) and club (race ready, club regular). Definitions live in
`src/lib/achievements.ts`; the holiday date rules (including Easter) are in `src/lib/holidays.ts`; the measures behind them are computed in `src/lib/athleteStats.ts`. A few use data beyond
activities: race signups and the join date. Race trophies are also checked when someone signs up for a race; club
regular is checked on the member's next activity or when an admin runs Recompute achievements.
Each lifetime achievement is a hexagon trophy (bronze, silver, gold, then platinum by level) and each yearly
trophy a medal on a ribbon, drawn as inline SVG in `src/components/BadgeArt.tsx`. Every member has a trophy case at
`/members/<id>/trophy-case` (linked as **Trophy Case** in the nav; the old `/badges` link redirects) showing earned and locked trophies with progress to the next one.
- **Lifetime achievements** (volume and consistency) are defined in `src/lib/achievements.ts`.
- **Yearly trophies** (bronze/silver/gold, once per calendar year, starting in 2027) are defined in
  `src/lib/yearlyBadges.ts`. Levels in miles: Bike 2,500 / 5,000 / 7,500, Run 1,000 / 1,500 / 2,000,
  Swim 150 / 300 / 500. Complete Athlete takes the lowest of the three sport levels.
- Awards are never revoked, even if Strava activities are later deleted. Only activity synced since a
  member connected counts (there is no backfill).

### Team Landshark trophies
Eight club-wide trophies, awarded for each calendar year starting in **2027**. **Everyone who logs at least one
activity in the year receives every trophy the team earns**, in bronze, silver or gold, and each trophy upgrades as
the team's numbers grow. Like the other trophies they are never taken away. Definitions and thresholds live in
`src/lib/teamTrophies.ts` (change the numbers there, then run **Recompute trophies**):

| Trophy | Bronze / silver / gold |
| --- | --- |
| Around the World (team miles) | 24,901 / 49,802 / 74,703 mi |
| 10,000 Hour Club (moving time) | 5,000 / 7,500 / 10,000 hrs |
| Everest Expedition (climbing) | 25 / 50 / 75 Everests (29,032 ft each) |
| Full Roster (months in which 80% of the members, at least 5, were active) | 6 / 9 / 12 months |
| Triple Threat Team (different members with a week containing a swim, a ride and a run) | 10 / 20 / 25 members |
| Cheer Squad (kudos given on the site) | 250 / 500 / 1,000 |
| Pool Party (team swim miles) | 250 / 500 / 1,000 mi |
| Bigger Than Last Year (distance growth over the year before) | +0.1% / +10% / +25% |

Bigger Than Last Year compares against a previous year that had activity in all 12 months, so it first applies in
2028. The **Team** page (`/team`) shows progress for any year; 2026 is shown as a preview and is never awarded.
Only the team's tier per year is stored (`TeamTrophyAward`, one row per year and trophy); who holds it is worked out
when read, from who logged an activity that year, so nobody needs a row of their own. Awards are checked after a
Strava webhook, after a kudos, when someone opens the Team page, and by **Recompute trophies**.

### Year in review
Every member has `/year-in-review/[year]`. From December 1 the dashboard links to it. Admins can open
any member's review with `?member=<id>`.

From 2026 the club section also has buttons that build animated GIFs in the browser: training hours by month against the
year before, the last full Monday to Sunday week against the one before (current year only, Louisville time), and a
24-hour clock of activity start times. The numbers come from `src/lib/clubCharts.ts`, the drawing from
`src/lib/clubChartGif.ts` and the encoding from `src/lib/gif.ts`.

### Lint
`npm run lint` runs ESLint with Next.js's recommended rules (`eslint.config.mjs`). Next.js 16 removed `next lint` and
`next build` no longer lints, so run it before pushing. A rule switched off for one line says why in a comment.

### Tests
`npm test` runs the unit tests for streaks, achievements, yearly badges, team trophies, year summaries, CSV export and
race ranking.

### Database migrations
Schema changes ship as migration folders in `prisma/migrations/`, and production applies them by itself: the `build`
script runs `scripts/migrate-on-deploy.mjs`, which runs `prisma migrate deploy` on Vercel **production** deploys only
(Preview deploys and local builds skip it). If a migration fails, the build fails and the previous version stays live.

- **Changing the schema:** edit `prisma/schema.prisma`, run `npx prisma migrate dev --name <what-changed>` against your
  local database, and commit the new folder with the code that uses it. Don't use `prisma db push` on production.
- **Pooled connections:** migrations need a direct connection (a pooler can't hold Prisma's migration lock, error
  P1002). For a Neon `-pooler` address the script uses the same address without `-pooler` automatically; for any
  other pooler (Supabase port 6543, for example) set `DIRECT_URL` in Vercel to the direct connection. The site itself
  keeps using `DATABASE_URL`.
- **Stuck migration lock:** a migration once run through the pooler can leave Prisma's lock held by an idle pooled
  connection, so every later deploy times out (P1002). Before migrating, the script disconnects a lock holder that has
  been idle for 2 minutes (`MIGRATE_STALE_LOCK_SECONDS`) and logs what it did; a busy holder is left alone.
- **Baseline:** `0_init` is the schema production had before migrations were committed; `prisma/baseline/0_init.prisma`
  is a copy of it (never edit it). Before deploying, the script checks the database itself: if the tables exist and
  `0_init` isn't recorded as applied, it checks production matches that copy exactly and, only if it does, records
  `0_init` as applied (no table changes), then applies the later migrations. If production differs, the deploy stops,
  prints the difference as SQL, and the site stays on the last version. To do it by hand instead, with `DATABASE_URL`
  set to production:

  ```bash
  npx prisma migrate diff --from-url "$DATABASE_URL" --to-schema-datamodel prisma/baseline/0_init.prisma --exit-code
  npx prisma migrate resolve --applied 0_init
  ```

## Notes on scale

At ~300 members, steady-state webhook traffic (a handful of activities per
member per day) is nowhere near Strava's default rate limit. The thing to
avoid is a bulk sync of everyone's history at once, which is why this app
deliberately doesn't do backfill. If you later want a "one-time catch-up"
feature, implement it as a queued, rate-limited job — a few users at a
time with backoff — rather than looping over all members synchronously.

Profile photos, names and cities are read from Strava at sign-in, and again at most once a day per member after one
of their activities syncs (`src/lib/stravaProfile.ts`), so the refresh adds at most one API call per active member
per day. Members who haven't logged anything keep their last photo until they do, or until they sign in again.
