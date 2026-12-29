# How to walk the map - universes and name collisions

Start at [AGENTS.md](AGENTS.md), go to [effects](effects/CONTEXT.md) for a change or to a card for a question, and open the cited source line before editing. A card is first-order: it names what moves directly, not the whole waterfall.

## Universes

| Universe | Meaning here |
|---|---|
| **live** | In force. Implement and cite against these. |
| **leftover** | Still present, no longer the main path. `src/app/members/[id]/badges/page.tsx` (redirects to trophy-case). |
| **ghost** | Named, not wired. None found in `src/` at the verified commit. |

## Name collisions

Product words (what members see) and code names disagree. One home for each:

| Product word | Code name | Card |
|---|---|---|
| Trophy (lifetime, hexagon, in the Trophy Case) | `UserAchievement`, `ACHIEVEMENTS`, `src/lib/achievements.ts` | [achievement](objects/data/achievement.md) |
| Yearly trophy (medal: Century Rider, Road Warrior, Open Water Legend, Complete Athlete) | `UserYearlyBadge`, `YearlyBadgeType`, `src/lib/yearlyBadges.ts` | [yearly-trophy](objects/data/yearly-trophy.md) |
| Team Landshark trophy | `TeamTrophyAward`, `src/lib/teamTrophies.ts` | [team-trophy](objects/data/team-trophy.md) |
| Trophy Case | route `/members/[id]/trophy-case`; components still `BadgeShelf`, `BadgeArt` | [achievement](objects/data/achievement.md) |
| Badges (old word) | everything named `badge*` in code; UI says "trophy" since the rebrand | this table |
| Bike | sport category `ride`, badge type `RIDE` | [sport-category](objects/rules/sport-category.md) |
| Member | `User` | [user](objects/data/user.md) |
| Kudos (on this site) | `Kudos` table. Not Strava kudos; Strava's own counts are never stored | [kudos](objects/data/kudos.md) |
| Year in review | `AthleteYearSummary` when finalized, else computed live | [year-summary](objects/data/year-summary.md) |
| landshark-finventory (repo name) | the Landshark Triathlon Club site; no inventory code exists | none |

## Two clocks on every activity

`Activity.startDate` is the real UTC instant; `Activity.startDateLocal` is the athlete's wall clock stored as if UTC. Every period (dashboard, share card, trophies, summaries, exports, team) uses `startDateLocal` with UTC getters; "today" for the dashboard and share card is the club's day (`src/lib/clubTime.ts`), so weeks roll over at midnight Louisville time. Mixing them shifts activities across day and year boundaries. See [activity](objects/data/activity.md).

## Verification

Cards marked `verified` were checked against commit `f7e046d` on 2026-12-27. After a change to cited code, set the card to `stale` or re-verify it; a confident wrong citation is worse than a stale one.
