import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useT } from '@/lib/i18n'

// WCAG 2.4.2: każda strona ma własny tytuł karty, np. „Katalog · Natilates”.
const TITLES = [
  ['/wyzwanie', 'nav.challenge'],
  ['/katalog', 'nav.library'],
  ['/zapisane', 'nav.saved'],
  ['/historia', 'nav.history'],
  ['/profil', 'profile.title'],
  ['/s/', 'title.session'],
  ['/login', 'title.login'],
  ['/signup', 'title.signup'],
  ['/reset-hasla', 'auth.reset.title'],
  ['/nowe-haslo', 'auth.newPassword.title'],
  ['/prywatnosc', 'title.privacy'],
]

export function PageTitle() {
  const { pathname } = useLocation()
  const { t, lang } = useT()
  useEffect(() => {
    const hit = pathname === '/' ? 'nav.home' : TITLES.find(([p]) => pathname.startsWith(p))?.[1]
    document.title = hit ? `${t(hit).replace(/ /g, ' ')} · Natilates` : 'Natilates'
  }, [pathname, lang, t])
  return null
}
