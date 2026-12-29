import { cache, getJSON } from './cache.js'

// ---------- Pokémon TCG cards (TCGdex: free, no key needed) ----------
import { customPicture } from '../customPictures.js'
import { standardRegulationMarkFilter } from '../standard.js'
import { getSpecies } from './pokemon.js'
import { mergePokemonCardFallback } from '../pokemonCardLookup.js'
import { rarityQueryPlans } from '../rarityQueries.js'

const TCGDEX = 'https://api.tcgdex.net/v2/en'
// Chase-card rarity groups shown on the detail page.
// "rarities" are the exact names TCGdex uses. Pokémon TCG Pocket (phone game)
// rarities like "One Star" or "Crown" are left out on purpose.
export const RARITY_GROUPS = [
  { key: 'IR', short: 'I.R.', title: 'Illustration Rare', rarities: ['Illustration rare'] },
  { key: 'SIR', short: 'S.I.R.', title: 'Special Illustration Rare', rarities: ['Special illustration rare'] },
  { key: 'MHR', short: 'M.H.R.', title: 'Mega Hyper Rare', rarities: ['Mega Hyper Rare'] },
  { key: 'HR', short: 'H.R.', title: 'Hyper Rare (gold)', rarities: ['Hyper rare'] },
  { key: 'UR', short: 'U.R.', title: 'Ultra Rare (full art / alt art)', rarities: ['Ultra Rare'] },
  { key: 'SR', short: 'S.R.', title: 'Secret Rare', rarities: ['Secret Rare'] },
  { key: 'HOLO', short: 'Holo', title: 'Holo Rare', rarities: ['Holo Rare', 'Rare Holo', 'Holo Rare V', 'Holo Rare VMAX', 'Holo Rare VSTAR'] },
  { key: 'SH', short: 'Shiny', title: 'Shiny Rare', rarities: ['Shiny rare', 'Shiny rare V', 'Shiny rare VMAX', 'Shiny Ultra Rare'] },
  {
    key: 'SP', short: 'Special', title: 'Other special rares',
    rarities: ['ACE SPEC Rare', 'Amazing Rare', 'Radiant Rare', 'Black White Rare', 'Rare PRIME', 'LEGEND',
      'Rare Holo LV.X', 'Mega Attack Rare', 'Full Art Trainer',
      // 30th Celebration and Celebrations
      'Pikachu Rare', 'Futuristic Rare', 'RGB Rare', 'Classic Collection'],
  },
]
const groupOf = (rarity, groups = RARITY_GROUPS) => groups.find((g) => g.rarities.includes(rarity))?.key ?? null

// Normal (non-chase) rarities, each with its own badge
export const DOUBLE_RARE = { key: 'DR', short: 'D.R.', title: 'Double Rare (ex)', rarities: ['Double rare'] }
export const BASIC_GROUPS = [
  { key: 'R', short: 'Rare', title: 'Rare', rarities: ['Rare'] },
  { key: 'U', short: 'Uncommon', title: 'Uncommon', rarities: ['Uncommon'] },
  { key: 'C', short: 'Common', title: 'Common', rarities: ['Common'] },
  { key: 'PR', short: 'Promo', title: 'Promo', rarities: ['Promo'] },
]
// Anything without a known rarity ends up here
export const OTHER_GROUP = { key: 'OTHER', short: 'Other', title: 'Other / no rarity', rarities: ['None'] }
export const TRAINER_GROUPS = [...RARITY_GROUPS, DOUBLE_RARE, ...BASIC_GROUPS, OTHER_GROUP]

// Pokémon TCG Pocket (phone game) cards have ids like A1-001, B1-..., P-A-001
export const isPocket = (id) => /^(A\d|B\d|P-A|P-B)/.test(id)

// Backup picture from the pokemontcg.io image server, for cards TCGdex has no picture for
// (mostly Shiny Vault, Trainer Gallery and Galarian Gallery cards).
// TCGdex id "swsh4.5sv-SV107" -> https://images.pokemontcg.io/swsh45sv/SV107.png
export function backupImage(cardId, large = false) {
  const i = cardId.lastIndexOf('-')
  const set = cardId.slice(0, i).replace('12.5', '12pt5').replace('.', '')
  const number = cardId.slice(i + 1)
  return `https://images.pokemontcg.io/${set}/${number}${large ? '_hires' : ''}.png`
}

