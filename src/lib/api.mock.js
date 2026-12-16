// Tryb mock: to samo API co api.supabase.js, ale na localStorage.
// "AI" w trybie mock to proste dopasowanie słów kluczowych.

import { DEFAULT_CHANNELS, channelLabel } from '@/lib/channels'
import { currentUserId } from '@/lib/mock/auth'
import { SAMPLE_VIDEOS, delay, readDb, updateDb } from '@/lib/mock/store'
import { WEEK_PATTERNS } from '@/lib/challenge'

const withVideo = (db, s) => ({
  ...s,
  video: db.videos.find((v) => v.id === s.video_id) ?? null,
  alternatives: s.alternatives.map((a) => ({ ...a, video: db.videos.find((v) => v.id === a.video_id) ?? null })),
})

export async function listVideos() {
  await delay(150)
  return [...readDb().videos].sort((a, b) => b.published_at.localeCompare(a.published_at))
}

/** Mock: każdy kanał z listy dostaje swoją część przykładowych filmów. */
export async function syncVideos(channel) {
  await delay(500)
  const index = Math.max(0, DEFAULT_CHANNELS.findIndex((c) => channelLabel(c) === channelLabel(channel)))
  const channelTitle = `${channelLabel(channel).slice(1)} (przykład)`
  const rows = SAMPLE_VIDEOS.filter((v) => v.channel_index === index).map((v) => {
    const row = { ...v, channel_title: channelTitle }
    delete row.channel_index
    return row
  })
  updateDb((db) => {
    const ids = new Set(rows.map((r) => r.id))
    db.videos = [...db.videos.filter((v) => !ids.has(v.id)), ...rows]
  })
  return { count: rows.length, channelTitle }
}

