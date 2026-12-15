import { useId } from 'react'
import { useT } from '@/lib/i18n'
import { useUuiTheme } from '@/lib/uuiTheme'

/**
 * Piłka do pilatesu: okrągła, matowa, z miękkim cieniowaniem.
 * Światło i cień stoją w miejscu, a obraca się tylko szew z wentylkiem,
 * więc wygląda jak piłka, która się toczy (klasa .mata-ball-roll).
 */
export function PilatesBall({ className = 'size-20' }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <defs>
        <radialGradient id={`${id}-body`} cx="38%" cy="32%" r="72%">
          <stop offset="0" stopColor="#f2d6c8" />
          <stop offset="0.55" stopColor="#d9a691" />
          <stop offset="1" stopColor="#a96f5b" />
        </radialGradient>
        <radialGradient id={`${id}-shade`} cx="70%" cy="78%" r="65%">
          <stop offset="0" stopColor="#5a3326" stopOpacity="0.28" />
          <stop offset="1" stopColor="#5a3326" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-shine`} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.75" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${id}-clip`}>
          <circle cx="12" cy="12" r="11" />
        </clipPath>
      </defs>
      <circle cx="12" cy="12" r="11" fill={`url(#${id}-body)`} />
      <g clipPath={`url(#${id}-clip)`}>
        <g className="mata-ball-roll">
          <path d="M1 12.6c3.4 2.2 7 3.2 11 3.2s7.6-1 11-3.2" fill="none" stroke="#8f5a47" strokeOpacity="0.35" strokeWidth="0.6" strokeLinecap="round" />
          <circle cx="12" cy="5.2" r="0.9" fill="#8f5a47" fillOpacity="0.45" />
        </g>
      </g>
      <circle cx="12" cy="12" r="11" fill={`url(#${id}-shade)`} />
      <ellipse cx="8.4" cy="7.4" rx="3.6" ry="2.4" transform="rotate(-28 8.4 7.4)" fill={`url(#${id}-shine)`} />
    </svg>
  )
}

/** Ekran ładowania: tocząca się piłka do pilatesu z miękkim cieniem na podłodze. */
export function FullPageSpinner() {
  const [dark] = useUuiTheme()
  const { t } = useT()
  return (
    <div className={`uui ${dark ? 'dark' : ''} flex min-h-svh flex-col items-center justify-center gap-2 bg-[var(--uui-bg)] text-[var(--uui-text-primary)]`} role="status">
      <PilatesBall />
      <div className="mata-ball-shadow" aria-hidden />
      <span className="sr-only">{t('common.loading')}</span>
    </div>
  )
}
