---
type: process
status: verified
verified: 2026-12-27 @ f7e046d
title: admin-export
description: admin downloads CSVs (members, activities, races, race-signups) or the monthly totals xlsx for a year
consumes: [../objects/data/user.md, ../objects/data/activity.md, ../objects/data/race.md, ../objects/data/year-summary.md, ../objects/data/yearly-trophy.md]
produces: []
---

# admin-export

An admin downloads a year of club data as CSV or Excel.

## Input → Movement → Output

From `/admin/metrics` an admin requests `/api/admin/export?type=&year=` (CSV) or `/api/admin/export/monthly?year=` (xlsx). The routes select only names and numbers, build rows, and stream a download. Years run 2000 to next year (races can be added ahead).

## Why this shape

Exports leave the app, so they never select OAuth tokens or Strava ids, and CSV text that looks like a formula is neutralized. The xlsx totals are Excel formulas so edits in the sheet stay consistent.

## Steps

1. Admin guard: `src/lib/admin.ts:26`.
2. CSV rows per type: `src/app/api/admin/export/route.ts:20`; members rows read [year-summary](../objects/data/year-summary.md) in batches of 10.
3. Formula neutralizing: `src/lib/csv.ts:9`.
4. Monthly report then workbook: `src/lib/monthlyReport.ts:63`, `src/lib/monthlyWorkbook.ts:42`.

## If you change this

- **Hits:** column order (people's spreadsheets outside the repo may depend on it), tests `adminExport.test.ts`, `monthlyReport.test.ts`, `monthlyWorkbook.test.ts`.
- **Does not hit:** any stored data (read only).

## Surfaces

| Surface | Role |
|---|---|
| admins | download |

## See

- Objects: [user](../objects/data/user.md), [activity](../objects/data/activity.md)
- Source: [export route](../../src/app/api/admin/export/route.ts)
