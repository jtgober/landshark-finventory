---
type: process
status: verified
verified: 2026-12-27 @ f7e046d
title: activity-sync
description: Strava webhook event to Activity row, then lifetime/yearly awards and a throttled team trophy check
consumes: [../objects/data/user.md]
produces: [../objects/data/activity.md, ../objects/data/achievement.md, ../objects/data/yearly-trophy.md, ../objects/data/team-trophy.md]
---

# activity-sync

Strava tells us an activity changed; we copy it in and re-check trophies.

## Input → Movement → Output

Strava POSTs one event per activity create, update or delete to `/api/strava/webhook`. We find the member by athlete id, delete the row on delete, otherwise fetch the activity with the member's token (refreshing it if needed) and upsert it. Then `awardForUser` runs inline and the team trophy check runs after the response.

## Why this shape

Strava disables a subscription after repeated failed acks, so the handler always returns 200 and only logs errors; awarding is wrapped so it can never fail the ack. One API call per new activity and no backfill keep the app inside Strava's rate limits at 300+ members.

## Steps

1. Subscription handshake (GET, verify token): `src/app/api/strava/webhook/route.ts:13`; created once by `scripts/create-webhook-subscription.mjs`.
2. Always-200 POST: `src/app/api/strava/webhook/route.ts:36`.
3. Ignore non-activity events and unknown athletes: `src/app/api/strava/webhook/route.ts:52`.
4. Delete path: `src/app/api/strava/webhook/route.ts:60`.
5. Token refresh then fetch: `src/lib/strava.ts:10`, `src/lib/strava.ts:70`.
6. Field mapping and upsert: `src/app/api/strava/webhook/route.ts:69`.
7. Awards: `src/app/api/strava/webhook/route.ts:95`, then `after(awardCurrentYearQuietly)` at line 102.

## If you change this

- **Hits:** [activity](../objects/data/activity.md) mapping, [award-trophies](award-trophies.md), Strava rate limits (any extra API call per event multiplies), the registered callback URL (outside the repo: Strava's subscription points at `APP_URL/api/strava/webhook`).
- **Does not hit:** [kudos](../objects/data/kudos.md) or races; [year-summary](../objects/data/year-summary.md) snapshots.

## Surfaces

| Surface | Role |
|---|---|
| Strava push subscription | caller |
| operator | registers it once with `npm run webhook:create` |

## See

- Objects: [user](../objects/data/user.md), [activity](../objects/data/activity.md)
- Source: [webhook route](../../src/app/api/strava/webhook/route.ts)
