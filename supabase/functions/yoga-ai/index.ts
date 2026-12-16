// Edge Function: yoga-ai
// Wklej cały plik w Supabase Dashboard → Edge Functions → (funkcja "yoga-ai") → Code.
//
// Request: POST { action, ...params }   (tylko dla zalogowanych)
//
//   action: "sync-videos"   { channel, only? }   tylko administratorka (app_metadata.role = "admin")   only: np. "pilates, joga, stretching" — z kanału tylko te rodzaje treningów
//     channel: link do kanału (https://www.youtube.com/@nazwa), "@nazwa" albo id "UC…".
//     Pobiera filmy z kanału przez YouTube Data API i zapisuje je w tabeli videos.
//     Pomija Shorts i filmy krótsze niż 3 minuty. Potem AI (OpenAI) sprawdza tytuł,
//     opis i długość i zostawia tylko filmy z ćwiczeniami (bez vlogów, rozmów, Q&A,
//     zapowiedzi), ocenia intensywność 1–4 (videos.intensity, migracja 004)
//     i rodzaj: joga / pilates / stretching (videos.category, migracja 005).
//     Odrzucone filmy, które były już w bazie, usuwa.
//     → { count, skipped, channelTitle }
//
//   action: "recommend"     { mood, maxMinutes?, lang? }   lang: "pl" (domyślnie) | "en" — język uzasadnień
//     AI (OpenAI) czyta opis nastroju i listę filmów, wybiera najlepszy trening
//     i dwa zapasowe. Wynik zapisuje się w tabeli sessions jako zalogowana osoba.
//     → { session }
//
//   action: "plan-challenge"  { lengthDays: 7|30, daysPerWeek: 3–7, maxMinutes?, goal?, lang? }
//     AI układa wyzwanie (tydzień albo miesiąc) z filmów w bibliotece i dba o różnorodność:
//     każdy dzień ma partię ciała (focus), ta sama partia nie wypada dwa dni z rzędu,
//     mieszają się joga / pilates / stretching, a intensywne dni przeplatają się z łagodnymi.
//     Dni odpoczynku dopełniają tydzień do 7. Zapis w tabeli challenges (migracja 007).
//     → { challenge }
//
//   action: "swap-challenge-day"  { challengeId, day, lang? }
//     AI podmienia trening jednego dnia na inny, z inną partią ciała niż dni obok.
//     → { challenge }
//
// Sekrety (Edge Functions → Secrets):
//   YOUTUBE_API_KEY  wymagany dla sync-videos
//   OPENAI_API_KEY   wymagany dla recommend i sync-videos (filtr „tylko ćwiczenia”)
//   OPENAI_MODEL     opcjonalny, domyślnie "gpt-6-luna"
// SUPABASE_URL, SUPABASE_ANON_KEY i SUPABASE_SERVICE_ROLE_KEY Supabase dodaje sam.

import { createClient, type SupabaseClient, type User } from 'npm:@supabase/supabase-js@2'

// ================================================================= helpers ==

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function requireEnv(name: string) {
  const value = Deno.env.get(name)
  if (!value) throw new HttpError(500, `Na serwerze brakuje sekretu ${name}.`)
  return value
}

/**
 * Skraca tekst do n znaków bez przecinania emoji (pół emoji psuje JSON wysyłany do OpenAI)
 * i usuwa osierocone połówki znaków, które mogły zostać w bazie.
 */
function cut(text: string | null | undefined, n: number) {
  return Array.from(text ?? '').slice(0, n).join('').replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '')
}

const OPENAI_MODEL = () => Deno.env.get('OPENAI_MODEL') || 'gpt-6-luna'

