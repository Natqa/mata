import { useEffect, useState } from 'react'
import memoji from '@/assets/logo-memoji.png'
import memojiWow from '@/assets/memoji-wow.png'
import { useUuiTheme } from '@/lib/uuiTheme'

/**
 * PRÓBA: Memoji z logo wjeżdża na środek, zmienia minę na „:o” (Memoji z wybuchającą głową
 * od Nati, bez niebieskiego tła) i kręci się w kółko. Oba obrazki na tym samym piaskowym kole co logo.
 */
export function MemojiSpinner({ size = 120 }) {
  return (
    <div className="mata-memoji-in" style={{ width: size, height: size }}>
      <div className="mata-memoji-spin relative size-full overflow-hidden rounded-full bg-[#ead9c6]" aria-hidden>
        <img src={memoji} alt="" className="absolute inset-0 size-full" draggable={false} />
        <img src={memojiWow} alt="" className="mata-memoji-o absolute inset-0 size-full bg-[#ead9c6]" draggable={false} />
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
