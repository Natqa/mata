import { Check } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { PageHeader, PageShell } from '@/components/AppHeader'
import { Skeleton } from '@/components/ui/skeleton'
import { FavoriteButton } from '@/components/FavoriteButton'
import { StarRating } from '@/components/StarRating'
import { VideoThumb } from '@/components/Video'
import { listSessions } from '@/lib/api'
import { useFavorites } from '@/lib/favorites'
import { dateLabel } from '@/lib/format'
import { useT } from '@/lib/i18n'
import { glue } from '@/lib/typography'
import photo from '@/assets/historia-cieple.jpg'

export function HistoryPage() {
  const [sessions, setSessions] = useState(null)
  const { t, lang } = useT()
  const favorites = useFavorites()

  useEffect(() => {
    listSessions()
      .then(setSessions)
      .catch((err) => {
        toast.error(err.message)
        setSessions([])
      })
  }, [])

  const doneCount = sessions?.filter((s) => s.done_at).length ?? 0
  const ratings = sessions?.filter((s) => s.rating).map((s) => s.rating) ?? []
  const average = ratings.length ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1).replace('.', lang === 'pl' ? ',' : '.') : null

  return (
    <PageShell>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_466px]">
      <div className="flex min-w-0 flex-col gap-8">
      {/* Tytuł „Historia” przyklejony pod nawigacją (73 px); lista przewija się pod nim, więc ma tło */}
      <div className="sticky top-[73px] z-30 -mt-6 -mb-6 bg-[var(--uui-bg)] pt-6 pb-6">
      <PageHeader title={t('nav.history')}>
        {sessions?.length
          ? t('history.stats', { n: sessions.length, done: doneCount }) + (average ? t('history.average', { avg: average }) : '')
          : t('history.lead')}
      </PageHeader>
      </div>

      {!sessions ? (
        <div className="grid gap-3">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-[131px] rounded-xl bg-[var(--uui-thumb)]" />)}
        </div>
      ) : sessions.length === 0 ? (
        <div className="uui-panel flex flex-col items-start gap-4 p-8">
          <p className="text-sm text-[var(--uui-text-tertiary)]">{t('history.none')}</p>
          <Link to="/" className="uui-button uui-button-primary">{t('history.first')}</Link>
        </div>
      ) : (
        <ul className="uui-panel divide-y divide-[var(--uui-border-secondary)] overflow-hidden">
          {sessions.map((s) => (
            <li key={s.id} className="group relative grid grid-cols-[120px_1fr] items-center gap-4 p-3 transition-colors hover:bg-[var(--uui-bg-secondary)] sm:grid-cols-[176px_1fr_auto] sm:p-4 sm:pr-6">
              {/* miniatura z sercem „zapisane” jak w Katalogu (widać, gdy zapisane albo po najechaniu) */}
              <div className="relative z-10">
                <VideoThumb video={s.video} />
                {s.video && (
                  <FavoriteButton on={favorites.has(s.video.id)} onToggle={() => favorites.toggle(s.video.id)}
                    className="uui-favorite-reveal absolute top-2 right-2" />
                )}
              </div>
              <Link to={`/s/${s.id}`} className="flex min-w-0 flex-col gap-1 outline-none after:absolute after:inset-0 focus-visible:after:shadow-[inset_0_0_0_4px_var(--uui-ring)]">
                <span className="line-clamp-2 text-sm leading-5 font-semibold text-[var(--uui-text-primary)] sm:text-base sm:leading-6">
                  {s.video?.title ? glue(s.video.title) : t('history.videoGone')}
                </span>
                <span className="line-clamp-1 text-sm text-[var(--uui-text-tertiary)]">{t('q.open')}{s.mood}{t('q.close')}</span>
                <span className="text-sm text-[var(--uui-placeholder)]">{dateLabel(s.created_at)}</span>
              </Link>
              <div className="relative z-10 col-span-2 flex items-center justify-end gap-3 sm:col-span-1">
                {s.rating ? <StarRating value={s.rating} size="sm" /> : null}
                {/* zrobione: zielony znaczek; niezrobione bez oznaczenia; bez usuwania z historii */}
                {s.done_at ? (
                  <span className="uui-badge uui-badge-success">
                    <Check className="size-3" aria-hidden />
                    {t('session.done')}
                  </span>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
      </div>
      {/* Zdjęcie lekko ocieplone, zaokrąglone 24 px jak panel na ekranie logowania.
          Przyklejone (sticky): lista historii się przewija, a zdjęcie zaczyna się na wysokości listy (jak w Figmie 265:407: 98 px pod tytułem) i tam zostaje. */}
      <img src={photo} alt="" width={466} height={748}
        className="hidden aspect-[466/748] max-h-[calc(100svh-219px)] w-full rounded-3xl object-cover lg:sticky lg:top-[195px] lg:mt-[98px] lg:block lg:aspect-auto lg:h-[652px]" />
      </div>
    </PageShell>
  )
}