/** Sprawdza sesję. Zwrócony klient działa jako ta osoba, więc RLS obowiązuje. */
async function getUserClient(req: Request): Promise<{ supabase: SupabaseClient; user: User }> {
  const authHeader = req.headers.get('Authorization') ?? ''
  const token = authHeader.replace(/^Bearer\s+/i, '')
  if (!token) throw new HttpError(401, 'Zaloguj się, żeby korzystać z AI.')

  const supabase = createClient(requireEnv('SUPABASE_URL'), requireEnv('SUPABASE_ANON_KEY'), {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { data, error } = await supabase.auth.getUser(token)
  if (error || !data.user) throw new HttpError(401, 'Sesja wygasła. Zaloguj się ponownie.')
  return { supabase, user: data.user }
}

function adminClient() {
  return createClient(requireEnv('SUPABASE_URL'), requireEnv('SUPABASE_SERVICE_ROLE_KEY'), {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

// ============================================================= sync-videos ==

const YT = 'https://www.googleapis.com/youtube/v3'
const MAX_VIDEOS = 200
const MIN_DURATION_SEC = 180

async function yt(path: string, params: Record<string, string>) {
  const url = new URL(`${YT}/${path}`)
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v)
  url.searchParams.set('key', requireEnv('YOUTUBE_API_KEY'))
  const res = await fetch(url)
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    console.error('YouTube error', res.status, data)
    throw new HttpError(502, `YouTube: ${data?.error?.message ?? `błąd (${res.status})`}`)
  }
  return data
}

/** "https://www.youtube.com/@nazwa/videos" → { forHandle: "@nazwa" } itd. */
function parseChannel(input: string): Record<string, string> {
  const value = input.trim()
  const id = value.match(/(UC[\w-]{22})/)
  if (id) return { id: id[1] }
  const handle = value.match(/@([\w.\-]+)/)
  if (handle) return { forHandle: `@${handle[1]}` }
  const user = value.match(/youtube\.com\/(?:user|c)\/([\w.\-]+)/)
  if (user) return { forUsername: user[1] }
  if (/^[\w.\-]+$/.test(value)) return { forHandle: `@${value}` }
  throw new HttpError(400, 'Nie rozpoznaję kanału. Wklej link w formie https://www.youtube.com/@nazwa.')
}

/** ISO 8601 "PT1H2M3S" → sekundy */
function parseDuration(iso = '') {
  const m = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/)
  if (!m) return 0
  return Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0)
}

async function syncVideos(body: Record<string, unknown>) {
  const channelInput = String(body.channel ?? '')
  if (!channelInput.trim()) throw new HttpError(400, 'Podaj link do kanału.')

  const channels = await yt('channels', { part: 'snippet,contentDetails', ...parseChannel(channelInput) })
  const channel = channels.items?.[0]
  if (!channel) throw new HttpError(404, 'Nie znalazłam takiego kanału na YouTube.')
  const uploads = channel.contentDetails.relatedPlaylists.uploads

  // Id filmów z playlisty "uploads" (po 50 na stronę).
  const ids: string[] = []
  let pageToken = ''
  do {
    const page = await yt('playlistItems', {
      part: 'contentDetails',
      playlistId: uploads,
      maxResults: '50',
      ...(pageToken ? { pageToken } : {}),
    })
    for (const item of page.items ?? []) ids.push(item.contentDetails.videoId)
    pageToken = page.nextPageToken ?? ''
  } while (pageToken && ids.length < MAX_VIDEOS)

  // Szczegóły: tytuł, opis, długość.
  const rows = []
  for (let i = 0; i < ids.length; i += 50) {
    const details = await yt('videos', { part: 'snippet,contentDetails', id: ids.slice(i, i + 50).join(',') })
    for (const v of details.items ?? []) {
      const duration = parseDuration(v.contentDetails?.duration)
      if (duration < MIN_DURATION_SEC) continue // Shorts, zapowiedzi, transmisje w przyszłości
      const thumbs = v.snippet.thumbnails ?? {}
      rows.push({
        id: v.id,
        channel_id: channel.id,
        channel_title: channel.snippet.title,
        title: v.snippet.title,
        description: cut(v.snippet.description, 2000),
        duration_sec: duration,
        thumbnail_url: (thumbs.maxres ?? thumbs.high ?? thumbs.medium ?? thumbs.default)?.url ?? null,
        published_at: v.snippet.publishedAt,
        synced_at: new Date().toISOString(),
      })
    }
  }

  // Tylko filmy z ćwiczeniami: AI ocenia każdy film po tytule, opisie i długości
  // i od razu nadaje intensywność 1–4 (filtr w Bibliotece).
  const only = String(body.only ?? '').trim().slice(0, 200)
  const { rejected, intensity, category } = await classifyVideos(rows, only)
  const kept = rows
    .filter((r) => !rejected.has(r.id))
    .map((r) => ({ ...r, intensity: intensity.get(r.id) ?? null, category: category.get(r.id) ?? null }))

  const admin = adminClient()
  if (kept.length) {
    const { error } = await admin.from('videos').upsert(kept, { onConflict: 'id' })
    if (error) throw new HttpError(500, `Zapis filmów nie powiódł się: ${error.message}`)
  }
  // Odrzucone filmy, które trafiły do bazy przy wcześniejszym pobieraniu, usuwamy,
  // ale tylko te, których nikt nie ma w historii (sessions.video_id → on delete set null
  // wyczyściłoby film z czyjegoś treningu).
  if (rejected.size) {
    const ids = [...rejected]
    const { data: used } = await admin.from('sessions').select('video_id').in('video_id', ids)
    // ulubione też chronią film (favorites.video_id → on delete cascade usunąłby serduszko)
    const { data: faved } = await admin.from('favorites').select('video_id').in('video_id', ids)
    const inHistory = new Set([...(used ?? []), ...(faved ?? [])].map((s) => s.video_id))
    const removable = ids.filter((id) => !inHistory.has(id))
    if (removable.length) {
      const { error } = await admin.from('videos').delete().in('id', removable)
      if (error) console.warn('Nie usunięto odrzuconych filmów:', error.message)
    }
  }

  return { count: kept.length, skipped: rejected.size, channelTitle: channel.snippet.title }
}

const WORKOUT_FILTER_INSTRUCTIONS = `Przeglądasz filmy z kanałów YouTube instruktorek jogi, pilatesu i stretchingu.
Dla każdego filmu zdecyduj, czy to TRENING, czyli film, przy którym widz ćwiczy razem z prowadzącą od początku do końca.

TRENING (workout: true):
- praktyki jogi, pilatesu, stretchingu, mobilności, ćwiczeń siłowych, rozgrzewki, cool-downu,
- ćwiczenia na konkretną część ciała (kark, plecy, biodra itd.), poranne i wieczorne sesje,
- ćwiczenia oddechowe, w których widz aktywnie ćwiczy razem z prowadzącą,
- odcinki wyzwań i programów (np. „Dzień 3”), jeśli są praktyką do wspólnego ćwiczenia.

NIE TRENING (workout: false):
- vlogi, rozmowy, podcasty, wywiady, Q&A, opowieści, porady i teoria bez wspólnej praktyki,
- omówienia jednej pozycji lub techniki bez pełnej sekwencji do ćwiczenia,
- zapowiedzi, trailery, reklamy kursów, wyjazdów i produktów, ogłoszenia, relacje z wydarzeń,
- medytacje i relaksacje bez ruchu, przepisy, recenzje sprzętu.

Gdy nie masz pewności, a tytuł lub opis sugeruje wspólną praktykę, wybierz true.

Dla każdego filmu oceń też INTENSYWNOŚĆ FIZYCZNĄ (intensity, 1–4):
1 – bardzo łagodna: yin, joga restoratywna, relaks z ruchem, rozciąganie w leżeniu, praktyka przed snem,
2 – łagodna: spokojna hatha, slow flow, mobilność, łagodne rozciąganie, ćwiczenia na kark, plecy przy biurku,
3 – umiarkowana: vinyasa, pilates, flow z elementami siły, praktyka, przy której można się spocić,
4 – intensywna: power joga, dynamiczny i siłowy flow, trening całego ciała, cardio, wymagające balanse.
Oceniaj po tytule, opisie i długości; dla filmów workout: false wpisz 1.

Dla każdego filmu wybierz też RODZAJ (category), jeden z trzech:
- joga: joga każdego stylu (hatha, vinyasa, yin, flow, restoratywna, power joga),
- pilates: pilates, mata pilates, trening wzmacniający core w stylu pilatesu, barre,
- stretching: rozciąganie, mobilność, ćwiczenia rozluźniające bez praktyki jogi.
Gdy film łączy style, wybierz ten, który dominuje w tytule i opisie. Dla filmów workout: false wpisz joga.
Zwróć wynik dla każdego id z listy, bez pomijania.`

const WORKOUT_FILTER_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['videos'],
  properties: {
    videos: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'workout', 'intensity', 'category'],
        properties: {
          id: { type: 'string' },
          workout: { type: 'boolean' },
          intensity: { type: 'integer', enum: [1, 2, 3, 4] },
          category: { type: 'string', enum: ['joga', 'pilates', 'stretching'] },
        },
      },
    },
  },
}

