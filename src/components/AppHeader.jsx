import { Heart, Moon, Sun } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import { Logo } from '@/components/Logo'
import { SiteFooter } from '@/components/SiteFooter'
import { LanguageToggle } from '@/components/LanguageToggle'
import { UserMenu } from '@/components/UserMenu'
import { useT } from '@/lib/i18n'
import { useUuiTheme } from '@/lib/uuiTheme'

const LINKS = [
  { to: '/', label: 'nav.home', end: true },
  { to: '/katalog', label: 'nav.library' },
  { to: '/historia', label: 'nav.history' },
]

/** Nagłówek w stylu Untitled UI (jak ekran logowania): logo, nawigacja, tryb jasny/ciemny, konto. */
export function AppHeader({ dark, onToggleTheme }) {
  const { t } = useT()
  return (
    <header className="border-b border-[var(--uui-border-secondary)] bg-[var(--uui-bg)]">
      <div className="mx-auto flex h-[72px] max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6">
        <nav className="flex items-center gap-4 sm:gap-6" aria-label={t('nav.main')}>
          <Logo />
          <div className="flex items-center gap-1">
            {LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end} className="uui-nav-item px-2.5 text-sm sm:px-3 sm:text-base">
                {t(l.label)}
              </NavLink>
            ))}
          </div>
        </nav>
        <div className="flex items-center gap-3">
          <LanguageToggle className="uui-button uui-button-secondary uui-button-icon" />
          <button type="button" onClick={onToggleTheme}
            aria-label={t(dark ? 'theme.light' : 'theme.dark')}
            className="uui-button uui-button-secondary uui-button-icon">
            {/* ikona trybu po kliknięciu: jasny = księżyc, ciemny = słońce */}
            {dark ? <Sun aria-hidden /> : <Moon aria-hidden />}
          </button>
          {/* Ulubione: skrót do listy ulubionych w Katalogu, tuż obok konta */}
          <Link to="/katalog?lista=ulubione" aria-label={t('library.favorites')} title={t('library.favorites')}
            className="uui-button uui-button-secondary uui-button-icon">
            <Heart aria-hidden />
          </Link>
          <UserMenu dark={dark} />
        </div>
      </div>
    </header>
  )
}

export function PageShell({ children }) {
  const [dark, toggleTheme] = useUuiTheme()
  return (
    <div className={`uui ${dark ? 'dark' : ''} flex min-h-svh flex-col bg-[var(--uui-bg)] text-[var(--uui-text-primary)] transition-colors duration-300`}>
      <AppHeader dark={dark} onToggleTheme={toggleTheme} />
      <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-8 px-4 pt-8 pb-16 sm:px-6 sm:pt-10">{children}</main>
      <footer className="border-t border-[var(--uui-border-secondary)]">
        <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6"><SiteFooter /></div>
      </footer>
    </div>
  )
}

/** Nagłówek strony: tytuł 30/38 i tekst pomocniczy (jak "Sprawdzone przeze mnie" na logowaniu). */
export function PageHeader({ title, children, actions }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="uui-page-title">{title}</h1>
        {children && <p className="text-base text-[var(--uui-text-tertiary)]">{children}</p>}
      </div>
      {actions}
    </div>
  )
}
