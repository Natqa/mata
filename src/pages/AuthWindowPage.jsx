import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Moon, Sun } from 'lucide-react'
import bgPhoto from '@/assets/login-uui-bg-original.jpg'
import { GoogleIcon } from '@/components/GoogleIcon'
import { LogoMark } from '@/components/Logo'
import { SiteFooter } from '@/components/SiteFooter'
import { useAuth } from '@/context/AuthContext'
import { DEMO_EMAIL, DEMO_PASSWORD, ensureDemoUser } from '@/lib/mock/store'
import { isMockMode } from '@/lib/supabase'

const COPY = {
  login: {
    title: 'Zaloguj się na konto',
    lead: 'Dobrze Cię widzieć! Wpisz swoje dane.',
    submit: 'Zaloguj się',
    busy: 'Logowanie…',
    google: 'Zaloguj się przez Google',
    switchText: 'Nie masz konta?',
    switchLink: 'Zarejestruj się',
    switchTo: '/signup-uui-okno',
  },
  signup: {
    title: 'Załóż konto',
    lead: 'Rozwiń matę. Trening dobierzemy do nastroju.',
    submit: 'Załóż konto',
    busy: 'Zakładanie konta…',
    google: 'Zarejestruj się przez Google',
    switchText: 'Masz już konto?',
    switchLink: 'Zaloguj się',
    switchTo: '/login-uui-okno',
  },
}

const THEME_KEY = 'mata-uui-theme'
// Kadr zdjęcia na cały ekran: postać po prawej, głowa w górnej części okna karty.
const PHOTO_POSITION = 'object-[50%_20%]'

function initialTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch { /* brak dostępu do localStorage */ }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

/** Zdjęcie w oryginalnych kolorach (ciepłe światło studyjne), bez efektów ruchu. */
function Scene() {
  return <img src={bgPhoto} alt="" className={`absolute inset-0 size-full object-cover ${PHOTO_POSITION}`} />
}

/**
 * Okno w karcie: pokazuje ten sam kadr co tło, ale ostry (bez szkła), dokładnie
 * w miejscu, w którym leży pod kartą, jakby karta miała wycięte okno.
 */
function PhotoWindow({ dark }) {
  const ref = useRef(null)
  const [box, setBox] = useState({ left: 0, top: 0, width: 0, height: 0 })

  useLayoutEffect(() => {
    function measure() {
      const rect = ref.current?.getBoundingClientRect()
      if (!rect) return
      setBox({ left: -rect.left, top: -rect.top, width: window.innerWidth, height: window.innerHeight })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(ref.current)
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', measure, { passive: true })
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', measure)
    }
  }, [])

  return (
    <div ref={ref} aria-hidden className="relative hidden overflow-hidden rounded-[20px] lg:block">
      <div className="absolute" style={box}><Scene /></div>
      {dark && <div className="absolute inset-0 bg-[rgb(12_17_29/0.18)]" />}
      <div className="absolute inset-0 rounded-[20px] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.35)]" />
      <div className="absolute inset-x-4 bottom-4 flex flex-col gap-1 rounded-[16px] border border-white/30 bg-[rgb(43_40_36/0.28)] px-5 py-4 text-white backdrop-blur-xl">
        <p className="text-lg leading-7 font-medium">Napisz, jak się czujesz. Dobierzemy trening.</p>
        <p className="text-sm text-white/75">Mata · joga dobrana do nastroju</p>
      </div>
    </div>
  )
}

/**
 * Kopia logowania "szkło z oknem" (/login-uui-okno): zdjęcie na cały ekran, na nim szklana karta
 * z formularzem i "oknem", przez które widać ostry fragment tego samego zdjęcia.
 * Tryb jasny i ciemny. mode: 'login' | 'signup'
 */
