import test from 'node:test'
import assert from 'node:assert/strict'
import { parseDeckBackup, mergeDecks, validateDeck } from '../src/deckData.js'
import { mergeWishlist, parseWishlistBackup } from '../src/wishlistData.js'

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
