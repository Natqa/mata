import { BedDouble, Check, Loader2, RefreshCw, RotateCcw, Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { PageHeader, PageShell } from '@/components/AppHeader'
import { BallOverlay } from '@/components/FullPageSpinner'
import { Skeleton } from '@/components/ui/skeleton'
import { VideoThumb } from '@/components/Video'
import { createChallenge, endChallenge, getChallenge, setChallengeDayDone, swapChallengeDay } from '@/lib/api'
import { challengeDate, todayIndex } from '@/lib/challenge'
import { notifyChallengeChanged } from '@/lib/challengeDot'
import { isMockVideo, minutes, youtubeUrl } from '@/lib/format'
import { locale, useT } from '@/lib/i18n'
import { glue } from '@/lib/typography'
import photo from '@/assets/login-uui-cieple-wygiecie.jpg'

const LENGTHS = [7, 30]
const DAYS_PER_WEEK = [3, 4, 5, 6, 7]
const TIME_OPTIONS = [15, 30, 45, 0] // 0 = bez limitu

// Partie ciała po angielsku (AI zapisuje je po polsku, z ustalonej listy).
const FOCUS_EN = {
  plecy: 'Back', 'kark i ramiona': 'Neck & shoulders', 'brzuch i core': 'Abs & core', biodra: 'Hips',
  'nogi i pośladki': 'Legs & glutes', 'ramiona i klatka': 'Arms & chest', 'całe ciało': 'Full body',
  rozciąganie: 'Stretching', 'relaks i oddech': 'Relax & breath', odpoczynek: 'Rest',
}

/** Przyciski w jednym rzędzie (jak „Ile masz czasu?” na stronie głównej). */
function Segmented({ label, id, options, value, onChange, render }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span id={id} className="uui-label">{label}</span>
      <div className="inline-flex w-fit overflow-hidden rounded-lg border border-[var(--uui-border)] shadow-[var(--uui-shadow-xs)]" role="radiogroup" aria-labelledby={id}>
        {options.map((option, i) => {
          const on = value === option
          return (
            <button key={option} type="button" role="radio" aria-checked={on} onClick={() => onChange(option)}
              className={`h-10 px-4 text-sm font-semibold outline-none transition-colors focus-visible:z-10 focus-visible:shadow-[inset_0_0_0_2px_var(--uui-border)] ${i ? 'border-l border-[var(--uui-border)]' : ''} ${on ? 'bg-[var(--uui-bg-secondary)] text-[var(--uui-text-primary)]' : 'bg-[var(--uui-bg)] text-[var(--uui-text-secondary)] hover:bg-[var(--uui-bg-secondary)]'}`}>
              {render(option)}
            </button>
          )
        })}
      </div>
    </div>
  )
}

