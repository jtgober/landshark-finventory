# Map schema - the closed list of card types

## Card types

| type | Lives in | Template | One card per |
|---|---|---|---|
| `object` | `objects/data/` | `_templates/object.md` | Prisma model (or a tight pair, e.g. Race + RaceSignup) |
| `object` | `objects/rules/` | `_templates/object.md` | pure `src/lib` module that more than one route or page depends on |
| `process` | `processes/` | `_templates/process.md` | movement that actually runs in production |

No other types. Pages, components and one-route helpers are not cards; they appear in the "Screens" table in `effects/CONTEXT.md`.

## Frontmatter

- `type`: `object` or `process`
- `cluster`: `data` or `rules` (objects only)
- `universe`: `live`, `leftover`, `ghost`
- `status`: `stub`, `verified`, `stale`
- `verified`: `YYYY-MM-DD @ <short commit>`, required when `status: verified`
- `entity`: owning source path (objects)
- `title`, `description`: used by `_tools/index.py`
- `consumes` / `produces`: relative links to object cards (processes)

## Conventions

- File names are kebab-case slugs.
- Citations are backticked `path:line`, paths from the repo root. The code wins over comments and over this map.
- Each card's "See" section links to source with a relative link, so `links.py` proves the file still exists.
- `_index.md` files are generated: `python -I map/_tools/index.py objects/data objects/rules processes`. Never hand-edit.
