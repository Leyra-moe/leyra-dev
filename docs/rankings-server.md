# Rankings: server setup for scoring v2

The Console section **Leaderboards** (`js/leaderboard-admin.mjs`) edits ranking profiles live. On the Dev preview it saves browser drafts. In production it calls the `admin` Edge Function with `section: 'rankings'`. This file describes what the server needs.

The guide for using the Console is the doc "Leyra Leaderboards – Anleitung".

## 1. Database

Run `docs/rankings-admin.sql` once in the Supabase SQL editor. It creates `ranking_profiles`, `ranking_profile_versions`, `ranking_scores`, the view `ranking_build_source` and the function `admin_rankings(p_user, p_operation, p_data)` (service role only).

**Adapt `ranking_build_source`** to the table that stores leaderboard builds (one row per build: `id`, `character`, `player_name`, `submitted_at`, `artifacts` in the site format, `display` with the table fields of the public board). Until then it returns no rows: saving works, but 0 builds are recalculated and the boards stay empty.

Seed the 40 current profiles:

```sh
node scripts/export-ranking-profiles-sql.mjs > seed.sql   # then run seed.sql in the SQL editor
```

Profiles marked `needs review` were converted automatically; check ER target and base CRIT Rate in the Console.

## 2. Scoring module

Copy `js/scoring-v2.mjs` into the function folder. It has no imports and runs unchanged in Deno.

```js
import { scoreBuild, rankRows, validateProfile, normalizeProfile } from './scoring-v2.mjs';
const { score, cv, points, reference } = scoreBuild(build, profile);
```

`build` is the shape the site already uses: `{ artifacts: { Flower: { mainStat: 'HP 4780', substats: [['CRIT Rate', '3.9%'], …] }, … } }`.

## 3. Endpoints in the `admin` function

Every call is `api('admin', { section: 'rankings', operation, … })` and must pass the existing Owner/Developer check first.

| operation | input | response |
| --- | --- | --- |
| `list` | – | `{ rows: [{ slug, character, mode, role, status, version, updatedAt, builds }] }` |
| `get` | `slug` | `{ ranking: { slug, character, mode, role, status, version, updatedAt, profile }, builds: [{ id, playerName, submittedAt, artifacts }] }` (latest 20) |
| `versions` | `slug` | `{ rows: [{ version, status, note, at }] }` newest first |
| `save` | `slug, character, mode, status, profile, note, baseVersion` | `{ version, recalculated }`; error `ranking_conflict` when `baseVersion` is not the stored version (0 = new) |
| `restore` | `slug, version` | `{ version, recalculated }` (stores the old profile as a new version) |
| `recalculate` | `slug` | `{ recalculated }` |

## 4. Edge Function

The `admin` handler sends `section: 'rankings'` to `rankingsRequest()` (rankings.mjs, next to administration.mjs). Reads (`list`, `get`, `versions`) use the read rate limit; `save`, `restore` and `recalculate` use the write limit. Saving validates the profile with `validateProfile()`, stores a new version through `admin_rankings`, then pages through the ranking's builds (500 at a time), scores them with `scoreBuild()` and writes `ranking_scores`.

New error codes: `ranking_conflict` (409, someone saved first) and `invalid_ranking_profile` (400).

### Public leaderboard

The site reads boards with the public action `rankings` (no sign-in). Add it to the `leyra` router next to the other public actions:

```js
import { publicRankingsRequest } from './rankings.mjs';
// …
if (body.action === 'rankings') return publicRankingsRequest(body, { rpc, send, failure });
```

| operation | input | response |
| --- | --- | --- |
| `boards` | – | `{ rows: [{ slug, character, mode, profile }] }`, active rankings only |
| `board` | `slug`, `offset` | `{ ranking, total, rows }`, 20 rows ordered by score, CV, submission; each row has the `display` fields plus `score`, `cv`, `rank`, `top`, `tier` |

Both call `public_rankings(p_operation, p_data)` (service role only). The old `build-score` action is no longer used by the site.

## 5. Dev preview

`leyra-org.github.io/leyra-dev` never writes. The editor loads `js/ranking-profiles-v2.mjs`, previews 30 fictional builds per ranking, stores drafts in `localStorage` (`leyra:ranking-profile-drafts`) and exports a profile as JSON for production.
