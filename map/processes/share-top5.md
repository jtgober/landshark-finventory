---
type: process
status: verified
verified: 2026-12-27 @ f7e046d
title: share-top5
description: a member asks for a 1080x1350 top-5 PNG plus a Facebook caption for the leaderboard period on screen
consumes: [../objects/data/activity.md, ../objects/data/user.md, ../objects/rules/leaderboard.md]
produces: []
---

# share-top5

The leaderboard on screen becomes a shareable image and caption.

## Input → Movement → Output

`ShareTop5` on the dashboard calls `/api/share/top5?sport=run|ride|swim|all&range=&offset=&by=`. The route rebuilds the same leaderboard, takes the top 5, fetches avatars server side (https public hosts only) and draws a PNG with `ImageResponse`. If drawing fails it retries without photos, then plain, and says so in `X-Share-Card-Degraded`.

## Why this shape

Facebook can't be pre-filled from a website, so members get an image and a caption to paste. Names are first name plus last initial because the card is public. The font and logo load from the site, falling back to disk (`src/lib/shareAssets.ts`), so the card still draws when one source fails.

## Steps

1. Params and auth: `src/app/api/share/top5/route.tsx:89`.
2. Same grouping as the dashboard: `src/app/api/share/top5/route.tsx:114`.
3. Avatar safety: `src/lib/avatarUrl.ts:6`, `src/lib/avatarFetch.ts:27`.
4. Render with fallbacks: `src/lib/renderShareCard.tsx:60`; layout `src/lib/shareCard.tsx`.
5. Caption text: `src/lib/shareTop5.ts:48`.

## If you change this

- **Hits:** [leaderboard](../objects/rules/leaderboard.md) parity with `/dashboard`, `public/fonts/LiberationSans-Bold.ttf` and `public/icons/icon-512.png` (loaded by path), tests `shareTop5.test.ts`, `renderShareCard.test.ts`, `avatarFetch.test.ts`, `avatarUrl.test.ts`.
- **Shares code with:** the club Year in Review card (`/api/share/club-year?year=`, `src/lib/clubYear.ts`, `ClubCard` in `src/lib/shareCard.tsx`), shown through the same `ShareTop5` dialog from `/team` and `/year-in-review/[year]`. It totals every member's year (distance by sport, hours, climbing, race starts, busiest month), has no photos, and falls back to plain if the font or logo breaks the render.
- **Also shares code with:** the club week and month totals card (`/api/share/club-totals?range=week|month&offset=`, `src/lib/clubTotals.ts`), drawn with the same `ClubCard` and opened from the Team Landshark box on `/dashboard` (Total tab). Its totals must match that box.
- **Does not hit:** the "Share site" dialog (`ShareSiteDialog.tsx`, `src/lib/shareSite.ts`), which shares only the site URL.

## Surfaces

| Surface | Role |
|---|---|
| members on the dashboard | request and post |

## See

- Objects: [leaderboard](../objects/rules/leaderboard.md)
- Source: [share route](../../src/app/api/share/top5/route.tsx)
