import { useEffect, useMemo, useState } from 'react'
import { getAllPokemon, getPokemonIllustrationCards, spriteUrl } from '../api.js'
import { useOwned } from '../owned.js'
import CardImage from './CardImage.jsx'
import CardViewer from './CardViewer.jsx'
import RetryMessage from './RetryMessage.jsx'

const PAGE_SIZE = 9
const SELECTION_KEY = 'ir-master-set-selections'

function loadSelections() {
  try {
    const value = JSON.parse(localStorage.getItem(SELECTION_KEY) ?? '{}')
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
  } catch { return {} }
}

function formatPokemonName(name) {
  return String(name ?? 'Pokémon').replace(/-/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
}

export default function IllustrationRareBinder({ onOpenChange }) {
  const [cards, setCards] = useState(null)
  const [allPokemon, setAllPokemon] = useState(null)
  const [error, setError] = useState('')
  const [owned, , addOwned, removeOwned] = useOwned()
  const [selections, setSelections] = useState(loadSelections)
  const [page, setPage] = useState(0)
  const [search, setSearch] = useState('')
  const [opened, setOpened] = useState(false)
  const [zoomed, setZoomed] = useState(null)

  useEffect(() => {
    let active = true
    Promise.all([getPokemonIllustrationCards(), getAllPokemon()])
      .then(([result, pokedex]) => {
        if (!active) return
        setCards(result)
        setAllPokemon(pokedex)
      })
      .catch(() => { if (active) setError('Could not load the Pokédex and Illustration Rare card list.') })
    return () => { active = false }
  }, [])

  const pokemon = useMemo(() => {
    const byDex = new Map((allPokemon ?? []).map((entry) => [String(entry.id), {
      key: String(entry.id), dexId: entry.id, name: formatPokemonName(entry.name), cards: [],
    }]))
    for (const card of cards ?? []) {
      for (const id of card.dexIds ?? []) {
        const group = byDex.get(String(id))
        if (group && !group.cards.some((entry) => entry.id === card.id)) group.cards.push(card)
      }
    }
    return [...byDex.values()].map((entry) => ({
      ...entry,
      cards: [...entry.cards].sort((a, b) => a.setName.localeCompare(b.setName) || String(a.number).localeCompare(String(b.number), undefined, { numeric: true })),
    })).sort((a, b) => a.dexId - b.dexId)
  }, [allPokemon, cards])

  const selectedFor = (entry) => entry.cards.find((card) => card.id === selections[entry.key]) ?? entry.cards[0] ?? null
  const ownedIdsFor = (cardId) => [...owned.keys()].filter((id) => id === cardId || id.startsWith(`${cardId}::variant:`))
  const countFor = (cardId) => ownedIdsFor(cardId).reduce((sum, id) => sum + (owned.get(id) ?? 0), 0)
  const collectablePokemon = useMemo(() => pokemon.filter((entry) => entry.cards.length > 0), [pokemon])
  const ownedCount = useMemo(() => collectablePokemon.filter((entry) => {
    const selected = selectedFor(entry)
    return selected && countFor(selected.id) > 0
  }).length, [collectablePokemon, owned, selections])
  const filteredPokemon = useMemo(() => {
    const query = search.trim().toLowerCase().replace(/^#/, '')
    if (!query) return pokemon
    return pokemon.filter((entry) => entry.name.toLowerCase().includes(query) || String(entry.dexId).padStart(4, '0') === query || String(entry.dexId) === query)
  }, [pokemon, search])
  const pageCount = Math.max(1, Math.ceil(filteredPokemon.length / PAGE_SIZE))
  const pagePokemon = filteredPokemon.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)
  const percent = collectablePokemon.length ? Math.round((ownedCount / collectablePokemon.length) * 100) : 0

  const selectCard = (entry, cardId) => {
    setSelections((current) => {
      const next = { ...current, [entry.key]: cardId }
      try { localStorage.setItem(SELECTION_KEY, JSON.stringify(next)) } catch { /* selection remains for this session */ }
      return next
    })
  }

  return (
    <section className="digital-binder ir-master-set">
      <div className="binder-title-row">
        <div>
          <h2>Master Set</h2>
          <p>Pick an IR / SIR, then tap “I have it” to reveal its card art in the binder.</p>
        </div>
      </div>

      {error ? <RetryMessage>{error}</RetryMessage> : !cards || !allPokemon ? (
        <p className="binder-empty">Loading the complete Pokédex and Illustration Rare cards…</p>
      ) : (
        <>
          {!opened ? (
            <div className="binder-cover-grid" aria-label="Custom binders">
              <button type="button" className="binder-cover binder-cover-tone-3" onClick={() => { setOpened(true); onOpenChange?.(true) }} aria-label={`Open Master Set binder, ${pokemon.length} Pokémon listed, ${ownedCount} of ${collectablePokemon.length} with an IR or SIR collected`}>
                <span className="binder-cover-spine" aria-hidden="true"><span>MASTER SET</span></span>
                <span className="binder-cover-front">
                  <span className="binder-cover-brand">POKÉMON CARD COLLECTION</span>
                  <span className="ir-master-cover-mark" aria-hidden="true"><span /></span>
                  <strong className="binder-cover-title">Master Set</strong>
                  <span className="binder-cover-count">{ownedCount} / {collectablePokemon.length} IR/SIR collected</span>
                  <span className="ir-master-total">All {pokemon.length} Pokémon listed</span>
                  <span className="binder-cover-open">Open binder <span aria-hidden="true">→</span></span>
                </span>
              </button>
            </div>
          ) : (
            <>
              <button type="button" className="binder-back-to-covers" onClick={() => { setOpened(false); onOpenChange?.(false) }}>← Close binder</button>
              <div className="ir-master-progress">
                <div className="progress-bar"><div style={{ width: `${percent}%` }} /></div>
                <span>{ownedCount} / {collectablePokemon.length} IR/SIR Pokémon collected ({percent}%) · {pokemon.length} Pokémon listed</span>
              </div>
              <div className="controls ir-master-search">
                <input type="search" placeholder="Search Pokémon by name or Pokédex number…" aria-label="Search Master Set Pokémon" value={search} onChange={(event) => { setSearch(event.target.value); setPage(0) }} />
              </div>
              <div className="binder-page-heading">
                <h3>Pokémon IR / SIR</h3>
                <div className="binder-page-nav">
                  <button type="button" onClick={() => setPage((value) => Math.max(0, value - 1))} disabled={page === 0}>← Previous</button>
                  <span>Page {page + 1} of {pageCount}</span>
                  <button type="button" onClick={() => setPage((value) => Math.min(pageCount - 1, value + 1))} disabled={page >= pageCount - 1}>Next →</button>
                </div>
              </div>

              <div className="binder-spread" aria-label={`Master Set binder, page ${page + 1}`}>
                {Array.from({ length: PAGE_SIZE }, (_, index) => {
                  const entry = pagePokemon[index]
                  if (!entry) return <div className="binder-pocket" key={`empty-${index}`}><span className="binder-empty-pocket">Empty pocket</span></div>
                  const selected = selectedFor(entry)
                  const ownedIds = selected ? ownedIdsFor(selected.id) : []
                  const count = ownedIds.reduce((sum, id) => sum + (owned.get(id) ?? 0), 0)
                  return (
                    <div className={`binder-pocket ${count ? 'filled' : 'missing'}`} key={entry.key}>
                      {count && selected ? (
                        <CardImage card={selected} className="binder-card-image" links={false} onClick={() => setZoomed(selected)} />
                      ) : (
                        <div className="ir-master-sprite" aria-label={`${entry.name} Pokémon preview`}>
                          <img src={spriteUrl(entry.dexId)} alt={entry.name} loading="lazy" />
                          <small>#{String(entry.dexId).padStart(4, '0')}</small>
                        </div>
                      )}
                      <span className="binder-card-name" title={entry.name}>{entry.name}</span>
                      {entry.cards.length > 1 && selected ? (
                        <label className="ir-card-choice">
                          <span>Choose IR / SIR</span>
                          <select aria-label={`Choose Illustration Rare or Special Illustration Rare card for ${entry.name}`} value={selected.id} onChange={(event) => selectCard(entry, event.target.value)}>
                            {entry.cards.map((card) => <option key={card.id} value={card.id}>{card.rarity === 'Special illustration rare' ? 'SIR' : 'IR'} · {card.setName} · #{card.number}</option>)}
                          </select>
                        </label>
                      ) : selected ? (
                        <small className="ir-master-card-set">{selected.rarity === 'Special illustration rare' ? 'SIR' : 'IR'} · {selected.setName} · #{selected.number}</small>
                      ) : (
                        <small className="ir-master-card-set">No Illustration Rare available</small>
                      )}
                      {selected && count ? (
                        <div className="binder-copy-controls" aria-label={`${count} copies owned`}>
                          <button type="button" onClick={() => removeOwned(ownedIds[0])} aria-label={`Remove one ${entry.name}`}>−</button>
                          <span>{count} owned</span>
                          <button type="button" onClick={() => addOwned(selected.id)} aria-label={`Add another copy of ${entry.name}`}>+</button>
                        </div>
                      ) : selected ? (
                        <button type="button" className="ir-mark-owned" onClick={() => addOwned(selected.id)}>I have it</button>
                      ) : <span className="ir-master-no-card">No IR / SIR available</span>}
                    </div>
                  )
                })}
              </div>
              {!filteredPokemon.length && <p className="message">No Pokémon match “{search}”.</p>}
            </>
          )}
        </>
      )}
      <CardViewer card={zoomed} onClose={() => setZoomed(null)} />
    </section>
  )
}
