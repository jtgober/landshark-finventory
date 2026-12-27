---
type: object
cluster: data
universe: live
status: verified
verified: 2026-12-27 @ f7e046d
entity: src/lib/achievements.ts
title: Achievement (lifetime trophy)
description: lifetime trophies; definitions in code, one UserAchievement row per member and key, never revoked
---

# Achievement (lifetime trophy)

A lifetime trophy in the Trophy Case: definitions are `ACHIEVEMENTS` in code, an earned one is a `UserAchievement` row.

## Why this shape

Definitions live in code so thresholds change without a migration; the table only records *that* and *when* a member earned a key. `@@unique([userId, key])` plus `createMany({ skipDuplicates })` makes awarding idempotent. Rows are never deleted, so a Strava delete or a raised threshold never takes a trophy away.

## Shape

- `UserAchievement`: `userId`, `key`, `awardedAt`; `@@unique([userId, key])`
- `ACHIEVEMENT_FAMILIES` (ladders, grouped for the Trophy Case) and `ACHIEVEMENTS` (each: key, family, metric from [athlete-stats](../rules/athlete-stats.md), threshold, level)
- holiday trophies are generated from `HOLIDAYS` in `src/lib/holidays.ts`
- `evaluateAchievements(stats)` returns every earned key; `nextUpAchievements` drives progress bars

Citations: `prisma/schema.prisma:115`, `src/lib/achievements.ts:82`, `src/lib/achievements.ts:183`, `src/lib/achievements.ts:348`, `src/lib/awardAchievements.ts:30`

## Connected to

- **owns:** nothing
- **owned-by:** [user](user.md)
- **joins:** reads [athlete-stats](../rules/athlete-stats.md); counted into [year-summary](year-summary.md) `achievementsEarned` by `awardedAt`
- **looks-like-but-is-not:** [yearly-trophy](yearly-trophy.md) (per calendar year, tiered) and [team-trophy](team-trophy.md) (club-wide). Also not `Activity.achievementCount`.

## If you change this

- **Hits:** renaming a `key` orphans existing rows (they stop matching a definition and vanish from the Trophy Case); new metric needs [athlete-stats](../rules/athlete-stats.md); art per glyph in `src/components/BadgeArt.tsx`; tests `src/lib/__tests__/achievements.test.ts`, `newBadges.test.ts`. After changing thresholds run Recompute ([award-trophies](../../processes/award-trophies.md)).
- **Does not hit:** [yearly-trophy](yearly-trophy.md) thresholds (`src/lib/yearlyBadges.ts`), [team-trophy](team-trophy.md) definitions.

## Surfaces

| Surface | Role |
|---|---|
| `awardForUser` (webhook, race signup, admin recompute) | writes |
| trophy case, member page, year in review | read |

## See

- Source: [achievements.ts](../../../src/lib/achievements.ts)
