// Wyzwania: wspólne stałe dla ekranu i trybu mock.

/** Partie ciała (focus dnia) — ten sam zestaw zna funkcja AI. */
export const FOCUSES = ['plecy', 'kark i ramiona', 'brzuch i core', 'biodra', 'nogi i pośladki', 'ramiona i klatka', 'całe ciało', 'rozciąganie', 'relaks i oddech']

/** Które dni tygodnia są treningowe (1) przy danej liczbie dni — odpoczynek rozłożony równo. */
export const WEEK_PATTERNS = {
  3: [1, 0, 1, 0, 1, 0, 0],
  4: [1, 0, 1, 1, 0, 1, 0],
  5: [1, 1, 0, 1, 1, 1, 0],
  6: [1, 1, 1, 0, 1, 1, 1],
  7: [1, 1, 1, 1, 1, 1, 1],
}

/** Data dnia wyzwania (dzień 1 = dzień utworzenia). */
export function challengeDate(challenge, day) {
  const d = new Date(challenge.created_at)
  d.setHours(12, 0, 0, 0)
  d.setDate(d.getDate() + day - 1)
  return d
}

/** Który dzień wyzwania jest dziś (1…length), poza zakresem → null. */
export function todayIndex(challenge) {
  const start = new Date(challenge.created_at)
  start.setHours(0, 0, 0, 0)
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  const n = Math.round((now - start) / 86400000) + 1
  return n >= 1 && n <= challenge.length_days ? n : null
}
