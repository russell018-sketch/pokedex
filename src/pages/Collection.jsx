import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { getCardsByIds, getSeriesWithSets, setIdOf } from '../api.js'
import { useOwned } from '../owned.js'
import CardImage from '../components/CardImage.jsx'
import CardViewer from '../components/CardViewer.jsx'
import SetLogo from '../components/SetLogo.jsx'

function cardLink(card) {
  if (card.category === 'Pokemon' && card.dexId) {
    return `/pokemon/${card.dexId}`
  }

  const kind =
    card.category === 'Energy'
      ? 'energy'
      : {
          Supporter: 'supporter',
          Item: 'item',
          Tool: 'tool',
          Stadium: 'stadium',
        }[card.trainerType] ?? 'other'

  return `/cards/${kind}/${encodeURIComponent(card.name)}`
}

export default function Collection() {
  const [owned, toggle] = useOwned()
  const [cards, setCards] = useState([])
  const [sets, setSets] = useState([])
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [selectedSet, setSelectedSet] = useState(null)
  const [zoomed, setZoomed] = useState(null)

  useEffect(() => {
    let active = true

    Promise.all([
      getCardsByIds([...owned]),
      getSeriesWithSets(),
    ])
      .then(([ownedCards, allSeries]) => {
        if (!active) return
        setCards(ownedCards)
        setSets(allSeries.flatMap((series) => series.sets))
      })
      .catch(() => {
        if (active) {
          setError('Could not load your collection right now. Try again later.')
        }
      })

    return () => {
      active = false
    }
  }, [owned])

  const groups = useMemo(() => {
    const query = search.trim().toLowerCase()
    const setInfo = new Map(sets.map((set) => [set.id, set]))
    const cardsBySet = new Map()

    for (const card of cards) {
      const id = setIdOf(card.id)
      const set = setInfo.get(id)
      const setName = set?.name ?? card.setName ?? id

      if (
        query &&
        !setName.toLowerCase().includes(query) &&
        !card.name.toLowerCase().includes(query)
      ) {
        continue
      }

      if (!cardsBySet.has(id)) {
        cardsBySet.set(id, [])
      }
      cardsBySet.get(id).push(card)
    }

    return [...cardsBySet.entries()]
      .map(([id, setCards]) => ({
        ...(setInfo.get(id) ?? {
          id,
          name: setCards[0]?.setName ?? id,
        }),
        cards: setCards.sort((a, b) => a.name.localeCompare(b.name)),
      }))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [cards, search, sets])

  const activeGroup = groups.find((group) => group.id === selectedSet)
  const setCount = new Set([...owned].map(setIdOf)).size

  return (
    <section className="collection">
      <h1>I Have It</h1>
      <p className="count">
        {owned.size} card{owned.size === 1 ? '' : 's'} across {setCount} set
        {setCount === 1 ? '' : 's'}
      </p>

      {error && <p className="message">{error}</p>}

      {owned.size === 0 && (
        <p className="message">
          No cards yet. Open a <Link to="/">Pokémon</Link> or a{' '}
          <Link to="/cards">Trainer / Energy card</Link> and tick{' '}
          <strong>"I have it"</strong>.
        </p>
      )}

      {owned.size > 0 && (
        <>
          <div className="controls">
            <input
              type="search"
              placeholder="Search your cards or sets…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          {!activeGroup && (
            <>
              <div className="set-grid">
                {groups.map((group) => (
                  <button
                    key={group.id}
                    type="button"
                    className="set-tile"
                    style={{
                      font: 'inherit',
                      color: 'inherit',
                      cursor: 'pointer',
                    }}
                    onClick={() => setSelectedSet(group.id)}
                  >
                    <span className="set-logo">
                      <SetLogo
                        set={group}
                        fallback={
                          <span className="set-logo-text">{group.name}</span>
                        }
                      />
                    </span>
                    <span className="set-name">{group.name}</span>
                    <span className="set-meta">
                      You have {group.cards.length} card
                      {group.cards.length === 1 ? '' : 's'}
                    </span>
                  </button>
                ))}
              </div>

              {!groups.length && (
                <p className="message">
                  No cards or sets match “{search}”.
                </p>
              )}
            </>
          )}

          {activeGroup && (
            <section className="tcg">
              <button
                type="button"
                className="back"
                onClick={() => setSelectedSet(null)}
              >
                ← Back to sets
              </button>

              <h2>{activeGroup.name} — cards you have</h2>

              <div className="tcg-grid">
                {activeGroup.cards.map((card) => (
                  <div key={card.id} className="tcg-card is-owned">
                    <CardImage
                      card={card}
                      onClick={() => setZoomed(card)}
                    />

                    <Link to={cardLink(card)} className="tcg-name">
                      {card.name}
                    </Link>

                    <span className="tcg-set">
                      {card.number}
                      {card.setTotal ? `/${card.setTotal}` : ''}
                    </span>

                    {card.rarity && (
                      <span className="tcg-set">{card.rarity}</span>
                    )}

                    <button
                      type="button"
                      className="own-btn remove-btn"
                      onClick={() => toggle(card.id)}
                      aria-label={`Remove ${card.name} from your collection`}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      <CardViewer
        card={zoomed}
        onClose={() => setZoomed(null)}
      />
    </section>
  )
}