// All chase cards for one Pokémon, matched by National Pokédex number
// (names don't work well: "mr-mime", "iron-valiant", "porygon-z"...)
// Promo badge for Pokémon pages (Black Star Promos and other promo sets)
export const PROMO_GROUP = { key: 'PR', short: 'Promo', title: 'Promo', rarities: ['Promo'] }
export const POKEMON_GROUPS = [...RARITY_GROUPS, PROMO_GROUP]

// Ids of every promo set ("svp", "swshp", "basep"...), Pocket promos left out
async function getPromoSetIds() {
  const sets = await getJSON(`${TCGDEX}/sets`)
  return new Set(sets.filter((s) => /promo/i.test(s.name) && !isPocket(`${s.id}-1`)).map((s) => s.id))
}

// Which rarity each card has, using one small query per rarity
// (much faster than opening every card: Pikachu has 248 cards)
async function raritiesFor(query, rarities) {
  const byId = new Map()
  await Promise.all(
    rarities.map(async (r) => {
      const list = await getJSON(`${TCGDEX}/cards?${query}&rarity=eq:${encodeURIComponent(r)}`)
      list.forEach((c) => byId.set(c.id, r))
    })
  )
  return byId
}

// Pokémon pages need only the badge group, so query all rarities in each group at once.
async function groupedRaritiesFor(query, groups) {
  const plans = rarityQueryPlans(groups)
  const results = await Promise.all(plans.map(async (plan) => ({
    plan,
    cards: await getJSON(`${TCGDEX}/cards?${query}&rarity=${plan.filter}`),
  })))
  const byId = new Map()
  for (const { plan, cards } of results) {
    for (const card of cards) byId.set(card.id, { group: plan.key, rarity: plan.label })
  }
  return byId
}

// Set names and card totals, by set id
async function getSetInfo() {
  const sets = await getJSON(`${TCGDEX}/sets`)
  return new Map(sets.map((s) => [s.id, s]))
}

// Card from a list result (id, localId, name, image) + what we know about its set and rarity
function fromList(c, rarity, sets, groups, groupOverride = null) {
  const set = sets.get(setIdOf(c.id))
  return {
    id: c.id,
    name: c.name,
    number: c.localId,
    setName: set?.name ?? setIdOf(c.id),
    setTotal: set?.cardCount?.official ?? '',
    rarity,
    group: groupOverride ?? groupOf(rarity, groups),
    image: customPicture(c.id) ?? (c.image ? `${c.image}/low.webp` : backupImage(c.id)),
    imageLarge: customPicture(c.id) ?? (c.image ? `${c.image}/high.webp` : backupImage(c.id, true)),
  }
}

export async function getChaseCards(dexNumber) {
  const key = `chase:${dexNumber}`
  if (cache.has(key)) return cache.get(key)

  const query = `dexId=eq:${dexNumber}`
  const [all, nameMatches, rarityOf, sets, promoSets] = await Promise.all([
    getJSON(`${TCGDEX}/cards?${query}`),
    getSpecies(dexNumber)
      .then((species) => {
        const englishName = species.names?.find((entry) => entry.language.name === 'en')?.name ?? species.name
        return getJSON(`${TCGDEX}/cards?name=${encodeURIComponent(englishName)}`)
      })
      .catch(() => []),
    groupedRaritiesFor(query, POKEMON_GROUPS),
    getSetInfo(),
    getPromoSetIds(),
  ])

  const cards = all
    .filter((c) => !isPocket(c.id))
    .map((c) => {
      const rarityInfo = rarityOf.get(c.id)
      // Older promo sets often don't say "Promo" as the rarity, so every card from a promo set counts
      if (promoSets.has(setIdOf(c.id))) return { ...fromList(c, rarityInfo?.rarity ?? 'Promo', sets, POKEMON_GROUPS, 'PR'), group: 'PR' }
      return rarityInfo ? fromList(c, rarityInfo.rarity, sets, POKEMON_GROUPS, rarityInfo.group) : null
    })
    .filter((c) => c && c.group)

  const dexMatchedIds = new Set(all.map((card) => card.id))
  const fallbackIds = nameMatches.filter((card) => !dexMatchedIds.has(card.id)).map((card) => card.id)
  if (fallbackIds.length) {
    const fallback = await getCardsByIds(fallbackIds)
    const merged = mergePokemonCardFallback(cards, fallback)
    cache.set(key, merged)
    return merged
  }

  cache.set(key, cards)
  return cards
}

