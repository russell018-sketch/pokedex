import { useEffect, useMemo, useState } from 'react'
import { getCardsByIds, getDeckRecommendationCards } from '../api.js'
import { useOwned } from '../owned.js'
import CardImage from '../components/CardImage.jsx'
import CardViewer from '../components/CardViewer.jsx'
import { isStandardLegal, STANDARD_LABEL, STANDARD_MARKS_LABEL } from '../standard.js'
import { createBackup, datedFilename, downloadBackup } from '../backupUtils.js'
import { DECK_BACKUP_APP, loadDecks, mergeDecks, parseDeckBackup, saveDecks, validateDeck } from '../deckData.js'
const DECK_TARGETS = { Pokemon: 20, Trainer: 25, Energy: 15 }
const META_DECKS = [
  {
    name: 'Basic Box',
    place: '1st',
    player: 'Evan Kirkpatrick',
    url: 'https://www.limitlesstcg.com/decks/list/32026',
  },
  {
    name: "N’s Zoroark",
    place: '2nd',
    player: 'Kurt Raymond',
    url: 'https://www.limitlesstcg.com/decks/list/32027',
  },
  {
    name: "N’s Zoroark",
    place: '3rd',
    player: 'Noah Sakadjian',
    url: 'https://www.limitlesstcg.com/decks/list/32028',
  },
  {
    name: 'Basic Box',
    place: '4th',
    player: 'James Kowalski',
    url: 'https://www.limitlesstcg.com/decks/list/32029',
  },
  {
    name: 'Mega Excadrill',
    place: '5th',
    player: 'Shashi Naraine',
    url: 'https://www.limitlesstcg.com/decks/list/32030',
  },
  {
    name: 'Slowking',
    place: '6th',
    player: 'Richard Anderson',
    url: 'https://www.limitlesstcg.com/decks/list/32031',
  },
  {
    name: 'Dragapult',
    place: '7th',
    player: 'Shoichi Saito',
    url: 'https://www.limitlesstcg.com/decks/list/30015',
  },
  {
    name: 'Mega Rayquaza',
    place: '8th',
    player: 'Maxwell Wyatt',
    url: 'https://www.limitlesstcg.com/decks/list/32032',
  },
  {
    name: "Rocket’s Honchkrow",
    place: '11th',
    player: 'Hiroyuki Iida',
    url: 'https://www.limitlesstcg.com/decks/list/27485',
  },
  {
    name: 'Alakazam Dusknoir',
    place: '12th',
    player: 'Hunter Hufstutler',
    url: 'https://www.limitlesstcg.com/decks/list/29493',
  },
  {
    name: 'Hydrapple',
    place: '16th',
    player: 'Sebastian Lashmet',
    url: 'https://www.limitlesstcg.com/decks/list/32034',
  },
  {
    name: 'Mega Venusaur',
    place: '17th',
    player: 'Grant Manley',
    url: 'https://www.limitlesstcg.com/decks/list/32035',
  },
  {
    name: 'Alakazam Dudunsparce',
    place: '18th',
    player: 'Andrew Betton',
    url: 'https://www.limitlesstcg.com/decks/list/32036',
  },
  {
    name: "Cynthia’s Garchomp",
    place: '20th',
    player: 'Andrew Girdwood',
    url: 'https://www.limitlesstcg.com/decks/list/32037',
  },
  {
    name: 'Sharpedo Toxtricity',
    place: '25th',
    player: 'Justin Stites',
    url: 'https://www.limitlesstcg.com/decks/list/30235',
  },
]
const DECK_RECIPES = [
  {
    name: 'Balanced Standard',
    note: 'A balanced starting mix',
    targets: DECK_TARGETS,
    shift: 0,
  },
  {
    name: 'Pokémon Focus',
    note: 'More Pokémon choices',
    targets: { Pokemon: 25, Trainer: 20, Energy: 15 },
    shift: 4,
  },
  {
    name: 'Trainer Focus',
    note: 'More Trainer support',
    targets: { Pokemon: 18, Trainer: 27, Energy: 15 },
    shift: 8,
  },
]

function isBasicEnergy(card) {
  return card.category === 'Energy' && /^Basic .+ Energy$/i.test(card.name)
}

function isBasicPokemon(card) {
  return card.category === 'Pokemon' && card.stage === 'Basic'
}

