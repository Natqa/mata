import { useEffect, useState } from 'react'
import { getChallenge } from '@/lib/api'
import { todayIndex } from '@/lib/challenge'

// Kropka przy „Wyzwanie” w menu: dzisiejszy dzień wyzwania to trening i nie jest jeszcze zrobiony.
// Ekran wyzwania wysyła zdarzenie po każdej zmianie, a menu przelicza kropkę.
const EVENT = 'natilates:challenge-changed'

export const notifyChallengeChanged = (challenge) => window.dispatchEvent(new CustomEvent(EVENT, { detail: challenge }))

function hasTodo(challenge) {
  if (!challenge) return false
  const today = todayIndex(challenge)
  const day = today && challenge.days.find((d) => d.day === today)
  return Boolean(day && !day.rest && !day.done_at)
}

export function useChallengeTodo() {
  const [todo, setTodo] = useState(false)
  useEffect(() => {
    let alive = true
    getChallenge().then((c) => alive && setTodo(hasTodo(c))).catch(() => {})
    const onChange = (e) => setTodo(hasTodo(e.detail))
    window.addEventListener(EVENT, onChange)
    return () => { alive = false; window.removeEventListener(EVENT, onChange) }
  }, [])
  return todo
}