// Pokémon Illustration Rare and Special Illustration Rare cards for the master-set binder.
export async function getPokemonIllustrationCards() {
  const key = 'pokemon-illustration-rarities-master-set'
  if (cache.has(key)) return cache.get(key)
  const [irCards, sirCards, sets] = await Promise.all([
    getJSON(`${TCGDEX}/cards?category=eq:Pokemon&rarity=eq:${encodeURIComponent('Illustration rare')}`),
    getJSON(`${TCGDEX}/cards?category=eq:Pokemon&rarity=eq:${encodeURIComponent('Special illustration rare')}`),
    getSetInfo(),
  ])
  const cards = [
    ...irCards.map((card) => ({ ...card, rarity: 'Illustration rare' })),
    ...sirCards.map((card) => ({ ...card, rarity: 'Special illustration rare' })),
  ]
  const eligible = cards.filter((card) => !isPocket(card.id))
  const dexIds = new Map()
  const workers = Array.from({ length: Math.min(8, eligible.length) }, async (_, worker) => {
    for (let index = worker; index < eligible.length; index += 8) {
      const card = eligible[index]
      try {
        const detail = await getJSON(`${TCGDEX}/cards/${encodeURIComponent(card.id)}`)
        dexIds.set(card.id, detail.dexId ?? [])
      } catch { dexIds.set(card.id, []) }
    }
  })
  await Promise.all(workers)
  const result = eligible
    .map((card) => ({ ...fromList(card, card.rarity, sets, POKEMON_GROUPS, card.rarity === 'Special illustration rare' ? 'SIR' : 'IR'), dexIds: dexIds.get(card.id) ?? [] }))
    .sort((a, b) => a.setName.localeCompare(b.setName) || String(a.number).localeCompare(String(b.number), undefined, { numeric: true }))
  cache.set(key, result)
  return result
}

// Turn a TCGdex card into what the card grid needs
function toCard(c, groups = RARITY_GROUPS) {
  return {
    id: c.id,
    name: c.name,
    number: c.localId,
    setName: c.set?.name ?? '',
    setTotal: c.set?.cardCount?.official ?? '',
    rarity: c.rarity,
    group: groupOf(c.rarity, groups),
    image: customPicture(c.id) ?? (c.image ? `${c.image}/low.webp` : backupImage(c.id)),
    imageLarge: customPicture(c.id) ?? (c.image ? `${c.image}/high.webp` : backupImage(c.id, true)),
  }
}

// ---------- Trainer and Energy cards ----------
export const CARD_KINDS = {
  supporter: { label: 'Supporters', one: 'Supporter', queries: ['trainerType=eq:Supporter'] },
  item: { label: 'Items', one: 'Item', queries: ['trainerType=eq:Item'] },
  tool: { label: 'Tools', one: 'Tool', queries: ['trainerType=eq:Tool'] },
  stadium: { label: 'Stadiums', one: 'Stadium', queries: ['trainerType=eq:Stadium'] },
  energy: { label: 'Energy', one: 'Energy', queries: ['category=eq:Energy'] },
  // Old trainers (Base, Gym, Neo, e-Card...) printed before Supporter/Item existed,
  // plus Technical Machines. TCGdex gives them no trainer type.
  other: {
    label: 'Other Trainers', one: 'Other Trainer',
    queries: ['category=eq:Trainer&trainerType=null:', 'category=eq:Trainer&trainerType=eq:Technical%20Machine'],
  },
}

// Fetch every card matching a kind's queries (+ optional extra filter), Pocket cards removed
async function fetchKind(kind, extra = '') {
  const lists = await Promise.all(
    CARD_KINDS[kind].queries.map((q) => getJSON(`${TCGDEX}/cards?${q}${extra}`))
  )
  const seen = new Set()
  return lists.flat().filter((c) => !isPocket(c.id) && !seen.has(c.id) && seen.add(c.id))
}