const FILTER_BATCH = 50

/**
 * Ocena AI: id filmów, które nie są treningami (film, którego AI nie oceniło, zostaje)
 * oraz intensywność 1–4 i rodzaj (joga / pilates / stretching) każdego filmu.
 */
async function classifyVideos(rows: { id: string; title: string; description: string; duration_sec: number }[], only = '') {
  const rejected = new Set<string>()
  const intensity = new Map<string, number>()
  const category = new Map<string, string>()
  for (let i = 0; i < rows.length; i += FILTER_BATCH) {
    const batch = rows.slice(i, i + FILTER_BATCH)
    const list = batch
      .map((v) => {
        const desc = cut((v.description ?? '').replace(/\s+/g, ' '), 300)
        return `${v.id} | ${Math.round(v.duration_sec / 60)} min | ${v.title} | ${desc}`
      })
      .join('\n')
    const result = await openaiJson(
      (only
        ? `Z tego kanału zostaw TYLKO treningi typu: ${only}. Inne treningi (np. cardio, HIIT, trening siłowy, taniec, ćwiczenia z ciężarkami) oznacz workout: false.\n\n`
        : '') + `Filmy (id | długość | tytuł | opis):\n${list}`,
      WORKOUT_FILTER_INSTRUCTIONS,
      WORKOUT_FILTER_SCHEMA,
      'workout_filter',
    )
    const ids = new Set(batch.map((v) => v.id))
    for (const v of result.videos ?? []) {
      if (!ids.has(v.id)) continue
      if (v.workout === false) rejected.add(v.id)
      if (v.intensity >= 1 && v.intensity <= 4) intensity.set(v.id, v.intensity)
      if (['joga', 'pilates', 'stretching'].includes(v.category)) category.set(v.id, v.category)
    }
  }
  return { rejected, intensity, category }
}

