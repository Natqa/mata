import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { SiteFooter } from '@/components/SiteFooter'
import { glue } from '@/lib/typography'
import { useUuiTheme } from '@/lib/uuiTheme'

// Polityka prywatności: dostępna bez logowania (Google wymaga jej linku na ekranie zgody).
const SECTIONS = [
  ['Kto prowadzi Natilates', [
    'Natilates to projekt prowadzony prywatnie przez jego autorkę, bez celów komercyjnych. Aplikacja pomaga dobrać trening jogi, pilatesu lub stretchingu z darmowych filmów na YouTube.',
  ]],
  ['Jakie dane zbieramy', [
    'Adres email i hasło (hasło jest przechowywane wyłącznie w zaszyfrowanej postaci).',
    'Przy logowaniu przez Google: imię, adres email i zdjęcie profilowe z konta Google. Nie mamy dostępu do Twojej poczty, plików ani kontaktów.',
    'To, co sama wpiszesz lub zapiszesz w aplikacji: imię, zdjęcie profilowe, samopoczucie, wybrany czas treningu, zapisane filmy, historię treningów i wyzwania.',
  ]],
  ['Po co nam te dane', [
    'Żeby Cię zalogować, zapamiętać Twoje ustawienia i pokazać historię treningów.',
    'Żeby dobrać trening do Twojego samopoczucia. Opis samopoczucia i preferencje trafiają do modelu AI (OpenAI), który wybiera filmy. Nie wysyłamy tam Twojego adresu email ani imienia.',
  ]],
  ['Gdzie są przechowywane', [
    'Dane są przechowywane w usłudze Supabase. Strona działa na serwerach Vercel. Filmy odtwarzane są z YouTube, który stosuje własną politykę prywatności.',
    'Nie sprzedajemy danych i nie udostępniamy ich nikomu do celów reklamowych.',
  ]],
  ['Twoje prawa', [
    'Możesz w każdej chwili zmienić imię i zdjęcie w ustawieniach profilu.',
    'Możesz poprosić autorkę aplikacji o wgląd w swoje dane lub o usunięcie konta razem ze wszystkimi danymi.',
  ]],
]

export function PrivacyPage() {
  const [dark] = useUuiTheme()
  return (
    <div className={`uui ${dark ? 'dark' : ''} flex min-h-svh flex-col bg-[var(--uui-bg)] text-[var(--uui-text-primary)]`}>
      <main className="mx-auto flex w-full max-w-[720px] flex-1 flex-col gap-8 px-4 py-12 sm:px-6">
        <Link to="/" className="inline-flex w-fit items-center gap-2 text-sm font-semibold text-[var(--uui-text-tertiary)] hover:text-[var(--uui-text-secondary)]">
          <ArrowLeft className="size-4" aria-hidden />
          Wróć do Natilates
        </Link>
        <header className="flex flex-col gap-2">
          <h1 className="uui-heading text-3xl leading-[38px]">Polityka prywatności</h1>
          <p className="text-[var(--uui-text-tertiary)]">{glue('Ostatnia aktualizacja: 16 grudnia 2026')}</p>
        </header>
        {SECTIONS.map(([title, items]) => (
          <section key={title} className="flex flex-col gap-3">
            <h2 className="uui-heading text-lg leading-7">{title}</h2>
            <ul className="flex list-disc flex-col gap-2 pl-5 text-[var(--uui-text-secondary)]">
              {items.map((text) => <li key={text}>{glue(text)}</li>)}
            </ul>
          </section>
        ))}
      </main>
      <div className="mx-auto w-full max-w-[720px] px-4 py-8 sm:px-6"><SiteFooter /></div>
    </div>
  )
}
