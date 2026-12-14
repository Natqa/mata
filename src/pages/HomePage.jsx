import { Loader2, Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { PageShell } from '@/components/AppHeader'
import { listVideos, recommend } from '@/lib/api'
import photo from '@/assets/dobierz-cieple.jpg'

const MOOD_CHIPS = [
  'Jestem zmęczona',
  'Czuję stres',
  'Mam dużo energii',
  'Boli mnie kark',
  'Sztywne plecy',
  'Nie mogę zasnąć',
  'Chcę się zmęczyć',
]

const TIME_OPTIONS = [
  { value: 15, label: 'do 15 min' },
  { value: 30, label: 'do 30 min' },
  { value: 45, label: 'do 45 min' },
  { value: 0, label: 'bez limitu' },
]

export function HomePage() {
  const navigate = useNavigate()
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
      const session = await recommend({ mood: mood.trim(), maxMinutes })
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
      <section className="mx-auto flex w-full max-w-[720px] flex-col gap-8 pt-2 sm:pt-6 lg:mx-0 lg:px-5">
        <div className="flex flex-col gap-2">
          <h1 className="uui-page-title">Jak się dziś czujesz?</h1>
          <p className="text-base text-[var(--uui-text-tertiary)]">Opisz nastrój, energię i potrzeby. AI wybierze trening z mojej biblioteki.</p>
        </div>

        {emptyLibrary && (
          <p className="rounded-lg border border-[var(--uui-border-secondary)] bg-[var(--uui-bg-secondary)] p-4 text-sm leading-5 text-[var(--uui-text-tertiary)]">
            Biblioteka filmów jest pusta.{' '}
            <Link to="/biblioteka" className="font-semibold text-[var(--uui-text-secondary)] underline underline-offset-4">Pobierz filmy z kanału</Link>, a potem wróć tutaj.
          </p>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-8">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="mood" className="uui-label">Twój nastrój</label>
              <textarea
                id="mood"
                value={mood}
                onChange={(e) => setMood(e.target.value)}
                maxLength={1000}
                placeholder="Np. cały dzień przy komputerze, sztywny kark, trochę nerwów. Chcę się rozluźnić przed snem."
                className="uui-textarea min-h-[128px]"
              />
            </div>
            <div className="flex flex-wrap gap-2" aria-label="Szybkie nastroje">
              {MOOD_CHIPS.map((chip) => (
                <button key={chip} type="button" onClick={() => addChip(chip)} className="uui-button uui-button-secondary uui-button-sm">
                  {chip}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span id="time-label" className="uui-label">Ile masz czasu?</span>
            <div className="inline-flex w-fit overflow-hidden rounded-lg border border-[var(--uui-border)] shadow-[var(--uui-shadow-xs)]" role="radiogroup" aria-labelledby="time-label">
              {TIME_OPTIONS.map((t, i) => {
                const on = maxMinutes === t.value
                return (
                  <button
                    key={t.value}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setMaxMinutes(t.value)}
                    className={`h-10 px-4 text-sm font-semibold outline-none transition-colors focus-visible:z-10 focus-visible:shadow-[inset_0_0_0_2px_var(--uui-border)] ${i ? 'border-l border-[var(--uui-border)]' : ''} ${on ? 'bg-[var(--uui-bg-secondary)] text-[var(--uui-text-primary)]' : 'bg-[var(--uui-bg)] text-[var(--uui-text-secondary)] hover:bg-[var(--uui-bg-secondary)]'}`}
                  >
                    {t.label}
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <button type="submit" disabled={busy || !mood.trim() || emptyLibrary} className="uui-button uui-button-primary uui-button-lg">
              {busy ? <Loader2 className="animate-spin" aria-hidden /> : <Sparkles aria-hidden />}
              {busy ? 'AI dobiera trening…' : 'Dobierz trening'}
            </button>
          </div>
        </form>
      </section>
      {/* Zdjęcie lekko ocieplone, zaokrąglone 24 px jak panel na ekranie logowania */}
      <img src={photo} alt="" width={466} height={748}
        className="hidden aspect-[466/748] w-full rounded-3xl object-cover lg:block" />
      </div>
    </PageShell>
  )
}
