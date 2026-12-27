---
type: object
cluster: data
universe: live
status: verified
verified: 2026-12-27 @ f7e046d
entity: prisma/schema.prisma
title: Race and RaceSignup
description: races members add to the club calendar, and who signed up for each
---

# Race and RaceSignup

A race on the club calendar (`Race`) and a member's "I'm in" (`RaceSignup`).

## Why this shape

Any member can add a race; deleting the creator only nulls `createdByUserId` so the race stays. Signups are unique per race and member so the toggle is idempotent. Signup count feeds the "race ready" lifetime trophies, so signing up runs awarding. From race day on, the race page lists each signed-up member's activities from that calendar day, matched by date with nothing stored (`src/lib/raceDay.ts`); efforts shorter than a 300 m swim, 1 mi run, 3 mi ride or 10 minutes of anything else are left out as warm-ups.

## Shape

- `Race`: `name`, `date` (indexed), `location?`, `raceUrl?`, `createdByUserId?` (set null)
- `RaceSignup`: `@@unique([raceId, userId])`, both cascade

Citations: `prisma/schema.prisma:68`, `prisma/schema.prisma:85`, `src/app/api/races/route.ts:6`, `src/app/api/race-signups/route.ts:23`

## Connected to

- **owns:** signups
- **owned-by:** [user](user.md)
- **joins:** [athlete-stats](../rules/athlete-stats.md) (`raceSignups`), [year-summary](year-summary.md) (`racesEntered` by race date), `src/lib/raceStats.ts` (popularity rank for admin)
- **looks-like-but-is-not:** a Strava race-tagged activity; races here are calendar entries, never linked to activities.

## If you change this

- **Hits:** `/api/races`, `/api/race-signups` (calls `awardForUser`), `src/components/NewRaceForm.tsx`, `RaceSignupButton.tsx`, races pages, races and race-signups CSV exports, admin metrics race popularity.
- **Does not hit:** [team-trophy](team-trophy.md) (no race-based team trophy).

## Surfaces

| Surface | Role |
|---|---|
| any signed-in member | writes races and own signups |
| races pages, member page, exports, admin metrics | read |

## See

- Source: [schema.prisma](../../../prisma/schema.prisma)
