import { LogOut, RotateCcw, UserRound } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useAuth } from '@/context/AuthContext'
import { resetMockData } from '@/lib/mock/store'
import { isMockMode } from '@/lib/supabase'
import { useT } from '@/lib/i18n'
import { avatarUrl, displayName } from '@/lib/uuiTheme'

/** Okrągły awatar: zdjęcie z Google, a bez niego inicjał (Untitled UI: szare tło, szary inicjał). */
export function UuiAvatar({ name, size = 40, src }) {
  if (src) {
    return (
      <img src={src} alt="" aria-hidden width={size} height={size} referrerPolicy="no-referrer"
        className="shrink-0 rounded-full border border-[var(--uui-border-secondary)] object-cover" style={{ width: size, height: size }} />
    )
  }
  const initial = (name || '?').trim().charAt(0).toUpperCase()
  return (
    <span aria-hidden style={{ width: size, height: size, fontSize: size * 0.4 }}
      className="grid shrink-0 place-items-center rounded-full border border-[var(--uui-border-secondary)] bg-[var(--uui-thumb)] font-semibold text-[var(--uui-text-tertiary)]">
      {initial}
    </span>
  )
}

const ITEM = 'gap-2 rounded-md px-2.5 py-2 text-sm font-medium text-[var(--uui-text-secondary)] focus:bg-[var(--uui-bg-secondary)] focus:text-[var(--uui-text-primary)] [&_svg]:size-4 [&_svg]:text-[var(--uui-text-tertiary)]'

export function UserMenu({ dark }) {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const { t } = useT()
  const name = displayName(user)
  const lastName = user?.user_metadata?.last_name?.trim()

  async function handleSignOut() {
    const { error } = await signOut()
    if (error) toast.error(error.message)
    else navigate('/login', { replace: true })
  }

  async function handleResetMock() {
    await signOut()
    resetMockData()
    window.location.assign('/login')
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="flex max-w-[240px] items-center gap-3 rounded-lg p-0.5 pr-2 text-left outline-none hover:bg-[var(--uui-bg-secondary)] focus-visible:shadow-[0_0_0_4px_var(--uui-ring)]"
        aria-label={t('menu.account', { name })}>
        <UuiAvatar name={name} src={avatarUrl(user)} />
        <span className="hidden truncate text-sm font-semibold text-[var(--uui-text-secondary)] sm:inline">{name}</span>
      </DropdownMenuTrigger>
      {/* Menu renderuje się poza stroną, więc dostaje własny zakres tokenów .uui */}
      <DropdownMenuContent align="end" sideOffset={8}
        className={`uui ${dark ? 'dark' : ''} w-64 rounded-lg border border-[var(--uui-border-secondary)] bg-[var(--uui-bg)] p-1.5 text-[var(--uui-text-primary)] shadow-lg`}>
        <DropdownMenuLabel className="flex items-center gap-3 px-2.5 py-2 font-normal">
          <UuiAvatar name={name} src={avatarUrl(user)} />
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-semibold text-[var(--uui-text-secondary)]">{lastName ? `${name} ${lastName}` : name}</span>
            <span className="truncate text-sm text-[var(--uui-text-tertiary)]">{user?.email}</span>
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="my-1 bg-[var(--uui-border-secondary)]" />
        <DropdownMenuGroup>
          <DropdownMenuItem className={ITEM} onSelect={() => navigate('/profil')}>
            <UserRound />
            {t('menu.profile')}
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator className="my-1 bg-[var(--uui-border-secondary)]" />
        <DropdownMenuItem className={ITEM} onSelect={handleSignOut}>
          <LogOut />
          {t('menu.signOut')}
        </DropdownMenuItem>
        {isMockMode && (
          <DropdownMenuItem className={`${ITEM} text-[var(--uui-error)] [&_svg]:text-[var(--uui-error)]`} onSelect={handleResetMock}>
            <RotateCcw />
            {t('menu.resetMock')}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
