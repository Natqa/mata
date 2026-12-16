import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Eye, EyeOff, Moon, Sun } from 'lucide-react'
import matPhoto from '@/assets/login-uui-mat-bw.jpg'
import { GoogleIcon } from '@/components/GoogleIcon'
import { BallOverlay } from '@/components/FullPageSpinner'
import { LogoMark } from '@/components/Logo'
import { SiteFooter } from '@/components/SiteFooter'
import { useAuth } from '@/context/AuthContext'
import { DEMO_EMAIL, DEMO_PASSWORD, ensureDemoUser } from '@/lib/mock/store'
import { isMockMode } from '@/lib/supabase'
import { LanguageToggle } from '@/components/LanguageToggle'
import { useT } from '@/lib/i18n'
import { authMessage } from '@/lib/authErrors'

// Teksty to klucze słownika (lib/i18n.jsx): auth.login.title, auth.signup.submit itd.
const COPY_FIELDS = ['title', 'lead', 'submit', 'busy', 'google', 'switchText', 'switchLink']

const THEME_KEY = 'mata-uui-theme'

function initialTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch { /* brak dostępu do localStorage */ }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

/**
 * Kopia logowania w stylu Untitled UI (Figma 74:37 / 74:71): białe tło (w trybie
 * ciemnym Gray 950), formularz po lewej, po prawej czarno-białe zdjęcie
 * z fakturą maty do jogi.
 * mode: 'login' | 'signup' | 'reset' (wysyłka linku do zmiany hasła) | 'newPassword' (link z maila)
 */