export function AuthWindowPage({ mode }) {
  const { signIn, signUp, signInWithGoogle } = useAuth()
  const [theme, setTheme] = useState(initialTheme)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const copy = COPY[mode]
  const dark = theme === 'dark'

  useEffect(() => {
    try { localStorage.setItem(THEME_KEY, theme) } catch { /* bez zapisu */ }
  }, [theme])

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

  async function handleGoogle() {
    setError(null)
    setBusy(true)
    const { error: authError } = await signInWithGoogle()
    if (authError) {
      setBusy(false)
      setError(authError.message.includes('provider is not enabled')
        ? 'Logowanie przez Google nie jest jeszcze włączone w Supabase.'
        : authError.message)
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
    <div className={`uui ${dark ? 'dark' : ''} relative min-h-svh text-[var(--uui-text-primary)]`}>
      {/* Tło: zdjęcie na cały ekran (w trybie ciemnym przygaszone). */}
      <div aria-hidden className="fixed inset-0 bg-[var(--uui-photo-bg)]">
        <Scene />
        <div className={`absolute inset-0 transition-colors duration-500 ${dark ? 'bg-[rgb(12_17_29/0.55)]' : 'bg-[rgb(255_255_255/0.08)]'}`} />
      </div>

      <div className="relative flex min-h-svh flex-col p-4 sm:p-6">
        <div className="flex items-center justify-between">
          <Link to="/login-uui-okno" aria-label="Mata — strona główna"
            className="rounded-[12px] outline-none focus-visible:shadow-[0_0_0_4px_var(--uui-ring)]">
            <LogoMark />
          </Link>
          <button type="button" onClick={() => setTheme(dark ? 'light' : 'dark')}
            aria-label={dark ? 'Włącz tryb jasny' : 'Włącz tryb ciemny'}
            className="uui-btn uui-btn-secondary size-10 w-10 p-0">
            {dark ? <Sun className="size-5" aria-hidden /> : <Moon className="size-5" aria-hidden />}
          </button>
        </div>

        <div className="flex flex-1 items-center justify-center py-8">
          {/* Szklana karta: formularz + okno na zdjęcie. */}
          <div className={`uui-card grid w-full max-w-[1040px] gap-2.5 rounded-[28px] border p-2.5 backdrop-blur-2xl backdrop-saturate-150 lg:h-[min(640px,calc(100svh-140px))] lg:grid-cols-2 ${dark
            ? 'border-white/10 bg-[rgb(12_17_29/0.62)] shadow-[0_30px_80px_-30px_rgb(0_0_0/0.6),inset_0_1px_0_rgb(255_255_255/0.08)]'
            : 'border-white/70 bg-white/55 shadow-[0_30px_80px_-30px_rgb(43_40_36/0.35),inset_0_1px_0_rgb(255_255_255/0.8)]'}`}>
            <div className="flex items-center justify-center overflow-y-auto px-6 py-10 sm:px-10">
              <div className="flex w-full max-w-[360px] flex-col gap-8">
                <div className="flex flex-col gap-3">
                  <h1 className="font-sans text-[30px] leading-[38px] font-semibold tracking-normal">{copy.title}</h1>
                  <p className="text-base text-[var(--uui-text-tertiary)]">{copy.lead}</p>
                </div>

                {/* Najpierw Google, potem email (wzór logowania Untitled UI) */}
                <div className="flex flex-col gap-6">
                  <button type="button" disabled={busy} onClick={handleGoogle} className="uui-btn uui-btn-secondary" style={{ gap: 12 }}>
                    <GoogleIcon />
                    {copy.google}
                  </button>
                  <div className="flex items-center gap-2" role="separator" aria-label="lub">
                    <span className="h-px flex-1 bg-[var(--uui-border-secondary)]" />
                    <span className="text-sm text-[var(--uui-text-tertiary)]" aria-hidden>lub</span>
                    <span className="h-px flex-1 bg-[var(--uui-border-secondary)]" />
                  </div>
                </div>
                <form onSubmit={handleSubmit} className="flex flex-col gap-6">
                  <div className="flex flex-col gap-5">
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="email" className="text-sm font-medium text-[var(--uui-text-secondary)]">Email</label>
                      <input id="email" type="email" required autoComplete="email" placeholder="Wpisz swój email"
                        className="uui-input" value={email} onChange={(e) => setEmail(e.target.value)} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="password" className="text-sm font-medium text-[var(--uui-text-secondary)]">Hasło</label>
                      <input id="password" type="password" required minLength={6}
                        autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                        placeholder="••••••••" aria-describedby="password-hint"
                        className="uui-input" value={password} onChange={(e) => setPassword(e.target.value)} />
                      <p id="password-hint" className="text-sm text-[var(--uui-text-tertiary)]">Co najmniej 6 znaków.</p>
                    </div>
                  </div>

                  {error && <p role="alert" className="text-sm text-[var(--uui-error)]">{error}</p>}
                  {notice && (
                    <p role="status" className="rounded-lg border border-[var(--uui-border-secondary)] bg-[var(--uui-bg-secondary)] p-4 text-sm leading-5">
                      {notice}
                    </p>
                  )}

                  <div className="flex flex-col gap-3">
                    <button type="submit" disabled={busy} className="uui-btn uui-btn-primary">
                      {busy ? copy.busy : copy.submit}
                    </button>
                    {isMockMode && (
                      <button type="button" disabled={busy} onClick={handleDemo} className="uui-btn uui-btn-secondary">
                        Wejdź na konto demo
                      </button>
                    )}
                  </div>
                </form>

                <p className="text-center text-sm text-[var(--uui-text-tertiary)]">
                  {copy.switchText}{' '}
                  <Link to={copy.switchTo} replace
                    className="rounded-sm font-semibold text-[var(--uui-text-secondary)] underline-offset-4 outline-none hover:underline focus-visible:shadow-[0_0_0_4px_var(--uui-ring)]">
                    {copy.switchLink}
                  </Link>
                </p>

                {isMockMode && (
                  <p className="rounded-lg border border-[var(--uui-border-secondary)] bg-[var(--uui-bg-secondary)] p-4 text-sm leading-5 text-[var(--uui-text-tertiary)]">
                    <span className="font-semibold text-[var(--uui-text-secondary)]">Tryb mock.</span> Supabase nie jest
                    podłączony, więc dane zostają w tej przeglądarce. Konto demo: {DEMO_EMAIL} / {DEMO_PASSWORD}.
                  </p>
                )}
              </div>
            </div>

            <PhotoWindow dark={dark} />
          </div>
        </div>
        {/* Stopka na zdjęciu: jasny tekst, żeby była czytelna na tle. */}
        <SiteFooter className="text-white/85 [text-shadow:0_1px_2px_rgb(0_0_0/0.3)]" />
      </div>
    </div>
  )
}