// =============================================================== recommend ==

const PROMPT_VIDEOS = 300

const RECOMMEND_INSTRUCTIONS = `Jesteś ciepłą, rzeczową instruktorką jogi.
Dostajesz opis samopoczucia osoby i listę filmów z kilku polskich kanałów YouTube z jogą, pilatesem i stretchingiem.
Jeśli osoba prosi o konkretny rodzaj (np. pilates), wybieraj filmy tego rodzaju.
Wybierz JEDEN film, który najlepiej pasuje do jej nastroju, ciała i dostępnego czasu,
oraz dokładnie DWA inne filmy jako alternatywy (różne od głównego).
Jeśli to możliwe, weź alternatywy z innych kanałów niż główny film, żeby był wybór prowadzącej.

Zasady:
- Wybieraj tylko id z listy. Nie wymyślaj filmów.
- Jeśli podano limit minut, nie przekraczaj go (chyba że żaden film nie pasuje).
- Zmęczenie, stres, ból, słaby sen → łagodna, relaksująca, regenerująca praktyka.
- Dużo energii, motywacja, chęć wysiłku → dynamiczna praktyka, flow, siła.
- Konkretne dolegliwości (kark, plecy, biodra) → film na tę część ciała, jeśli jest.
- Zdrowie: przy ostrym bólu, urazie lub ciąży zaznacz w uzasadnieniu, by słuchać ciała i skonsultować się z lekarzem.

Oceny poprzednich treningów (jeśli są):
- Wysoko ocenione (4–5) mówią, jaki styl, prowadząca i długość tej osobie odpowiadają. Szukaj podobnych.
- Nisko ocenione (1–2) omijaj, chyba że nic innego nie pasuje. Przeczytaj notatki: mówią, co było nie tak.
- Ulubiony film możesz polecić ponownie, ale zwykle wybieraj coś nowego w podobnym stylu.
- Jeśli ocena wpłynęła na wybór, wspomnij o tym krótko w uzasadnieniu.
- Ulubione filmy mówią, co ta osoba lubi. Szukaj podobnych; sam ulubiony film poleć tylko, gdy wyraźnie pasuje do dzisiejszego nastroju.

Uzasadnienia pisz w języku podanym w polu „Język uzasadnień” (domyślnie po polsku), w drugiej osobie, 1–2 krótkie zdania, bez markdown.
Tytuły filmów zostawiaj w oryginale.
Gdy możesz, unikaj form zależnych od płci.`

