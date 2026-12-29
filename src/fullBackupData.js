import { mergeDecks, validateDecks } from './deckData.js'
import { mergeOwned } from './ownedData.js'
import { mergeWishlist, validateWishlistItems } from './wishlistData.js'
import { normalizeMasterSetSelections } from './masterSetSelections.js'

export const FULL_BACKUP_APP = 'master-set-tracker'

export function createFullBackup({ owned, wishlist, decks, masterSetSelections = {} }) {
  return {
    app: FULL_BACKUP_APP,
    version: 2,
    savedAt: new Date().toISOString(),
    owned: [...owned].map(([id, qty]) => ({ id, qty })),
    wishlist,
    decks,
    masterSetSelections: normalizeMasterSetSelections(masterSetSelections),
  }
}

export function parseFullBackup(text) {
  let data
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('That file is not a valid JSON backup.')
  }
  if (!data || data.app !== FULL_BACKUP_APP || ![1, 2].includes(data.version) ||
    !Array.isArray(data.owned) || !Array.isArray(data.wishlist) || !Array.isArray(data.decks)) {
    throw new Error('That file is not a compatible full backup.')
  }
  const owned = new Map()
  for (const card of data.owned) {
    if (!card || typeof card.id !== 'string' || !card.id || !Number.isInteger(card.qty) || card.qty < 1) {
      throw new Error('The full backup contains an invalid owned-card entry.')
    }
    owned.set(card.id, (owned.get(card.id) ?? 0) + card.qty)
  }
  return {
    owned,
    wishlist: validateWishlistItems(data.wishlist),
    decks: validateDecks(data.decks),
    masterSetSelections: normalizeMasterSetSelections(data.masterSetSelections),
  }
}

export function mergeFullBackup(current, imported) {
  return {
    owned: mergeOwned(current.owned, imported.owned),
    wishlist: mergeWishlist(current.wishlist, imported.wishlist),
    decks: mergeDecks(current.decks, imported.decks),
    masterSetSelections: { ...(current.masterSetSelections ?? {}), ...(imported.masterSetSelections ?? {}) },
  }
}
