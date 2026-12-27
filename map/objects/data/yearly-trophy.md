---
type: object
cluster: data
universe: live
status: verified
verified: 2026-12-27 @ f7e046d
entity: src/lib/yearlyBadges.ts
title: Yearly trophy
description: bronze/silver/gold per member, per calendar year, per sport (and Complete Athlete), from 2027; tiers only go up
---

# Yearly trophy

A yearly medal (Century Rider, Road Warrior, Open Water Legend, Complete Athlete): the `UserYearlyBadge` model with rules in `src/lib/yearlyBadges.ts`.

## Why this shape

One row per member, year and badge holds the highest tier, with `bronzeAt` / `silverAt` / `goldAt` recording when each level was first reached. `mergeYearlyTier` only upgrades, so deletes and recomputes never lower a medal. Awards start at `YEARLY_BADGES_START_YEAR` (2027).

## Shape

- `UserYearlyBadge`: `year`, `badge` (`RIDE` `RUN` `SWIM` `COMPLETE`), `tier` (`BRONZE` `SILVER` `GOLD`); `@@unique([userId, year, badge])`
- thresholds in miles: `YEARLY_THRESHOLD_MILES`; Complete Athlete = lowest of the three sport tiers
- year is `startDateLocal.getUTCFullYear()`

Citations: `prisma/schema.prisma:142`, `src/lib/yearlyBadges.ts:5`, `src/lib/yearlyBadges.ts:15`, `src/lib/yearlyBadges.ts:57`, `src/lib/yearlyBadges.ts:78`

## Connected to

- **owns:** nothing
- **owned-by:** [user](user.md)
- **joins:** `BadgeTier` enum and `mergeYearlyTier` are reused by [team-trophy](team-trophy.md); members CSV export shows tiers per year
- **looks-like-but-is-not:** [achievement](achievement.md) (lifetime, untiered rows)

## If you change this

- **Hits:** `src/lib/awardAchievements.ts:40`, team trophy merge (`src/lib/teamTrophiesDb.ts:92`), members CSV (`src/app/api/admin/export/route.ts:87`), admin metrics trophy counts, trophy case and year in review, `BadgeArt` medals, tests `yearlyBadges.test.ts`. Changing the `BadgeTier` enum changes the database type for both tables.
- **Does not hit:** lifetime [achievement](achievement.md) definitions.

## Surfaces

| Surface | Role |
|---|---|
| `awardForUser` | writes |
| trophy case, year in review, members export, admin metrics | read |

## See

- Source: [yearlyBadges.ts](../../../src/lib/yearlyBadges.ts)
