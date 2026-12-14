import { Heart, Loader2, Plus, RefreshCw } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { PageHeader, PageShell } from '@/components/AppHeader'
import { Skeleton } from '@/components/ui/skeleton'
import { FavoriteButton } from '@/components/FavoriteButton'
import { VideoThumb } from '@/components/Video'
import { listVideos, syncVideos } from '@/lib/api'
import { DEFAULT_CHANNELS, channelLabel } from '@/lib/channels'
import { useFavorites } from '@/lib/favorites'
import { isMockVideo, youtubeUrl } from '@/lib/format'

/** Ikona YouTube w stylu lucide (lucide nie ma już ikon marek). */
function YoutubeIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
      <path d="m10 15 5-3-5-3z" />
    </svg>
  )
}

/** Filmy z kanałów, z których AI wybiera trening. Tu też pobiera się je z YouTube. */
export function LibraryPage() {
  const [videos, setVideos] = useState(null)
  const [progress, setProgress] = useState(null) // np. "@bognayoga (2/3)"
  const [extra, setExtra] = useState('')
  const [params] = useSearchParams()
  // /biblioteka?lista=ulubione otwiera od razu listę ulubionych (link z powiadomienia)
  const [channelFilter, setChannelFilter] = useState(params.get('lista') === 'ulubione' ? 'favorites' : 'all')
  const favorites = useFavorites()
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
        const { count, skipped: notWorkouts = 0 } = await syncVideos(channel)
        total += count
        skipped += notWorkouts
      } catch (err) {
        failed.push(channelLabel(channel))
        toast.error(`${channelLabel(channel)}: ${err.message}`)
      }
    }
    setProgress(null)
    if (total || skipped) {
      toast(`Pobrano ${total} filmów z ćwiczeniami.${skipped ? ` Pominięto ${skipped} bez ćwiczeń (vlogi, rozmowy, zapowiedzi).` : ''}`)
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
  const shown =
    filter === 'all' ? videos
      : filter === 'favorites' ? videos?.filter((v) => favorites.has(v.id))
        : videos?.filter((v) => v.channel_title === filter)
  // zakładki: Wszystkie, Ulubione (gdy są), potem kanały
  const tabs = [['all', 'Wszystkie', videos?.length ?? 0], ...(favoriteCount ? [['favorites', 'Ulubione', favoriteCount]] : []),
    ...channelTitles.map(([title, count]) => [title, title, count])]
  const busy = Boolean(progress)

  return (
    <PageShell>
      <PageHeader title="Biblioteka">
        {videos?.length ? `${videos.length} filmów z ${channelTitles.length} kanałów. ` : ''}
        AI wybiera trening tylko z tych filmów.
      </PageHeader>

      <section className="uui-panel flex flex-col gap-4 p-4 sm:p-6">
        <div className="flex flex-col gap-1">
          <h2 className="uui-heading text-lg leading-7">Kanały na YouTube</h2>
          <p className="text-sm text-[var(--uui-text-tertiary)]">Filmy z tych kanałów trafiają do biblioteki.</p>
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
            aria-label="Link do innego kanału YouTube"
            value={extra}
            onChange={(e) => setExtra(e.target.value)}
            required
            placeholder="Dodaj inny kanał: https://www.youtube.com/@nazwa"
            className="uui-input"
          />
          <button type="submit" disabled={busy} className="uui-button uui-button-secondary">
            <Plus aria-hidden />
            Dodaj kanał
          </button>
        </form>
        <div>
          <button type="button" disabled={busy} onClick={() => sync(DEFAULT_CHANNELS)} className="uui-button uui-button-primary">
            {busy ? <Loader2 className="animate-spin" aria-hidden /> : <RefreshCw aria-hidden />}
            {busy ? `Pobieranie: ${progress}` : videos?.length ? 'Odśwież filmy ze wszystkich kanałów' : 'Pobierz filmy ze wszystkich kanałów'}
          </button>
        </div>
      </section>

      {(channelTitles.length > 1 || favoriteCount > 0) && (
        <div className="flex flex-wrap gap-1" role="tablist" aria-label="Filtr filmów">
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
        <p className="text-sm text-[var(--uui-text-tertiary)]">Brak filmów. Kliknij „Pobierz filmy ze wszystkich kanałów”.</p>
      ) : (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((v) => {
            const inner = (
              <>
                <VideoThumb video={v} />
                <span className="flex flex-col gap-1 px-1">
                  <span className="line-clamp-2 text-base leading-6 font-semibold text-[var(--uui-text-primary)]">{v.title}</span>
                  <span className="text-sm text-[var(--uui-text-tertiary)]">{v.channel_title}</span>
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
      )}
    </PageShell>
  )
}