const RECOMMEND_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['video_id', 'reason', 'alternatives'],
  properties: {
    video_id: { type: 'string' },
    reason: { type: 'string' },
    alternatives: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['video_id', 'reason'],
        properties: { video_id: { type: 'string' }, reason: { type: 'string' } },
      },
    },
  },
}

async function openaiJson(input: string, instructions = RECOMMEND_INSTRUCTIONS, schema: object = RECOMMEND_SCHEMA, name = 'recommendation') {
  const res = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${requireEnv('OPENAI_API_KEY')}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: OPENAI_MODEL(),
      instructions,
      input,
      text: { format: { type: 'json_schema', name, strict: true, schema } },
    }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    console.error('OpenAI error', res.status, data)
    throw new HttpError(502, `OpenAI: ${data?.error?.message ?? `błąd (${res.status})`}`)
  }
  const text = (data.output ?? [])
    .filter((item: { type: string }) => item.type === 'message')
    .flatMap((item: { content?: { type: string; text?: string }[] }) => item.content ?? [])
    .filter((p: { type: string }) => p.type === 'output_text')
    .map((p: { text: string }) => p.text)
    .join('')
  try {
    return JSON.parse(text)
  } catch {
    throw new HttpError(502, 'AI zwróciło nieczytelną odpowiedź. Spróbuj jeszcze raz.')
  }
}

type VideoRow = { id: string; title: string; channel_title: string | null }

/**
 * Ostatnie oceny tej osoby (RLS: tylko jej sesje), jako tekst do promptu.
 * Gdy migracja 002_ratings.sql nie jest uruchomiona, zwraca pusty tekst.
 */
async function ratingHistory(supabase: SupabaseClient, videos: VideoRow[]) {
  const { data, error } = await supabase
    .from('sessions')
    .select('rating, rating_note, rated_video_id, video_id, mood')
    .not('rating', 'is', null)
    .order('rated_at', { ascending: false })
    .limit(30)
  if (error) {
    console.warn('Ratings not loaded:', error.message)
    return ''
  }
  const byId = new Map(videos.map((v) => [v.id, v]))
  return (data ?? [])
    .map((s) => {
      const v = byId.get(s.rated_video_id ?? s.video_id)
      if (!v) return null
      const note = s.rating_note ? ` — notatka: "${cut(s.rating_note, 200)}"` : ''
      return `- ${s.rating}/5 | ${v.id} | ${v.channel_title} | ${v.title} | nastrój wtedy: "${cut(s.mood, 120)}"${note}`
    })
    .filter(Boolean)
    .join('\n')
}

/** Ulubione filmy tej osoby (RLS) jako tekst do promptu. Bez migracji 003 zwraca pusty tekst. */
async function favoriteList(supabase: SupabaseClient, videos: VideoRow[]) {
  const { data, error } = await supabase.from('favorites').select('video_id').limit(30)
  if (error) {
    console.warn('Favorites not loaded:', error.message)
    return ''
  }
  const byId = new Map(videos.map((v) => [v.id, v]))
  return (data ?? [])
    .map((f) => byId.get(f.video_id))
    .filter(Boolean)
    .map((v) => `- ${v!.id} | ${v!.channel_title} | ${v!.title}`)
    .join('\n')
}

