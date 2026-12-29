import { useEffect, useMemo, useState } from 'react'
import CardImage from './CardImage.jsx'
import CardViewer from './CardViewer.jsx'
import { useOwned } from '../owned.js'
import SetLogo from './SetLogo.jsx'
import { getSet } from '../api.js'

const PAGE_SIZE = 9

function coverTheme(setName, index) {
  const normalized = setName.toLowerCase()
  if (normalized.includes('30th celebration')) return 'anniversary'
  if (normalized.includes('delta reign')) return 'delta'
  return `tone-${index % 4}`
}

export default function DigitalBinder({ cards, onOpenChange }) {
  const [owned, , addOwned, removeOwned] = useOwned()
  const [openedSetId, setOpenedSetId] = useState(null)
  const [page, setPage] = useState(0)
  const [zoomed, setZoomed] = useState(null)
  const [setCatalog, setSetCatalog] = useState(() => new Map())
  const setIds = useMemo(() => [...new Set(cards.map((card) => card.id.slice(0, card.id.lastIndexOf('-'))))], [cards])

  useEffect(() => {
    let active = true
    Promise.all(setIds.map((id) => getSet(id).catch(() => null)))
      .then((sets) => {
        if (!active) return
        setSetCatalog(new Map(setIds.map((id, index) => [id, sets[index]])))
      })
    return () => { active = false }
  }, [setIds])

  const sets = useMemo(() => {
    const grouped = new Map()
    for (const card of cards) {
      const id = card.id.slice(0, card.id.lastIndexOf('-'))
      if (!grouped.has(id)) {
        const details = setCatalog.get(id)
        grouped.set(id, { id, name: details?.name || card.setName || id, logo: details?.logo, cards: [] })
      }
      grouped.get(id).cards.push(card)
    }
    return [...grouped.values()]
      .map((set) => ({
        ...set,
        cards: [...set.cards].sort((a, b) => String(a.number).localeCompare(String(b.number), undefined, { numeric: true })),
      }))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [cards, setCatalog])

  const activeSet = sets.find((set) => set.id === openedSetId) ?? null
  const fullSetCards = useMemo(() => {
    if (!activeSet) return []
    const listed = setCatalog.get(activeSet.id)?.cards ?? []
    return [...listed].sort((a, b) => String(a.number).localeCompare(String(b.number), undefined, { numeric: true }))
  }, [activeSet, setCatalog])
  const ownedById = useMemo(() => new Map((activeSet?.cards ?? []).map((card) => [card.id, card])), [activeSet])
  const pageCount = Math.max(1, Math.ceil(fullSetCards.length / PAGE_SIZE))
  const pageCards = fullSetCards.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)

  const totalForSet = (set) => setCatalog.get(set.id)?.cardCount?.total ?? setCatalog.get(set.id)?.cards.length ?? set.cards[0]?.setTotal ?? set.cards.length

  return (
    <section className="digital-binder">
      <div className="binder-title-row">
        <div>
          <h2>Digital Binder</h2>
          <p>Your cards are automatically arranged into a separate binder for each set.</p>
        </div>
      </div>

      {sets.length === 0 ? (
        <p className="binder-empty">Add cards to I Have It and they’ll appear here, grouped by set.</p>
      ) : !activeSet ? (
        <div className="binder-cover-grid" aria-label="Your set binders">
          {sets.map((set, index) => (
            <button
              key={set.id}
              type="button"
              className={`binder-cover binder-cover-${coverTheme(set.name, index)}`}
              onClick={() => { setOpenedSetId(set.id); setPage(0); onOpenChange?.(true) }}
              aria-label={`Open ${set.name} binder, ${set.cards.length} cards`}
            >
              <span className="binder-cover-spine" aria-hidden="true"><span>MASTER SET</span></span>
              <span className="binder-cover-front">
                <span className="binder-cover-brand">POKÉMON CARD COLLECTION</span>
                  <span className="binder-cover-logo">
                    {set.logo && <SetLogo set={set} className="binder-set-logo-image" fallback={null} />}
                  </span>
                <strong className="binder-cover-title">{set.name}</strong>
                <span className="binder-cover-count">{set.cards.length} / {totalForSet(set)} cards collected</span>
                <span className="binder-cover-open">Open binder <span aria-hidden="true">→</span></span>
              </span>
            </button>
          ))}
        </div>
      ) : (
        <>
          <button type="button" className="binder-back-to-covers" onClick={() => { setOpenedSetId(null); setPage(0); onOpenChange?.(false) }}>← All binders</button>

          {!setCatalog.has(activeSet.id) ? (
            <p className="binder-empty">Loading the complete set list…</p>
          ) : fullSetCards.length === 0 ? (
            <p className="binder-empty">Could not load the full set list. Please try again.</p>
          ) : (
            <>

          <div className="binder-page-heading">
            <h3>{activeSet.name}</h3>
            <div className="binder-page-nav">
              <button type="button" onClick={() => setPage((value) => Math.max(0, value - 1))} disabled={page === 0}>← Previous</button>
              <span>Page {page + 1} of {pageCount}</span>
              <button type="button" onClick={() => setPage((value) => Math.min(pageCount - 1, value + 1))} disabled={page >= pageCount - 1}>Next →</button>
            </div>
          </div>

          <div className="binder-set-label">
            <span>SET</span>
            <strong>{activeSet.name}</strong>
            <small>{activeSet.cards.length} / {fullSetCards.length} cards collected</small>
          </div>

          <div className="binder-spread" aria-label={`${activeSet.name}, page ${page + 1}`}>
            {Array.from({ length: PAGE_SIZE }, (_, index) => {
              const entry = pageCards[index]
              const card = entry ? ownedById.get(entry.id) : null
              return (
                <div className={`binder-pocket ${card ? 'filled' : entry ? 'missing' : ''}`} key={entry?.id ?? `empty-${index}`}>
                  {card ? (
                    <>
                      <CardImage card={card} className="binder-card-image" links={false} onClick={() => setZoomed(card)} />
                      <span className="binder-card-name" title={card.name}>{card.name}</span>
                      <small className="binder-card-number">{card.number}{card.setTotal ? `/${card.setTotal}` : ''}</small>
                      <div className="binder-copy-controls" aria-label={`${owned.get(card.id) ?? 0} copies owned`}>
                        <button type="button" onClick={() => removeOwned(card.id)} aria-label={`Remove one ${card.name}`} disabled={!owned.get(card.id)}>−</button>
                        <span>{owned.get(card.id) ?? 0} owned</span>
                        <button type="button" onClick={() => addOwned(card.id)} aria-label={`Add one ${card.name}`}>+</button>
                      </div>
                    </>
                  ) : entry ? (
                    <>
                      <span className="binder-missing-number">{entry.number}</span>
                      <span className="binder-missing-label">Missing card</span>
                    </>
                  ) : <span className="binder-empty-pocket">Empty pocket</span>}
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
