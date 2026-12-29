import { Link } from 'react-router-dom'
import { useCallback, useEffect, useState } from 'react'
import { getChaseCards, POKEMON_GROUPS, setIdOf } from '../api.js'
import CardViewer from './CardViewer.jsx'
import { useOwned } from '../owned.js'
import OwnedButton from './OwnedButton.jsx'
import CardImage from './CardImage.jsx'
import WishlistButton from './WishlistButton.jsx'
import RetryMessage from './RetryMessage.jsx'

// Card grid with rarity badges, owned tracking and zoom.
// Pokémon pages pass dexNumber; Trainer/Energy pages pass their own loader + groups.
export default function ArtRares({
  dexNumber, loader, loadKey, groups: groupDefs = POKEMON_GROUPS,
  title = 'TCG Chase Cards', emptyText = 'This Pokémon has no chase cards yet.',
}) {
  const key = loadKey ?? dexNumber
  const [cards, setCards] = useState(null)
  const [error, setError] = useState('')
  const [owned, , addOwned, removeOwned] = useOwned()
  const [zoomed, setZoomed] = useState(null)
  const closeViewer = useCallback(() => setZoomed(null), [])
  const [filter, setFilter] = useState('ALL') // 'ALL' or a group key

  useEffect(() => {
    setCards(null); setError(''); setFilter('ALL')
    ;(loader ? loader() : getChaseCards(dexNumber))
      .then(setCards)
      .catch(() => setError('Could not load TCG cards right now. Try again later.'))
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps

  if (error) return <RetryMessage>{error}</RetryMessage>
  if (!cards) return <p className="message">Checking TCG cards…</p>

  const groups = groupDefs.map((g) => ({ ...g, list: cards.filter((c) => c.group === g.key) }))
  const total = cards.length

  return (
    <section className="tcg">
      <h2>{title}</h2>
      <div className="tcg-badges">
        {total > 0 && (
          <button className={`badge all ${filter === 'ALL' ? 'active' : ''}`} onClick={() => setFilter('ALL')}>
            All ({total})
          </button>
        )}
        {groups.map((g) => (
          <button
            key={g.key}
            className={`badge ${g.list.length ? 'yes' : 'no'} ${filter === g.key ? 'active' : ''}`}
            title={g.list.length ? `Show only ${g.title}` : g.title}
            disabled={!g.list.length}
            onClick={() => setFilter(filter === g.key ? 'ALL' : g.key)}
          >
            {g.short}: {g.list.length ? `Yes (${g.list.length})` : 'None'}
          </button>
        ))}
      </div>
      {total > 0 && (
        <p className="tcg-hint">
          {filter === 'ALL' && 'Tip: click a badge to show only those cards. Ticked cards go to "I Have It" at the top.'}
          {filter !== 'ALL' && `Showing ${groups.find((g) => g.key === filter)?.title} only. `}
          {filter !== 'ALL' && <button className="link-btn" onClick={() => setFilter('ALL')}>Show all</button>}
        </p>
      )}

      {groups
        .filter((g) => filter === 'ALL' || filter === g.key)
        .map((g) =>
        g.list.length > 0 && (
          <div key={g.key}>
            <h3>{g.title} ({g.short})</h3>
            <div className="tcg-grid">
              {g.list.map((c) => (
                <div key={c.id} className={`tcg-card ${owned.has(c.id) ? 'is-owned' : ''}`}>
                  <CardImage card={c} onClick={() => setZoomed(c)} />
                  <button type="button" className="tcg-name name-btn" onClick={() => setZoomed(c)} title="Show card details">{c.name}</button>
                  <span className="tcg-set"><Link to={`/sets/${setIdOf(c.id)}`} className="set-link">{c.setName}</Link> · {c.number}{c.setTotal ? `/${c.setTotal}` : ''}</span>
                  {g.rarities.length > 1 && <span className="tcg-set">{c.rarity}</span>}
                  <OwnedButton count={owned.get(c.id) ?? 0} onAdd={() => addOwned(c.id)} onRemove={() => removeOwned(c.id)} />
                  <WishlistButton card={c} />
                </div>
              ))}
            </div>
          </div>
        )
      )}

      {total === 0 && <p>{emptyText}</p>}
      <CardViewer card={zoomed} onClose={closeViewer} />
      <p className="tcg-note">Card data from TCGdex (tcgdex.dev). Very new sets can take a while to appear.</p>
    </section>
  )
}