async function recommend(body: Record<string, unknown>, supabase: SupabaseClient) {
  const mood = cut(String(body.mood ?? '').trim(), 1000)
  if (!mood) throw new HttpError(400, 'Napisz, jak się dziś czujesz.')
  const maxMinutes = Number(body.maxMinutes) > 0 ? Math.round(Number(body.maxMinutes)) : null
  const lang = body.lang === 'en' ? 'en' : 'pl'

  const { data: all, error } = await supabase
    .from('videos')
    .select('id, title, description, duration_sec, channel_title, intensity, category')
    .order('published_at', { ascending: false })
    .limit(MAX_VIDEOS * 5)
  if (error) throw new HttpError(500, error.message)
  if (!all?.length) throw new HttpError(409, 'Biblioteka jest pusta. Najpierw pobierz filmy z kanałów.')

  // Kilka kanałów to setki filmów. Najpierw odcinamy za długie (z 2 min zapasu),
  // potem bierzemy najnowsze, żeby lista zmieściła się w zapytaniu do AI.
  const fitting = maxMinutes ? all.filter((v) => (v.duration_sec ?? 0) <= (maxMinutes + 2) * 60) : all
  const videos = (fitting.length >= 3 ? fitting : all).slice(0, PROMPT_VIDEOS)

  const list = videos
    .map((v) => {
      const min = Math.round((v.duration_sec ?? 0) / 60)
      const desc = cut((v.description ?? '').replace(/\s+/g, ' '), 160)
      return `${v.id} | ${min} min | ${v.category ?? '?'} | ${v.intensity ? `intensywność ${v.intensity}/4` : 'intensywność ?'} | ${v.channel_title} | ${v.title} | ${desc}`
    })
    .join('\n')

  const ratings = await ratingHistory(supabase, all)
  const favorites = await favoriteList(supabase, all)

  const input = `Język uzasadnień: ${lang === 'en' ? 'angielski (English)' : 'polski'}
Samopoczucie: ${mood}
Limit czasu: ${maxMinutes ? `${maxMinutes} min` : 'brak'}

Oceny poprzednich treningów tej osoby (1–5):
${ratings || 'brak ocen'}

Ulubione filmy tej osoby (lubi ten styl i prowadzące):
${favorites || 'brak ulubionych'}

Filmy (id | długość | rodzaj | intensywność 1–4 | kanał | tytuł | opis):
${list}`

  const result = await openaiJson(input)
  const known = new Set(videos.map((v) => v.id))
  if (!known.has(result.video_id)) throw new HttpError(502, 'AI wybrało film spoza biblioteki. Spróbuj jeszcze raz.')
  const alternatives = (result.alternatives ?? [])
    .filter((a: { video_id: string }) => known.has(a.video_id) && a.video_id !== result.video_id)
    .slice(0, 2)

  const { data: session, error: insertError } = await supabase
    .from('sessions')
    .insert({
      mood,
      max_minutes: maxMinutes,
      video_id: result.video_id,
      reason: result.reason,
      alternatives,
      model: OPENAI_MODEL(),
    })
    .select()
    .single()
  if (insertError) throw new HttpError(500, insertError.message)

  return { session }
}

// ============================================================== wyzwania ==

// Partie ciała, z których AI wybiera „focus” dnia (ten sam zestaw zna aplikacja).
const FOCUSES = ['plecy', 'kark i ramiona', 'brzuch i core', 'biodra', 'nogi i pośladki', 'ramiona i klatka', 'całe ciało', 'rozciąganie', 'relaks i oddech']

const CHALLENGE_INSTRUCTIONS = `Jesteś trenerką jogi, pilatesu i stretchingu. Układasz WYZWANIE (plan na kolejne dni)
z filmów z listy. Dostajesz liczbę dni, ile dni w tygodniu ta osoba ćwiczy, limit minut i jej cel.

Zasady różnorodności (najważniejsze):
- Każdy dzień treningowy ma „focus”: dokładnie jedną partię ciała z listy: ${FOCUSES.join(', ')}.
  Focus oceń z tytułu i opisu filmu, nie zgaduj na ślepo.
- Ten sam focus nie może wypaść w dwa kolejne dni treningowe.
- W każdym tygodniu użyj co najmniej 4 różnych focusów (przy 3 dniach treningowych: 3 różnych).
- Mieszaj rodzaje: joga, pilates, stretching. Nie dawaj tego samego rodzaju trzy razy z rzędu.
- Przeplataj intensywność: po dniu z intensywnością 3–4 daj dzień łagodniejszy (1–2).
- Ten sam film nie może się powtórzyć w ciągu 7 dni. W miesiącu powtórz film najwyżej raz.
- Mieszaj prowadzące (kanały), jeśli to możliwe.
- Uwzględnij cel tej osoby: częściej wybieraj pasujące focusy, ale nie kosztem różnorodności.

Zasady planu:
- Zwróć dokładnie tyle dni, ile podano. Dzień 1 = pierwszy dzień wyzwania.
- W każdym tygodniu (dni 1–7, 8–14, …) dokładnie tyle dni treningowych, ile podano; pozostałe to odpoczynek (rest: true, video_id: "", focus: "odpoczynek").
- Odpoczynek rozkładaj równo, nie zbijaj wszystkich dni treningowych na początku tygodnia.
- Nie przekraczaj limitu minut (chyba że nic nie pasuje).
- Wybieraj tylko id z listy. Nie wymyślaj filmów.
- reason: 1 krótkie zdanie w języku podanym w polu „Język”, w drugiej osobie, co ten dzień robi dla ciała. Przy odpoczynku krótka zachęta do regeneracji. Bez markdown.
- Oceny i ulubione tej osoby traktuj jak przy pojedynczym polecaniu: lubiane style częściej, nisko ocenione rzadziej.
Gdy możesz, unikaj form zależnych od płci.`

