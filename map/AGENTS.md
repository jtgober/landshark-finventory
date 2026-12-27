# Landshark map - where to look before you change the club site

A System map of this repo (the Landshark Triathlon Club site: Strava sign-in, webhook sync, leaderboards, trophies, admin exports). The code under `../src/` and `../prisma/` is the source of truth; this map cites it and never restates it.

## Where things live

| Folder | What it holds |
|---|---|
| [CONTEXT.md](CONTEXT.md) | how to walk the map, the three universes, and name collisions (read this second) |
| [objects/data/](objects/data/_index.md) | one card per database table (Prisma model) |
| [objects/rules/](objects/rules/_index.md) | one card per pure rule module in `src/lib` that several screens share |
| [processes/](processes/_index.md) | the movements that actually run: sign-in, activity sync, awarding, finalize, share, export |
| [effects/CONTEXT.md](effects/CONTEXT.md) | "I am changing X": which cards to open, and what lives outside the repo |
| `_meta/schema.md` | the closed list of card types and frontmatter keys |
| `_templates/` | blank cards: a new card is a copy |
| `_tools/` | `links.py` (every link resolves), `index.py` (rebuilds `_index.md`) |

## Route by task

| If you are | Open | Then stop at |
|---|---|---|
| changing a table or column | [effects](effects/CONTEXT.md), then that table's card | its "If you change this" |
| touching how activities arrive | [activity-sync](processes/activity-sync.md) | its Hits |
| adding or retuning a trophy | [award-trophies](processes/award-trophies.md) | its Hits |
| working on a page or route | [effects](effects/CONTEXT.md) "Screens" table | the cards it names |
| unsure what a word means | [CONTEXT.md](CONTEXT.md) "Name collisions" | the table |
| adding a card | copy `_templates/`, then `python -I map/_tools/index.py objects/data objects/rules processes` and `python -I map/_tools/links.py` | both pass |

## The one rule

Open the catalog and at most two cards. Do not read every card in `objects/`; the index exists so you don't have to.
