// Kanały YouTube, z których AI dobiera treningi.
// Żeby dodać kanał, dopisz tu link i kliknij "Pobierz filmy" w Bibliotece.
export const DEFAULT_CHANNELS = [
  'https://www.youtube.com/@mayaradnaiyoga',
  'https://www.youtube.com/@BasiaTworekNinjaYogi',
  'https://www.youtube.com/@adachruscielpilates',
  'https://www.youtube.com/@oksa.pilatess',
  'https://www.youtube.com/@OlaZelazo',
  'https://www.youtube.com/@malva.stretching',
  'https://www.youtube.com/@KasiaKilartreningi',
  'https://www.youtube.com/@dagmarasyprzak6076',
  'https://www.youtube.com/@FlowWithMira',
  'https://www.youtube.com/@Sofabar',
]

// Kanały, z których bierzemy tylko wybrane rodzaje treningów (klucz: @nazwa małymi literami).
// AI dostaje to przy pobieraniu filmów; inne treningi z tego kanału pomija.
const CHANNEL_ONLY = {
  '@olazelazo': 'pilates, joga, stretching',
  '@sofabar': 'pilates, joga, stretching',
}

/** Rodzaje treningów, które bierzemy z kanału, albo undefined (wszystkie treningi). */
export function channelOnly(link) {
  return CHANNEL_ONLY[channelLabel(link).toLowerCase()]
}

/** "https://www.youtube.com/@nazwa/videos" → "@nazwa" (do wyświetlania). */
export function channelLabel(link) {
  return link.match(/@[\w.-]+/)?.[0] ?? link
}