const CHALLENGE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['days'],
  properties: {
    days: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['day', 'rest', 'video_id', 'focus', 'reason'],
        properties: {
          day: { type: 'integer' },
          rest: { type: 'boolean' },
          video_id: { type: 'string' },
          focus: { type: 'string' },
          reason: { type: 'string' },
        },
      },
    },
  },
}

const SWAP_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['video_id', 'focus', 'reason'],
  properties: { video_id: { type: 'string' }, focus: { type: 'string' }, reason: { type: 'string' } },
}

type ChallengeDay = { day: number; rest: boolean; video_id: string | null; focus: string; reason: string; done_at: string | null }

/** Filmy z biblioteki jako tekst do promptu (z limitem minut). */
async function videoListForPrompt(supabase: SupabaseClient, maxMinutes: number | null) {
  const { data: all, error } = await supabase
    .from('videos')
    .select('id, title, description, duration_sec, channel_title, intensity, category')
    .order('published_at', { ascending: false })
    .limit(MAX_VIDEOS * 5)
  if (error) throw new HttpError(500, error.message)
  if (!all?.length) throw new HttpError(409, 'Biblioteka jest pusta. Najpierw pobierz filmy z kanałów.')
  const fitting = maxMinutes ? all.filter((v) => (v.duration_sec ?? 0) <= (maxMinutes + 2) * 60) : all
  const videos = (fitting.length >= 10 ? fitting : all).slice(0, PROMPT_VIDEOS)
  const list = videos
    .map((v) => {
      const min = Math.round((v.duration_sec ?? 0) / 60)
      const desc = cut((v.description ?? '').replace(/\s+/g, ' '), 140)
      return `${v.id} | ${min} min | ${v.category ?? '?'} | ${v.intensity ? `intensywność ${v.intensity}/4` : 'intensywność ?'} | ${v.channel_title} | ${v.title} | ${desc}`
    })
    .join('\n')
  return { all, videos, list }
}

async function planChallenge(body: Record<string, unknown>, supabase: SupabaseClient) {
  const lengthDays = Number(body.lengthDays) === 30 ? 30 : 7
  const daysPerWeek = Math.min(7, Math.max(3, Math.round(Number(body.daysPerWeek) || 5)))
  const maxMinutes = Number(body.maxMinutes) > 0 ? Math.round(Number(body.maxMinutes)) : null
  const goal = cut(String(body.goal ?? '').trim(), 500)
  const lang = body.lang === 'en' ? 'en' : 'pl'

  const { all, videos, list } = await videoListForPrompt(supabase, maxMinutes)
  const ratings = await ratingHistory(supabase, all)
  const favorites = await favoriteList(supabase, all)

  const input = `Język: ${lang === 'en' ? 'angielski (English)' : 'polski'}
Liczba dni wyzwania: ${lengthDays}
Dni treningowe w tygodniu: ${daysPerWeek}
Limit czasu na trening: ${maxMinutes ? `${maxMinutes} min` : 'brak'}
Cel tej osoby: ${goal || 'ogólna forma, różnorodnie'}

Oceny poprzednich treningów (1–5):
${ratings || 'brak ocen'}

Ulubione filmy:
${favorites || 'brak ulubionych'}

Filmy (id | długość | rodzaj | intensywność 1–4 | kanał | tytuł | opis):
${list}`

  const result = await openaiJson(input, CHALLENGE_INSTRUCTIONS, CHALLENGE_SCHEMA, 'challenge')
  const known = new Set(videos.map((v) => v.id))
  const days: ChallengeDay[] = []
  for (let i = 1; i <= lengthDays; i++) {
    const d = (result.days ?? []).find((x: { day: number }) => x.day === i)
    const ok = d && !d.rest && known.has(d.video_id)
    days.push(ok
      ? { day: i, rest: false, video_id: d.video_id, focus: cut(d.focus, 40), reason: cut(d.reason, 300), done_at: null }
      : { day: i, rest: true, video_id: null, focus: 'odpoczynek', reason: cut(d?.reason ?? '', 300), done_at: null })
  }
  if (!days.some((d) => !d.rest)) throw new HttpError(502, 'AI nie ułożyło planu. Spróbuj jeszcze raz.')

  const { data: challenge, error } = await supabase
    .from('challenges')
    .insert({ length_days: lengthDays, days_per_week: daysPerWeek, max_minutes: maxMinutes, goal: goal || null, days, model: OPENAI_MODEL() })
    .select()
    .single()
  if (error) throw new HttpError(500, error.message.includes('challenges') ? 'Wyzwania nie są jeszcze włączone w Supabase (migracja 007).' : error.message)
  return { challenge }
}

