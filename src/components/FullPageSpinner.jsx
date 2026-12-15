import { useT } from '@/lib/i18n'
import { useUuiTheme } from '@/lib/uuiTheme'

/** Piłka do pilatesu narysowana kreską jak ikony Lucide (zaokrąglone końce), z łukami jak piłka gimnastyczna. */
export function PilatesBall({ className = 'size-16' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <circle cx="12" cy="12" r="10" fill="var(--uui-bg-secondary)" />
      <path d="M3.4 7.2c3.2 2.4 6.2 3.6 8.6 3.6s5.4-1.2 8.6-3.6" opacity="0.5" />
      <path d="M2 12c3.6 2.6 6.8 3.8 10 3.8s6.4-1.2 10-3.8" />
      <path d="M4.2 17.4c2.6 1.4 5.2 2.1 7.8 2.1s5.2-.7 7.8-2.1" opacity="0.5" />
      <path d="M7 5.2a7.6 7.6 0 0 1 3-1.3" opacity="0.6" />
    </svg>
  )
}

/** Ekran ładowania: kręcąca się piłka do pilatesu z cieniem pod spodem. */
export function FullPageSpinner() {
  const [dark] = useUuiTheme()
  const { t } = useT()
  return (
    <div className={`uui ${dark ? 'dark' : ''} flex min-h-svh flex-col items-center justify-center gap-3 bg-[var(--uui-bg)] text-[var(--uui-text-primary)]`} role="status">
      <div className="mata-ball text-[var(--uui-text-primary)]">
        <PilatesBall />
      </div>
      <div className="mata-ball-shadow" aria-hidden />
      <span className="sr-only">{t('common.loading')}</span>
    </div>
  )
}
