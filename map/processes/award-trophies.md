---
type: process
status: verified
verified: 2026-12-27 @ f7e046d
title: award-trophies
description: recompute lifetime and yearly trophies for a member, and the team's trophies for a year; add or upgrade only
consumes: [../objects/data/activity.md, ../objects/data/race.md, ../objects/data/kudos.md, ../objects/rules/athlete-stats.md]
produces: [../objects/data/achievement.md, ../objects/data/yearly-trophy.md, ../objects/data/team-trophy.md]
---

# award-trophies

Stored activity is re-measured and any newly reached trophy is written; nothing is ever taken away.

## Input → Movement → Output

`awardForUser` loads one member's activities, signup count and join date, computes [athlete-stats](../objects/rules/athlete-stats.md), inserts newly earned lifetime keys and upgrades yearly tiers. `awardTeamTrophies` loads the club's year and upgrades team tiers. Both are idempotent and safe to repeat.

## Why this shape

Recomputing from stored data (instead of incrementing on each event) means threshold changes and missed events are fixed by one Recompute. Upgrade-only merging means a Strava delete never revokes anything.

## Steps

1. Per member: `src/lib/awardAchievements.ts:13`. Triggered by the webhook, by race signup (`src/app/api/race-signups/route.ts:30`) and by admin Recompute.
2. Team, throttled to once a minute per server instance: `src/lib/teamTrophiesDb.ts:111`. Triggered after webhook, after kudos POST (`src/app/api/kudos/route.ts:29`), on viewing `/team`.
3. Admin Recompute, every member then every year from 2027: `src/app/api/admin/achievements/recompute/route.ts:8` (button `src/components/RecomputeButton.tsx`).

## If you change this

- **Hits:** [achievement](../objects/data/achievement.md), [yearly-trophy](../objects/data/yearly-trophy.md), [team-trophy](../objects/data/team-trophy.md) tables; Recompute's run time (it loops all members serially in one request).
- **Does not hit:** [year-summary](../objects/data/year-summary.md) snapshots (only `achievementsEarned` counts rows when finalized).

## Surfaces

| Surface | Role |
|---|---|
| webhook, race signup, kudos, Team page | trigger |
| admin | runs Recompute after deploys or threshold changes |

## See

- Objects: [athlete-stats](../objects/rules/athlete-stats.md)
- Source: [awardAchievements.ts](../../src/lib/awardAchievements.ts)
