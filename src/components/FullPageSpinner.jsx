import { useId } from 'react'
import { MemojiSpinner } from '@/components/MemojiSpinner'
import { useT } from '@/lib/i18n'
import { useUuiTheme } from '@/lib/uuiTheme'

/**
 * Piłka do pilatesu: okrągła, matowa, z miękkim cieniowaniem.
 * Światło i cień stoją w miejscu, a obraca się tylko wentylek,
 * więc wygląda jak piłka, która się toczy (klasa .mata-ball-roll).
 */
export function PilatesBall({ className = 'size-20' }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <defs>
        <radialGradient id={`${id}-body`} cx="38%" cy="32%" r="72%">
          <stop offset="0" stopColor="#e2e8d9" />
          <stop offset="0.55" stopColor="#a9b99b" />
          <stop offset="1" stopColor="#6c7d60" />
        </radialGradient>
        <radialGradient id={`${id}-shade`} cx="70%" cy="78%" r="65%">
          <stop offset="0" stopColor="#2f3a2a" stopOpacity="0.28" />
          <stop offset="1" stopColor="#2f3a2a" stopOpacity="0" />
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
          <circle cx="12" cy="5.2" r="0.9" fill="#56664c" fillOpacity="0.45" />
        </g>
      </g>
      <circle cx="12" cy="12" r="11" fill={`url(#${id}-shade)`} />
      <ellipse cx="8.4" cy="7.4" rx="3.6" ry="2.4" transform="rotate(-28 8.4 7.4)" fill={`url(#${id}-shine)`} />
    </svg>
  )
}

/**
 * Nakładka na cały ekran z kręcącym się Memoji (logo → mina „:O”) i podpisem (np. „Logowanie…”, „AI dobiera trening…”).
 * Wstawiana wewnątrz elementu z klasą .uui, więc bierze jego kolory (jasny/ciemny tryb).
 */
export function BallOverlay({ label }) {
  return (
    <div role="status" aria-live="polite"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-[color-mix(in_srgb,var(--uui-bg)_90%,transparent)] backdrop-blur-sm">
      <MemojiSpinner />
      <p className="mt-4 text-base font-semibold text-[var(--uui-text-secondary)]">{label}</p>
    </div>
  )
}

/** Ekran ładowania: Memoji z logo wjeżdża, robi minę „:O” i kręci się. Piłka (PilatesBall) zostaje na zapas. */
export function FullPageSpinner() {
  const [dark] = useUuiTheme()
  const { t } = useT()
  return (
    <div className={`uui ${dark ? 'dark' : ''} flex min-h-svh flex-col items-center justify-center gap-2 bg-[var(--uui-bg)] text-[var(--uui-text-primary)]`} role="status">
      <MemojiSpinner />
      <span className="sr-only">{t('common.loading')}</span>
    </div>
  )
}
