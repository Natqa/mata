import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { auth } from '@/lib/auth'
import { tr } from '@/lib/i18n'

// Gdy logowanie przez Google się nie uda, Supabase wraca z ?error=… (albo #error=…).
// Bez tego osoba po cichu lądowała z powrotem na ekranie logowania.
function readOAuthError() {
  const params = new URLSearchParams(window.location.search + '&' + window.location.hash.slice(1))
  if (!params.get('error') && !params.get('error_description')) return false
  window.history.replaceState(null, '', window.location.pathname)
  return true
}

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (readOAuthError()) setTimeout(() => toast.error(tr('authErr.oauth')), 300)
    auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
      // Raz przy wejściu odświeżamy sesję, żeby zmiany ról (np. admin) z Supabase działały bez ponownego logowania.
      if (data.session && auth.refreshSession) auth.refreshSession().catch(() => {})
    })
    const { data: listener } = auth.onAuthStateChange((_event, next) => setSession(next))
    return () => listener.subscription.unsubscribe()
  }, [])

  const value = useMemo(
    () => ({
      session,
      user: session?.user ?? null,
      loading,
      signIn: (email, password) => auth.signInWithPassword({ email, password }),
      signUp: (email, password) =>
        auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } }),
      // Google przez Supabase OAuth: przekierowanie do Google i powrót do aplikacji już zalogowanym.
      signInWithGoogle: () =>
        auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } }),
      signOut: () => auth.signOut(),
      // Reset hasła: Supabase wysyła maila z linkiem do /nowe-haslo (tam link loguje i można ustawić hasło).
      resetPassword: (email) =>
        auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/nowe-haslo` }),
      updatePassword: (password) => auth.updateUser({ password }),
      // Dane profilu (imię, nazwisko) w user_metadata konta Supabase.
      updateProfile: (data) => auth.updateUser({ data }),
    }),
    [session, loading],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>')
  return context
}