/** Wyzwanie: AI układa plan na tydzień albo miesiąc z różnymi partiami ciała każdego dnia. */
export function ChallengePage() {
  const { t, lang } = useT()
  const [challenge, setChallenge] = useState(undefined) // undefined = ładowanie, null = brak
  const [lengthDays, setLengthDays] = useState(7)
  const [daysPerWeek, setDaysPerWeek] = useState(5)
  const [maxMinutes, setMaxMinutes] = useState(30)
  const [goal, setGoal] = useState('')
  const [busy, setBusy] = useState(false)
  const [swapping, setSwapping] = useState(null)
  const [confirmEnd, setConfirmEnd] = useState(false)

  // menu przelicza kropkę „trening do zrobienia” przy każdej zmianie wyzwania
  useEffect(() => { if (challenge !== undefined) notifyChallengeChanged(challenge) }, [challenge])

  useEffect(() => {
    getChallenge().then(setChallenge).catch((err) => { toast.error(err.message); setChallenge(null) })
  }, [])

  async function handleCreate(event) {
    event.preventDefault()
    setBusy(true)
    try {
      setChallenge(await createChallenge({ lengthDays, daysPerWeek, maxMinutes, goal: goal.trim(), lang }))
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function handleSwap(day) {
    setSwapping(day)
    try {
      setChallenge(await swapChallengeDay(challenge, day, lang))
      toast(t('challenge.swapped'))
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSwapping(null)
    }
  }

  async function handleDone(day, done) {
    try {
      setChallenge(await setChallengeDayDone(challenge, day, done))
    } catch (err) {
      toast.error(err.message)
    }
  }

  async function handleEnd() {
    try {
      await endChallenge(challenge)
      setChallenge(null)
      setConfirmEnd(false)
    } catch (err) {
      toast.error(err.message)
    }
  }

  function addGoal(text) {
    setGoal((g) => (g.trim() ? `${g.trim().replace(/[.,]$/, '')}, ${text.toLowerCase()}` : text))
  }

  const focusLabel = (f) => (lang === 'en' ? FOCUS_EN[f] ?? f : f.charAt(0).toUpperCase() + f.slice(1))
  const timeLabel = (v) => (v ? t('home.upTo', { n: v }) : t('home.noLimit'))

  if (challenge === undefined) {
    return (
      <PageShell>
        <PageHeader title={t('nav.challenge')} />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-[300px] rounded-xl bg-[var(--uui-thumb)]" />)}
        </div>
      </PageShell>
    )
  }

  // ------------------------------------------------------- nowe wyzwanie --
  if (!challenge) {
    return (
      <PageShell>
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_466px]">
          <section className="mx-auto flex w-full max-w-[720px] flex-col gap-8 lg:mx-0">
            <div className="flex flex-col gap-2">
              <h1 className="uui-page-title">{t('nav.challenge')}</h1>
              <p className="text-base text-[var(--uui-text-tertiary)]">{t('challenge.lead')}</p>
            </div>
            <form onSubmit={handleCreate} className="flex flex-col gap-6">
              <Segmented id="ch-length" label={t('challenge.length')} options={LENGTHS} value={lengthDays} onChange={setLengthDays}
                render={(n) => t(n === 7 ? 'challenge.week' : 'challenge.month')} />
              <Segmented id="ch-days" label={t('challenge.daysPerWeek')} options={DAYS_PER_WEEK} value={daysPerWeek} onChange={setDaysPerWeek}
                render={(n) => n} />
              <Segmented id="ch-time" label={t('challenge.time')} options={TIME_OPTIONS} value={maxMinutes} onChange={setMaxMinutes}
                render={timeLabel} />
              <div className="flex flex-col gap-1.5">
                <label htmlFor="ch-goal" className="uui-label">{t('challenge.goal')} <span className="font-normal text-[var(--uui-text-tertiary)]">{t('common.optional')}</span></label>
                <textarea id="ch-goal" value={goal} onChange={(e) => setGoal(e.target.value)} maxLength={500}
                  placeholder={t('challenge.goalPlaceholder')} className="uui-textarea min-h-[88px]" />
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {t('challenge.goalChips').map((chip) => (
                    <button key={chip} type="button" onClick={() => addGoal(chip)} className="uui-button uui-button-secondary uui-chip">{chip}</button>
                  ))}
                </div>
              </div>
              <p className="flex items-start gap-2 rounded-lg border border-[var(--uui-border-secondary)] bg-[var(--uui-bg-secondary)] p-4 text-sm leading-5 text-[var(--uui-text-tertiary)]">
                <Sparkles className="mt-0.5 size-4 shrink-0 text-[var(--uui-text-secondary)]" aria-hidden />
                {t('challenge.variety')}
              </p>
              <div>
                <button type="submit" disabled={busy} className="uui-button uui-button-primary uui-button-lg">
                  <Sparkles aria-hidden />
                  {t('challenge.create')}
                </button>
              </div>
            </form>
          </section>
          <img src={photo} alt="" width={466} height={748}
            className="hidden w-full rounded-3xl object-cover object-[50%_30%] lg:mt-[102px] lg:block lg:h-[max(360px,min(646px,calc(100svh-364px)))]" />
        </div>
        {busy && <BallOverlay label={t('challenge.busy')} />}
      </PageShell>
    )
  }

  // ------------------------------------------------------ aktywne wyzwanie --
  const training = challenge.days.filter((d) => !d.rest)
  const doneCount = training.filter((d) => d.done_at).length
  const today = todayIndex(challenge)
  const weeks = []
  for (let i = 0; i < challenge.days.length; i += 7) weeks.push(challenge.days.slice(i, i + 7))
  const dateFmt = new Intl.DateTimeFormat(locale(), { weekday: 'short', day: 'numeric', month: 'short' })

  return (
    <PageShell>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="uui-page-title">{t('nav.challenge')}</h1>
          <p className="text-base text-[var(--uui-text-tertiary)]">
            {t(challenge.length_days === 7 ? 'challenge.week' : 'challenge.month')} · {t('challenge.perWeek', { n: challenge.days_per_week })} · {timeLabel(challenge.max_minutes ?? 0)}
            {challenge.goal ? ` · ${challenge.goal}` : ''}
          </p>
        </div>
        {!confirmEnd && (
          <button type="button" onClick={() => setConfirmEnd(true)} className="uui-button uui-button-secondary">
            <RotateCcw aria-hidden />
            {t('challenge.new')}
          </button>
        )}
      </div>

      {/* zamiast „zakończ”: spokojne pytanie z dwiema jasnymi odpowiedziami */}
      {confirmEnd && (
        <div className="uui-panel flex flex-wrap items-center justify-between gap-4 p-4 sm:px-5" role="alertdialog" aria-labelledby="new-ch-title">
          <div className="flex min-w-0 flex-col gap-1">
            <span id="new-ch-title" className="text-base font-semibold text-[var(--uui-text-primary)]">{t('challenge.newTitle')}</span>
            <span className="text-sm text-[var(--uui-text-tertiary)]">{t('challenge.newLead', { done: doneCount, total: training.length })}</span>
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => setConfirmEnd(false)} className="uui-button uui-button-secondary">{t('challenge.keep')}</button>
            <button type="button" onClick={handleEnd} className="uui-button uui-button-primary">
              <Sparkles aria-hidden />
              {t('challenge.startNew')}
            </button>
          </div>
        </div>
      )}

      {/* postęp */}
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between text-sm">
          <span className="font-semibold text-[var(--uui-text-secondary)]">{t('challenge.progress', { done: doneCount, total: training.length })}</span>
          <span className="text-[var(--uui-text-tertiary)]">{Math.round((doneCount / Math.max(1, training.length)) * 100)}%</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-[var(--uui-bg-secondary)]" role="progressbar" aria-valuemin={0} aria-valuemax={training.length} aria-valuenow={doneCount}>
          <div className="h-full rounded-full bg-[var(--uui-btn)] transition-[width] duration-500" style={{ width: `${(doneCount / Math.max(1, training.length)) * 100}%` }} />
        </div>
      </div>

      {weeks.map((week, w) => (
        <section key={w} className="flex flex-col gap-4" aria-label={t('challenge.weekN', { n: w + 1 })}>
          {weeks.length > 1 && <h2 className="uui-heading text-lg leading-7">{t('challenge.weekN', { n: w + 1 })}</h2>}
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {week.map((d) => {
              const isToday = d.day === today
              const head = (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[var(--uui-text-secondary)]">
                    {t('challenge.dayN', { n: d.day })} · {dateFmt.format(challengeDate(challenge, d.day))}
                  </span>
                  <span className="flex items-center gap-1.5">
                    {isToday && <span className="uui-badge">{t('challenge.today')}</span>}
                    {d.done_at && <span className="uui-badge uui-badge-success"><Check className="size-3" aria-hidden />{t('session.done')}</span>}
                    {!d.rest && <span className="uui-badge">{focusLabel(d.focus)}</span>}
                  </span>
                </div>
              )
              if (d.rest) {
                return (
                  <li key={d.day} className={`uui-panel flex flex-col gap-4 p-4 ${isToday ? 'shadow-[0_0_0_2px_var(--uui-border)]' : ''}`}>
                    {head}
                    <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-lg bg-[var(--uui-bg-secondary)] px-4 py-8 text-center">
                      <BedDouble className="size-8 text-[var(--uui-icon)]" strokeWidth={1.5} aria-hidden />
                      <span className="text-base font-semibold text-[var(--uui-text-primary)]">{t('challenge.rest')}</span>
                      {d.reason && <span className="text-sm text-[var(--uui-text-tertiary)]">{glue(d.reason)}</span>}
                    </div>
                  </li>
                )
              }
              const v = d.video
              const thumb = <VideoThumb video={v} />
              return (
                <li key={d.day} className={`uui-panel flex flex-col gap-3 p-4 ${isToday ? 'shadow-[0_0_0_2px_var(--uui-border)]' : ''} ${d.done_at ? 'opacity-80' : ''}`}>
                  {head}
                  {v && !isMockVideo(v.id)
                    ? <a href={youtubeUrl(v.id)} target="_blank" rel="noreferrer" className="rounded-lg outline-none focus-visible:shadow-[0_0_0_4px_var(--uui-ring)]">{thumb}</a>
                    : thumb}
                  <div className="flex flex-col gap-1">
                    <span className="line-clamp-2 text-base leading-6 font-semibold text-[var(--uui-text-primary)]">{v ? glue(v.title) : t('history.videoGone')}</span>
                    {v && (
                      <span className="text-sm text-[var(--uui-text-tertiary)]">
                        {minutes(v.duration_sec)} · {v.channel_title}{v.category ? ` · ${t('library.categories')[v.category]}` : ''}
                      </span>
                    )}
                    {d.reason && <p className="mt-1 text-sm leading-5 text-[var(--uui-text-tertiary)]">{glue(d.reason)}</p>}
                  </div>
                  <div className="mt-auto flex flex-wrap gap-2 pt-1">
                    <button type="button" aria-pressed={Boolean(d.done_at)} onClick={() => handleDone(d.day, !d.done_at)}
                      className="uui-button uui-button-secondary uui-button-sm">
                      <Check aria-hidden />
                      {t(d.done_at ? 'challenge.undo' : 'challenge.markDone')}
                    </button>
                    <button type="button" disabled={swapping !== null} onClick={() => handleSwap(d.day)} className="uui-button uui-button-secondary uui-button-sm">
                      {swapping === d.day ? <Loader2 className="animate-spin" aria-hidden /> : <RefreshCw aria-hidden />}
                      {t('challenge.swap')}
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </PageShell>
  )
}
