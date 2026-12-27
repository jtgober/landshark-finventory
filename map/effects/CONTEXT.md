# effects - if you are changing X, open these cards

A catalog only. The waterfall lives on each card under "If you change this"; if this table and a card disagree, fix the card.

## By change

| Changing | Open first | Then |
|---|---|---|
| a column on any table | that table's card in [data](../objects/data/_index.md) | [activity-sync](../processes/activity-sync.md) if it's `Activity` or `User`; ship it as a migration (`npx prisma migrate dev`), production applies it on deploy (`scripts/migrate-on-deploy.mjs`) |
| how activities arrive or are mapped | [activity-sync](../processes/activity-sync.md) | [activity](../objects/data/activity.md) |
| a lifetime trophy or its threshold | [achievement](../objects/data/achievement.md) | [athlete-stats](../objects/rules/athlete-stats.md), [award-trophies](../processes/award-trophies.md) |
| yearly medal thresholds | [yearly-trophy](../objects/data/yearly-trophy.md) | [award-trophies](../processes/award-trophies.md) |
| a team trophy | [team-trophy](../objects/data/team-trophy.md) | [award-trophies](../processes/award-trophies.md) |
| which Strava types count as run/bike/swim | [sport-category](../objects/rules/sport-category.md) | everything it lists |
| leaderboard ranking or periods | [leaderboard](../objects/rules/leaderboard.md) | [share-top5](../processes/share-top5.md) |
| year in review or year-over-year numbers | [year-summary](../objects/data/year-summary.md) | [finalize-year](../processes/finalize-year.md) |
| sign-in, scopes, admin rights | [strava-sign-in](../processes/strava-sign-in.md) | [user](../objects/data/user.md) |
| a CSV or xlsx column | [admin-export](../processes/admin-export.md) | |
| the `BadgeTier` enum | [yearly-trophy](../objects/data/yearly-trophy.md) | [team-trophy](../objects/data/team-trophy.md) (shares it) |

## Screens (not cards: open the page, then the cards named)

| Route | Reads | Cards |
|---|---|---|
| `/dashboard` | activity groups, users, kudos | [leaderboard](../objects/rules/leaderboard.md), [kudos](../objects/data/kudos.md) |
| `/members/[id]`, `/members/[id]/trophy-case` | activities, awards, summaries | [athlete-stats](../objects/rules/athlete-stats.md), [achievement](../objects/data/achievement.md), [yearly-trophy](../objects/data/yearly-trophy.md), [team-trophy](../objects/data/team-trophy.md) |
| `/members/[id]/badges` | nothing (leftover redirect) | none |
| `/team` | club year, team awards (and triggers awarding) | [team-trophy](../objects/data/team-trophy.md) |
| `/year-in-review/[year]` | summaries, awards | [year-summary](../objects/data/year-summary.md) |
| `/races`, `/races/[id]`, `/races/new` | races, signups | [race](../objects/data/race.md) |
| `/activities/[id]` | one activity, kudos | [activity](../objects/data/activity.md) |
| `/admin`, `/admin/metrics`, `/admin/members`, `/admin/activity` | everything, admin only | [user](../objects/data/user.md), [admin-export](../processes/admin-export.md) |

## What points in from outside the repo

Nothing in the tree names these, so no code search finds them. They break silently.

| Outside consumer | Points at | Card |
|---|---|---|
| Strava push subscription (one per app) | `APP_URL/api/strava/webhook`; verify token `STRAVA_WEBHOOK_VERIFY_TOKEN` | [activity-sync](../processes/activity-sync.md) |
| Strava API app settings | authorization callback domain = deployed host | [strava-sign-in](../processes/strava-sign-in.md) |
| hosting environment | env vars in `.env.example` | [strava-sign-in](../processes/strava-sign-in.md) |
| production Postgres | the schema; migrations in `prisma/migrations/` (baseline `0_init`) are applied by `prisma migrate deploy` during Vercel production builds only (`scripts/migrate-on-deploy.mjs`); a failed migration fails the build | [team-trophy](../objects/data/team-trophy.md) (tolerates a missing table) |
| members' installed web app and bookmarks | `/members/[id]/badges`, `public/manifest.webmanifest`, icons | [achievement](../objects/data/achievement.md) |
| admins' spreadsheets | export column order | [admin-export](../processes/admin-export.md) |
| owner to confirm | scheduled jobs, other repos, deploy config | none yet |
