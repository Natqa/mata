// Dane z Supabase. Czytanie i zapis idą jako zalogowana osoba, więc RLS obowiązuje.
// Pobieranie filmów i sugestia AI idą przez Edge Function "yoga-ai",
// żeby klucze YouTube i OpenAI nigdy nie trafiły do przeglądarki.

import { FunctionsFetchError, FunctionsHttpError, FunctionsRelayError } from '@supabase/supabase-js'
import { tr } from '@/lib/i18n'
import { supabase } from '@/lib/supabase'

const FUNCTION_NAME = 'yoga-ai'
// sessions ma dwa klucze do videos (video_id i rated_video_id), więc trzeba wskazać, który.
const SESSION_SELECT = '*, video:videos!sessions_video_id_fkey(*)'

function check({ data, error }) {
  if (error) throw new Error(error.message)
  return data
}

async function invoke(action, params) {
  const { data, error } = await supabase.functions.invoke(FUNCTION_NAME, { body: { action, ...params } })
  if (!error) return data

  if (error instanceof FunctionsHttpError) {
    const status = error.context?.status
    const payload = await error.context?.json?.().catch(() => null)
    if (payload?.error) throw new Error(payload.error)
    if (status === 404) throw new Error(tr('err.notDeployed', { name: FUNCTION_NAME }))
    if (status === 401) throw new Error(tr('err.expired'))
    throw new Error(tr('err.server', { status }))
  }
  if (error instanceof FunctionsRelayError || error instanceof FunctionsFetchError) {
    throw new Error(tr('err.connect', { name: FUNCTION_NAME }))
  }
  throw error
}

/** Dokleja filmy do alternatyw (to jsonb, więc Supabase nie zrobi joina). */
async function attachAlternatives(sessions) {
  const ids = [...new Set(sessions.flatMap((s) => (s.alternatives ?? []).map((a) => a.video_id)))]
  if (!ids.length) return sessions
  const videos = check(await supabase.from('videos').select('*').in('id', ids))
  const byId = new Map(videos.map((v) => [v.id, v]))
  return sessions.map((s) => ({
    ...s,
    alternatives: (s.alternatives ?? []).map((a) => ({ ...a, video: byId.get(a.video_id) ?? null })),
  }))
}

export async function listVideos() {
  return check(await supabase.from('videos').select('*').order('published_at', { ascending: false }))
}

export function syncVideos(channel, only) {
  return invoke('sync-videos', { channel, ...(only ? { only } : {}) })
}

export async function listSessions() {
  const rows = check(await supabase.from('sessions').select(SESSION_SELECT).order('created_at', { ascending: false }))
  return attachAlternatives(rows)
}

export async function getSession(id) {
  const row = check(await supabase.from('sessions').select(SESSION_SELECT).eq('id', id).maybeSingle())
  if (!row) throw new Error(tr('session.notFound'))
  const [withAlts] = await attachAlternatives([row])
  return withAlts
}

export async function setSessionDone(id, done) {
  check(await supabase.from('sessions').update({ done_at: done ? new Date().toISOString() : null }).eq('id', id))
}

/** Zapisuje ocenę 1–5 i notatkę. Oceniony trening jest też oznaczany jako zrobiony. */
export async function rateSession(id, { rating, note, videoId, doneAt }) {
  const now = new Date().toISOString()
  return check(
    await supabase
      .from('sessions')
      .update({ rating, rating_note: note || null, rated_video_id: videoId, rated_at: now, done_at: doneAt ?? now })
      .eq('id', id)
      .select('rating, rating_note, rated_video_id, rated_at, done_at')
      .single(),
  )
}

export async function deleteSession(id) {
  check(await supabase.from('sessions').delete().eq('id', id))
}

export async function recommend({ mood, maxMinutes, lang }) {
  const { session } = await invoke('recommend', { mood, maxMinutes, lang })
  return session
}

// ---------------------------------------------------------------- ulubione --
// Tabela favorites (migracja 003_favorites.sql). RLS: każda osoba widzi tylko swoje.

export async function listFavoriteIds() {
  const rows = check(await supabase.from('favorites').select('video_id').order('created_at', { ascending: false }))
  return rows.map((r) => r.video_id)
}

export async function setFavorite(videoId, on) {
  if (on) {
    check(await supabase.from('favorites').upsert({ video_id: videoId }, { onConflict: 'user_id,video_id', ignoreDuplicates: true }))
  } else {
    check(await supabase.from('favorites').delete().eq('video_id', videoId))
  }
}

// ---------------------------------------------------------------- wyzwania --
// Tabela challenges (migracja 007_challenges.sql). Plan układa AI w funkcji yoga-ai.

async function attachChallengeVideos(ch) {
  if (!ch) return null
  const ids = [...new Set(ch.days.map((d) => d.video_id).filter(Boolean))]
  const videos = ids.length ? check(await supabase.from('videos').select('*').in('id', ids)) : []
  const byId = new Map(videos.map((v) => [v.id, v]))
  return { ...ch, days: ch.days.map((d) => ({ ...d, video: d.video_id ? byId.get(d.video_id) ?? null : null })) }
}

const plainDays = (days) => days.map(({ video, ...d }) => d) // eslint-disable-line no-unused-vars

export async function getChallenge() {
  const { data, error } = await supabase.from('challenges').select('*').is('ended_at', null).order('created_at', { ascending: false }).limit(1)
  if (error) {
    // brak tabeli (migracja 007 nieuruchomiona) → po prostu brak wyzwania
    if (/challenges/.test(error.message)) return null
    throw new Error(error.message)
  }
  return attachChallengeVideos(data?.[0] ?? null)
}

export async function createChallenge({ lengthDays, daysPerWeek, maxMinutes, goal, lang }) {
  const { challenge } = await invoke('plan-challenge', { lengthDays, daysPerWeek, maxMinutes, goal, lang })
  return attachChallengeVideos(challenge)
}

export async function swapChallengeDay(challenge, day, lang) {
  const { challenge: next } = await invoke('swap-challenge-day', { challengeId: challenge.id, day, lang })
  return attachChallengeVideos(next)
}

export async function setChallengeDayDone(challenge, day, done) {
  const days = plainDays(challenge.days).map((d) => (d.day === day ? { ...d, done_at: done ? new Date().toISOString() : null } : d))
  const row = check(await supabase.from('challenges').update({ days }).eq('id', challenge.id).select().single())
  return attachChallengeVideos(row)
}

export async function endChallenge(challenge) {
  check(await supabase.from('challenges').update({ ended_at: new Date().toISOString() }).eq('id', challenge.id))
}
