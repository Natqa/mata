import { useT } from '@/lib/i18n'
import { useUuiTheme } from '@/lib/uuiTheme'

/** Piłka do pilatesu narysowana kreską jak ikony Lucide (stroke 2, zaokrąglone końce). */
export function PilatesBall({ className = 'size-14' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <circle cx="12" cy="12" r="10" fill="var(--uui-bg-secondary)" />
      <path d="M2.6 9.6c5.6 3.2 13.2 3.2 18.8 0" />
      <path d="M2.6 14.4c5.6 3.2 13.2 3.2 18.8 0" opacity="0.45" />
      <path d="M12 2c-3.4 3.6-3.4 16.4 0 20" />
      <path d="M6.6 5.6a7.5 7.5 0 0 1 2.6-1.8" opacity="0.6" />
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
