import { Heart } from 'lucide-react'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'

/**
 * Serce „ulubione”.
 * variant="icon": przycisk-ikona (Untitled UI, secondary, sm) — na miniaturze filmu.
 * variant="button": przycisk z napisem — przy filmie w sesji.
 */
export function FavoriteButton({ on, onToggle, variant = 'icon', className }) {
  const { t } = useT()
  const label = on ? t('fav.remove') : t('fav.add')
  const heart = <Heart aria-hidden className={cn('transition-colors', on && 'fill-[var(--uui-favorite)] text-[var(--uui-favorite)]')} />
  if (variant === 'button') {
    return (
      <button type="button" onClick={onToggle} aria-pressed={on} className={cn('uui-button uui-button-secondary', className)}>
        {heart}
        {on ? t('fav.on') : t('fav.add')}
      </button>
    )
  }
  return (
    <button type="button" onClick={onToggle} aria-pressed={on} aria-label={label} title={label}
      className={cn('uui-button uui-button-secondary uui-button-icon uui-favorite-icon', className)}>
      {heart}
    </button>
  )
}
