# Guides: server-side permissions for a live launch

**Status:** design only. Nothing here is deployed. Leyra Dev simulates the workflow in the browser (`js/guide-store.mjs`, localStorage, demo roles). Production, the production database and real sign-in are unchanged.

The Dev frontend puts Guide Studio in the Account menu and routes it separately from the public Guides directory. The menu and direct route use the same local `canOpenGuideStudio` check (Creator, Reviewer, Owner). The public directory does not show writing or review shortcuts, even in the demo. This is not a real allowlist: the browser's Dev demo owner is not a verified account. For a live launch, return verified studio capabilities from the authenticated backend, authorize each draft/read/review request there, and never grant Console access just for having a Studio role.

The Dev demo already checks every action in its data layer, not only by hiding buttons. A live backend must enforce the same rules on the server, because anything in the browser can be bypassed.

## Roles

| Role | Can do |
| --- | --- |
| Anyone, no sign-in | Read published guides |
| Guide Creator | Create drafts, edit and discard **own** open drafts, submit own drafts, preview own drafts |
| Reviewer (explicitly granted) | See the review queue, preview drafts in review, publish or return with feedback. Never approves own drafts |
| Owner | Everything a Reviewer can do, including own drafts; grants and revokes roles |

Roles are granted per account in a table, never derived from client input or a JWT claim the client can set.

## Tables (Postgres / Supabase)

```sql
create type guide_role as enum ('guide_creator', 'guide_reviewer');
create type guide_draft_status as enum ('draft', 'in_review', 'changes_requested');

create table guide_roles (
  user_id uuid references auth.users on delete cascade,
  role guide_role not null,
  granted_by uuid not null references auth.users,
  granted_at timestamptz not null default now(),
  primary key (user_id, role)
);

-- One row per character; the live version readers see.
create table guides (
  slug text primary key check (slug ~ '^[a-z0-9-]{1,80}$'),
  character text not null,
  revision int not null check (revision > 0),
  content jsonb not null,
  author_id uuid not null references auth.users,
  reviewed_by uuid not null references auth.users,
  published_at timestamptz not null default now()
);

-- Every published revision, for history and rollback.
create table guide_revisions (like guides including all, primary key (slug, revision));

create table guide_drafts (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  base_revision int not null default 0,
  author_id uuid not null references auth.users,
  status guide_draft_status not null default 'draft',
  content jsonb not null,
  feedback text check (char_length(feedback) <= 2000),
  reviewer_id uuid references auth.users,
  updated_at timestamptz not null default now(),
  unique (slug, author_id)
);
```

## Row-level security

```sql
alter table guides enable row level security;
alter table guide_revisions enable row level security;
alter table guide_drafts enable row level security;
alter table guide_roles enable row level security;

create function has_guide_role(r guide_role) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from guide_roles where user_id = auth.uid() and role = r)
$$;
-- is_owner() already exists for the Console; reuse it.

-- Published guides: public read, no direct writes.
create policy guides_read on guides for select using (true);

-- Drafts: authors see their own; reviewers see the queue; Owner sees all.
create policy drafts_read on guide_drafts for select using (
  author_id = auth.uid() or is_owner()
  or (status = 'in_review' and has_guide_role('guide_reviewer'))
);
create policy drafts_insert on guide_drafts for insert with check (
  author_id = auth.uid() and status = 'draft'
  and (has_guide_role('guide_creator') or is_owner())
);
create policy drafts_update_own on guide_drafts for update using (
  author_id = auth.uid() and status in ('draft', 'changes_requested')
) with check (
  author_id = auth.uid() and status in ('draft', 'changes_requested')
);
create policy drafts_delete_own on guide_drafts for delete using (
  author_id = auth.uid() and status in ('draft', 'changes_requested')
);
-- guide_roles: readable by Owner only; changed only through an Owner RPC.
```

Status changes (`submit`, `request_changes`, `publish`) are **not** allowed through plain `update`. They go through `security definer` functions that check the caller:

- `submit_guide(draft_id)`: caller is the author, status is `draft` or `changes_requested`, content passes validation (character, summary, named playstyles, a team, a weapon, and at least one source with an `https` link and a game version). Sets `in_review`.
- `return_guide(draft_id, feedback)`: caller has `guide_reviewer` (and is not the author) or is Owner; status is `in_review`; feedback is not empty. Sets `changes_requested`.
- `publish_guide(draft_id)`: same caller rule as `return_guide`; status is `in_review`; validates again. In one transaction: copy the current `guides` row to `guide_revisions`, upsert `guides` with `revision + 1`, delete the draft. The previous version stays visible until this commit.
- `grant_guide_role(user_id, role)` / `revoke_guide_role(...)`: Owner only, logged to the existing audit log.

## Content safety

- `content` is rendered as text only. Links are limited to `https:` (and `http:`) URLs and open with `rel="noopener noreferrer"`.
- Validate size on the server (for example `pg_column_size(content) < 200000`) and cap list lengths, as the editor does.
- Rate-limit `submit_guide` per author.

## Client changes for launch

Replace the localStorage store with calls to these tables and RPCs, keep `can.*` in `guide-store.mjs` only for showing or hiding controls, and remove the Dev role switcher.
