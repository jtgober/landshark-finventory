---
type: object
cluster: data
universe: live
status: verified
verified: 2026-12-27 @ f7e046d
entity: prisma/schema.prisma
title: Kudos
description: an in-app kudos from one member on one activity; unique per giver and activity
---

# Kudos

An in-app kudos ("Kudos" button on the dashboard feed): the `Kudos` model. Not Strava kudos.

## Why this shape

`@@unique([activityId, giverId])` makes giving idempotent (the route upserts) and lets the toggle delete by pair. Kudos count toward the Cheer Squad [team-trophy](team-trophy.md) and year summaries.

## Shape

- `activityId` (cascade), `giverId` (cascade), `createdAt`

Citations: `prisma/schema.prisma:99`, `src/app/api/kudos/route.ts:12`

## Connected to

- **owns:** nothing
- **owned-by:** [activity](activity.md), [user](user.md) (giver)
- **joins:** [year-summary](year-summary.md) (`kudosReceived` by activity date, `kudosGiven` by `createdAt`), [team-trophy](team-trophy.md) (Cheer Squad counts `createdAt` in the year)
- **looks-like-but-is-not:** `Activity.achievementCount`, a Strava count

## If you change this

- **Hits:** `src/app/api/kudos/route.ts` (POST triggers `awardCurrentYearQuietly`), `src/components/KudosButton.tsx`, `src/lib/yearSummaryDb.ts:16`, `src/lib/teamTrophiesDb.ts:38`, the activities CSV kudos column.
- **Does not hit:** lifetime [achievement](achievement.md) awards (no kudos-based achievement at this commit).

## Surfaces

| Surface | Role |
|---|---|
| `/api/kudos` POST/DELETE | writes |
| dashboard feed, activity page, year in review, team page, exports | read |

## See

- Source: [kudos route](../../../src/app/api/kudos/route.ts)
