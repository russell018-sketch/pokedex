import { datedFilename, downloadBackup } from './backupUtils.js'
import { loadDecks, saveDecks } from './deckData.js'
import { createFullBackup, mergeFullBackup, parseFullBackup } from './fullBackupData.js'
import { loadOwned, saveOwned } from './owned.js'
import { loadWishlist, saveWishlist } from './wishlistData.js'

export function exportAllData() {
  const data = createFullBackup({ owned: loadOwned(), wishlist: loadWishlist(), decks: loadDecks() })
  downloadBackup(data, datedFilename('master-set-tracker-backup'))
  return data
}

export async function importAllData(file) {
  const imported = parseFullBackup(await file.text())
  const current = { owned: loadOwned(), wishlist: loadWishlist(), decks: loadDecks() }
  const merged = mergeFullBackup(current, imported)
  saveOwned(merged.owned)
  saveWishlist(merged.wishlist)
  saveDecks(merged.decks)
  return {
    uniqueCards: merged.owned.size,
    wishlistEntries: merged.wishlist.length,
    decks: merged.decks.length,
  }
}