export function AuthUntitledPage({ mode, suffix = '', routes, panel, copyOverride, cardWidth = 'max-w-[360px]', bgClass = '', sideClass = '' }) {
  const { user, loading, signIn, signUp, signInWithGoogle, resetPassword, updatePassword } = useAuth()
  const navigate = useNavigate()
  const withSocial = mode === 'login' || mode === 'signup'
  // adresy logowania i rejestracji tej wersji (główna wersja: /login i /signup)
  const paths = { reset: '/reset-hasla', ...(routes ?? { login: `/login-uui${suffix}`, signup: `/signup-uui${suffix}` }) }
  const [theme, setTheme] = useState(initialTheme)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const { t } = useT()
  // copyOverride podaje klucze słownika (np. AI_COPY z karuzeli)
  const copy = Object.fromEntries(COPY_FIELDS.map((f) => [f, t(copyOverride?.[mode]?.[f] ?? `auth.${mode}.${f}`)]))
  const dark = theme === 'dark'

  useEffect(() => {
    try { localStorage.setItem(THEME_KEY, theme) } catch { /* bez zapisu */ }
  }, [theme])

  async function handleSubmit(event) {
    event.preventDefault()
    setError(null)
    setNotice(null)
    setBusy(true)
    if (mode === 'reset') {
      const { error: authError } = await resetPassword(email.trim())
      setBusy(false)
      if (authError) return setError(authMessage(authError))
      return setNotice(t('auth.reset.sent'))
    }
    if (mode === 'newPassword') {
      const { error: authError } = await updatePassword(password)
      setBusy(false)
      if (authError) return setError(authMessage(authError))
      toast.success(t('auth.newPassword.done'))
      return navigate('/', { replace: true })
    }
    const { data, error: authError } = mode === 'login' ? await signIn(email, password) : await signUp(email, password)
    setBusy(false)
    if (authError) return setError(authMessage(authError))
    if (mode === 'signup' && !data.session) {
      setNotice(t('auth.confirmEmail'))
    }
  }

  async function handleGoogle() {
    setError(null)
    setBusy(true)
    // Supabase przekierowuje do Google; po powrocie sesja jest już w adresie strony.
    const { error: authError } = await signInWithGoogle()
    if (authError) {
      setBusy(false)
      setError(authError.message.includes('provider is not enabled')
        ? t('auth.googleOff')
        : authMessage(authError))
    }
  }

  async function handleDemo() {
    setError(null)
    setBusy(true)
    await ensureDemoUser()
    const { error: authError } = await signIn(DEMO_EMAIL, DEMO_PASSWORD)
    if (authError) setError(authMessage(authError))
    setBusy(false)
  }

  return (
    <div className={`uui ${dark ? 'dark' : ''} ${bgClass} ${sideClass} flex min-h-svh gap-6 bg-[var(--uui-bg)] p-4 text-[var(--uui-text-primary)] transition-colors duration-300 sm:p-6 lg:h-svh`}>
      <div className="flex flex-1 flex-col">
        <div className="flex items-center justify-between">
          <Link to={paths.login} aria-label={t('logo.home')}
            className="rounded-[12px] outline-none focus-visible:shadow-[0_0_0_4px_var(--uui-ring)]">
            <LogoMark />
          </Link>
          <div className="flex items-center gap-3">
            <LanguageToggle className="uui-btn uui-btn-secondary size-10 w-10 p-0" />
            <button type="button" onClick={() => setTheme(dark ? 'light' : 'dark')}
              aria-label={t(dark ? 'theme.light' : 'theme.dark')}
              className="uui-btn uui-btn-secondary size-10 w-10 p-0">
              {/* ikona trybu po kliknięciu: jasny = księżyc, ciemny = słońce */}
              {dark ? <Sun className="size-5" aria-hidden /> : <Moon className="size-5" aria-hidden />}
            </button>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center py-12">
          <div className={`uui-card flex w-full ${cardWidth} flex-col gap-[62px]`}>
            <div className="flex flex-col gap-3">
              <h1 className="font-sans text-[30px] leading-[38px] font-semibold tracking-normal whitespace-pre-line">{copy.title}</h1>
              <p className="text-base text-[var(--uui-text-tertiary)]">{copy.lead}</p>
            </div>

            {/* Jak w Figmie (Logowanie 265:2): nagłówek 62 px nad resztą, a Google, pola i przyciski co 24 px */}
            <div className="flex flex-col gap-6">
            {/* Najpierw Google, potem email (wzór logowania Untitled UI) */}
            {withSocial && <div className="flex flex-col gap-6">
              <button type="button" disabled={busy} onClick={handleGoogle} className="uui-btn uui-btn-secondary" style={{ gap: 12 }}>
                <GoogleIcon />
                {copy.google}
              </button>
              <div className="flex items-center gap-2" role="separator" aria-label={t('auth.or')}>
                <span className="h-px flex-1 bg-[var(--uui-border-secondary)]" />
                <span className="text-sm text-[var(--uui-text-tertiary)]" aria-hidden>{t('auth.or')}</span>
                <span className="h-px flex-1 bg-[var(--uui-border-secondary)]" />
              </div>
            </div>}
            {/* link z maila nie zadziałał (wygasł / użyty): brak sesji na /nowe-haslo */}
            {mode === 'newPassword' && !loading && !user ? (
              <div className="flex flex-col gap-4">
                <p role="alert" className="rounded-lg border border-[var(--uui-border-secondary)] bg-[var(--uui-bg-secondary)] p-4 text-sm leading-5">{t('auth.newPassword.expired')}</p>
                <Link to={paths.reset} replace className="uui-btn uui-btn-primary">{t('auth.newPassword.again')}</Link>
              </div>
            ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-6">
              <div className="flex flex-col gap-5">
                {mode !== 'newPassword' && <div className="flex flex-col gap-1.5">
                  <label htmlFor="email" className="text-sm font-medium text-[var(--uui-text-secondary)]">{t('auth.email')}</label>
                  <input id="email" type="email" required autoComplete="email" placeholder={t('auth.emailPlaceholder')}
                    className="uui-input" value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>}
                {mode !== 'reset' && <div className="flex flex-col gap-1.5">
                  <label htmlFor="password" className="text-sm font-medium text-[var(--uui-text-secondary)]">{t(mode === 'newPassword' ? 'auth.newPassword.label' : 'auth.password')}</label>
                  <div className="relative">
                    <input id="password" type={showPassword ? 'text' : 'password'} required minLength={6}
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      placeholder="••••••••" aria-describedby="password-hint"
                      className="uui-input pr-11" value={password} onChange={(e) => setPassword(e.target.value)} />
                    {/* podgląd hasła */}
                    <button type="button" onClick={() => setShowPassword((v) => !v)}
                      aria-label={t(showPassword ? 'auth.hidePassword' : 'auth.showPassword')} aria-pressed={showPassword} aria-controls="password"
                      className="absolute top-1/2 right-1.5 grid size-8 -translate-y-1/2 place-items-center rounded-md text-[var(--uui-text-tertiary)] outline-none hover:text-[var(--uui-text-secondary)] focus-visible:shadow-[0_0_0_4px_var(--uui-ring)]">
                      {showPassword ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
                    </button>
                  </div>
                  {/* pod hasłem: podpowiedź po lewej, „Nie pamiętasz hasła?” po prawej (wzór Untitled UI) */}
                  <div className="flex items-start justify-between gap-3">
                    <p id="password-hint" className="text-sm text-[var(--uui-text-tertiary)]">{t('auth.passwordHint')}</p>
                    {mode === 'login' && (
                      <Link to={paths.reset} className="shrink-0 rounded-sm text-sm font-semibold text-[var(--uui-text-secondary)] underline-offset-4 outline-none hover:underline focus-visible:shadow-[0_0_0_4px_var(--uui-ring)]">
                        {t('auth.forgot')}
                      </Link>
                    )}
                  </div>
                </div>}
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
                {isMockMode && withSocial && (
                  <button type="button" disabled={busy} onClick={handleDemo} className="uui-btn uui-btn-secondary">
                    {t('auth.demo')}
                  </button>
                )}
              </div>
            </form>
            )}

            <p className="text-center text-sm text-[var(--uui-text-tertiary)]">
              {copy.switchText}{copy.switchText && ' '}
              <Link to={mode === 'login' ? paths.signup : paths.login} replace
                className="rounded-sm font-semibold text-[var(--uui-text-secondary)] underline-offset-4 outline-none hover:underline focus-visible:shadow-[0_0_0_4px_var(--uui-ring)]">
                {copy.switchLink}
              </Link>
            </p>

            {isMockMode && (
              <p className="rounded-lg border border-[var(--uui-border-secondary)] bg-[var(--uui-bg-secondary)] p-4 text-sm leading-5 text-[var(--uui-text-tertiary)]">
                <span className="font-semibold text-[var(--uui-text-secondary)]">{t('auth.mock')}</span> {t('auth.mockNote')} {DEMO_EMAIL} / {DEMO_PASSWORD}.
              </p>
            )}
            </div>
          </div>
        </div>

        <SiteFooter />
      </div>

      {panel ? panel(dark) : (
        /* Zdjęcie: czarno-białe, z fakturą maty (ta sama nakładka mat-texture co na /login), bez ruchu. */
        <div aria-hidden className="relative hidden w-1/2 overflow-hidden rounded-[24px] bg-[#d9d7d2] lg:block">
          <img src={matPhoto} alt="" className="absolute inset-0 size-full object-cover object-[45%_38%]" />
          <div className="absolute inset-0"><div className="mat-texture size-full" /></div>
          {dark && <div className="absolute inset-0 bg-[rgb(38_38_36/0.12)]" />}
        </div>
      )}
      {busy && <BallOverlay label={copy.busy} />}
    </div>
  )
}