function countCopiesByName(deck, name, cardById) {
  return deck.cards.reduce((total, entry) => {
    return total + (cardById.get(entry.id)?.name === name ? entry.qty : 0)
  }, 0)
}

export default function DeckBuilder() {
  const [owned] = useOwned()
  const [cards, setCards] = useState([])
  const [catalogCards, setCatalogCards] = useState([])
  const [catalogLoading, setCatalogLoading] = useState(true)
  const [decks, setDecks] = useState(loadDecks)
  const [selectedId, setSelectedId] = useState(() => loadDecks()[0]?.id ?? null)
  const [deckName, setDeckName] = useState('')
  const [showPresets, setShowPresets] = useState(false)
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const [backupMessage, setBackupMessage] = useState('')
  const [zoomed, setZoomed] = useState(null)

  useEffect(() => {
    let active = true

    if (!owned.size) {
      setCards([])
      return () => {
        active = false
      }
    }

    getCardsByIds([...owned.keys()])
      .then((result) => {
        if (active) setCards(result)
      })
      .catch(() => {
        if (active) {
          setError('Could not load your cards right now. Try again later.')
        }
      })

    return () => {
      active = false
    }
  }, [owned])

  useEffect(() => {
    let active = true

    getDeckRecommendationCards()
      .then((result) => {
        if (active) setCatalogCards(result)
      })
      .catch(() => {
        if (active) {
          setError('Could not load current Standard cards. Try again later.')
        }
      })
      .finally(() => {
        if (active) setCatalogLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    saveDecks(decks)
  }, [decks])

  const activeDeck = decks.find((deck) => deck.id === selectedId) ?? null
  const deckSize =
    activeDeck?.cards.reduce((total, entry) => total + entry.qty, 0) ?? 0

  const cardById = useMemo(
    () => new Map([...catalogCards, ...cards].map((card) => [card.id, card])),
    [cards, catalogCards]
  )

  const ownedByName = useMemo(() => {
    const totals = new Map()
    for (const card of cards) totals.set(card.name, (totals.get(card.name) ?? 0) + (owned.get(card.id) ?? 0))
    return totals
  }, [cards, owned])

  const legalOwnedCards = useMemo(
    () => cards.filter(isStandardLegal),
    [cards]
  )

  const visibleCards = useMemo(() => {
    const query = search.trim().toLowerCase()

    return legalOwnedCards
      .filter(
        (card) =>
          !query ||
          card.name.toLowerCase().includes(query) ||
          card.setName.toLowerCase().includes(query)
      )
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [legalOwnedCards, search])

  const recommendations = useMemo(() => {
  if (!activeDeck) return []

  const typeOf = (card) =>
    card.category === 'Pokemon'
      ? 'Pokemon'
      : card.category === 'Energy'
        ? 'Energy'
        : 'Trainer'

  const counts = { Pokemon: 0, Trainer: 0, Energy: 0 }

  for (const entry of activeDeck.cards) {
    const card = cardById.get(entry.id)
    if (card) counts[typeOf(card)] += entry.qty
  }

  const hasType = new Set(
    activeDeck.cards
      .map((entry) => cardById.get(entry.id))
      .filter(Boolean)
      .map(typeOf)
  )

  const types = ['Pokemon', 'Trainer', 'Energy']
  const missing = types.filter((type) => !hasType.has(type))
  const priority = [
    ...missing,
    ...types
      .filter((type) => !missing.includes(type))
      .sort(
        (a, b) =>
          counts[a] / DECK_RECIPES[0].targets[a] -
          counts[b] / DECK_RECIPES[0].targets[b]
      ),
  ]

  const seen = new Set()
  const picks = []

  for (const type of priority) {
    const candidates = catalogCards.filter(
      (card) =>
        typeOf(card) === type &&
        !owned.has(card.id) &&
        !activeDeck.cards.some((entry) => entry.id === card.id) &&
        (isBasicEnergy(card) ||
          countCopiesByName(activeDeck, card.name, cardById) < 4)
    )

    const uniqueCandidates = [
      ...new Map(candidates.map((card) => [card.name, card])).values(),
    ]

    if (!uniqueCandidates.length) continue

    const seed = [...`${activeDeck.id}:${type}`].reduce(
      (sum, character) => sum + character.charCodeAt(0),
      0
    )
    const start = seed % uniqueCandidates.length

    for (
      let offset = 0;
      offset < Math.min(2, uniqueCandidates.length);
      offset += 1
    ) {
      const card =
        uniqueCandidates[(start + offset) % uniqueCandidates.length]

      if (seen.has(card.name)) continue

      picks.push(card)
      seen.add(card.name)
    }

    if (picks.length >= 6) break
  }

  return picks
}, [activeDeck, catalogCards, owned, cardById])

  const issues = activeDeck ? validateDeck(activeDeck, cardById) : []
  const legalReady = activeDeck && issues.length === 0

  const updateDeck = (change) => {
    setDecks((current) =>
      current.map((deck) =>
        deck.id === selectedId ? change(deck) : deck
      )
    )
  }

  const createDeck = (event) => {
    event.preventDefault()
    let name = deckName.trim()
    if (!name) {
      const existingNames = new Set(decks.map((deck) => deck.name.toLowerCase()))
      let number = 1
      while (existingNames.has(`deck ${number}`)) number += 1
      name = `Deck ${number}`
    }

    const deck = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name,
      cards: [],
    }

    setDecks((current) => [...current, deck])
    setSelectedId(deck.id)
    setDeckName('')
  }

  const addCard = (card) => {
    if (!activeDeck || deckSize >= 60 || !isStandardLegal(card)) return

    if (
      !isBasicEnergy(card) &&
      countCopiesByName(activeDeck, card.name, cardById) >= 4
    ) {
      return
    }

    updateDeck((deck) => {
      const found = deck.cards.find((entry) => entry.id === card.id)

      return {
        ...deck,
        cards: found
          ? deck.cards.map((entry) =>
              entry.id === card.id
                ? { ...entry, qty: entry.qty + 1 }
                : entry
            )
          : [...deck.cards, { id: card.id, qty: 1 }],
      }
    })
  }

  const removeCard = (id) => {
    updateDeck((deck) => ({
      ...deck,
      cards: deck.cards
        .map((entry) =>
          entry.id === id ? { ...entry, qty: entry.qty - 1 } : entry
        )
        .filter((entry) => entry.qty > 0),
    }))
  }

  const buildLegalDeck = (recipe) => {
    setError('')
    if (catalogLoading) return

    const pool = [...cards, ...catalogCards].filter(isStandardLegal)
    const selected = []

    const currentQty = (name) =>
      selected.reduce(
        (sum, entry) =>
          sum + (cardById.get(entry.id)?.name === name ? entry.qty : 0),
        0
      )

    const addQuantity = (card, requested) => {
      const existing = selected.find(
        (entry) => cardById.get(entry.id)?.name === card.name
      )
      const already = currentQty(card.name)
      const room = isBasicEnergy(card)
        ? requested
        : Math.max(0, 4 - already)
      const qty = Math.min(requested, room)

      if (!qty) return 0

      if (existing) {
        existing.qty += qty
      } else {
        selected.push({ id: card.id, qty })
      }

      return qty
    }

    const uniqueCandidates = (category) => {
      const candidates = pool
        .filter((card) => card.category === category)
        .sort((a, b) => (owned.get(b.id) ?? 0) - (owned.get(a.id) ?? 0))

      const foundNames = new Set()

      return candidates.filter((card) => {
        if (foundNames.has(card.name)) return false
        foundNames.add(card.name)
        return true
      })
    }

    const pokemonPool = uniqueCandidates('Pokemon')
    const basic = pokemonPool.find(isBasicPokemon)

    if (!basic) {
      setError(
        'Could not find a current Standard Basic Pokémon to start the deck. Try again later.'
      )
      return
    }

    addQuantity(basic, 1)

    const rotate = (list, shift) =>
      list.length
        ? [
            ...list.slice(shift % list.length),
            ...list.slice(0, shift % list.length),
          ]
        : list

    const pokemon = [
      basic,
      ...rotate(
        pokemonPool.filter((card) => card.id !== basic.id),
        recipe.shift
      ),
    ]
    const trainers = rotate(uniqueCandidates('Trainer'), recipe.shift)
    const energies = rotate(uniqueCandidates('Energy'), recipe.shift)

    const fill = (candidates, needed) => {
      let remaining = needed

      for (const card of candidates) {
        if (remaining <= 0) break
        remaining -= addQuantity(card, remaining)
      }

      return remaining
    }

    const pokemonLeft = fill(pokemon, recipe.targets.Pokemon - 1)
    const trainerLeft = fill(trainers, recipe.targets.Trainer)
    const energyLeft = fill(energies, recipe.targets.Energy)

    if (pokemonLeft || trainerLeft || energyLeft) {
      setError(
        'The available legal-card sample was not enough to make 60 cards. Try again later.'
      )
      return
    }

    const name = `${deckName.trim() || recipe.name} (${STANDARD_LABEL})`
    const deck = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name,
      cards: selected,
    }

    setDecks((current) => [...current, deck])
    setSelectedId(deck.id)
    setDeckName('')
  }

  const deleteDeck = () => {
    if (!activeDeck) return

    const remaining = decks.filter((deck) => deck.id !== selectedId)
    setDecks(remaining)
    setSelectedId(remaining[0]?.id ?? null)
  }

  const exportDecks = () => {
    downloadBackup(createBackup(DECK_BACKUP_APP, 'decks', decks), datedFilename('pokedex-decks'))
    setBackupMessage(`Exported ${decks.length} deck${decks.length === 1 ? '' : 's'}.`)
  }

  const importDecks = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const imported = parseDeckBackup(await file.text())
      const merged = mergeDecks(decks, imported)
      setDecks(merged)
      if (imported.length) setSelectedId(imported[0].id)
      setBackupMessage(`Imported ${imported.length} deck${imported.length === 1 ? '' : 's'}; ${merged.length} total.`)
    } catch (cause) {
      setBackupMessage(cause.message || 'Could not import that deck backup.')
    }
  }

  return (
    <section className="deck-builder">
      <h1>Deck Builder</h1>
      <p className="count">
        Build complete 60-card decks for {STANDARD_LABEL}. Legal marks: {STANDARD_MARKS_LABEL}.
      </p>

      <div className="backup-controls">
        <button type="button" onClick={exportDecks} disabled={!decks.length}>Export decks</button>
        <label className="backup-file-button">
          Import decks
          <input type="file" accept="application/json,.json" onChange={importDecks} />
        </label>
        <span>Import merges by deck ID.</span>
      </div>
      {backupMessage && <p className="backup-message" role="status">{backupMessage}</p>}

      <form className="deck-create" onSubmit={createDeck}>
        <label className="sr-only" htmlFor="new-deck-name">
          Deck name
        </label>
        <input
          id="new-deck-name"
          value={deckName}
          onChange={(event) => setDeckName(event.target.value)}
          placeholder="Name your deck (optional)…"
          maxLength={60}
        />
        <button
          type="submit"
          className="deck-tab"
        >
          Create empty deck
        </button>
        <button
          type="button"
          className="deck-tab"
          aria-expanded={showPresets}
          aria-controls="deck-presets"
          onClick={() => setShowPresets((show) => !show)}
        >
          {showPresets ? 'Hide recommendations' : 'Recommendations'}
        </button>
      </form>

      {error && (
        <p className="deck-error" role="alert">
          {error}
        </p>
      )}

      {showPresets && <section className="deck-presets" id="deck-presets">
        <h2>Competitive deck recommendations</h2>
        <p>
          Tournament decklists from the December 3, 2026 Las Vegas Regional.
          Open a recommendation to see its complete list and card images.
        </p>

        <div className="deck-preset-grid">
          {META_DECKS.map((deck) => (
            <article
              className="deck-preset meta-deck-preset"
              key={`${deck.name}-${deck.place}-${deck.player}`}
            >
              <span className="meta-deck-place">
                #{deck.place} · Las Vegas Regional
              </span>
              <h3>{deck.name}</h3>
              <p>Played by {deck.player}</p>
              <a
                className="deck-primary"
                href={deck.url}
                target="_blank"
                rel="noreferrer"
              >
                View full tournament list <span aria-hidden="true">↗</span>
              </a>
            </article>
          ))}
        </div>
      </section>}

      {decks.length > 0 && (
        <div className="deck-tabs" aria-label="Your decks">
          {decks.map((deck) => (
            <button
              key={deck.id}
              type="button"
              className={`deck-tab ${deck.id === selectedId ? 'active' : ''}`}
              onClick={() => setSelectedId(deck.id)}
            >
              {deck.name}
            </button>
          ))}
        </div>
      )}

      {!activeDeck ? (
        <p className="message">
          Create a deck or choose a recommended mix.
        </p>
      ) : (
        <>
          <div className="deck-summary">
            <div>
              <h2>{activeDeck.name}</h2>
              <p>{deckSize} / 60 cards</p>
            </div>
            <button
              type="button"
              className="deck-delete"
              onClick={deleteDeck}
            >
              Delete deck
            </button>
          </div>

          <div
            className="deck-progress"
            aria-label={`${deckSize} of 60 cards`}
          >
            <div
              style={{
                width: `${Math.min((deckSize / 60) * 100, 100)}%`,
              }}
            />
          </div>

          <div className={`deck-legality ${legalReady ? 'legal' : 'invalid'}`}>
            <strong>
              {legalReady
                ? 'Standard deck checks passed'
                : 'Deck needs changes'}
            </strong>
            {!legalReady && (
              <ul>
                {issues.map((issue) => (
                  <li key={issue}>{issue}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="deck-columns">
            <section className="deck-panel">
              <h3>Cards in this deck ({deckSize})</h3>

              {!activeDeck.cards.length ? (
                <p className="deck-empty">
                  Build a legal deck or add legal cards below.
                </p>
              ) : (
                <ul className="deck-list">
                  {activeDeck.cards.map((entry) => {
                    const card = cardById.get(entry.id)
                    if (!card) return null

                    const ownedCopies = ownedByName.get(card.name) ?? 0
                    const additionalNeeded = Math.max(0, entry.qty - ownedCopies)

                    return (
                      <li key={entry.id}>
                        <CardImage
                          card={card}
                          className="deck-card-thumb"
                          links={false}
                          onClick={() => setZoomed(card)}
                        />
                        <span>
                          <b>{entry.qty}×</b> {card.name}
                          <small>
                            {card.setName} · {card.number} · Mark{' '}
                            {card.regulationMark || '—'}
                            {` · ${ownedCopies} owned`}{additionalNeeded ? ` · Need ${additionalNeeded} more` : ''}
                          </small>
                        </span>
                        <button
                          type="button"
                          onClick={() => removeCard(entry.id)}
                          aria-label={`Remove one ${card.name}`}
                        >
                          −
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>

            <section className="deck-panel">
              <h3>Suggested legal cards</h3>
              <p className="deck-hint">
                Suggestions can include cards you don’t own and adapt to the
                mix in this deck.
              </p>

              {recommendations.length > 0 && (
                <div className="deck-recommend-grid">
                  {recommendations.map((card) => (
                    <article className="deck-recommend-card" key={card.id}>
                      <CardImage
                        card={card}
                        className="deck-recommend-image"
                        links={false}
                        onClick={() => setZoomed(card)}
                      />
                      <strong>{card.name}</strong>
                      <small>{card.category}</small>
                      <small>
                        {card.setName} · Mark {card.regulationMark}
                      </small>
                      <button
                        type="button"
                        onClick={() => addCard(card)}
                        disabled={deckSize >= 60}
                      >
                        Add
                      </button>
                    </article>
                  ))}
                </div>
              )}

              <h3 className="deck-owned-heading">Your legal cards</h3>
              <input
                className="deck-search"
                type="search"
                placeholder="Search owned legal cards…"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />

              {!owned.size ? (
                <p className="deck-empty">
                  Mark cards as owned to see them here.
                </p>
              ) : (
                <ul className="deck-pool">
                  {visibleCards.map((card) => {
                    const limited =
                      !isBasicEnergy(card) &&
                      countCopiesByName(activeDeck, card.name, cardById) >= 4

                    return (
                      <li key={card.id}>
                        <CardImage
                          card={card}
                          className="deck-card-thumb"
                          links={false}
                          onClick={() => setZoomed(card)}
                        />
                        <span>
                          {card.name}
                          <small>
                            {card.setName} · Mark {card.regulationMark || '—'} · {owned.get(card.id) ?? 0} owned
                          </small>
                        </span>
                        <button
                          type="button"
                          onClick={() => addCard(card)}
                          disabled={limited || deckSize >= 60}
                          aria-label={`Add ${card.name} to deck`}
                        >
                          Add
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}

              {owned.size > 0 && !visibleCards.length && (
                <p className="deck-empty">
                  No owned Standard-legal cards match that search.
                </p>
              )}
            </section>
          </div>
        </>
      )}

      <CardViewer
        card={zoomed}
        onClose={() => setZoomed(null)}
      />
    </section>
  )
}
