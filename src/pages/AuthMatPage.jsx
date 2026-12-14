import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import roomPhoto from '@/assets/login-room.jpg'
import { Logo } from '@/components/Logo'
import { useAuth } from '@/context/AuthContext'
import { DEMO_EMAIL, DEMO_PASSWORD, ensureDemoUser } from '@/lib/mock/store'
import { isMockMode } from '@/lib/supabase'

const COPY = {
  login: { title: 'Dobrze Cię widzieć', submit: 'Zaloguj się', busy: 'Logowanie…' },
  signup: { title: 'Rozwiń matę', submit: 'Załóż konto', busy: 'Zakładanie konta…' },
}

/**
 * Kopia logowania "z matą": w tle rozmyta sala do ćwiczeń, a z góry rozwija się
 * mata, na której są pola logowania. mode: 'login' | 'signup'
 */
export function AuthMatPage({ mode }) {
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
    <div className="relative min-h-svh overflow-hidden bg-surface-strong">
      {/* Tło: rozmyta sala do ćwiczeń w klimacie kliszy + lekka różana mgiełka. */}
      <img src={roomPhoto} alt="" aria-hidden className="absolute inset-0 size-full scale-105 object-cover" />
      <div aria-hidden className="absolute inset-0 bg-[rgb(247_238_236/0.18)]" />

      <div className="relative z-10 p-4 sm:p-6">
        <Logo to="/login-mata" />
      </div>

      {/* Mata: rozwija się z góry (wałek zjeżdża w dół i odsłania matę). */}
      <div className="mat-drop absolute inset-x-0 top-14 bottom-10 z-10 mx-auto flex w-[min(440px,calc(100%-32px))] flex-col sm:top-16">
        <div className="mat-sheet mat-ribs relative flex flex-1 flex-col justify-center overflow-y-auto rounded-[18px] bg-[#e2adb2] px-8 py-10 shadow-[inset_0_0_0_3px_rgb(58_34_41/0.07),inset_0_0_0_6px_rgb(255_255_255/0.12),0_30px_60px_-20px_rgb(58_34_41/0.45)] sm:px-12">
          <div className="mat-content flex flex-col gap-8">
            <h1 className="text-[32px] leading-10 font-medium tracking-[-0.64px] text-foreground">{copy.title}</h1>

            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              <div className="flex gap-1" role="tablist" aria-label="Logowanie lub rejestracja">
                <Button asChild variant="ghost" role="tab" aria-selected={mode === 'login'}
                  className={mode === 'login' ? 'bg-white/45 hover:bg-white/55' : 'hover:bg-white/30'}>
                  <Link to="/login-mata" replace>Logowanie</Link>
                </Button>
                <Button asChild variant="ghost" role="tab" aria-selected={mode === 'signup'}
                  className={mode === 'signup' ? 'bg-white/45 hover:bg-white/55' : 'hover:bg-white/30'}>
                  <Link to="/signup-mata" replace>Rejestracja</Link>
                </Button>
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" required autoComplete="email" placeholder="Wpisz swój email"
                  className="bg-white/55 placeholder:text-foreground/45"
                  value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="password">Hasło</Label>
                <Input id="password" type="password" required minLength={6}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  className="bg-white/55 placeholder:text-foreground/45"
                  placeholder="Co najmniej 6 znaków" value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>

              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              {notice && <p role="status" className="rounded-card bg-white/45 p-4 text-sm leading-5">{notice}</p>}

              <div className="flex flex-wrap gap-2">
                <Button type="submit" size="lg" disabled={busy}>{busy ? copy.busy : copy.submit}</Button>
                {isMockMode && (
                  <Button type="button" variant="ghost" size="lg" disabled={busy} onClick={handleDemo}
                    className="bg-white/35 hover:bg-white/50">
                    Konto demo
                  </Button>
                )}
              </div>
            </form>

            <p className="text-sm font-medium text-foreground/70">Mata · joga dobrana do nastroju</p>
          </div>
        </div>
        {/* Zwinięta część maty (wałek), która zjeżdża w dół podczas rozwijania. */}
        <div aria-hidden className="mat-roll" />
      </div>
    </div>
  )
}
