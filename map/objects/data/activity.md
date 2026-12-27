---
type: object
cluster: data
universe: live
status: verified
verified: 2026-12-27 @ f7e046d
entity: prisma/schema.prisma
title: Activity
description: one Strava activity copied in by the webhook; the raw material for every total, leaderboard and trophy
---

# Activity

One Strava activity synced into our database: the `Activity` model.

## Why this shape

There is no backfill: rows exist only for activities created or updated after a member connected, so every derived number is "since joining". A Strava delete hard-deletes the row, which is why yearly numbers are frozen into [year-summary](year-summary.md) and why awards never revoke.

## Shape

- `stravaActivityId BigInt @unique` (the upsert key); `userId` cascades
- `sportType` is Strava's raw `sport_type` (TrailRun, GravelRide, ...); bucketed by [sport-category](../rules/sport-category.md)
- metric units: `distanceMeters`, `totalElevationGain` (meters), `movingTimeSeconds`
- two clocks: `startDate` (UTC instant, indexed) and `startDateLocal` (wall clock stored as UTC)

Citations: `prisma/schema.prisma:39`, `src/app/api/strava/webhook/route.ts:69` (field mapping), `src/lib/streaks.ts:4` (why UTC getters on `startDateLocal`)

## Connected to

- **owns:** [kudos](kudos.md) (cascade)
- **owned-by:** [user](user.md)
- **joins:** feeds [athlete-stats](../rules/athlete-stats.md), [leaderboard](../rules/leaderboard.md), [year-summary](year-summary.md), [team-trophy](team-trophy.md), [admin-export](../../processes/admin-export.md)
- **looks-like-but-is-not:** `achievementCount` is Strava's own PR/segment count, unrelated to our [achievement](achievement.md) table.

## If you change this

- **Hits:** the webhook field mapping (`src/app/api/strava/webhook/route.ts:69`); every `select` that names columns: `src/lib/awardAchievements.ts:15`, `src/lib/teamTrophiesDb.ts:20`, `src/lib/yearSummaryDb.ts:12`, `src/app/api/admin/export/route.ts:24`, `src/app/api/admin/export/monthly/route.ts:21`, the `groupBy` in `src/app/dashboard/page.tsx:58` and `src/app/api/share/top5/route.tsx:118`; the raw SQL `EXTRACT(YEAR FROM "startDate")` in `src/app/dashboard/page.tsx` (renaming a column breaks it silently at runtime, not at type-check).
- **Does not hit:** frozen [year-summary](year-summary.md) rows (they keep old numbers until re-finalized); stored awards (never lowered).

## Surfaces

| Surface | Role |
|---|---|
| Strava webhook | writes (create/update upsert, delete) |
| dashboard, member, trophy case, team, year in review, admin, exports, share card | read |

## See

- Source: [schema.prisma](../../../prisma/schema.prisma)
