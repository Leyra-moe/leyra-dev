# Rankings: server setup for scoring v2

The Console section **Leaderboards** (`js/leaderboard-admin.mjs`) edits ranking profiles live. On the Dev preview it saves browser drafts. In production it calls the `admin` Edge Function with `section: 'rankings'`. This file describes what the server needs.

The guide for using the Console is the doc "Leyra Leaderboards – Anleitung".

## 1. Tables

```sql
create table ranking_profiles (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  character text not null,
  mode text not null,
  status text not null default 'draft' check (status in ('draft','active','hidden')),
  profile jsonb not null,
  version int not null default 1,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users
);

create table ranking_profile_versions (
  id bigint generated always as identity primary key,
  profile_id uuid not null references ranking_profiles on delete cascade,
  version int not null,
  profile jsonb not null,
  status text not null,
  note text,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users,
  unique (profile_id, version)
);

alter table ranking_profiles enable row level security;
alter table ranking_profile_versions enable row level security;
-- No policies: only the Edge Function (service role) reads and writes.
```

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
| `save` | `slug, character, mode, status, profile, note, baseVersion` | `{ version, recalculated }`; throw `conflict` when `baseVersion` is not the stored version (0 = new) |
| `restore` | `slug, version` | `{ version, recalculated }` (stores the old profile as a new version) |
| `recalculate` | `slug` | `{ recalculated }` |

## 4. Handler template (Deno)

Adapt the table and column names of the build store (`leaderboard_entries` below is a placeholder).

```js
import { scoreBuild, validateProfile, normalizeProfile } from './scoring-v2.mjs';

export async function rankings(db, user, input) {
  const { operation, slug } = input;
  const one = async () => {
    const { data, error } = await db.from('ranking_profiles').select('*').eq('slug', slug).maybeSingle();
    if (error) throw error;
    return data;
  };

  if (operation === 'list') {
    const { data, error } = await db.from('ranking_profiles').select('slug,character,mode,status,version,updated_at').order('character');
    if (error) throw error;
    return { rows: data.map(r => ({ ...r, updatedAt: r.updated_at })) };
  }
  if (operation === 'get') {
    const ranking = await one();
    if (!ranking) throw new Error('Ranking not found.');
    const { data: builds } = await db.from('leaderboard_entries')
      .select('id, player_name, submitted_at, artifacts').eq('ranking_slug', slug).order('score', { ascending: false }).limit(20);
    return { ranking: { ...ranking, updatedAt: ranking.updated_at },
      builds: (builds ?? []).map(b => ({ id: b.id, playerName: b.player_name, submittedAt: b.submitted_at, artifacts: b.artifacts })) };
  }
  if (operation === 'versions') {
    const ranking = await one();
    const { data } = await db.from('ranking_profile_versions').select('version,status,note,created_at')
      .eq('profile_id', ranking.id).order('version', { ascending: false }).limit(50);
    return { rows: (data ?? []).map(v => ({ ...v, at: v.created_at })) };
  }
  if (operation === 'save' || operation === 'restore') {
    let ranking = await one(), profile, status, note;
    if (operation === 'restore') {
      const { data: old } = await db.from('ranking_profile_versions').select('*').eq('profile_id', ranking.id).eq('version', input.version).single();
      ({ profile, status } = old); note = `Restored v${input.version}`;
    } else {
      if ((ranking?.version ?? 0) !== input.baseVersion) throw new Error('conflict');
      profile = normalizeProfile(input.profile); status = input.status; note = input.note ?? '';
      const problems = validateProfile(profile);
      if (problems.length) throw new Error(problems.join(' '));
    }
    const version = (ranking?.version ?? 0) + 1;
    const row = { slug, character: input.character ?? ranking.character, mode: input.mode ?? ranking.mode, status, profile, version, updated_at: new Date().toISOString(), updated_by: user.id };
    const { data: saved, error } = await db.from('ranking_profiles').upsert(row, { onConflict: 'slug' }).select().single();
    if (error) throw error;
    await db.from('ranking_profile_versions').insert({ profile_id: saved.id, version, profile, status, note, created_by: user.id });
    return { version, recalculated: await recalculate(db, slug, profile) };
  }
  if (operation === 'recalculate') {
    const ranking = await one();
    return { recalculated: await recalculate(db, slug, ranking.profile) };
  }
  throw new Error('Unknown operation.');
}

async function recalculate(db, slug, profile) {
  let count = 0;
  for (let from = 0; ; from += 500) {
    const { data } = await db.from('leaderboard_entries').select('id, artifacts').eq('ranking_slug', slug).range(from, from + 499);
    if (!data?.length) return count;
    const updates = data.map(row => { const r = scoreBuild(row, profile); return { id: row.id, score: r.score, cv: r.cv, score_version: 'v2' }; });
    await db.from('leaderboard_entries').upsert(updates);
    count += updates.length;
  }
}
```

Public leaderboard reads then filter on `status = 'active'`, order by `score desc, cv desc, submitted_at asc`, and can use `rankRows()` for rank, top-% and tier.

## 5. Dev preview

`leyra-org.github.io/leyra-dev` never writes. The editor loads `js/ranking-profiles-v2.mjs`, previews 30 fictional builds per ranking, stores drafts in `localStorage` (`leyra:ranking-profile-drafts`) and exports a profile as JSON for production.
