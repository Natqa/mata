import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { listFavoriteIds, setFavorite } from '@/lib/api'

/** Ulubione filmy zalogowanej osoby: zbiór id i przełącznik (zmiana od razu w UI, cofana przy błędzie). */
export function useFavorites() {
  const navigate = useNavigate()
  const [ids, setIds] = useState(() => new Set())
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let alive = true
    listFavoriteIds()
      .then((list) => alive && setIds(new Set(list)))
      .catch(() => {
        // Brak tabeli favorites (migracja 003 nieuruchomiona) — aplikacja działa dalej bez ulubionych.
      })
      .finally(() => alive && setReady(true))
    return () => {
      alive = false
    }
  }, [])

  // Aktualny zbiór w refie: stan z setIds(updater) jest liczony dopiero przy renderze,
  // więc nie da się z niego odczytać „on” przed zapisem.
  const idsRef = useRef(ids)
  idsRef.current = ids

  const toggle = useCallback(async (videoId) => {
    const on = !idsRef.current.has(videoId)
    const apply = (add) => {
      const next = new Set(idsRef.current)
      if (add) next.add(videoId)
      else next.delete(videoId)
      idsRef.current = next
      setIds(next)
    }
    apply(on)
    try {
      await setFavorite(videoId, on)
      // Jak „Zapisano w: …” na YouTube: po dodaniu link do listy, po usunięciu „Cofnij”.
      if (on) {
        toast('Dodano do Ulubionych', { action: { label: 'Zobacz', onClick: () => navigate('/biblioteka?lista=ulubione') } })
      } else {
        toast('Usunięto z Ulubionych', { action: { label: 'Cofnij', onClick: () => toggleRef.current(videoId) } })
      }
    } catch (err) {
      apply(!on)
      toast.error(err.message.includes('favorites') ? 'Ulubione nie są jeszcze włączone w Supabase (migracja 003).' : err.message)
    }
  }, [navigate])
  const toggleRef = useRef(toggle)
  toggleRef.current = toggle

  return { ids, ready, toggle, has: (id) => ids.has(id) }
}
