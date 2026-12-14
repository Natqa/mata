import { isMockMode } from '@/lib/supabase'

/**
 * Administratorka (Nati) zarządza kanałami i pobiera filmy. Rolę nadaje się w Supabase
 * (auth.users.raw_app_meta_data → {"role": "admin"}); zwykła osoba nie może jej sobie ustawić.
 * Funkcja yoga-ai sprawdza to samo po stronie serwera. W trybie demo każdy jest adminem.
 */
export function isAdmin(user) {
  return isMockMode || user?.app_metadata?.role === 'admin'
}
