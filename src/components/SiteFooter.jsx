import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'

/** Stopka na każdym widoku (Untitled UI: tekst 14/20 w kolorze tertiary). Rok liczy się sam. */
export function SiteFooter({ className }) {
  return (
    <p className={cn('flex flex-wrap gap-x-4 gap-y-1 text-sm text-[var(--uui-text-tertiary)]', className)}>
      <span>© {new Date().getFullYear()} Natilates</span>
      <Link to="/prywatnosc" className="underline-offset-2 hover:underline">Polityka prywatności</Link>
    </p>
  )
}
