---
type: object
cluster: rules
universe: live
status: verified
verified: 2026-12-27 @ f7e046d
entity: src/lib/leaderboard.ts
title: Leaderboard and period windows
description: ranks members from database groups for a period; shared by the dashboard and the share card
---

# Leaderboard and period windows

`buildLeaderboard` ranks members from per-member, per-sport database groups; `src/lib/dateRange.ts` decides the period (week, month, year, all, or a past year, with paging).

## Why this shape

The dashboard and the share card total in the database with `groupBy` and only rank the groups in code, so no page loads every activity. Both build the same `GroupRow[]`, so a top 5 card always matches the leaderboard a member just saw. Ranking by climbing is offered only for run and ride.

## Shape

- `GroupRow` (userId, sportType, sums, count) to `LeaderboardEntry`, sorted by distance or by elevation then distance
- `fullName` ("Club Member" fallback) and `shortName` ("Corey A.", for public posts)
- `rangeWindow` returns calendar days to filter on `Activity.startDateLocal`; the current week, month and year come from the club's time zone (`src/lib/clubTime.ts`), never the server's

Citations: `src/lib/leaderboard.ts:45`, `src/lib/leaderboard.ts:34`, `src/lib/dateRange.ts:40`, `src/app/dashboard/page.tsx:60`, `src/app/api/share/top5/route.tsx:115`

## Connected to

- **owns:** nothing
- **owned-by:** nothing
- **joins:** reads [activity](../data/activity.md), [user](../data/user.md) names and photos; uses [sport-category](sport-category.md)
- **looks-like-but-is-not:** admin metrics "top members" (`src/lib/adminMetrics.ts`, by calendar year on `startDateLocal`)

## If you change this

- **Hits:** `/dashboard` and [share-top5](../../processes/share-top5.md) together (keep their `GroupRow` construction identical), "This Week", "This Month" and the week-by-week Recent Activity on `/members/[id]` (`rangeWindow` with `isInWindow`), tests `dateRange.test.ts`, `shareTop5.test.ts`, `format.test.ts`.
- **Does not hit:** trophies, year summaries, exports.

## Surfaces

| Surface | Role |
|---|---|
| `/dashboard`, `/api/share/top5` | read |
| `/members/[id]` ("This Week", "This Month" and its sport bars, Recent Activity by week) | read |

## See

- Source: [leaderboard.ts](../../../src/lib/leaderboard.ts)