export async function listSessions() {
  await delay(150)
  const userId = currentUserId()
  const db = readDb()
  return db.sessions
    .filter((s) => s.user_id === userId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((s) => withVideo(db, s))
}

export async function getSession(id) {
  await delay(100)
  const userId = currentUserId()
  const db = readDb()
  const s = db.sessions.find((x) => x.id === id && x.user_id === userId)
  if (!s) throw new Error('Nie znaleziono tej sesji.')
  return withVideo(db, s)
}

export async function setSessionDone(id, done) {
  const userId = currentUserId()
  updateDb((db) => {
    const s = db.sessions.find((x) => x.id === id && x.user_id === userId)
    if (s) s.done_at = done ? new Date().toISOString() : null
  })
}

export async function rateSession(id, { rating, note, videoId, doneAt }) {
  await delay(200)
  const userId = currentUserId()
  const now = new Date().toISOString()
  return updateDb((db) => {
    const s = db.sessions.find((x) => x.id === id && x.user_id === userId)
    if (!s) throw new Error('Nie znaleziono tej sesji.')
    Object.assign(s, { rating, rating_note: note || null, rated_video_id: videoId, rated_at: now, done_at: doneAt ?? now })
    const { rating_note, rated_video_id, rated_at, done_at } = s
    return { rating: s.rating, rating_note, rated_video_id, rated_at, done_at }
  })
}

export async function deleteSession(id) {
  const userId = currentUserId()
  updateDb((db) => {
    db.sessions = db.sessions.filter((x) => !(x.id === id && x.user_id === userId))
  })
}

const KEYWORDS = [
  [/stres|nerw|napię|niepok|spię|lęk/i, /stres|napięci|wycisz|rozluź/i],
  [/zmęcz|senn|bez sił|wyczerp|słab/i, /łagodn|regenera|yin|rozluź|spok/i],
  [/sen|zasn|wieczór|wieczor|bezsen/i, /snem|wieczor|zasn/i],
  [/energ|motyw|siła|silna|silny|wysił|dynam/i, /energi|dynamicz|siła|siłę|flow/i],
  [/kark|szyj|ramion|bark/i, /kark|ramion|bark/i],
  [/plecy|kręgosł|lędźw|krzyż/i, /kręgosłup|plecy|lędźw/i],
  [/biodr|pośladk/i, /biodr/i],
  [/rano|poranek|budz/i, /poran|start dnia|budz/i],
]

export async function recommend({ mood, maxMinutes }) {
  await delay(1200)
  const userId = currentUserId()
  const db = readDb()
  if (!db.videos.length) throw new Error('Katalog jest pusty. Najpierw pobierz filmy z kanału.')

  const fits = db.videos.filter((v) => !maxMinutes || v.duration_sec / 60 <= maxMinutes)
  const pool = fits.length ? fits : db.videos
  const scored = pool
    .map((v) => {
      const text = `${v.title} ${v.description}`
      const score = KEYWORDS.reduce((sum, [moodRe, videoRe]) => sum + (moodRe.test(mood) && videoRe.test(text) ? 1 : 0), 0)
      return { v, score }
    })
    .sort((a, b) => b.score - a.score || a.v.duration_sec - b.v.duration_sec)

  const [best, ...rest] = scored
  const reasonFor = (v, main) =>
    main
      ? `Tryb mock: „${v.title}” najlepiej pasuje słowami do Twojego opisu. Z prawdziwym AI dostaniesz tu osobiste uzasadnienie.`
      : `Zapasowa propozycja (${Math.round(v.duration_sec / 60)} min).`

  const session = {
    id: crypto.randomUUID(),
    user_id: userId,
    mood,
    max_minutes: maxMinutes || null,
    video_id: best.v.id,
    reason: reasonFor(best.v, true),
    alternatives: rest.slice(0, 2).map(({ v }) => ({ video_id: v.id, reason: reasonFor(v, false) })),
    model: 'mock',
    done_at: null,
    created_at: new Date().toISOString(),
  }
  updateDb((d) => d.sessions.push(session))
  return session
}

// ---------------------------------------------------------------- ulubione --

export async function listFavoriteIds() {
  await delay(100)
  const userId = currentUserId()
  return readDb()
    .favorites.filter((f) => f.user_id === userId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((f) => f.video_id)
}

export async function setFavorite(videoId, on) {
  await delay(100)
  const userId = currentUserId()
  updateDb((db) => {
    db.favorites = db.favorites.filter((f) => !(f.user_id === userId && f.video_id === videoId))
    if (on) db.favorites.push({ user_id: userId, video_id: videoId, created_at: new Date().toISOString() })
  })
}

// ---------------------------------------------------------------- wyzwania --
// Mock „AI”: partia ciała z tytułu/opisu, rotacja partii i rodzajów, bez powtórek w tygodniu.

const FOCUS_RE = [
  ['plecy', /plec|kręgosł|lędźw/i], ['kark i ramiona', /kark|szyj|bark/i], ['brzuch i core', /brzuch|core|centrum/i],
  ['biodra', /biodr/i], ['nogi i pośladki', /nogi|nóg|pośladk/i], ['rozciąganie', /rozciąg|stretch/i],
  ['relaks i oddech', /relaks|oddech|wycisz|snem|yin/i],
]
const focusOf = (v) => FOCUS_RE.find(([, re]) => re.test(`${v.title} ${v.description}`))?.[0] ?? (v.category === 'stretching' ? 'rozciąganie' : 'całe ciało')

const withChallengeVideos = (db, ch) => ch && ({ ...ch, days: ch.days.map((d) => ({ ...d, video: d.video_id ? db.videos.find((v) => v.id === d.video_id) ?? null : null })) })

export async function getChallenge() {
  await delay(150)
  const db = readDb()
  const mine = db.challenges.filter((c) => c.user_id === currentUserId() && !c.ended_at).sort((a, b) => b.created_at.localeCompare(a.created_at))
  return withChallengeVideos(db, mine[0] ?? null)
}

function pickFor(pool, used, prevFocus, prevCategory) {
  const fresh = pool.filter((v) => !used.has(v.id))
  const list = fresh.length ? fresh : pool
  return list.find((v) => focusOf(v) !== prevFocus && v.category !== prevCategory) ?? list.find((v) => focusOf(v) !== prevFocus) ?? list[0]
}

export async function createChallenge({ lengthDays, daysPerWeek, maxMinutes, goal }) {
  await delay(1400)
  const db = readDb()
  if (!db.videos.length) throw new Error('Katalog jest pusty. Najpierw pobierz filmy z kanału.')
  const fits = db.videos.filter((v) => !maxMinutes || v.duration_sec / 60 <= maxMinutes)
  const pool = [...(fits.length ? fits : db.videos)].sort(() => Math.random() - 0.5)
  const pattern = WEEK_PATTERNS[daysPerWeek] ?? WEEK_PATTERNS[5]
  const days = []
  let used = new Set()
  let prev = null
  for (let day = 1; day <= lengthDays; day++) {
    if ((day - 1) % 7 === 0) used = new Set()
    if (!pattern[(day - 1) % 7]) {
      days.push({ day, rest: true, video_id: null, focus: 'odpoczynek', reason: 'Dzień odpoczynku: ciało buduje formę, gdy odpoczywa.', done_at: null })
      continue
    }
    const v = pickFor(pool, used, prev && focusOf(prev), prev?.category)
    used.add(v.id)
    prev = v
    days.push({ day, rest: false, video_id: v.id, focus: focusOf(v), reason: `Tryb mock: dzień na ${focusOf(v)}, inny niż poprzedni.`, done_at: null })
  }
  const challenge = { id: crypto.randomUUID(), user_id: currentUserId(), length_days: lengthDays, days_per_week: daysPerWeek, max_minutes: maxMinutes || null, goal: goal || null, days, model: 'mock', ended_at: null, created_at: new Date().toISOString() }
  updateDb((d) => d.challenges.push(challenge))
  return withChallengeVideos(readDb(), challenge)
}

function updateChallenge(id, fn) {
  return updateDb((db) => {
    const ch = db.challenges.find((c) => c.id === id && c.user_id === currentUserId())
    if (!ch) throw new Error('Nie znaleziono wyzwania.')
    fn(ch, db)
    return withChallengeVideos(db, ch)
  })
}

export async function swapChallengeDay(challenge, dayNo) {
  await delay(900)
  return updateChallenge(challenge.id, (ch, db) => {
    const i = ch.days.findIndex((d) => d.day === dayNo)
    const near = ch.days.filter((d) => Math.abs(d.day - dayNo) === 1 && d.video_id).map((d) => d.focus)
    const used = new Set(ch.days.map((d) => d.video_id).filter(Boolean))
    const v = db.videos.filter((x) => !used.has(x.id) && !near.includes(focusOf(x)) && (!ch.max_minutes || x.duration_sec / 60 <= ch.max_minutes))[0]
      ?? db.videos.find((x) => x.id !== ch.days[i].video_id)
    ch.days[i] = { ...ch.days[i], video_id: v.id, focus: focusOf(v), reason: 'Tryb mock: zamiennik z inną partią ciała niż dni obok.', done_at: null }
  })
}

export async function setChallengeDayDone(challenge, dayNo, done) {
  await delay(100)
  return updateChallenge(challenge.id, (ch) => {
    ch.days = ch.days.map((d) => (d.day === dayNo ? { ...d, done_at: done ? new Date().toISOString() : null } : d))
  })
}

export async function endChallenge(challenge) {
  await delay(100)
  updateChallenge(challenge.id, (ch) => { ch.ended_at = new Date().toISOString() })
}

