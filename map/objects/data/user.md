---
type: object
cluster: data
universe: live
status: verified
verified: 2026-12-27 @ f7e046d
entity: prisma/schema.prisma
title: User
description: a club member, keyed by Strava athlete id, holding their Strava OAuth tokens and admin flag
---

# User

A club member ("member" in the UI), one row per connected Strava athlete: the `User` model.

## Why this shape

Every webhook event names a Strava athlete, not our id, so `stravaAthleteId` is unique and is how sync finds the member. The OAuth tokens live on the row because the webhook must fetch activity detail on the member's behalf with no session present. `isAdmin` is read from the database per request, not from the JWT, so promotions take effect without signing out.

## Shape

- `stravaAthleteId BigInt @unique`; profile fields (name, photo, city) refreshed on every sign-in and, through `profileCheckedAt`, at most daily after an activity syncs ([activity-sync](../../processes/activity-sync.md))
- `accessToken`, `refreshToken`, `tokenExpiresAt`, `scope` (comma separated, as Strava returns it)
- `isAdmin Boolean @default(false)`; `createdAt` is the join date (admin activity log, "club regular" trophy)

Citations: `prisma/schema.prisma:10`, `src/lib/auth.ts:50` (upsert on sign-in), `src/lib/admin.ts:10` (admin read per request), `src/lib/stravaScope.ts:7`

## Connected to

- **owns:** [activity](activity.md), [kudos](kudos.md) given, [race](race.md) signups and races created, [achievement](achievement.md), [yearly-trophy](yearly-trophy.md), [year-summary](year-summary.md). All cascade on delete except `Race.createdBy` (set null).
- **owned-by:** nothing. There is no delete path in the app.
- **joins:** [team-trophy](team-trophy.md) has no user column; holders are derived from activity.
- **looks-like-but-is-not:** the NextAuth session user. `session.user.id` is our `User.id` (cuid), set in the `jwt` callback, not the Strava id.

## If you change this

- **Hits:** [strava-sign-in](../../processes/strava-sign-in.md) (both upsert branches list every field), [activity-sync](../../processes/activity-sync.md) (lookup by `stravaAthleteId`, token refresh writes back), `src/types/next-auth.d.ts`. Name fields feed exports and share cards via `fullName` / `shortName` in `src/lib/leaderboard.ts:29`.
- **Does not hit:** [admin-export](../../processes/admin-export.md) token handling: exports never select tokens or Strava ids, keep it that way.

## Surfaces

| Surface | Role |
|---|---|
| sign-in (`src/lib/auth.ts`) | writes |
| token refresh (`src/lib/strava.ts`) | writes tokens |
| `/api/admin/admins` | writes `isAdmin` |
| members, admin pages, exports | read |

## See

- Source: [schema.prisma](../../../prisma/schema.prisma)
