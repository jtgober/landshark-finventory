---
type: object
cluster: rules
universe: live
status: verified
verified: 2026-12-27 @ f7e046d
entity: src/lib/sport.ts
title: Sport category
description: buckets Strava's sport_type into run, ride, swim or other by substring
---

# Sport category

`categorizeSport` buckets Strava's many `sport_type` values into run, ride ("Bike" in the UI), swim or other.

## Why this shape

Strava has dozens of subtypes (TrailRun, VirtualRide, GravelRide, OpenWaterSwim); the club only cares about the three triathlon disciplines. Substring matching keeps new Strava subtypes working without a code change. The raw `sportType` stays in the database, so the rule can change without a migration.

## Shape

- `"run"` if it contains run; `"ride"` if ride, bike or cycl; `"swim"` if swim; else `"other"`
- `SPORT_TABS` for the dashboard tabs
- `sportTypeLabel` turns the raw type into words for display ("VirtualRide" to "Virtual ride"); display only, never used for grouping

Citations: `src/lib/sport.ts:15`, `src/lib/sport.ts:32`

## Connected to

- **owns:** nothing
- **owned-by:** nothing
- **joins:** used by [leaderboard](leaderboard.md), [athlete-stats](athlete-stats.md), `yearSummary.ts`, `yearlyBadges.ts`, `teamTrophies.ts`, `monthlyReport.ts`, `adminMetrics.ts`, activities CSV
- **looks-like-but-is-not:** `YearlyBadgeType` (`RIDE`/`RUN`/`SWIM`), the badge enum, which maps from these categories

## If you change this

- **Hits:** every total, leaderboard, trophy and export at once, retroactively (it runs on read). Stored awards already granted stay.
- **Does not hit:** stored `Activity.sportType` values.

## Surfaces

| Surface | Role |
|---|---|
| every page and export with per-sport numbers | reads |

## See

- Source: [sport.ts](../../../src/lib/sport.ts)
