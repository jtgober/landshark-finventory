---
type: object
cluster: rules
universe: live
status: verified
verified: 2026-12-27 @ f7e046d
entity: src/lib/athleteStats.ts
title: Athlete stats
description: the lifetime measures (miles, streaks, bricks, holidays, ...) that lifetime trophies are judged against
---

# Athlete stats

`computeAthleteStats` turns a member's activities (plus race signups and join date) into the `AthleteStats` measures every lifetime trophy reads.

## Why this shape

Achievements are declared as metric plus threshold, so all measuring lives in one pure function that tests can drive without a database. It runs on read too (Trophy Case progress), so it must stay cheap. Units here are miles and feet, unlike the meters stored on [activity](../data/activity.md).

## Shape

- `AthleteStats` keys: totals per sport, streaks, `completeWeek`, `brickDays`, `tripleBrickDays`, `weekendStreak`, `comebacks`, `holidayTypes`, `raceSignups`, `memberDays`, plus one `holiday:<id>` key per entry in `HOLIDAYS`
- day and week bucketing use `startDateLocal` with UTC getters (`src/lib/streaks.ts:8`)

Citations: `src/lib/athleteStats.ts:23`, `src/lib/athleteStats.ts:83`, `src/lib/holidays.ts:36`

## Connected to

- **owns:** nothing
- **owned-by:** nothing
- **joins:** input to [achievement](../data/achievement.md); reads [activity](../data/activity.md), [race](../data/race.md) count, [user](../data/user.md) `createdAt`
- **looks-like-but-is-not:** [year-summary](../data/year-summary.md) (per year, meters) and `computeTeamYearStats` (club-wide)

## If you change this

- **Hits:** [achievement](../data/achievement.md) definitions keyed on the metric, callers that build the input (`src/lib/awardAchievements.ts:29`, member page, trophy case), tests `achievements.test.ts`, `streaks.test.ts`. New holiday in `holidays.ts` adds a stat key and a trophy.
- **Does not hit:** yearly or team trophies.

## Surfaces

| Surface | Role |
|---|---|
| `awardForUser`, `/members/[id]`, `/members/[id]/trophy-case` | read |

## See

- Source: [athleteStats.ts](../../../src/lib/athleteStats.ts)
