import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import spinPhoto from '@/assets/login-spin-beige.jpg'
import { Logo } from '@/components/Logo'
import { useAuth } from '@/context/AuthContext'
import { DEMO_EMAIL, DEMO_PASSWORD, ensureDemoUser } from '@/lib/mock/store'
import { isMockMode } from '@/lib/supabase'

const COPY = {
  login: { title: 'Dobrze Cię widzieć', submit: 'Zaloguj się', busy: 'Logowanie…' },
  signup: { title: 'Rozwiń matę', submit: 'Załóż konto', busy: 'Zakładanie konta…' },
}

// Flary krążące po scenie: kolor, rozmiar, pozycja, promień i czas obrotu.
const FLARES = [
  { color: 'rgb(232 220 203 / 0.9)', size: '42vw', top: '-12%', left: '-10%', orbit: '7vw', dur: '38s' },
  { color: 'rgb(205 213 194 / 0.8)', size: '34vw', top: '55%', left: '18%', orbit: '9vw', dur: '46s', reverse: true },
  { color: 'rgb(255 255 255 / 0.7)', size: '26vw', top: '4%', left: '34%', orbit: '6vw', dur: '30s' },
  { color: 'rgb(205 213 194 / 0.7)', size: '28vw', top: '-8%', left: '72%', orbit: '8vw', dur: '52s', reverse: true },
  { color: 'rgb(232 220 203 / 0.85)', size: '38vw', top: '62%', left: '70%', orbit: '10vw', dur: '42s' },
]

/**
 * Kopia logowania "szkło": animacja na całą stronę (dryfująca klisza z obrotem,
 * krążące flary beżu i szałwii, smuga światła), a na wierzchu szklana karta.
 * mode: 'login' | 'signup'
 */
export function AuthGlassPage({ mode }) {
  const { signIn, signUp } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const copy = COPY[mode]

  async function handleSubmit(event) {
    event.preventDefault()
    setError(null)
    setNotice(null)
    setBusy(true)
    const { data, error: authError } = mode === 'login' ? await signIn(email, password) : await signUp(email, password)
    setBusy(false)
    if (authError) return setError(authError.message)
    if (mode === 'signup' && !data.session) {
      setNotice('Sprawdź skrzynkę i potwierdź adres email. Potem się zaloguj.')
    }
  }

  async function handleDemo() {
    setError(null)
    setBusy(true)
    await ensureDemoUser()
    const { error: authError } = await signIn(DEMO_EMAIL, DEMO_PASSWORD)
    if (authError) setError(authError.message)
    setBusy(false)
  }

  return (
    <div className="theme-biel relative min-h-svh overflow-hidden bg-background text-foreground">
      {/* Scena: klisza z obrotem na całe tło, powoli dryfuje i się obraca. */}
      <div aria-hidden className="absolute inset-0 overflow-hidden">
        <img src={spinPhoto} alt="" className="glass-photo absolute inset-0 size-full object-cover object-[50%_28%]" />
        {/* biała mgiełka: biel dominuje, zdjęcie prześwituje */}
        <div className="absolute inset-0 bg-[linear-gradient(100deg,rgb(255_255_255/0.6)_0%,rgb(255_255_255/0.28)_45%,rgb(255_255_255/0.08)_100%)]" />
        {FLARES.map((f, i) => (
          <div key={i} className="glass-flare"
            style={{
              background: f.color, width: f.size, height: f.size, top: f.top, left: f.left,
              '--orbit': f.orbit, '--dur': f.dur, animationDirection: f.reverse ? 'reverse' : 'normal',
            }} />
        ))}
        <div className="glass-sweep" />
        {/* analogowe ziarno na całości */}
        <div className="absolute inset-0 opacity-45"><div className="mat-texture size-full" /></div>
      </div>

      <div className="relative z-10 p-4 sm:p-6">
        <Logo to="/login-szklo" />
      </div>

      {/* Szklana karta logowania. */}
      <div className="relative z-10 flex min-h-[calc(100svh-88px)] items-center justify-center px-4 pb-10 lg:justify-start lg:pl-[124px]">
        <div className="glass-card flex w-full max-w-[480px] flex-col gap-8 rounded-[36px] border border-white/70 bg-white/20 p-8 shadow-[0_30px_80px_-30px_rgb(43_40_36/0.35),inset_0_1px_0_rgb(255_255_255/0.8)] backdrop-blur-2xl backdrop-saturate-150 sm:p-10">
          <h1 className="text-[32px] leading-10 font-medium tracking-[-0.64px] sm:text-[40px] sm:leading-12 sm:tracking-[-0.8px]">
            {copy.title}
          </h1>

          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div className="flex gap-1" role="tablist" aria-label="Logowanie lub rejestracja">
              <Button asChild variant="ghost" role="tab" aria-selected={mode === 'login'}
                className={mode === 'login' ? 'bg-white/60 hover:bg-white/70' : 'hover:bg-white/40'}>
                <Link to="/login-szklo" replace>Logowanie</Link>
              </Button>
              <Button asChild variant="ghost" role="tab" aria-selected={mode === 'signup'}
                className={mode === 'signup' ? 'bg-white/60 hover:bg-white/70' : 'hover:bg-white/40'}>
                <Link to="/signup-szklo" replace>Rejestracja</Link>
              </Button>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" required autoComplete="email" placeholder="Wpisz swój email"
                className="border-white/70 bg-white/50 placeholder:text-foreground/45"
                value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="password">Hasło</Label>
              <Input id="password" type="password" required minLength={6}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                className="border-white/70 bg-white/50 placeholder:text-foreground/45"
                placeholder="Co najmniej 6 znaków" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>

            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            {notice && <p role="status" className="rounded-card bg-white/50 p-4 text-sm leading-5">{notice}</p>}

            <div className="flex flex-wrap gap-2">
              <Button type="submit" size="lg" disabled={busy}>{busy ? copy.busy : copy.submit}</Button>
              {isMockMode && (
                <Button type="button" variant="ghost" size="lg" disabled={busy} onClick={handleDemo}
                  className="bg-white/45 hover:bg-white/60">
                  Konto demo
                </Button>
              )}
            </div>
          </form>

          <p className="text-sm font-medium text-ink-muted">Mata · joga dobrana do nastroju</p>
        </div>
      </div>
    </div>
  )
}
