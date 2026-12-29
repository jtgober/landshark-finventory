---
type: object
cluster: data
universe: live
status: verified
verified: 2026-12-27 @ f7e046d
entity: src/lib/yearSummaryDb.ts
title: Year summary
description: a member's totals for a calendar year; computed live until an admin finalizes the year into AthleteYearSummary
---

# Year summary

A member's numbers for one calendar year ("Year in review", year-over-year tables): `YearSummary` in code, frozen as `AthleteYearSummary`.

## Why this shape

Activities are hard-deleted when deleted on Strava, so live numbers drift after a year ends. Finalizing copies every member's numbers into a snapshot; readers prefer the snapshot and fall back to live. Re-finalizing overwrites.

## Shape

- `AthleteYearSummary`: one row per `[userId, year]`; distance by sport, counts, streaks, kudos, races (`racesEntered` signed up for that year; `racesCompleted` of those dated on or before the compute or freeze time), achievements, `monthlyMeters Json` (12 numbers)
- `getMemberYearSummary` returns `{ summary, finalized }`; `clubYearTotals` uses snapshots if any exist for the year
- activity part computed by `summarizeYearActivities` (`src/lib/yearSummary.ts:35`)

Citations: `prisma/schema.prisma:163`, `src/lib/yearSummaryDb.ts:9`, `src/lib/yearSummaryDb.ts:31`, `src/lib/yearSummaryDb.ts:57`, `src/lib/yearSummaryDb.ts:71`

## Connected to

- **owns:** nothing
- **owned-by:** [user](user.md)
- **joins:** reads [activity](activity.md), [kudos](kudos.md), [race](race.md), [achievement](achievement.md)
- **looks-like-but-is-not:** the dashboard "This Year" totals (live `groupBy` on `startDateLocal`, never snapshotted)

## If you change this

- **Hits:** adding a field means the `YearSummary` type, `computeLiveSummary`, the Prisma model (the upsert spreads the whole summary), the destructure in `getMemberYearSummary`, members CSV columns, `/year-in-review/[year]`, member page `YearOverYearTable`, tests `yearSummary.test.ts`. Old snapshots lack the new column until re-finalized: give it a default.
- **Does not hit:** awarding of any trophy.

## Surfaces

| Surface | Role |
|---|---|
| [finalize-year](../../processes/finalize-year.md) | writes |
| year in review, member page, members CSV | read |

## See

- Source: [yearSummaryDb.ts](../../../src/lib/yearSummaryDb.ts)
