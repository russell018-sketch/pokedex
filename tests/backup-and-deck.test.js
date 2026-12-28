import test from 'node:test'
import assert from 'node:assert/strict'
import { parseDeckBackup, mergeDecks, validateDeck } from '../src/deckData.js'
import { mergeWishlist, parseWishlistBackup } from '../src/wishlistData.js'
import { mergeOwned, normalizeOwned, parseOwnedBackup, totalOwnedCopies } from '../src/ownedData.js'
import { mergePokemonCardFallback } from '../src/pokemonCardLookup.js'
import { createFullBackup, mergeFullBackup, parseFullBackup } from '../src/fullBackupData.js'
import { isTcgDexCacheKey } from '../src/api/tcg-cache.js'
import { rarityQueryPlans } from '../src/rarityQueries.js'

test('legacy owned-card IDs migrate to one copy and quantity backups round-trip', () => {
  assert.deepEqual([...normalizeOwned(['sv01-1', 'sv01-2'])], [['sv01-1', 1], ['sv01-2', 1]])
  const text = JSON.stringify({
    app: 'pokedex-card-collection',
    version: 2,
    cards: [{ id: 'sv01-1', qty: 3 }, { id: 'sv01-2', qty: 2 }],
  })
  const imported = parseOwnedBackup(text)
  const merged = mergeOwned(new Map([['sv01-1', 1], ['sv02-1', 4]]), imported)
  assert.deepEqual([...merged], [['sv01-1', 3], ['sv02-1', 4], ['sv01-2', 2]])
  assert.equal(totalOwnedCopies(merged), 9)
  assert.deepEqual([...parseOwnedBackup(JSON.stringify({ app: 'pokedex-card-collection', version: 1, cards: ['sv01-1'] }))], [['sv01-1', 1]])
})

test('full backup round-trips and merges owned cards, wishlist entries, and decks', () => {
  const backup = createFullBackup({
    owned: new Map([['sv01-1', 2]]),
    wishlist: [{ id: 'sv01-2', name: 'Ivysaur', wanted: 1 }],
    decks: [{ id: 'deck-a', name: 'Starter', cards: [] }],
  })
  const imported = parseFullBackup(JSON.stringify(backup))
  const merged = mergeFullBackup({
    owned: new Map([['sv01-1', 1], ['sv02-1', 3]]),
    wishlist: [{ id: 'sv01-2', name: 'Ivysaur', wanted: 2 }],
    decks: [{ id: 'deck-b', name: 'Other', cards: [] }],
  }, imported)
  assert.deepEqual([...merged.owned], [['sv01-1', 2], ['sv02-1', 3]])
  assert.equal(merged.wishlist[0].wanted, 2)
  assert.deepEqual(merged.decks.map((deck) => deck.id), ['deck-b', 'deck-a'])
  assert.throws(() => parseFullBackup(JSON.stringify({ ...backup, decks: 'bad' })), /compatible full backup/)
})

test('wishlist backup parsing validates and normalizes card entries', () => {
  const text = JSON.stringify({
    app: 'pokedex-card-wishlist',
    version: 1,
    items: [{ id: 'sv01-1', name: 'Bulbasaur', wanted: 2 }],
  })
  assert.deepEqual(parseWishlistBackup(text), [{
    id: 'sv01-1', name: 'Bulbasaur', number: '', setName: '', image: '', wanted: 2,
  }])
  assert.throws(() => parseWishlistBackup('{bad json'), /valid JSON backup/)
  assert.throws(() => parseWishlistBackup(JSON.stringify({ app: 'wrong', version: 1, items: [] })), /compatible backup/)
})

test('Pokémon card fallback adds only missing Pokémon printings', () => {
  const primary = [{ id: 'old-rayquaza', group: 'SR' }]
  const fallback = [
    { id: 'old-rayquaza', category: 'Pokemon', group: 'SR' },
    { id: 'me06-138', category: 'Pokemon', group: 'SIR' },
    { id: 'trainer-rayquaza', category: 'Trainer', group: 'UR' },
    { id: 'unmapped', category: 'Pokemon', group: null },
  ]
  assert.deepEqual(mergePokemonCardFallback(primary, fallback).map((card) => card.id), ['old-rayquaza', 'me06-138'])
})

