export const MASTER_SET_SELECTIONS_KEY = 'ir-master-set-selections'
export const MASTER_SET_SELECTIONS_EVENT = 'master-set-selections-change'
export const MASTER_SET_VIEW_KEY = 'ir-master-set-view'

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

export function loadMasterSetView() {
  try {
    const value = JSON.parse(localStorage.getItem(MASTER_SET_VIEW_KEY) ?? '{}')
    return {
      opened: value?.opened === true,
      page: Number.isInteger(value?.page) && value.page >= 0 ? value.page : 0,
      search: typeof value?.search === 'string' ? value.search : '',
      generation: typeof value?.generation === 'string' ? value.generation : '',
    }
  } catch { return { opened: false, page: 0, search: '', generation: '' } }
}

export function saveMasterSetView(view) {
  try { localStorage.setItem(MASTER_SET_VIEW_KEY, JSON.stringify(view)) } catch { /* storage may be unavailable */ }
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
