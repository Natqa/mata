import { tr } from '@/lib/i18n'

// Supabase zwraca błędy logowania po angielsku. Tłumaczymy najczęstsze na prosty język
// (heurystyka Nielsena 9: co się stało i co zrobić). Nieznane zostają jak są.
const MAP = [
  [/invalid login credentials/i, 'authErr.invalid'],
  [/email not confirmed/i, 'authErr.notConfirmed'],
  [/user already registered|already been registered/i, 'authErr.exists'],
  [/password should be at least|weak password/i, 'authErr.weak'],
  [/rate limit|too many|for security purposes/i, 'authErr.rate'],
  [/invalid email|unable to validate email|email address .* is invalid/i, 'authErr.email'],
  [/same password|should be different/i, 'authErr.samePassword'],
  [/session|jwt|expired|not authenticated/i, 'authErr.session'],
  [/failed to fetch|network/i, 'authErr.network'],
]

export function authMessage(error) {
  const text = error?.message ?? String(error ?? '')
  const hit = MAP.find(([re]) => re.test(text))
  return hit ? tr(hit[1]) : text
}
