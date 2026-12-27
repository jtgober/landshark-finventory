---
type: process
status: verified
verified: 2026-12-27 @ f7e046d
title: finalize-year
description: admin freezes every member's live year summary into AthleteYearSummary
consumes: [../objects/data/activity.md, ../objects/data/kudos.md, ../objects/data/race.md, ../objects/data/achievement.md]
produces: [../objects/data/year-summary.md]
---

# finalize-year

An admin freezes a calendar year so later Strava deletes don't change it.

## Input → Movement → Output

The admin picks a year (2000 to this year) on the admin page. The route computes every member's live summary and upserts it into `AthleteYearSummary`. From then on readers use the snapshot; re-running overwrites it.

## Why this shape

Activities are hard-deleted when deleted on Strava, so a live year drifts; year over year needs fixed numbers. The snapshot is all-or-nothing per year in `clubYearTotals`: once any row exists for a year, club ranks use snapshots only.

## Steps

1. Form: `src/components/FinalizeYearForm.tsx`.
2. Admin guard and year check: `src/app/api/admin/year/finalize/route.ts:5`.
3. Loop all members, serial upserts: `src/lib/yearSummaryDb.ts:71`.

## If you change this

- **Hits:** [year-summary](../objects/data/year-summary.md), `/year-in-review/[year]` ranks, members CSV "Status" column.
- **Does not hit:** any trophy table.

## Surfaces

| Surface | Role |
|---|---|
| admin | runs it after a year ends |

## See

- Objects: [year-summary](../objects/data/year-summary.md)
- Source: [yearSummaryDb.ts](../../src/lib/yearSummaryDb.ts)