async function swapChallengeDay(body: Record<string, unknown>, supabase: SupabaseClient) {
  const id = String(body.challengeId ?? '')
  const dayNo = Number(body.day)
  const lang = body.lang === 'en' ? 'en' : 'pl'
  const { data: ch, error } = await supabase.from('challenges').select('*').eq('id', id).single()
  if (error || !ch) throw new HttpError(404, 'Nie znaleziono wyzwania.')
  const days = ch.days as ChallengeDay[]
  const target = days.find((d) => d.day === dayNo)
  if (!target || target.rest) throw new HttpError(400, 'Ten dzień to odpoczynek.')

  const { videos, list } = await videoListForPrompt(supabase, ch.max_minutes)
  const near = days.filter((d) => Math.abs(d.day - dayNo) <= 3 && d.day !== dayNo && !d.rest)
  const used = days.filter((d) => d.video_id).map((d) => d.video_id)
  const input = `Język: ${lang === 'en' ? 'angielski (English)' : 'polski'}
Wymień trening dnia ${dayNo} wyzwania na INNY film.
Obecny film tego dnia (nie wybieraj go): ${target.video_id}, focus: ${target.focus}
Dni obok (focus nie może być taki sam jak w dniu bezpośrednio przed i po):
${near.map((d) => `- dzień ${d.day}: ${d.focus}`).join('\n') || 'brak'}
Filmy już użyte w wyzwaniu (unikaj): ${used.join(', ')}
Limit czasu: ${ch.max_minutes ? `${ch.max_minutes} min` : 'brak'}
Cel tej osoby: ${ch.goal || 'ogólna forma, różnorodnie'}

Filmy (id | długość | rodzaj | intensywność 1–4 | kanał | tytuł | opis):
${list}`
  const pick = await openaiJson(input, CHALLENGE_INSTRUCTIONS, SWAP_SCHEMA, 'swap')
  if (!videos.some((v) => v.id === pick.video_id) || pick.video_id === target.video_id) throw new HttpError(502, 'AI nie znalazło zamiennika. Spróbuj jeszcze raz.')
  const next = days.map((d) => (d.day === dayNo ? { ...d, video_id: pick.video_id, focus: cut(pick.focus, 40), reason: cut(pick.reason, 300), done_at: null } : d))
  const { data: challenge, error: upErr } = await supabase.from('challenges').update({ days: next }).eq('id', id).select().single()
  if (upErr) throw new HttpError(500, upErr.message)
  return { challenge }
}

// ================================================================== router ==

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  try {
    if (req.method !== 'POST') throw new HttpError(405, 'Użyj POST.')
    const { supabase, user } = await getUserClient(req)
    const body = await req.json().catch(() => ({}))

    switch (body.action) {
      case 'sync-videos':
        // Kanały i filmy w bazie zmienia tylko administratorka (rola nadana w Supabase, nie przez użytkownika).
        if (user.app_metadata?.role !== 'admin') throw new HttpError(403, 'Tylko administratorka może pobierać filmy z kanałów.')
        return json(await syncVideos(body))
      case 'recommend':
        return json(await recommend(body, supabase))
      case 'plan-challenge':
        return json(await planChallenge(body, supabase))
      case 'swap-challenge-day':
        return json(await swapChallengeDay(body, supabase))
      default:
        throw new HttpError(400, `Nieznana akcja: ${body.action}`)
    }
  } catch (err) {
    const status = err instanceof HttpError ? err.status : 500
    const message = err instanceof Error ? err.message : 'Nieznany błąd.'
    if (status >= 500) console.error(err)
    return json({ error: message }, status)
  }
})
