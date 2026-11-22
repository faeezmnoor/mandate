<!-- layer: knowledge · status: living · generated: repository and git @ abc1234 · verified: 2026-10-06 -->
# Code map

Generated from the repository files and git history. Do not edit by hand: run `bun run scripts/gen-code-map.ts <project-root>` and commit the result.

## Folders

| Folder | Container | Files | Lines |
| --- | --- | --- | --- |
| packages/api | API server | 2 | 15 |
| packages/web | Web app | 1 | 4 |
| tools | - | 1 | 13 |

## packages/api

Container: API server

| Module | Lines | Exports |
| --- | --- | --- |
| `packages/api/src/routes.ts` | 2 | routes, allRoutes, boot |
| `packages/api/src/server.ts` | 13 | start, VERSION, Server, Handler, Options, default |

## packages/web

Container: Web app

| Module | Lines | Exports |
| --- | --- | --- |
| `packages/web/src/app.tsx` | 4 | render |

## tools

| Module | Lines | Exports |
| --- | --- | --- |
| `tools/export.py` | 13 | run, Exporter, main |

## Activity (informational, not checked)

Busiest files per folder by commits from 2026-07-08 to 2026-10-06. `--check` ignores everything from this heading on.

### packages/api

1. `packages/api/src/server.ts` (3 commits)

### packages/web

1. `packages/web/src/app.tsx` (2 commits)

### tools

1. `tools/export.py` (1 commit)
