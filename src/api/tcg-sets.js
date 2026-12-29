import { cache, getJSON } from './cache.js'
import { TRAINER_GROUPS, backupImage, isPocket, setIdOf } from './tcg-cards.js'
import { customPicture } from '../customPictures.js'

const TCGDEX = 'https://api.tcgdex.net/v2/en'
// ---------- Sets ----------
// Rarity groups used on a set page (everything, so you can track a full master set)
export const SET_GROUPS = TRAINER_GROUPS

// All sets, grouped by series, newest series and sets first (Pocket left out)
export async function getSeriesWithSets() {
  const key = 'series-with-sets'
  if (cache.has(key)) return cache.get(key)
  const series = (await getJSON(`${TCGDEX}/series`)).filter((s) => s.id !== 'tcgp')
  const full = await Promise.all(series.map((s) => getJSON(`${TCGDEX}/series/${s.id}`)))
  const result = full
    .sort((a, b) => (b.releaseDate ?? '').localeCompare(a.releaseDate ?? ''))
    .map((s) => ({ id: s.id, name: s.name, sets: [...(s.sets ?? [])].reverse().map((x) => ({ id: x.id, name: x.name, logo: x.logo, total: x.cardCount?.total })) }))
  cache.set(key, result)
  return result
}

// Fast set payload for immediately rendering the card list and images.
export async function getSet(id) {
  const set = await getJSON(`${TCGDEX}/sets/${id}`)
  return {
    ...set,
    cards: (set.cards ?? []).map((c) => ({
      id: c.id,
      name: c.name,
      number: c.localId,
      setName: set.name,
      image: customPicture(c.id) ?? (c.image ? `${c.image}/low.webp` : ''),
      imageLarge: customPicture(c.id) ?? (c.image ? `${c.image}/high.webp` : backupImage(c.id, true)),
    })),
  }
}

// Load variant metadata after the basic set list is already visible.
export async function getSetCardVariants(id, onProgress) {
  const set = await getJSON(`${TCGDEX}/sets/${id}`)
  const briefCards = set.cards ?? []
  const details = new Map()
  const buildMap = () => new Map(briefCards.map((card) => {
    const detail = details.get(card.id)
    const variants = detail?.variants ?? {}
    const detailed = detail?.variants_detailed ?? (Array.isArray(variants) ? variants : null)
    const available = detailed?.length
      ? detailed
      : ['normal', 'holo', 'reverse', 'firstEdition', 'wPromo', 'preRelease', 'jumbo'].filter((type) => variants[type]).map((type) => ({ type }))
    return [card.id, {
      variants: available?.length ? available : [{ type: 'normal' }],
      category: detail?.category ?? null,
      searchText: [
        detail?.name,
        detail?.effect,
        ...(detail?.abilities ?? []).flatMap((ability) => [ability.name, ability.type, ability.effect]),
        ...(detail?.attacks ?? []).flatMap((attack) => [attack.name, attack.effect]),
      ].filter((value) => typeof value === 'string').join(' ').toLowerCase(),
    }]
  }))
  const workers = Array.from({ length: Math.min(10, briefCards.length) }, async (_, worker) => {
    for (let index = worker; index < briefCards.length; index += 10) {
      const card = briefCards[index]
      try {
        details.set(card.id, await getJSON(`${TCGDEX}/cards/${encodeURIComponent(card.id)}`))
        onProgress?.(buildMap())
      } catch { /* use a normal variant for this card */ }
    }
  })
  await Promise.all(workers)
  return buildMap()
}

// Which rarity group each card of a set is in: one request per group instead of one per card
export async function getSetRarities(id) {
  const key = `set-rarities:${id}`
  if (cache.has(key)) return cache.get(key)
  const byId = new Map()
  await Promise.all(
    SET_GROUPS.map(async (g) => {
      const filter = 'eq:' + g.rarities.map(encodeURIComponent).join('|')
      const list = await getJSON(`${TCGDEX}/cards?set.id=eq:${encodeURIComponent(id)}&rarity=${filter}`)
      list.forEach((c) => byId.set(c.id, g.key))
    })
  )
  cache.set(key, byId)
  return byId
}

// Set logo/symbol URLs from TCGdex need a file extension
export const assetUrl = (url, ext = 'webp') => (url ? `${url}.${ext}` : '')

// Every card TCGdex has no picture for (Pocket cards and cards you added a picture for left out),
// grouped by set. The page then tries the backup server for each one.
export async function getNoPictureCards() {
  const [all, sets] = await Promise.all([getJSON(`${TCGDEX}/cards?image=null:`), getJSON(`${TCGDEX}/sets`)])
  const setName = new Map(sets.map((s) => [s.id, s.name]))
  const bySet = new Map()
  for (const c of all) {
    if (c.image || isPocket(c.id) || customPicture(c.id)) continue
    const set = setIdOf(c.id)
    if (!bySet.has(set)) bySet.set(set, { id: set, name: setName.get(set) ?? set, cards: [] })
    bySet.get(set).cards.push({ id: c.id, name: c.name, number: c.localId, image: '', setName: setName.get(set) ?? set })
  }
  return [...bySet.values()].sort((a, b) => b.cards.length - a.cards.length)
}

// Full details of one card (attacks, HP, artist...) for the card viewer
export const getCardDetails = (id) => getJSON(`${TCGDEX}/cards/${encodeURIComponent(id)}`)
