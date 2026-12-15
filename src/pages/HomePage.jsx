import { Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { PageShell } from '@/components/AppHeader'
import { BallOverlay } from '@/components/FullPageSpinner'
import { listVideos, recommend } from '@/lib/api'
import { useT } from '@/lib/i18n'
import photo from '@/assets/dobierz-cieple.jpg'

const TIME_OPTIONS = [15, 30, 45, 0] // 0 = bez limitu

export function HomePage() {
  const navigate = useNavigate()
  const { t, lang } = useT()
  const [mood, setMood] = useState('')
  const [maxMinutes, setMaxMinutes] = useState(30)
  const [busy, setBusy] = useState(false)
  const [videoCount, setVideoCount] = useState(null)

  useEffect(() => {
    listVideos()
      .then((v) => setVideoCount(v.length))
      .catch((err) => toast.error(err.message))
  }, [])

  function addChip(text) {
    setMood((m) => (m.trim() ? `${m.trim().replace(/[.,]$/, '')}, ${text.toLowerCase()}` : text))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!mood.trim()) return
    setBusy(true)
    try {
      const session = await recommend({ mood: mood.trim(), maxMinutes, lang })
      navigate(`/s/${session.id}`)
    } catch (err) {
      toast.error(err.message)
      setBusy(false)
    }
  }

  const emptyLibrary = videoCount === 0

  return (
    <PageShell>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_466px]">
      {/* tytuł na tej samej wysokości i od tej samej krawędzi co na innych stronach (np. Zapisane) */}
      <section className="mx-auto flex w-full max-w-[720px] flex-col gap-8 lg:mx-0">
        <div className="flex flex-col gap-2">
          <h1 className="uui-page-title">{t('home.title')}</h1>
          <p className="text-base text-[var(--uui-text-tertiary)]">{t('home.lead')}</p>
        </div>

        {emptyLibrary && (
          <p className="rounded-lg border border-[var(--uui-border-secondary)] bg-[var(--uui-bg-secondary)] p-4 text-sm leading-5 text-[var(--uui-text-tertiary)]">
            {t('home.empty')}{' '}
            <Link to="/katalog" className="font-semibold text-[var(--uui-text-secondary)] underline underline-offset-4">{t('home.emptyLink')}</Link>{t('home.emptyAfter')}
          </p>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-8">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="mood" className="uui-label">{t('home.mood')}</label>
              <textarea
                id="mood"
                value={mood}
                onChange={(e) => setMood(e.target.value)}
                maxLength={1000}
                placeholder={t('home.moodPlaceholder')}
                className="uui-textarea min-h-[128px]"
              />
            </div>
            <div className="flex flex-wrap gap-1.5" aria-label={t('home.chips')}>
              {t('home.chipList').map((chip) => (
                <button key={chip} type="button" onClick={() => addChip(chip)} className="uui-button uui-button-secondary uui-chip">
                  {chip}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span id="time-label" className="uui-label">{t('home.time')}</span>
            <div className="inline-flex w-fit overflow-hidden rounded-lg border border-[var(--uui-border)] shadow-[var(--uui-shadow-xs)]" role="radiogroup" aria-labelledby="time-label">
              {TIME_OPTIONS.map((value, i) => {
                const on = maxMinutes === value
                return (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setMaxMinutes(value)}
                    className={`h-10 px-4 text-sm font-semibold outline-none transition-colors focus-visible:z-10 focus-visible:shadow-[inset_0_0_0_2px_var(--uui-border)] ${i ? 'border-l border-[var(--uui-border)]' : ''} ${on ? 'bg-[var(--uui-bg-secondary)] text-[var(--uui-text-primary)]' : 'bg-[var(--uui-bg)] text-[var(--uui-text-secondary)] hover:bg-[var(--uui-bg-secondary)]'}`}
                  >
                    {value ? t('home.upTo', { n: value }) : t('home.noLimit')}
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <button type="submit" disabled={busy || !mood.trim() || emptyLibrary} className="uui-button uui-button-primary uui-button-lg">
              <Sparkles aria-hidden />
              {busy ? t('home.busy') : t('home.submit')}
            </button>
          </div>
        </form>
      </section>
      {/* Zdjęcie lekko ocieplone, zaokrąglone 24 px; jak w Figmie: od pola „Twój nastrój” (102 px pod tytułem), wysokość dopasowana do okna tak, żeby strona mieściła się bez przewijania jak „Zapisane” (max 646 px), przycięte od góry */}
      <img src={photo} alt="" width={466} height={748}
        className="hidden aspect-[466/748] w-full rounded-3xl object-cover object-bottom lg:mt-[102px] lg:block lg:aspect-auto lg:h-[max(360px,calc(100svh-364px))] lg:max-h-[646px]" />
      </div>
      {busy && <BallOverlay label={t('home.busy')} />}
    </PageShell>
  )
}
