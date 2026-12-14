import { useT } from '@/lib/i18n'
import { Link } from 'react-router-dom'
import memoji from '@/assets/logo-memoji.png'

/** Poprzednie logo (zostawione na zapas): łuk 40px, w środku prosta "mata" z oddechem. */
export function LogoMarkMata({ size = 40 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden>
      <path d="M0 20a20 20 0 0 1 40 0v12a8 8 0 0 1-8 8H8a8 8 0 0 1-8-8Z" fill="var(--primary)" />
      <circle cx="20" cy="15" r="4" fill="#fff" />
      <path d="M10 27c3.5-4 6.5-6 10-6s6.5 2 10 6" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" fill="none" />
    </svg>
  )
}

/** Logo: cały Memoji Nati w zaokrąglonym kwadracie (promień 10 px przy 40 px), na ciepłym piaskowym tle. */
export function LogoMark({ size = 40 }) {
  return <img src={memoji} width={size} height={size} alt="" aria-hidden className="block select-none" draggable={false} />
}

export function Logo({ to = '/' }) {
  const { t } = useT()
  return (
    <Link to={to} aria-label={`Mata by Nati — ${t('logo.home').split('— ')[1]}`} className="shrink-0 rounded-[12px] outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
      <LogoMark />
    </Link>
  )
}
