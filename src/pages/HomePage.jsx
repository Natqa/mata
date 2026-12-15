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
  const timeIndex = Math.max(0, TIME_OPTIONS.indexOf(maxMinutes))
  const timeLabel = (value) => (value ? t('home.upTo', { n: value }) : t('home.noLimit'))

  return (
    <PageShell>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_466px]">
      <section className="mx-auto flex w-full max-w-[720px] flex-col gap-8 pt-2 sm:pt-6 lg:mx-0 lg:px-5">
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

          {/* Ile masz czasu? — suwak (oś) z 4 przystankami: 15, 30, 45 min i bez limitu */}
          <div className="flex w-full max-w-[420px] flex-col gap-3">
            <div className="flex items-baseline justify-between gap-3">
              <label htmlFor="time" className="uui-label">{t('home.time')}</label>
              <span className="text-sm font-semibold text-[var(--uui-text-primary)]" aria-hidden>{timeLabel(maxMinutes)}</span>
            </div>
            <input id="time" type="range" min={0} max={TIME_OPTIONS.length - 1} step={1}
              value={timeIndex} onChange={(e) => setMaxMinutes(TIME_OPTIONS[Number(e.target.value)])}
              aria-valuetext={timeLabel(maxMinutes)}
              className="mata-range" style={{ '--p': `${(timeIndex / (TIME_OPTIONS.length - 1)) * 100}%` }} />
            {/* podziałka: etykiety pod przystankami (klik też ustawia czas) */}
            <div className="relative h-5" aria-hidden>
              {TIME_OPTIONS.map((value, i) => (
                <button key={value} type="button" tabIndex={-1} onClick={() => setMaxMinutes(value)}
                  style={{ left: `calc(10px + (100% - 20px) * ${i / (TIME_OPTIONS.length - 1)})` }}
                  className={`absolute top-0 -translate-x-1/2 text-xs whitespace-nowrap transition-colors ${i === timeIndex ? 'font-semibold text-[var(--uui-text-primary)]' : 'text-[var(--uui-text-tertiary)] hover:text-[var(--uui-text-secondary)]'}`}>
                  {value ? t('home.minutes', { n: value }) : t('home.noLimit')}
                </button>
              ))}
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
      {/* Zdjęcie lekko ocieplone, zaokrąglone 24 px jak panel na ekranie logowania */}
      <img src={photo} alt="" width={466} height={748}
        className="hidden aspect-[466/748] w-full rounded-3xl object-cover lg:block" />
      </div>
      {busy && <BallOverlay label={t('home.busy')} />}
    </PageShell>
  )
}
