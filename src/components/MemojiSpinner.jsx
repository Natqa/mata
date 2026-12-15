import { useEffect, useId, useState } from 'react'
import memoji from '@/assets/logo-memoji.png'
import { useUuiTheme } from '@/lib/uuiTheme'

/**
 * PRÓBA: Memoji z logo wjeżdża na środek, robi minę „:o” i kręci się w kółko.
 * Mina „:o” jest dorysowana na zdjęciu logo: łata w kolorze skóry zakrywa język i uśmiech,
 * na niej okrągłe usta. Całość przycięta do koła, żeby obrót wyglądał miękko.
 */
export function MemojiSpinner({ size = 120 }) {
  const id = useId().replace(/:/g, '')
  return (
    <div className="mata-memoji-in" style={{ width: size, height: size }}>
      <svg viewBox="0 0 320 320" width={size} height={size} className="mata-memoji-spin" aria-hidden>
        <defs>
          <clipPath id={`${id}-c`}><circle cx="160" cy="160" r="152" /></clipPath>
          <linearGradient id={`${id}-skin`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#cc9e7e" />
            <stop offset="0.6" stopColor="#be8f6f" />
            <stop offset="1" stopColor="#a87a5b" />
          </linearGradient>
          <radialGradient id={`${id}-mouth`} cx="50%" cy="35%" r="65%">
            <stop offset="0" stopColor="#2e0f0d" />
            <stop offset="0.75" stopColor="#55211d" />
            <stop offset="1" stopColor="#7c3c34" />
          </radialGradient>
          <filter id={`${id}-soft`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3" /></filter>
          <filter id={`${id}-s1`}><feGaussianBlur stdDeviation="1.2" /></filter>
        </defs>
        <g clipPath={`url(#${id}-c)`}>
          <image href={memoji} width="320" height="320" />
          <g className="mata-memoji-o">
            <ellipse cx="189" cy="244" rx="18" ry="10" fill="#210901" filter={`url(#${id}-s1)`} />
            <path d="M146 200C150 186 214 182 218 196C220 214 206 234 184 236C162 236 146 220 146 200Z" fill={`url(#${id}-skin)`} filter={`url(#${id}-soft)`} />
            <ellipse cx="182" cy="209" rx="8.5" ry="11" fill={`url(#${id}-mouth)`} />
            <ellipse cx="182" cy="203" rx="5" ry="2" fill="#fff" opacity="0.2" />
          </g>
        </g>
      </svg>
    </div>
  )
}

/** Strona próbna /proba-ladowania: animacja odtwarza się od nowa co 4 s, żeby było widać wejście. */
export function MemojiSpinnerDemo() {
  const [dark] = useUuiTheme()
  const [run, setRun] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setRun((r) => r + 1), 4000)
    return () => clearInterval(t)
  }, [])
  return (
    <div className={`uui ${dark ? 'dark' : ''} flex min-h-svh flex-col items-center justify-center gap-6 bg-[var(--uui-bg)]`} role="status">
      <MemojiSpinner key={run} />
      <p className="text-base font-semibold text-[var(--uui-text-secondary)]">Ładowanie…</p>
    </div>
  )
}
