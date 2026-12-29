export const MASTER_SET_SELECTIONS_KEY = 'ir-master-set-selections'
export const MASTER_SET_SELECTIONS_EVENT = 'master-set-selections-change'

export function loadMasterSetSelections() {
  try {
    const value = JSON.parse(localStorage.getItem(MASTER_SET_SELECTIONS_KEY) ?? '{}')
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
  } catch { return {} }
}

export function saveMasterSetSelections(selections) {
  try { localStorage.setItem(MASTER_SET_SELECTIONS_KEY, JSON.stringify(selections)) } catch { /* storage may be unavailable */ }
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(MASTER_SET_SELECTIONS_EVENT))
}

export function normalizeMasterSetSelections(value) {
  if (value == null) return {}
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('The full backup contains invalid Master Set choices.')
  const normalized = {}
  for (const [pokemonId, cardId] of Object.entries(value)) {
    if (!(/^(\d+|name:.+)$/.test(pokemonId)) || typeof cardId !== 'string' || !cardId) throw new Error('The full backup contains invalid Master Set choices.')
    normalized[pokemonId] = cardId
  }
  return normalized
}
