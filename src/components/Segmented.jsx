import { useRef } from 'react'

/**
 * Przyciski w jednym rzędzie, z których wybiera się jedną opcję (np. „Ile masz czasu?”).
 * Zachowują się jak grupa przełączników (WCAG / ARIA radiogroup): Tab wchodzi na wybraną
 * opcję, a strzałki przesuwają wybór; Home / End skaczą na początek i koniec.
 */
export function Segmented({ id, label, options, value, onChange, render }) {
  const refs = useRef([])
  const current = Math.max(0, options.indexOf(value))

  function onKeyDown(event) {
    const last = options.length - 1
    const next = { ArrowRight: current + 1, ArrowDown: current + 1, ArrowLeft: current - 1, ArrowUp: current - 1, Home: 0, End: last }[event.key]
    if (next === undefined) return
    event.preventDefault()
    const i = (next + options.length) % options.length
    onChange(options[i])
    refs.current[i]?.focus()
  }

  return (
    <div className="flex flex-col gap-1.5">
      <span id={id} className="uui-label">{label}</span>
      <div className="inline-flex w-fit overflow-hidden rounded-lg border border-[var(--uui-field-border)] shadow-[var(--uui-shadow-xs)]"
        role="radiogroup" aria-labelledby={id} onKeyDown={onKeyDown}>
        {options.map((option, i) => {
          const on = i === current
          return (
            <button key={option} ref={(el) => { refs.current[i] = el }} type="button" role="radio" aria-checked={on}
              tabIndex={on ? 0 : -1} onClick={() => onChange(option)}
              className={`h-10 px-4 text-sm font-semibold outline-none transition-colors focus-visible:z-10 focus-visible:shadow-[inset_0_0_0_2px_var(--uui-ring)] ${i ? 'border-l border-[var(--uui-field-border)]' : ''} ${on ? 'bg-[var(--uui-bg-secondary)] text-[var(--uui-text-primary)]' : 'bg-[var(--uui-bg)] text-[var(--uui-text-secondary)] hover:bg-[var(--uui-bg-secondary)]'}`}>
              {render(option)}
            </button>
          )
        })}
      </div>
    </div>
  )
}
