import { Loader2, Mail } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { PageHeader, PageShell } from '@/components/AppHeader'
import { UuiAvatar } from '@/components/UserMenu'
import { useAuth } from '@/context/AuthContext'
import { useT } from '@/lib/i18n'
import { displayName } from '@/lib/uuiTheme'

/** Dane użytkownika (Untitled UI, układ ustawień: opis po lewej, pola po prawej). */
export function ProfilePage() {
  const { user, updateProfile } = useAuth()
  const { t } = useT()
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
    else toast(t('profile.saved'))
  }

  function handleCancel() {
    setFirstName(meta.first_name ?? '')
    setLastName(meta.last_name ?? '')
  }

  const preview = firstName.trim() || displayName(user)

  return (
    <PageShell>
      <PageHeader title={t('profile.title')}>{t('profile.lead')}</PageHeader>

      <form onSubmit={handleSubmit} className="uui-panel flex w-full max-w-[831px] flex-col">
        <div className="flex flex-col gap-1 border-b border-[var(--uui-border-secondary)] px-6 py-5">
          <h2 className="uui-heading text-lg leading-7">{t('profile.section')}</h2>
          <p className="text-sm text-[var(--uui-text-tertiary)]">{t('profile.sectionLead')}</p>
        </div>

        <div className="flex flex-col divide-y divide-[var(--uui-border-secondary)] px-6">
          <div className="grid gap-4 py-5 md:grid-cols-[280px_1fr] md:gap-8">
            <span className="uui-label">{t('profile.name')}</span>
            <div className="grid max-w-[512px] gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="first-name" className="uui-label">{t('profile.first')}</label>
                <input id="first-name" required autoComplete="given-name" placeholder={t('profile.firstPlaceholder')}
                  className="uui-input" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="last-name" className="uui-label">{t('profile.last')} <span className="font-normal text-[var(--uui-text-tertiary)]">{t('common.optional')}</span></label>
                <input id="last-name" autoComplete="family-name" placeholder={t('profile.lastPlaceholder')}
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
              <p id="email-hint" className="text-sm text-[var(--uui-text-tertiary)]">{t('profile.emailHint')}</p>
            </div>
          </div>

          <div className="grid gap-4 py-5 md:grid-cols-[280px_1fr] md:gap-8">
            <div className="flex flex-col gap-1">
              <span className="uui-label">{t('profile.avatar')}</span>
              <span className="text-sm text-[var(--uui-text-tertiary)]">{t('profile.avatarHint')}</span>
            </div>
            <div className="flex items-center gap-4">
              <UuiAvatar name={preview} size={64} />
              <span className="text-sm text-[var(--uui-text-tertiary)]">{t('profile.preview')} <strong className="font-semibold text-[var(--uui-text-secondary)]">{preview}</strong></span>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-[var(--uui-border-secondary)] px-6 py-4">
          <button type="button" onClick={handleCancel} disabled={!changed || busy} className="uui-button uui-button-secondary">{t('common.cancel')}</button>
          <button type="submit" disabled={!changed || busy || !firstName.trim()} className="uui-button uui-button-primary">
            {busy && <Loader2 className="animate-spin" aria-hidden />}
            {busy ? t('profile.saving') : t('profile.save')}
          </button>
        </div>
      </form>
    </PageShell>
  )
}
