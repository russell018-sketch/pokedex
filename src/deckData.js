import { parseBackup } from './backupUtils.js'
import { isStandardLegal, STANDARD_LABEL } from './standard.js'

export const DECKS_KEY = 'pokedex-decks'
export const DECK_BACKUP_APP = 'pokedex-card-decks'

export function loadDecks() {
  try {
    const value = JSON.parse(localStorage.getItem(DECKS_KEY) || '[]')
    return validateDecks(value)
  } catch {
    return []
  }
}

export function saveDecks(decks) {
  try { localStorage.setItem(DECKS_KEY, JSON.stringify(decks)) } catch { /* browser storage may be unavailable */ }
}

export function validateDeck(deck, cardById) {
  const issues = []
  const size = deck.cards.reduce((total, entry) => total + entry.qty, 0)

  if (size !== 60) issues.push(`Deck has ${size} cards; it must have exactly 60.`)

  const byName = new Map()
  let hasBasicPokemon = false
  for (const entry of deck.cards) {
    const card = cardById.get(entry.id)
    if (!card) {
      issues.push('Some cards are still loading. Try again in a moment.')
      continue
    }
    if (!isStandardLegal(card)) issues.push(`${card.name} is not confirmed legal in ${STANDARD_LABEL}.`)
    if (card.category === 'Pokemon' && card.stage === 'Basic') hasBasicPokemon = true
    const basicEnergy = card.category === 'Energy' && /^Basic .+ Energy$/i.test(card.name)
    if (!basicEnergy) byName.set(card.name, (byName.get(card.name) ?? 0) + entry.qty)
  }
  for (const [name, qty] of byName) {
    if (qty > 4) issues.push(`${name} has ${qty} copies; the limit is 4.`)
  }
  if (!hasBasicPokemon) issues.push('Add at least one Basic Pokémon.')
  return issues
}

export function validateDecks(decks) {
  if (!Array.isArray(decks)) throw new Error('The deck backup does not contain a deck list.')
  return decks.map((deck) => {
    if (!deck || typeof deck.id !== 'string' || !deck.id || typeof deck.name !== 'string' || !Array.isArray(deck.cards)) {
      throw new Error('The deck backup contains an invalid deck.')
    }
    const cards = deck.cards.map((entry) => {
      if (!entry || typeof entry.id !== 'string' || !entry.id || !Number.isInteger(entry.qty) || entry.qty < 1) {
        throw new Error('The deck backup contains an invalid card entry.')
      }
      return { id: entry.id, qty: entry.qty }
    })
    return { id: deck.id, name: deck.name, cards }
  })
}

export function parseDeckBackup(text) {
  return validateDecks(parseBackup(text, DECK_BACKUP_APP, 'decks'))
}

export function mergeDecks(current, imported) {
  const byId = new Map(current.map((deck) => [deck.id, deck]))
  for (const deck of imported) byId.set(deck.id, deck)
  return [...byId.values()]
}
