import { parseBackup } from './backupUtils.js'

export const WISHLIST_KEY = 'pokedex-wishlist'
export const WISHLIST_BACKUP_APP = 'pokedex-card-wishlist'
export const WISHLIST_EVENT = 'wishlist-change'

export function loadWishlist() {
  try {
    const value = JSON.parse(localStorage.getItem(WISHLIST_KEY) || '[]')
    return validateWishlistItems(value)
  } catch {
    return []
  }
}

export function saveWishlist(items) {
  try { localStorage.setItem(WISHLIST_KEY, JSON.stringify(items)) } catch { /* browser storage may be unavailable */ }
  window.dispatchEvent(new Event(WISHLIST_EVENT))
}

export function validateWishlistItems(items) {
  if (!Array.isArray(items)) throw new Error('The wishlist backup does not contain a card list.')
  return items.map((item) => {
    if (!item || typeof item.id !== 'string' || !item.id || typeof item.name !== 'string' ||
      !Number.isInteger(item.wanted) || item.wanted < 1) {
      throw new Error('The wishlist backup contains an invalid card entry.')
    }
    return {
      id: item.id,
      name: item.name,
      number: typeof item.number === 'string' ? item.number : '',
      setName: typeof item.setName === 'string' ? item.setName : '',
      image: typeof item.image === 'string' ? item.image : '',
      wanted: item.wanted,
    }
  })
}

export function parseWishlistBackup(text) {
  return validateWishlistItems(parseBackup(text, WISHLIST_BACKUP_APP, 'items'))
}

export function mergeWishlist(current, imported) {
  const byId = new Map(current.map((item) => [item.id, item]))
  for (const item of imported) {
    const existing = byId.get(item.id)
    byId.set(item.id, existing ? { ...existing, ...item, wanted: Math.max(existing.wanted, item.wanted) } : item)
  }
  return [...byId.values()]
}
