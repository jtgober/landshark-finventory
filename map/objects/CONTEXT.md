# objects - the nouns: tables and shared rules

Two shelves, one card per noun, each copied from `../_templates/object.md`.

| Cluster | One card per | Index |
|---|---|---|
| `data/` | Prisma model in `prisma/schema.prisma` | [data/_index.md](data/_index.md) |
| `rules/` | pure `src/lib` module shared by several routes or pages | [rules/_index.md](rules/_index.md) |

## Inputs (to write or re-verify a card)

- Working: the owning source file named in the card's `entity:`
- Reference: `../_meta/schema.md`, `../_templates/object.md`

## Check

Every `verified` card has a `verified:` date and commit and at least one `path:line` citation that still points at the named code. Then `python -I map/_tools/index.py objects/data objects/rules processes` and `python -I map/_tools/links.py` both pass.
