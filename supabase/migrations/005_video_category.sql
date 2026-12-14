-- Rodzaj treningu (joga / pilates / stretching) do filtra „Rodzaj” w Bibliotece.
-- Ocenia go AI przy pobieraniu filmów (Edge Function yoga-ai, sync-videos).
-- Uruchom w Supabase → SQL Editor, potem w Bibliotece kliknij „Odśwież filmy ze wszystkich kanałów”.

alter table public.videos
  add column if not exists category text check (category in ('joga', 'pilates', 'stretching'));
