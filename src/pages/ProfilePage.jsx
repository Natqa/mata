import { Loader2, Mail } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { PageHeader, PageShell } from '@/components/AppHeader'
import { UuiAvatar } from '@/components/UserMenu'
import { useAuth } from '@/context/AuthContext'
import { displayName } from '@/lib/uuiTheme'

/** Dane użytkownika (Untitled UI, układ ustawień: opis po lewej, pola po prawej). */
export function ProfilePage() {
  const { user, updateProfile } = useAuth()
  const meta = user?.user_metadata ?? {}
  const [firstName, setFirstName] = useState(meta.first_name ?? '')
  const [lastName, setLastName] = useState(meta.last_name ?? '')
  const [busy, setBusy] = useState(false)

  const changed = firstName.trim() !== (meta.first_name ?? '') || lastName.trim() !== (meta.last_name ?? '')

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    const { error } = await updateProfile({ first_name: firstName.trim(), last_name: lastName.trim() })
    setBusy(false)
    if (error) toast.error(error.message)
    else toast('Zapisano dane profilu.')
  }

  function handleCancel() {
    setFirstName(meta.first_name ?? '')
    setLastName(meta.last_name ?? '')
  }

  const preview = firstName.trim() || displayName(user)

  return (
    <PageShell>
      <PageHeader title="Twój profil">Twoje dane w Macie. Imię widać w nagłówku aplikacji.</PageHeader>

      <form onSubmit={handleSubmit} className="uui-panel flex flex-col">
        <div className="flex flex-col gap-1 border-b border-[var(--uui-border-secondary)] px-6 py-5">
          <h2 className="uui-heading text-lg leading-7">Dane osobowe</h2>
          <p className="text-sm text-[var(--uui-text-tertiary)]">Zmień, jak masz na imię i jak się do Ciebie zwracamy.</p>
        </div>

        <div className="flex flex-col divide-y divide-[var(--uui-border-secondary)] px-6">
          <div className="grid gap-4 py-5 md:grid-cols-[280px_1fr] md:gap-8">
            <span className="uui-label">Imię i nazwisko</span>
            <div className="grid max-w-[512px] gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="first-name" className="uui-label">Imię</label>
                <input id="first-name" required autoComplete="given-name" placeholder="Np. Natalia"
                  className="uui-input" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="last-name" className="uui-label">Nazwisko <span className="font-normal text-[var(--uui-text-tertiary)]">(opcjonalnie)</span></label>
                <input id="last-name" autoComplete="family-name" placeholder="Np. Kowalska"
                  className="uui-input" value={lastName} onChange={(e) => setLastName(e.target.value)} />
              </div>
            </div>
          </div>

          <div className="grid gap-4 py-5 md:grid-cols-[280px_1fr] md:gap-8">
            <label htmlFor="email" className="uui-label">Email</label>
            <div className="flex max-w-[512px] flex-col gap-1.5">
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-[var(--uui-placeholder)]" aria-hidden />
                <input id="email" type="email" readOnly value={user?.email ?? ''} aria-describedby="email-hint"
                  className="uui-input bg-[var(--uui-bg-secondary)] pl-[42px] text-[var(--uui-text-tertiary)]" />
              </div>
              <p id="email-hint" className="text-sm text-[var(--uui-text-tertiary)]">Email służy do logowania i nie da się go tu zmienić.</p>
            </div>
          </div>

          <div className="grid gap-4 py-5 md:grid-cols-[280px_1fr] md:gap-8">
            <div className="flex flex-col gap-1">
              <span className="uui-label">Twój awatar</span>
              <span className="text-sm text-[var(--uui-text-tertiary)]">Pierwsza litera imienia.</span>
            </div>
            <div className="flex items-center gap-4">
              <UuiAvatar name={preview} size={64} />
              <span className="text-sm text-[var(--uui-text-tertiary)]">Tak zobaczysz siebie w nagłówku: <strong className="font-semibold text-[var(--uui-text-secondary)]">{preview}</strong></span>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-[var(--uui-border-secondary)] px-6 py-4">
          <button type="button" onClick={handleCancel} disabled={!changed || busy} className="uui-button uui-button-secondary">Anuluj</button>
          <button type="submit" disabled={!changed || busy || !firstName.trim()} className="uui-button uui-button-primary">
            {busy && <Loader2 className="animate-spin" aria-hidden />}
            {busy ? 'Zapisywanie…' : 'Zapisz zmiany'}
          </button>
        </div>
      </form>
    </PageShell>
  )
}
