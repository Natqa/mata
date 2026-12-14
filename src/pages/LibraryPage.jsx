import { ChevronDown, Heart, Loader2, Plus, RefreshCw, Search, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { PageHeader, PageShell } from '@/components/AppHeader'
import { Skeleton } from '@/components/ui/skeleton'
import { FavoriteButton } from '@/components/FavoriteButton'
import { VideoThumb } from '@/components/Video'
import { listVideos, syncVideos } from '@/lib/api'
import { DEFAULT_CHANNELS, channelLabel, channelOnly } from '@/lib/channels'
import { useFavorites } from '@/lib/favorites'
import { isMockVideo, youtubeUrl } from '@/lib/format'
import { useT } from '@/lib/i18n'
import { useAuth } from '@/context/AuthContext'
import { isAdmin } from '@/lib/admin'

/** Ikona YouTube w stylu lucide (lucide nie ma już ikon marek). */
function YoutubeIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
      <path d="m10 15 5-3-5-3z" />
    </svg>
  )
}

// Przedziały długości (jak w katalogu Wytchnienie Studio): [od, do) w minutach
const CATEGORIES = ['joga', 'pilates', 'stretching']

const DURATIONS = [
  { key: '15', min: 0, max: 15 },
  { key: '30', min: 15, max: 30 },
  { key: '45', min: 30, max: 45 },
  { key: 'long', min: 45, max: Infinity },
]

/** Bez wielkości liter i polskich znaków, żeby „skret” znalazło „Skręty”. */
const fold = (text) => (text ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l')

/** Lista rozwijana w stylu Untitled UI (natywny select + chevron z Lucide). */
function FilterSelect({ id, label, value, onChange, children }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="uui-label">{label}</label>
      <div className="relative">
        <select id={id} value={value} onChange={(e) => onChange(e.target.value)}
          className="uui-input cursor-pointer appearance-none pr-10">
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 size-5 -translate-y-1/2 text-[var(--uui-placeholder)]" aria-hidden />
      </div>
    </div>
  )
}

