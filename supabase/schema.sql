begin;
create table public.cats (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users on delete cascade default auth.uid(),
 name text not null, age text, breed text, quirks text,
 created_at timestamptz not null default now()
);
create table public.analyses (
 id uuid primary key default gen_random_uuid(),
 cat_id uuid not null references public.cats on delete cascade,
 context text, note text, mood text not null,
 pain_stress_score smallint not null check(pain_stress_score between 0 and 10),
 grimace_breakdown jsonb not null, explanation text not null, tip text not null,
 feedback boolean, created_at timestamptz not null default now()
);
create table public.dialect_entries (
 id uuid primary key default gen_random_uuid(),
 cat_id uuid not null references public.cats on delete cascade,
 sound text not null, meaning text not null, context text,
 created_at timestamptz not null default now()
);
-- Deny client access until authentication is wired up.
alter table public.cats enable row level security;
alter table public.analyses enable row level security;
alter table public.dialect_entries enable row level security;
-- Uncomment together to enable owner access. WITH CHECK defaults to USING for ALL.
-- create policy own_cats on public.cats for all to authenticated using (owner_id = auth.uid());
-- create policy own_logs on public.analyses for all to authenticated using (exists(select 1 from public.cats c where c.id = cat_id and c.owner_id = auth.uid()));
-- create policy own_words on public.dialect_entries for all to authenticated using (exists(select 1 from public.cats c where c.id = cat_id and c.owner_id = auth.uid()));
commit;
