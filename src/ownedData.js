export const OWNED_BACKUP_APP = 'pokedex-card-collection'

export function normalizeOwned(value) {
  const owned = new Map()
  if (Array.isArray(value)) {
    for (const id of value) if (typeof id === 'string' && id) owned.set(id, 1)
    return owned
  }
  if (value && typeof value === 'object') {
    for (const [id, count] of Object.entries(value)) {
      if (id && Number.isInteger(count) && count > 0) owned.set(id, count)
    }
  }
  return owned
}

export function parseOwnedBackup(text) {
  let data
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('That file is not a collection backup.')
  }
  if (Array.isArray(data)) return normalizeOwned(data)
  if (!data || data.app !== OWNED_BACKUP_APP || !Array.isArray(data.cards) || ![1, 2].includes(data.version)) {
    throw new Error('That file is not a compatible collection backup.')
  }
  if (data.version === 1) return normalizeOwned(data.cards)
  const owned = new Map()
  for (const card of data.cards) {
    if (!card || typeof card.id !== 'string' || !card.id || !Number.isInteger(card.qty) || card.qty < 1) {
      throw new Error('That collection backup contains an invalid card entry.')
    }
    owned.set(card.id, (owned.get(card.id) ?? 0) + card.qty)
  }
  return owned
}

export function mergeOwned(current, imported) {
  const merged = new Map(current)
  for (const [id, qty] of imported) merged.set(id, Math.max(merged.get(id) ?? 0, qty))
  return merged
}

export const totalOwnedCopies = (owned) => [...owned.values()].reduce((total, qty) => total + qty, 0)
