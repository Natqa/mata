import { Check, ExternalLink, RotateCcw, Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { PageShell } from '@/components/AppHeader'
import { FavoriteButton } from '@/components/FavoriteButton'
import { FullPageSpinner } from '@/components/FullPageSpinner'
import { RatingCard } from '@/components/RatingCard'
import { VideoPlayer, VideoThumb } from '@/components/Video'
import { getSession, setSessionDone } from '@/lib/api'
import { useFavorites } from '@/lib/favorites'
import { dateLabel, isMockVideo, minutes, youtubeUrl } from '@/lib/format'
import { cn } from '@/lib/utils'

/** Wynik doboru: główny film, uzasadnienie AI i dwie alternatywy do przełączenia. */
export function SessionPage() {
  const { id } = useParams()
  const [session, setSession] = useState(null)
  const [error, setError] = useState(null)
  const [activeId, setActiveId] = useState(null)
  const favorites = useFavorites()

  useEffect(() => {
    getSession(id)
      .then((s) => {
        setSession(s)
        // Po ocenie wracamy do filmu, który był oceniony.
        setActiveId(s.rated_video_id ?? s.video_id)
      })
      .catch((err) => setError(err.message))
  }, [id])

  if (error) {
    return (
      <PageShell>
        <p className="text-sm text-[var(--uui-error)]">{error}</p>
      </PageShell>
    )
  }
  if (!session) return <FullPageSpinner />

  const options = [
    { video: session.video, reason: session.reason, main: true },
    ...session.alternatives.map((a) => ({ video: a.video, reason: a.reason, main: false })),
  ].filter((o) => o.video)
  const active = options.find((o) => o.video.id === activeId) ?? options[0]
  const done = Boolean(session.done_at)

  async function toggleDone() {
    const next = !done
    try {
      await setSessionDone(session.id, next)
      setSession((s) => ({ ...s, done_at: next ? new Date().toISOString() : null }))
      toast(next ? 'Brawo! Trening zapisany jako zrobiony.' : 'Odznaczono.')
    } catch (err) {
      toast.error(err.message)
    }
  }

  if (!active) {
    return (
      <PageShell>
        <p className="text-sm text-[var(--uui-text-tertiary)]">Film z tej sesji nie jest już w bibliotece.</p>
      </PageShell>
    )
  }

  return (
    <PageShell>
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <section className="flex min-w-0 flex-col gap-6">
          <VideoPlayer video={active.video} />
          <div className="flex flex-col gap-1">
            <h1 className="uui-heading text-2xl leading-8">{active.video.title}</h1>
            <p className="text-base text-[var(--uui-text-tertiary)]">
              {minutes(active.video.duration_sec)} · {active.video.channel_title}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={toggleDone} className={`uui-button ${done ? 'uui-button-secondary' : 'uui-button-primary'}`}>
              <Check aria-hidden />
              {done ? 'Zrobione' : 'Oznacz jako zrobione'}
            </button>
            <FavoriteButton variant="button" on={favorites.has(active.video.id)} onToggle={() => favorites.toggle(active.video.id)} />
            {!isMockVideo(active.video.id) && (
              <a href={youtubeUrl(active.video.id)} target="_blank" rel="noreferrer" className="uui-button uui-button-secondary">
                <ExternalLink aria-hidden />
                Otwórz na YouTube
              </a>
            )}
            <Link to="/" className="uui-button uui-button-secondary">
              <RotateCcw aria-hidden />
              Dobierz jeszcze raz
            </Link>
          </div>
          <RatingCard
            key={session.rated_at ?? 'new'}
            session={session}
            video={active.video}
            onSaved={(saved) => setSession((s) => ({ ...s, ...saved }))}
          />
        </section>

        <aside className="uui-panel flex flex-col gap-5 self-start p-5">
          <div className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-[var(--uui-text-secondary)]">Twój nastrój</span>
            <p className="text-base font-medium text-[var(--uui-text-primary)]">„{session.mood}”</p>
            <p className="text-sm text-[var(--uui-text-tertiary)]">
              {dateLabel(session.created_at)}
              {session.max_minutes ? ` · do ${session.max_minutes} min` : ''}
            </p>
          </div>

          <div className="flex flex-col gap-2 rounded-lg border border-[var(--uui-border-secondary)] bg-[var(--uui-bg-secondary)] p-4">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--uui-text-secondary)]">
              <Sparkles className="size-4 text-[var(--uui-text-tertiary)]" aria-hidden />
              {active.main ? 'Dlaczego ten film' : 'Alternatywa'}
            </span>
            <p className="text-sm leading-5 text-[var(--uui-text-tertiary)]">{active.reason}</p>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-sm font-semibold text-[var(--uui-text-secondary)]">Propozycje</span>
            {options.map((o) => {
              const on = o.video.id === active.video.id
              return (
                <button
                  key={o.video.id}
                  type="button"
                  onClick={() => setActiveId(o.video.id)}
                  aria-pressed={on}
                  className={cn(
                    'grid grid-cols-[112px_1fr] items-center gap-3 rounded-lg border p-2 text-left transition-colors outline-none hover:bg-[var(--uui-bg-secondary)] focus-visible:shadow-[0_0_0_4px_var(--uui-ring)]',
                    on ? 'border-[var(--uui-border-secondary)] bg-[var(--uui-bg-secondary)]' : 'border-transparent',
                  )}
                >
                  <VideoThumb video={o.video} className="rounded-md" />
                  <span className="flex min-w-0 flex-col items-start gap-1">
                    <span className="line-clamp-2 text-sm leading-5 font-semibold text-[var(--uui-text-primary)]">{o.video.title}</span>
                    {o.main ? <span className="uui-badge">Wybór AI</span> : <span className="text-sm text-[var(--uui-text-tertiary)]">Alternatywa</span>}
                  </span>
                </button>
              )
            })}
          </div>
        </aside>
      </div>
    </PageShell>
  )
}
