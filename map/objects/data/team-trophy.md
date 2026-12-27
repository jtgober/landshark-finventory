---
type: object
cluster: data
universe: live
status: verified
verified: 2026-12-27 @ f7e046d
entity: src/lib/teamTrophies.ts
title: Team trophy
description: eight club-wide yearly trophies from 2027; one row per year and trophy, holders derived on read
---

# Team trophy

A "Team Landshark" trophy: definitions `TEAM_TROPHIES` in code, the club's tier per year in `TeamTrophyAward`.

## Why this shape

Every member who logged an activity in the year holds every trophy the team earned, so storing per-member rows would be pure duplication; holders are worked out when read. Only the tier is stored, and it never drops. The table arrived after the rest of the schema (migration `20261227160000_team_trophy_award`); `isMissingTable` still turns a database without it into "no trophies" instead of a crash.

## Shape

- `TeamTrophyAward`: `year`, `key`, `tier`, `bronzeAt`/`silverAt`/`goldAt`; `@@unique([year, key])`
- `TEAM_TROPHIES` (8 defs with thresholds), `computeTeamYearStats` (pure), `isAwardYear` (>= 2027)
- `loadTeamYearStats` reads the whole club's year: this year's and last year's activities, first activity per member, kudos count

Citations: `prisma/schema.prisma:196`, `src/lib/teamTrophies.ts:63`, `src/lib/teamTrophies.ts:169`, `src/lib/teamTrophies.ts:189`, `src/lib/teamTrophiesDb.ts:15`, `src/lib/teamTrophiesDb.ts:30`, `src/lib/teamTrophiesDb.ts:122`

## Connected to

- **owns:** nothing
- **owned-by:** nobody (no user column)
- **joins:** reads [activity](activity.md) and [kudos](kudos.md); reuses `mergeYearlyTier` / `BadgeTier` from [yearly-trophy](yearly-trophy.md)
- **looks-like-but-is-not:** [yearly-trophy](yearly-trophy.md) (per member)

## If you change this

- **Hits:** `/team` page (also previews 2026, never awarded), trophy case team section (`getMemberTeamTrophies`), [award-trophies](../../processes/award-trophies.md) (webhook, kudos and Team page all trigger it, throttled), `BadgeArt` `TeamTrophyCup`, tests `teamTrophies.test.ts`. Renaming a `key` hides stored rows (filtered by `TEAM_TROPHIES_BY_KEY`).
- **Does not hit:** [user](user.md) rows; per-member trophy tables.

## Surfaces

| Surface | Role |
|---|---|
| `awardTeamTrophies` (via webhook, kudos, Team page, admin recompute) | writes |
| `/team`, trophy case | read |

## See

- Source: [teamTrophiesDb.ts](../../../src/lib/teamTrophiesDb.ts)