// The set id is the part of a card id before the last "-" ("sv06-167" -> "sv06")
export const setIdOf = (cardId) => cardId.slice(0, cardId.lastIndexOf('-'))

// One entry per card name (e.g. "Professor's Research"), with every printing's set and picture
export async function getCardNames(kind) {
  const url = `names:${kind}`
  if (cache.has(url)) return cache.get(url)
  const list = await fetchKind(kind)

  const byName = new Map()
  for (const c of list) {
    const e = byName.get(c.name) ?? { name: c.name, printings: [] }
    e.printings.push({ id: c.id, set: setIdOf(c.id), image: customPicture(c.id) ?? (c.image ? `${c.image}/low.webp` : '') })
    byName.set(c.name, e)
  }
  const names = [...byName.values()].sort((a, b) => a.name.localeCompare(b.name))
  cache.set(url, names)
  return names
}

// Every printing of one Trainer/Energy card, grouped by rarity like the Pokémon pages
export async function getPrintings(kind, name) {
  const key = `printings:${kind}:${name}`
  if (cache.has(key)) return cache.get(key)
  const nameFilter = `&name=eq:${encodeURIComponent(name)}`
  const rarities = TRAINER_GROUPS.flatMap((g) => g.rarities)
  const [list, sets, ...rarityMaps] = await Promise.all([
    fetchKind(kind, nameFilter),
    getSetInfo(),
    ...CARD_KINDS[kind].queries.map((q) => raritiesFor(q + nameFilter, rarities)),
  ])
  const rarityOf = new Map(rarityMaps.flatMap((m) => [...m]))
  // Every printing is shown; rarities we don't have a badge for go under "Other"
  const cards = list.map((c) => {
    const card = fromList(c, rarityOf.get(c.id) ?? '', sets, TRAINER_GROUPS)
    return card.group ? card : { ...card, group: 'OTHER' }
  })
  cache.set(key, cards)
  return cards
}

export async function getCardsByIds(ids) {
  const details = await Promise.all(
    ids.map((id) => getJSON(`${TCGDEX}/cards/${id}`).catch(() => null))
  )

  return details.filter(Boolean).map((card) => ({
    ...toCard(card, TRAINER_GROUPS),
    rarity: card.rarity,
    category: card.category,
    dexId: card.dexId?.[0] ?? null,
    trainerType: card.trainerType ?? null,
    regulationMark: card.regulationMark ?? null,
    legal: card.legal ?? null,
    stage: card.stage ?? null,
  }))
}

// Search Pokémon, Trainer and Energy printings for the wishlist picker.
export async function searchTCGCards(query) {
  const term = query.trim()
  if (term.length < 2) return []
  const lists = await Promise.all(
    ['Pokemon', 'Trainer', 'Energy'].map((category) =>
      getJSON(`${TCGDEX}/cards?category=eq:${category}&name=${encodeURIComponent(term)}`)
    )
  )
  const found = new Map()
  for (const card of lists.flat()) {
    if (!found.has(card.id)) found.set(card.id, card)
  }
  const matches = [...found.values()].slice(0, 30)
  const details = await getCardsByIds(matches.map((card) => card.id))
  return details.map((card) => ({
    ...card,
    category: card.category,
    trainerType: card.trainerType ?? null,
    regulationMark: card.regulationMark ?? null,
  }))
}

// Current Standard cards for suggestions and automatic deck building.
export async function getDeckRecommendationCards() {
  const key = 'deck-recommendation-cards'
  if (cache.has(key)) return cache.get(key)

  const categories = ['Pokemon', 'Trainer', 'Energy']
  const lists = await Promise.all(
    categories.map((category) =>
      getJSON(
        `${TCGDEX}/cards?category=eq:${category}&${standardRegulationMarkFilter()}`
      )
    )
  )

  const sample = (list) => {
    const usable = list.filter((card) => !isPocket(card.id))
    const count = Math.min(18, usable.length)

    return Array.from({ length: count }, (_, index) => {
      const position = Math.floor(
        (index * (usable.length - 1)) / Math.max(1, count - 1)
      )
      return usable[position]
    })
  }

  const ids = [
    ...new Set(
      lists.flatMap((list) => sample(list).map((card) => card.id))
    ),
  ]

  const cards = await getCardsByIds(ids)
  cache.set(key, cards)
  return cards
}

