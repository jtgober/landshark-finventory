---
type: process
status: verified
verified: 2026-12-27 @ f7e046d
title: strava-sign-in
description: Connect with Strava, OAuth via NextAuth, upsert the member and their tokens
consumes: []
produces: [../objects/data/user.md]
---

# strava-sign-in

A visitor connects Strava and becomes (or refreshes) a member.

## Input → Movement → Output

"Connect with Strava" runs NextAuth's OAuth flow against Strava with scope `read,activity:read`. On first sign-in of a session the `jwt` callback upserts the `User` by Strava athlete id with fresh tokens and profile. The JWT carries our `User.id`; the session exposes it as `session.user.id`.

## Why this shape

Tokens must be stored because the webhook acts for the member later with no session. A member may untick activity access on Strava's consent screen; sign-in still succeeds, but nothing syncs, so the granted `scope` is stored and the admin activity log flags it.

## Steps

1. Provider config, scope and endpoints: `src/lib/auth.ts:18`.
2. Upsert on sign-in: `src/lib/auth.ts:47`.
3. Session gets our id: `src/lib/auth.ts:82`; type in `src/types/next-auth.d.ts`.
4. Admin pages and APIs re-read `isAdmin` from the database: `src/lib/admin.ts:10`.
5. Missing activity scope is detected by `canReadActivities`: `src/lib/stravaScope.ts:7`.

## If you change this

- **Hits:** [user](../objects/data/user.md) columns (both upsert branches), every route that calls `getServerSession` and trusts `session.user.id`, Strava app callback domain (outside the repo).
- **Does not hit:** the webhook subscription (one per app, not per member).

## Surfaces

| Surface | Role |
|---|---|
| member | starts it from `/` (`ConnectButton`) |
| Strava | identity and tokens |

## See

- Objects: [user](../objects/data/user.md)
- Source: [auth.ts](../../src/lib/auth.ts)