/** Filmy z kanałów, z których AI wybiera trening. Tu też pobiera się je z YouTube. */
export function LibraryPage() {
  const [videos, setVideos] = useState(null)
  const [progress, setProgress] = useState(null) // np. "@oksa.pilatess (2/9)"
  const [extra, setExtra] = useState('')
  const [params] = useSearchParams()
  // /biblioteka?lista=ulubione otwiera od razu listę ulubionych (link z powiadomienia)
  const [channelFilter, setChannelFilter] = useState(params.get('lista') === 'ulubione' ? 'favorites' : 'all')
  const favorites = useFavorites()
  const { t } = useT()
  const { user } = useAuth()
  const admin = isAdmin(user)
  // filtry (zawsze widoczne): rodzaj, prowadząca, czas trwania, intensywność + wyszukiwanie
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [trainer, setTrainer] = useState('all')
  const [duration, setDuration] = useState('all')
  const [intensity, setIntensity] = useState('all')
  // „Zobacz” w powiadomieniu, kliknięte już na tej stronie, też przełącza na Ulubione
  const lista = params.get('lista')
  useEffect(() => {
    if (lista === 'ulubione') setChannelFilter('favorites')
  }, [lista])

  useEffect(() => {
    listVideos()
      .then(setVideos)
      .catch((err) => {
        toast.error(err.message)
        setVideos([])
      })
  }, [])

  /** Pobiera kanały po kolei. Błąd jednego kanału nie zatrzymuje pozostałych. */
  async function sync(channels) {
    let total = 0
    let skipped = 0
    const failed = []
    for (const [i, channel] of channels.entries()) {
      setProgress(`${channelLabel(channel)} (${i + 1}/${channels.length})`)
      try {
        const { count, skipped: notWorkouts = 0 } = await syncVideos(channel, channelOnly(channel))
        total += count
        skipped += notWorkouts
      } catch (err) {
        failed.push(channelLabel(channel))
        toast.error(`${channelLabel(channel)}: ${err.message}`)
      }
    }
    setProgress(null)
    if (total || skipped) {
      toast(t('library.synced', { n: total }) + (skipped ? t('library.skipped', { n: skipped }) : ''))
    }
    if (failed.length < channels.length) setVideos(await listVideos())
    return failed.length === 0
  }

  async function handleExtra(event) {
    event.preventDefault()
    if (await sync([extra.trim()])) setExtra('')
  }

  const channelTitles = useMemo(() => {
    const counts = new Map()
    for (const v of videos ?? []) counts.set(v.channel_title, (counts.get(v.channel_title) ?? 0) + 1)
    return [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]))
  }, [videos])

  const favoriteCount = videos?.filter((v) => favorites.has(v.id)).length ?? 0
  // po usunięciu ostatniego ulubionego zakładka znika, więc wracamy do „Wszystkie”
  const filter = channelFilter === 'favorites' && !favoriteCount && favorites.ready && videos ? 'all' : channelFilter
  const inList = filter === 'favorites' ? videos?.filter((v) => favorites.has(v.id)) : videos
  const range = DURATIONS.find((d) => d.key === duration)
  const words = fold(query).split(/\s+/).filter(Boolean)
  const shown = inList?.filter((v) => {
    if (category !== 'all' && v.category !== category) return false
    if (trainer !== 'all' && v.channel_title !== trainer) return false
    if (range) { const min = (v.duration_sec ?? 0) / 60; if (min < range.min || min >= range.max) return false }
    if (intensity !== 'all' && String(v.intensity) !== intensity) return false
    if (words.length) { const hay = fold(`${v.title} ${v.channel_title} ${v.description}`); if (!words.every((w) => hay.includes(w))) return false }
    return true
  })
  // liczba filmów przy każdej opcji (z listy Wszystkie/Ulubione); puste opcje są wyszarzone
  const countBy = (fn) => (inList ?? []).filter(fn).length
  const durationCount = (d) => countBy((v) => { const m = (v.duration_sec ?? 0) / 60; return m >= d.min && m < d.max })
  const activeFilters = [category, trainer, duration, intensity].filter((f) => f !== 'all').length
  const filtering = activeFilters > 0 || words.length > 0
  function clearFilters() {
    setQuery(''); setCategory('all'); setTrainer('all'); setDuration('all'); setIntensity('all')
  }
  // zakładki: Wszystkie i Ulubione (gdy są); prowadzące są w filtrach
  const tabs = [['all', t('library.all'), videos?.length ?? 0], ...(favoriteCount ? [['favorites', t('library.favorites'), favoriteCount]] : [])]
  const busy = Boolean(progress)

  return (
    <PageShell>
      <PageHeader title={t('nav.library')}>
        {videos?.length ? t('library.count', { n: videos.length, c: channelTitles.length }) : ''}
        {t('library.lead')}
      </PageHeader>

      {/* Kanały i pobieranie filmów widzi tylko administratorka */}
      {admin && (
      <section className="uui-panel flex flex-col gap-4 p-4 sm:p-6">
        <div className="flex flex-col gap-1">
          <h2 className="uui-heading text-lg leading-7">{t('library.channels')}</h2>
          <p className="text-sm text-[var(--uui-text-tertiary)]">{t('library.channelsLead')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {DEFAULT_CHANNELS.map((c) => (
            <a key={c} href={c} target="_blank" rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--uui-border)] bg-[var(--uui-bg)] py-1 pr-2.5 pl-2 text-sm font-medium text-[var(--uui-text-secondary)] outline-none hover:bg-[var(--uui-bg-secondary)] focus-visible:shadow-[0_0_0_4px_var(--uui-ring)]">
              <YoutubeIcon className="size-4 text-[var(--uui-placeholder)]" aria-hidden />
              {channelLabel(c)}
            </a>
          ))}
        </div>
        <form onSubmit={handleExtra} className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            aria-label={t('library.addLabel')}
            value={extra}
            onChange={(e) => setExtra(e.target.value)}
            required
            placeholder={t('library.addPlaceholder')}
            className="uui-input"
          />
          <button type="submit" disabled={busy} className="uui-button uui-button-secondary">
            <Plus aria-hidden />
            {t('library.add')}
          </button>
        </form>
        <div>
          <button type="button" disabled={busy} onClick={() => sync(DEFAULT_CHANNELS)} className="uui-button uui-button-primary">
            {busy ? <Loader2 className="animate-spin" aria-hidden /> : <RefreshCw aria-hidden />}
            {busy ? t('library.fetching', { p: progress }) : videos?.length ? t('library.refresh') : t('library.fetch')}
          </button>
        </div>
      </section>
      )}

      {/* Filtry i wyszukiwanie, zawsze widoczne (wzór: katalog Wytchnienie Studio) */}
      {videos?.length > 0 && (
        <section className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-[repeat(4,minmax(0,1fr))_280px]" aria-label={t('library.filters')}>
          <FilterSelect id="f-category" label={t('library.category')} value={category} onChange={setCategory}>
            <option value="all">{t('library.any')}</option>
            {CATEGORIES.map((c) => {
              const n = countBy((v) => v.category === c)
              return <option key={c} value={c} disabled={!n}>{t('library.categories')[c]} ({n})</option>
            })}
          </FilterSelect>
          <FilterSelect id="f-trainer" label={t('library.trainer')} value={trainer} onChange={setTrainer}>
            <option value="all">{t('library.any')}</option>
            {channelTitles.map(([title]) => {
              const n = countBy((v) => v.channel_title === title)
              return <option key={title} value={title} disabled={!n}>{title} ({n})</option>
            })}
          </FilterSelect>
          <FilterSelect id="f-duration" label={t('library.duration')} value={duration} onChange={setDuration}>
            <option value="all">{t('library.any')}</option>
            {DURATIONS.map((d) => {
              const n = durationCount(d)
              return <option key={d.key} value={d.key} disabled={!n}>{t(`library.duration.${d.key}`)} ({n})</option>
            })}
          </FilterSelect>
          <FilterSelect id="f-intensity" label={t('library.intensity')} value={intensity} onChange={setIntensity}>
            <option value="all">{t('library.any')}</option>
            {[1, 2, 3, 4].map((n) => {
              const count = countBy((v) => v.intensity === n)
              return <option key={n} value={n} disabled={!count}>{'★'.repeat(n) + '☆'.repeat(4 - n)} {t('library.intensityLabels')[n]} ({count})</option>
            })}
          </FilterSelect>
          <div className="relative sm:col-span-2 lg:col-span-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-[var(--uui-placeholder)]" aria-hidden />
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)}
              aria-label={t('library.search')} placeholder={t('library.searchPlaceholder')}
              className="uui-input pl-[42px]" />
          </div>
        </section>
      )}

      {favoriteCount > 0 && (
        <div className="flex flex-wrap gap-1" role="tablist" aria-label={t('library.filter')}>
          {tabs.map(([key, label, count]) => {
            const on = filter === key
            return (
              <button key={key} type="button" role="tab" aria-selected={on} onClick={() => setChannelFilter(key)}
                className="uui-nav-item uui-tab gap-2 px-3 py-2 font-semibold">
                {key === 'favorites' && <Heart className="size-4 fill-[var(--uui-favorite)] text-[var(--uui-favorite)]" aria-hidden />}
                {label}
                <span className="uui-badge">{count}</span>
              </button>
            )
          })}
        </div>
      )}

      {!videos ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="aspect-video rounded-xl bg-[var(--uui-thumb)]" />)}
        </div>
      ) : videos.length === 0 ? (
        <p className="text-sm text-[var(--uui-text-tertiary)]">{t(admin ? 'library.empty' : 'library.emptyUser')}</p>
      ) : (
        <>
        {filtering && (
          <div className="flex flex-wrap items-center gap-3 text-sm text-[var(--uui-text-tertiary)]" role="status">
            {t('library.found', { n: shown.length })}
            <button type="button" onClick={clearFilters}
              className="inline-flex items-center gap-1 rounded-sm font-semibold text-[var(--uui-text-secondary)] outline-none hover:underline focus-visible:shadow-[0_0_0_4px_var(--uui-ring)]">
              <X className="size-4" aria-hidden />
              {t('library.clear')}
            </button>
          </div>
        )}
        {shown.length === 0 && <p className="text-sm text-[var(--uui-text-tertiary)]">{t('library.noMatch')}</p>}
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((v) => {
            const inner = (
              <>
                <VideoThumb video={v} />
                <span className="flex flex-col gap-1 px-1">
                  <span className="line-clamp-2 text-base leading-6 font-semibold text-[var(--uui-text-primary)]">{v.title}</span>
                  <span className="text-sm text-[var(--uui-text-tertiary)]">
                    {v.channel_title}
                    {v.category ? ` · ${t('library.categories')[v.category]}` : null}
                    {v.intensity ? <> · <span title={t('library.intensity')}>{t('library.intensityLabels')[v.intensity]}</span></> : null}
                  </span>
                </span>
              </>
            )
            return (
              <li key={v.id} className="uui-panel group relative p-3 pb-4">
                {isMockVideo(v.id) ? (
                  <div className="flex flex-col gap-4">{inner}</div>
                ) : (
                  <a href={youtubeUrl(v.id)} target="_blank" rel="noreferrer" className="flex flex-col gap-4 rounded-lg outline-none focus-visible:shadow-[0_0_0_4px_var(--uui-ring)]">
                    {inner}
                  </a>
                )}
                {/* poza linkiem do YouTube, żeby klik w serce nie otwierał filmu */}
                <FavoriteButton on={favorites.has(v.id)} onToggle={() => favorites.toggle(v.id)} className="uui-favorite-reveal absolute top-5 right-5" />
              </li>
            )
          })}
        </ul>
        </>
      )}
    </PageShell>
  )
}
