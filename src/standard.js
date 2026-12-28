// Update this configuration when the Pokémon TCG Standard rotation changes.
// TCGdex legal.standard is also honored when it is explicitly true.
export const STANDARD_FORMAT_YEAR = 2026
export const STANDARD_REGULATION_MARKS = ['H', 'I', 'J']

export const STANDARD_LABEL = `${STANDARD_FORMAT_YEAR} Standard`
export const STANDARD_MARKS_LABEL = STANDARD_REGULATION_MARKS.join(', ')

export function isStandardLegal(card) {
  return card.legal?.standard === true || STANDARD_REGULATION_MARKS.includes(card.regulationMark)
}

export function standardRegulationMarkFilter() {
  return `regulationMark=eq:${STANDARD_REGULATION_MARKS.join('|')}`
}
