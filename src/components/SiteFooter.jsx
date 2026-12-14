import { cn } from '@/lib/utils'

/** Stopka na każdym widoku (Untitled UI: tekst 14/20 w kolorze tertiary). Rok liczy się sam. */
export function SiteFooter({ className }) {
  return (
    <p className={cn('text-sm text-[var(--uui-text-tertiary)]', className)}>© {new Date().getFullYear()} Mata by Nati</p>
  )
}
