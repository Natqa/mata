import { Loader2, Mail, Trash2, Upload } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { PageHeader, PageShell } from '@/components/AppHeader'
import { UuiAvatar } from '@/components/UserMenu'
import { useAuth } from '@/context/AuthContext'
import { squareJpeg, uploadAvatar } from '@/lib/avatar'
import { useT } from '@/lib/i18n'
import { avatarUrl, displayName } from '@/lib/uuiTheme'

const MAX_PHOTO = 5 * 1024 * 1024

/**
 * Dane użytkownika (Untitled UI, układ ustawień: opis po lewej, pola po prawej).
 * Jak w Figmie (265:675): sam tytuł, jedno pole „Imię”, email tylko do odczytu, awatar ze zdjęciem.
 */
export function ProfilePage() {
  const { user, updateProfile } = useAuth()
  const { t } = useT()
  const meta = user?.user_metadata ?? {}
  const savedPhoto = avatarUrl(user)
  const [firstName, setFirstName] = useState(meta.first_name ?? '')
  // nowe zdjęcie czeka na „Zapisz zmiany”: blob do wysłania + podgląd; null = usunięte
  const [photo, setPhoto] = useState(undefined)
  const [busy, setBusy] = useState(false)
  const fileInput = useRef(null)

  const preview = photo === undefined ? savedPhoto : photo?.url ?? null
  useEffect(() => () => { if (photo?.url) URL.revokeObjectURL(photo.url) }, [photo])

  const changed = firstName.trim() !== (meta.first_name ?? '') || photo !== undefined

  async function handleFile(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) return toast.error(t('profile.notImage'))
    if (file.size > MAX_PHOTO) return toast.error(t('profile.tooBig'))
    try {
      const blob = await squareJpeg(file)
      setPhoto({ blob, url: URL.createObjectURL(blob) })
    } catch {
      toast.error(t('profile.notImage'))
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    try {
      const data = { first_name: firstName.trim() }
      if (photo) data.avatar_url = await uploadAvatar(user.id, photo.blob)
      // usunięte zdjęcie: wracamy do zdjęcia z Google (jeśli jest) albo do litery
      if (photo === null) data.avatar_url = null
      const { error } = await updateProfile(data)
      if (error) throw error
      setPhoto(undefined)
      toast(t('profile.saved'))
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  function handleCancel() {
    setFirstName(meta.first_name ?? '')
    setPhoto(undefined)
  }

  const name = firstName.trim() || displayName(user)

  return (
    <PageShell>
      <PageHeader title={t('profile.title')} />

      <form onSubmit={handleSubmit} className="uui-panel flex flex-col">
        <div className="flex flex-col gap-1 border-b border-[var(--uui-border-secondary)] px-6 py-5">
          <h2 className="uui-heading text-lg leading-7">{t('profile.section')}</h2>
          <p className="text-sm text-[var(--uui-text-tertiary)]">{t('profile.sectionLead')}</p>
        </div>

        <div className="flex flex-col divide-y divide-[var(--uui-border-secondary)] px-6">
          <div className="grid gap-4 py-5 md:grid-cols-[280px_1fr] md:gap-8">
            <label htmlFor="first-name" className="uui-label">{t('profile.first')}</label>
            <input id="first-name" required autoComplete="given-name" placeholder={t('profile.firstPlaceholder')}
              className="uui-input max-w-[248px]" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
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
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-4">
                <UuiAvatar name={name} size={64} src={preview} />
                <span className="text-sm text-[var(--uui-text-tertiary)]">{t('profile.preview')} <strong className="font-semibold text-[var(--uui-text-secondary)]">{name}</strong></span>
              </div>
              {/* wgrywanie zdjęcia: przycisk otwiera wybór pliku; zapis dopiero po „Zapisz zmiany” */}
              <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} onChange={handleFile} />
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" onClick={() => fileInput.current?.click()} className="uui-button uui-button-secondary uui-button-sm">
                  <Upload aria-hidden />
                  {preview ? t('profile.change') : t('profile.upload')}
                </button>
                {preview && (
                  <button type="button" onClick={() => setPhoto(null)} className="uui-button uui-button-secondary uui-button-sm">
                    <Trash2 aria-hidden />
                    {t('profile.removePhoto')}
                  </button>
                )}
              </div>
              <p className="text-sm text-[var(--uui-text-tertiary)]">{t('profile.photoRules')}</p>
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
