import { useEffect, useMemo, useState } from 'react'
import { getIllustrationRarePokemonCards, spriteUrl } from '../api.js'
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

export default function IllustrationRareBinder() {
  const [cards, setCards] = useState(null)
  const [error, setError] = useState('')
  const [owned, , addOwned, removeOwned] = useOwned()
  const [selections, setSelections] = useState(loadSelections)
  const [page, setPage] = useState(0)
  const [opened, setOpened] = useState(false)
  const [zoomed, setZoomed] = useState(null)

  useEffect(() => {
    let active = true
    getIllustrationRarePokemonCards()
      .then((result) => { if (active) setCards(result) })
      .catch(() => { if (active) setError('Could not load the Illustration Rare card list.') })
    return () => { active = false }
  }, [])

  const pokemon = useMemo(() => {
    const byDex = new Map()
    for (const card of cards ?? []) {
      const ids = card.dexIds?.length ? card.dexIds : [`name:${card.name.toLowerCase()}`]
      for (const id of ids) {
        const key = String(id)
        if (!byDex.has(key)) byDex.set(key, { key, dexId: Number.isFinite(Number(id)) ? Number(id) : null, name: formatPokemonName(card.name), cards: [] })
        const group = byDex.get(key)
        if (!group.cards.some((entry) => entry.id === card.id)) group.cards.push(card)
      }
    }
    return [...byDex.values()]
      .map((entry) => ({ ...entry, cards: [...entry.cards].sort((a, b) => a.setName.localeCompare(b.setName) || String(a.number).localeCompare(String(b.number), undefined, { numeric: true })) }))
      .sort((a, b) => a.dexId && b.dexId ? a.dexId - b.dexId : a.name.localeCompare(b.name))
  }, [cards])

  const selectedFor = (entry) => entry.cards.find((card) => card.id === selections[entry.key]) ?? entry.cards[0]
  const ownedIdsFor = (cardId) => [...owned.keys()].filter((id) => id === cardId || id.startsWith(`${cardId}::variant:`))
  const countFor = (cardId) => ownedIdsFor(cardId).reduce((sum, id) => sum + (owned.get(id) ?? 0), 0)
  const ownedCount = useMemo(() => pokemon.filter((entry) => countFor(selectedFor(entry).id) > 0).length, [pokemon, owned, selections])
  const pageCount = Math.max(1, Math.ceil(pokemon.length / PAGE_SIZE))
  const pagePokemon = pokemon.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)
  const percent = pokemon.length ? Math.round((ownedCount / pokemon.length) * 100) : 0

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
          <p>Choose one Illustration Rare card for each Pokémon.</p>
        </div>
      </div>

      {error ? <RetryMessage>{error}</RetryMessage> : !cards ? (
        <p className="binder-empty">Loading Pokémon Illustration Rare cards…</p>
      ) : (
        <>
          {!opened ? (
            <div className="binder-cover-grid" aria-label="Custom binders">
              <button type="button" className="binder-cover binder-cover-tone-3" onClick={() => setOpened(true)} aria-label={`Open Master Set binder, ${ownedCount} of ${pokemon.length} Pokémon collected`}>
                <span className="binder-cover-spine" aria-hidden="true"><span>MASTER SET</span></span>
                <span className="binder-cover-front">
                  <span className="binder-cover-brand">POKÉMON CARD COLLECTION</span>
                  <span className="ir-master-cover-mark" aria-hidden="true">IR</span>
                  <strong className="binder-cover-title">Master Set</strong>
                  <span className="binder-cover-count">{ownedCount} / {pokemon.length} Pokémon</span>
                  <span className="binder-cover-open">Open binder <span aria-hidden="true">→</span></span>
                </span>
              </button>
            </div>
          ) : (
            <>
              <button type="button" className="binder-back-to-covers" onClick={() => setOpened(false)}>← Close binder</button>
              <div className="ir-master-progress">
                <div className="progress-bar"><div style={{ width: `${percent}%` }} /></div>
                <span>{ownedCount} / {pokemon.length} Pokémon collected ({percent}%)</span>
              </div>

              <div className="binder-page-heading">
                <h3>Illustration Rare Pokémon</h3>
                <div className="binder-page-nav">
                  <button type="button" onClick={() => setPage((value) => Math.max(0, value - 1))} disabled={page === 0}>← Previous</button>
                  <span>Page {page + 1} of {pageCount}</span>
                  <button type="button" onClick={() => setPage((value) => Math.min(pageCount - 1, value + 1))} disabled={page >= pageCount - 1}>Next →</button>
                </div>
              </div>

              <div className="binder-spread" aria-label={`Illustration Rare master set, page ${page + 1}`}>
                {Array.from({ length: PAGE_SIZE }, (_, index) => {
                  const entry = pagePokemon[index]
                  if (!entry) return <div className="binder-pocket" key={`empty-${index}`}><span className="binder-empty-pocket">Empty pocket</span></div>
                  const selected = selectedFor(entry)
                  const ownedIds = ownedIdsFor(selected.id)
                  const count = ownedIds.reduce((sum, id) => sum + (owned.get(id) ?? 0), 0)
                  return (
                    <div className={`binder-pocket ${count ? 'filled' : 'missing'}`} key={entry.key}>
                      {count ? (
                        <CardImage card={selected} className="binder-card-image" links={false} onClick={() => setZoomed(selected)} />
                      ) : (
                        <div className="ir-master-sprite" aria-label={`${entry.name} Pokémon preview`}>
                          {entry.dexId ? <img src={spriteUrl(entry.dexId)} alt={entry.name} loading="lazy" /> : <span>{entry.name}</span>}
                          {entry.dexId && <small>#{String(entry.dexId).padStart(4, '0')}</small>}
                        </div>
                      )}
                      <span className="binder-card-name" title={entry.name}>{entry.name}</span>
                      {entry.cards.length > 1 ? (
                        <label className="ir-card-choice">
                          <span>Choose IR</span>
                          <select aria-label={`Choose Illustration Rare card for ${entry.name}`} value={selected.id} onChange={(event) => selectCard(entry, event.target.value)}>
                            {entry.cards.map((card) => <option key={card.id} value={card.id}>{card.setName} · #{card.number}</option>)}
                          </select>
                        </label>
                      ) : <small className="ir-master-card-set">{selected.setName} · #{selected.number}</small>}
                      <div className="binder-copy-controls" aria-label={`${count} copies owned`}>
                        <button type="button" onClick={() => removeOwned(ownedIds[0])} aria-label={`Remove one ${entry.name}`} disabled={!count}>−</button>
                        <span>{count ? `${count} owned` : 'Missing'}</span>
                        <button type="button" onClick={() => addOwned(selected.id)} aria-label={`Add selected IR for ${entry.name}`}>+</button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </>
          )}
        </>
      )}
      <CardViewer card={zoomed} onClose={() => setZoomed(null)} />
    </section>
  )
}
