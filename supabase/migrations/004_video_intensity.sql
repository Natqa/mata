-- Intensywność fizyczna filmu (1 bardzo łagodna … 4 intensywna) do filtra w Bibliotece.
-- Ocenia ją AI przy pobieraniu filmów (Edge Function yoga-ai, sync-videos).
-- Uruchom w Supabase → SQL Editor, potem w Bibliotece kliknij „Odśwież filmy ze wszystkich kanałów”.

alter table public.videos
  add column if not exists intensity smallint check (intensity between 1 and 4);
