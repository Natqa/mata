-- Mata / Natilates: wyzwania (plan treningów na tydzień albo miesiąc, układany przez AI)
-- Wklej całość w Supabase → SQL Editor → New query → Run.
-- Można uruchomić ponownie.
--
-- days (jsonb): [{ day, rest, video_id, focus, reason, done_at }, …]
-- Każda osoba widzi i zmienia tylko swoje wyzwania.

create table if not exists public.challenges (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  length_days   int  not null check (length_days in (7, 30)),
  days_per_week int  not null check (days_per_week between 3 and 7),
  max_minutes   int,
  goal          text,
  days          jsonb not null default '[]'::jsonb,
  model         text,
  ended_at      timestamptz,
  created_at    timestamptz not null default now()
);

create index if not exists challenges_user_created on public.challenges (user_id, created_at desc);

alter table public.challenges enable row level security;

drop policy if exists "challenges_select_own" on public.challenges;
create policy "challenges_select_own" on public.challenges
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "challenges_insert_own" on public.challenges;
create policy "challenges_insert_own" on public.challenges
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists "challenges_update_own" on public.challenges;
create policy "challenges_update_own" on public.challenges
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "challenges_delete_own" on public.challenges;
create policy "challenges_delete_own" on public.challenges
  for delete to authenticated using (user_id = auth.uid());
