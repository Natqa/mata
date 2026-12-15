/**
 * Polska typografia: krótkie słowa („a”, „w”, „z”, „i”, „na”, „do”, „się”…) i liczby
 * nie mogą zostać same na końcu linii. Sklejamy je z następnym wyrazem twardą spacją.
 * Działa dla wszystkich tekstów z tłumaczeń (tr/t) i dla tekstów z bazy (tytuły, uzasadnienia AI).
 */
const NBSP = ' '
// słowo 1–2 znakowe, „się”, albo liczba (np. „15 min”, „527 filmów”), po początku tekstu,
// spacji, nawiasie, cudzysłowie lub myślniku; tylko zwykłe spacje (nowe linie zostają)
const SHORT = /(^|[\s („"'«»—–/-])([\p{L}]{1,2}|się|Się|\d+[\d,.:]*)( +)(?=\S)/gu

export function glue(text) {
  if (typeof text !== 'string' || !text.includes(' ')) return text
  // dwa przejścia, bo „a w domu” ma dwa krótkie słowa obok siebie
  return text.replace(SHORT, `$1$2${NBSP}`).replace(SHORT, `$1$2${NBSP}`)
}
