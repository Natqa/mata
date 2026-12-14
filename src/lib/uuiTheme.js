import { useEffect, useState } from 'react'
import { tr } from '@/lib/i18n'

// Ten sam klucz co ekran logowania Untitled UI, więc tryb jasny/ciemny jest wspólny.
export const UUI_THEME_KEY = 'mata-uui-theme'

function initialTheme() {
  try {
    const saved = localStorage.getItem(UUI_THEME_KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch { /* brak dostępu do localStorage */ }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

/** Zwraca [czyCiemny, przełącz]. Zapamiętuje wybór w localStorage. */
export function useUuiTheme() {
  const [theme, setTheme] = useState(initialTheme)
  useEffect(() => {
    try { localStorage.setItem(UUI_THEME_KEY, theme) } catch { /* bez zapisu */ }
  }, [theme])
  return [theme === 'dark', () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))]
}

/** Imię do wyświetlenia: z profilu, a gdy go brak, początek adresu email. */
export function displayName(user) {
  const meta = user?.user_metadata ?? {}
  // Własne imię z profilu, potem imię z konta Google, na końcu początek emaila.
  const google = (meta.full_name || meta.name || '').trim().split(/\s+/)[0]
  return meta.first_name?.trim() || google || user?.email?.split('@')[0] || tr('common.account')
}

/** Zdjęcie z konta Google (Supabase zapisuje je w user_metadata). */
export function avatarUrl(user) {
  return user?.user_metadata?.avatar_url || user?.user_metadata?.picture || null
}