test('TCGdex refresh targets API and derived card data caches only', () => {
  assert.equal(isTcgDexCacheKey('https://api.tcgdex.net/v2/en/cards?name=Rayquaza'), true)
  assert.equal(isTcgDexCacheKey('chase:384'), true)
  assert.equal(isTcgDexCacheKey('set-rarities:me06'), true)
  assert.equal(isTcgDexCacheKey('https://pokeapi.co/api/v2/pokemon/384'), false)
})

test('Pokémon rarity queries combine rarities inside each badge group', () => {
  const groups = [
    { key: 'IR', title: 'Illustration Rare', rarities: ['Illustration rare'] },
    { key: 'HOLO', title: 'Holo Rare', rarities: ['Holo Rare', 'Rare Holo V', 'Rare Holo VMAX'] },
  ]
  assert.deepEqual(rarityQueryPlans(groups).map((plan) => plan.filter), [
    'eq:Illustration%20rare',
    'eq:Holo%20Rare|Rare%20Holo%20V|Rare%20Holo%20VMAX',
  ])
  assert.equal(rarityQueryPlans(groups)[1].label, 'Holo Rare')
})

test('wishlist imports merge by card ID without increasing counts on repeat imports', () => {
  const current = [{ id: 'sv01-1', name: 'Bulbasaur', wanted: 3 }]
  const imported = [{ id: 'sv01-1', name: 'Bulbasaur', wanted: 2 }, { id: 'sv01-2', name: 'Ivysaur', wanted: 1 }]
  assert.deepEqual(mergeWishlist(current, imported), [current[0], imported[1]])
})

test('deck backup parsing validates entries and deck imports update matching IDs', () => {
  const text = JSON.stringify({
    app: 'pokedex-card-decks',
    version: 1,
    decks: [{ id: 'deck-a', name: 'Test', cards: [{ id: 'sv01-1', qty: 2 }] }],
  })
  const imported = parseDeckBackup(text)
  assert.deepEqual(imported, [{ id: 'deck-a', name: 'Test', cards: [{ id: 'sv01-1', qty: 2 }] }])
  assert.deepEqual(mergeDecks([{ id: 'deck-a', name: 'Old', cards: [] }], imported), imported)
  assert.throws(() => parseDeckBackup(JSON.stringify({ app: 'pokedex-card-decks', version: 1, decks: [{ id: 'x', name: 'Bad', cards: [{ id: 'z', qty: 0 }] }] })), /invalid card entry/)
})

test('deck validation checks size, basic Pokémon, legality, and name copy limits', () => {
  const cards = new Map([
    ['basic', { id: 'basic', name: 'Pikachu', category: 'Pokemon', stage: 'Basic', legal: { standard: true } }],
    ['trainer', { id: 'trainer', name: 'Draw Supporter', category: 'Trainer', legal: { standard: true } }],
    ['energy', { id: 'energy', name: 'Basic Lightning Energy', category: 'Energy', legal: { standard: true } }],
    ['expired', { id: 'expired', name: 'Old Supporter', category: 'Trainer', legal: { standard: false } }],
  ])
  assert.deepEqual(validateDeck({ cards: [{ id: 'basic', qty: 1 }, { id: 'energy', qty: 59 }] }, cards), [])

  const issues = validateDeck({ cards: [{ id: 'basic', qty: 1 }, { id: 'trainer', qty: 5 }, { id: 'energy', qty: 54 }] }, cards)
  assert.ok(issues.some((issue) => issue.includes('exactly 60')) === false)
  assert.ok(issues.includes('Draw Supporter has 5 copies; the limit is 4.'))

  const invalid = validateDeck({ cards: [{ id: 'basic', qty: 1 }, { id: 'expired', qty: 1 }] }, cards)
  assert.ok(invalid.includes('Deck has 2 cards; it must have exactly 60.'))
  assert.ok(invalid.includes('Old Supporter is not confirmed legal in 2026 Standard.'))

  const missing = validateDeck({ cards: [{ id: 'unknown', qty: 1 }] }, cards)
  assert.ok(missing.includes('Some cards are still loading. Try again in a moment.'))
  assert.ok(missing.includes('Add at least one Basic Pokémon.'))
})
