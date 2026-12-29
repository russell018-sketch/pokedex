import { useEffect, useMemo, useState } from 'react'
import { getIllustrationRarePokemonCards, spriteUrl } from '../api.js'
import { useOwned } from '../owned.js'
import CardImage from './CardImage.jsx'
import CardViewer from './CardViewer.jsx'
import RetryMessage from './RetryMessage.jsx'

const PAGE_SIZE = 9

export default function IllustrationRareBinder() {
  const [cards, setCards] = useState(null)
  const [error, setError] = useState('')
  const [owned, , addOwned, removeOwned] = useOwned()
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

  const getOwnedIds = (cardId) => [...owned.keys()].filter((id) => id === cardId || id.startsWith(`${cardId}::variant:`))
  const getOwnedCount = (cardId) => getOwnedIds(cardId).reduce((sum, id) => sum + (owned.get(id) ?? 0), 0)
  const ownedCount = useMemo(() => cards?.filter((card) => getOwnedCount(card.id) > 0).length ?? 0, [cards, owned])
  const pageCount = Math.max(1, Math.ceil((cards?.length ?? 0) / PAGE_SIZE))
  const pageCards = (cards ?? []).slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)
  const percent = cards?.length ? Math.round((ownedCount / cards.length) * 100) : 0

  return (
    <section className="digital-binder ir-master-set">
      <div className="binder-title-row">
        <div>
          <h2>Master Set</h2>
          <p>Every Pokémon Illustration Rare card, across all sets.</p>
        </div>
      </div>

      {error ? <RetryMessage>{error}</RetryMessage> : !cards ? (
        <p className="binder-empty">Loading Pokémon Illustration Rare cards…</p>
      ) : (
        <>
          {!opened ? (
            <div className="binder-cover-grid" aria-label="Custom binders">
              <button type="button" className="binder-cover binder-cover-tone-3" onClick={() => setOpened(true)} aria-label={`Open Master Set binder, ${ownedCount} of ${cards.length} cards collected`}>
                <span className="binder-cover-spine" aria-hidden="true"><span>MASTER SET</span></span>
                <span className="binder-cover-front">
                  <span className="binder-cover-brand">POKÉMON CARD COLLECTION</span>
                  <span className="ir-master-cover-mark" aria-hidden="true">IR</span>
                  <strong className="binder-cover-title">Master Set</strong>
                  <span className="binder-cover-count">{ownedCount} / {cards.length} Illustration Rares</span>
                  <span className="binder-cover-open">Open binder <span aria-hidden="true">→</span></span>
                </span>
              </button>
            </div>
          ) : (
            <>
              <button type="button" className="binder-back-to-covers" onClick={() => setOpened(false)}>← Close binder</button>
              <div className="ir-master-progress">
                <div className="progress-bar"><div style={{ width: `${percent}%` }} /></div>
                <span>{ownedCount} / {cards.length} collected ({percent}%)</span>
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
                  const card = pageCards[index]
                  if (!card) return <div className="binder-pocket" key={`empty-${index}`}><span className="binder-empty-pocket">Empty pocket</span></div>
                  const ownedIds = getOwnedIds(card.id)
                  const count = ownedIds.reduce((sum, id) => sum + (owned.get(id) ?? 0), 0)
                  return (
                    <div className={`binder-pocket ${count ? 'filled' : 'missing'}`} key={card.id}>
                      {count ? (
                        <CardImage card={card} className="binder-card-image" links={false} onClick={() => setZoomed(card)} />
                      ) : (
                        <div className="ir-master-sprite" aria-label={`${card.name} Pokémon preview`}>
                          {card.dexIds?.length ? card.dexIds.map((dexId) => <img key={dexId} src={spriteUrl(dexId)} alt={card.name} loading="lazy" />) : <span>Pokémon</span>}
                          {card.dexIds?.[0] && <small>#{String(card.dexIds[0]).padStart(4, '0')}</small>}
                        </div>
                      )}
                      <span className="binder-card-name" title={card.name}>{card.name}</span>
                      <small className="ir-master-card-set">{card.setName} · #{card.number}</small>
                      <div className="binder-copy-controls" aria-label={`${count} copies owned`}>
                        <button type="button" onClick={() => removeOwned(ownedIds[0])} aria-label={`Remove one ${card.name}`} disabled={!count}>−</button>
                        <span>{count ? `${count} owned` : 'Missing'}</span>
                        <button type="button" onClick={() => addOwned(card.id)} aria-label={`Add ${card.name}`}>+</button>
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
