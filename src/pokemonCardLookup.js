// Merge name-search results for Pokémon whose card records lack a dexId.
export function mergePokemonCardFallback(primary, fallback) {
  const cards = new Map(primary.map((card) => [card.id, card]))
  for (const card of fallback) {
    if (card.category === 'Pokemon' && card.group && !cards.has(card.id)) cards.set(card.id, card)
  }
  return [...cards.values()]
}
