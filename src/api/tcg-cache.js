import { cache } from './cache.js'

const TCGDEX = 'https://api.tcgdex.net/v2/en'
const DERIVED_KEYS = ['chase:', 'names:', 'printings:', 'set-rarities:']

export function isTcgDexCacheKey(key) {
  return key.startsWith(TCGDEX) || key === 'series-with-sets' || key === 'deck-recommendation-cards' || DERIVED_KEYS.some((prefix) => key.startsWith(prefix))
}

export async function clearTcgDexCache() {
  let removed = 0
  for (const key of cache.keys()) {
    if (isTcgDexCacheKey(key)) {
      cache.delete(key)
      removed += 1
    }
  }

  if (typeof caches === 'undefined') return removed
  const box = await caches.open('pokedex-api-v1').catch(() => null)
  if (!box) return removed
  const requests = await box.keys().catch(() => [])
  const cardRequests = requests.filter((request) => request.url.startsWith(TCGDEX))
  const deleted = await Promise.all(cardRequests.map((request) => box.delete(request).catch(() => false)))
  return removed + deleted.filter(Boolean).length
}
