import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'

/**
 * Przełącznik języka obok przełącznika trybu jasny/ciemny: kwadratowy przycisk
 * secondary z kodem języka, na który się przełącza (PL → „EN”, EN → „PL”).
 * className: klasy przycisku (aplikacja: uui-button…, logowanie: uui-btn…).
 */
export function LanguageToggle({ className }) {
  const { lang, setLang, t } = useT()
  const next = lang === 'pl' ? 'en' : 'pl'
  return (
    <button type="button" onClick={() => setLang(next)} aria-label={t('lang.switch')} title={t('lang.switch')}
      lang={next} className={cn('text-sm font-semibold', className)}>
      {next.toUpperCase()}
    </button>
  )
}
