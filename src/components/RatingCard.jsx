import { Loader2, Pencil } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { RATING_LABELS, StarRating } from '@/components/StarRating'
import { rateSession } from '@/lib/api'

/**
 * "Jak było?" pod filmem. Ocena dotyczy filmu, który jest teraz włączony
 * (wybór AI albo alternatywa). AI bierze oceny pod uwagę przy kolejnych doborach.
 */
export function RatingCard({ session, video, onSaved }) {
  const rated = Boolean(session.rating)
  const [editing, setEditing] = useState(!rated)
  const [rating, setRating] = useState(session.rating ?? 0)
  const [note, setNote] = useState(session.rating_note ?? '')
  const [busy, setBusy] = useState(false)

  const ratedOtherVideo = rated && session.rated_video_id && session.rated_video_id !== video.id

  async function handleSave(event) {
    event.preventDefault()
    if (!rating) return
    setBusy(true)
    try {
      const saved = await rateSession(session.id, {
        rating,
        note: note.trim(),
        videoId: video.id,
        doneAt: session.done_at,
      })
      onSaved(saved)
      setEditing(false)
      toast('Dzięki! AI weźmie to pod uwagę następnym razem.')
    } catch (err) {
      toast.error(err.message)
    }
    setBusy(false)
  }

  if (!editing) {
    return (
      <section className="uui-panel flex flex-col gap-3 p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-2">
            <span className="text-sm font-semibold text-[var(--uui-text-secondary)]">Twoja ocena</span>
            <div className="flex items-center gap-2">
              <StarRating value={session.rating} />
              <span className="text-sm font-medium text-[var(--uui-text-primary)]">{RATING_LABELS[session.rating]}</span>
            </div>
          </div>
          <button type="button" onClick={() => setEditing(true)} className="uui-button uui-button-secondary uui-button-sm">
            <Pencil aria-hidden />
            Zmień
          </button>
        </div>
        {session.rating_note && <p className="text-sm leading-5 text-[var(--uui-text-tertiary)]">„{session.rating_note}”</p>}
        {ratedOtherVideo && (
          <p className="text-xs text-[var(--uui-text-tertiary)]">Ocena dotyczy innego filmu z tej sesji.</p>
        )}
      </section>
    )
  }

  return (
    <form onSubmit={handleSave} className="uui-panel flex flex-col gap-5 p-6">
      <div className="flex flex-col gap-1">
        <h2 className="uui-heading text-lg leading-7">Jak było?</h2>
        <p className="text-sm text-[var(--uui-text-tertiary)]">Oceniasz film: {video.title}</p>
      </div>
      <StarRating value={rating} onChange={setRating} />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="rating-note" className="uui-label">Notatka <span className="font-normal text-[var(--uui-text-tertiary)]">(opcjonalnie)</span></label>
        <textarea
          id="rating-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={500}
          placeholder="Jak się czujesz po treningu? Co było za łatwe albo za trudne?"
          className="uui-textarea min-h-[96px]"
        />
      </div>
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={!rating || busy} className="uui-button uui-button-primary">
          {busy && <Loader2 className="animate-spin" aria-hidden />}
          Zapisz ocenę
        </button>
        {rated && (
          <button type="button" onClick={() => setEditing(false)} className="uui-button uui-button-secondary">
            Anuluj
          </button>
        )}
      </div>
    </form>
  )
}
