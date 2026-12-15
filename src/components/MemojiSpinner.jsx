import { useEffect, useState } from 'react'
import memojiSmile from '@/assets/memoji-smile.png'
import { useUuiTheme } from '@/lib/uuiTheme'

/**
 * PRÓBA: uśmiechnięte Memoji Nati (bez zielonego tła, na piaskowym kole jak w logo)
 * wjeżdża na środek i kręci się w kółko.
 */
export function MemojiSpinner({ size = 120 }) {
  return (
    <div className="mata-memoji-in" style={{ width: size, height: size }}>
      <div className="mata-memoji-spin relative size-full overflow-hidden rounded-full bg-[#ead9c6]" aria-hidden>
        <img src={memojiSmile} alt="" className="absolute inset-0 size-full" draggable={false} />
      </div>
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
