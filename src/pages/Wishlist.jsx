import { useEffect, useMemo, useState } from 'react'
import CardImage from '../components/CardImage.jsx'
import CardViewer from '../components/CardViewer.jsx'
import { searchTCGCards } from '../api.js'
import { loadOwned, saveOwned, useOwned } from '../owned.js'
import { createBackup, datedFilename, downloadBackup } from '../backupUtils.js'
import { mergeWishlist, parseWishlistBackup, WISHLIST_BACKUP_APP, WISHLIST_KEY } from '../wishlistData.js'

const WISHLIST_EVENT = 'wishlist-change'

function loadWishlist() {
  try {
    const value = JSON.parse(localStorage.getItem(WISHLIST_KEY) || '[]')
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

function saveWishlist(items) {
  try { localStorage.setItem(WISHLIST_KEY, JSON.stringify(items)) } catch { /* browser storage may be unavailable */ }
  window.dispatchEvent(new Event(WISHLIST_EVENT))
}

export default function Wishlist() {
  const [owned] = useOwned()
  const [items, setItems] = useState(loadWishlist)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [backupMessage, setBackupMessage] = useState('')
  const [zoomed, setZoomed] = useState(null)

  useEffect(() => {
    const update = () => setItems(loadWishlist())
    window.addEventListener(WISHLIST_EVENT, update)
    window.addEventListener('storage', update)
    return () => {
      window.removeEventListener(WISHLIST_EVENT, update)
      window.removeEventListener('storage', update)
    }
  }, [])

  useEffect(() => {
    const term = query.trim()
    if (term.length < 2) {
      setResults([])
      setLoading(false)
      setError('')
      return undefined
    }
    let active = true
    setLoading(true)
    setError('')
    const timer = setTimeout(() => {
      searchTCGCards(term)
        .then((cards) => { if (active) setResults(cards) })
        .catch(() => { if (active) setError('Could not search cards right now. Please try again.') })
        .finally(() => { if (active) setLoading(false) })
    }, 250)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [query])

  const itemIds = useMemo(() => new Set(items.map((item) => item.id)), [items])

  const updateItems = (change) => {
    const next = change(items)
    setItems(next)
    saveWishlist(next)
  }

  const addToWishlist = (card) => updateItems((current) => {
    const existing = current.find((item) => item.id === card.id)
    if (existing) return current.map((item) => item.id === card.id ? { ...item, wanted: item.wanted + 1 } : item)
    return [...current, {
      id: card.id,
      name: card.name,
      number: card.number,
      setName: card.setName,
      image: card.image,
      wanted: 1,
    }]
  })

  const changeWanted = (id, amount) => updateItems((current) => current
    .map((item) => item.id === id ? { ...item, wanted: item.wanted + amount } : item)
    .filter((item) => item.wanted > 0))

  const markAcquired = (item) => {
    const nextOwned = loadOwned()
    nextOwned.add(item.id)
    saveOwned(nextOwned)
    changeWanted(item.id, -1)
  }

  const totalWanted = items.reduce((total, item) => total + item.wanted, 0)

  const exportWishlist = () => {
    downloadBackup(createBackup(WISHLIST_BACKUP_APP, 'items', items), datedFilename('pokedex-wishlist'))
    setBackupMessage(`Exported ${items.length} wishlist entr${items.length === 1 ? 'y' : 'ies'}.`)
  }

  const importWishlist = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const imported = parseWishlistBackup(await file.text())
      const merged = mergeWishlist(items, imported)
      setItems(merged)
      saveWishlist(merged)
      setBackupMessage(`Imported ${imported.length} entr${imported.length === 1 ? 'y' : 'ies'}; ${merged.length} total.`)
    } catch (cause) {
      setBackupMessage(cause.message || 'Could not import that wishlist backup.')
    }
  }

  return (
    <section className="wishlist-page">
      <h1>Wishlist</h1>
      <p className="count">Save cards you’re looking for and track how many you still want.</p>

      <div className="backup-controls">
        <button type="button" onClick={exportWishlist} disabled={!items.length}>Export wishlist</button>
        <label className="backup-file-button">
          Import wishlist
          <input type="file" accept="application/json,.json" onChange={importWishlist} />
        </label>
        <span>Import merges by card ID.</span>
      </div>
      {backupMessage && <p className="backup-message" role="status">{backupMessage}</p>}

      <label className="sr-only" htmlFor="wishlist-search">Search Pokémon cards</label>
      <input
        id="wishlist-search"
        className="wishlist-search"
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search Pokémon, Trainers, or Energy…"
      />

      {query.trim().length === 1 && <p className="wishlist-hint">Type at least 2 letters to search.</p>}
      {loading && <p className="wishlist-hint">Searching cards…</p>}
      {error && <p className="deck-error" role="alert">{error}</p>}
      {!loading && query.trim().length >= 2 && !error && results.length === 0 && <p className="wishlist-hint">No matching cards found.</p>}

      {results.length > 0 && (
        <section className="wishlist-search-results" aria-label="Card search results">
          <h2>Search results</h2>
          <div className="wishlist-grid">
            {results.map((card) => (
              <article className="wishlist-card" key={card.id}>
                <CardImage card={card} className="wishlist-image" links={false} onClick={() => setZoomed(card)} />
                <div className="wishlist-card-info">
                  <strong>{card.name}</strong>
                  <small>{card.setName} · {card.number}</small>
                </div>
                <button type="button" className="wishlist-action" onClick={() => addToWishlist(card)}>
                  {itemIds.has(card.id) ? 'Add one more' : 'Add to wishlist'}
                </button>
              </article>
            ))}
          </div>
        </section>
      )}

      <section className="wishlist-list">
        <div className="wishlist-heading">
          <h2>Cards I want</h2>
          <span>{totalWanted} wanted {totalWanted === 1 ? 'card' : 'cards'}</span>
        </div>
        {items.length === 0 ? (
          <p className="wishlist-empty">Your wishlist is empty. Search for a card above to add it.</p>
        ) : (
          <div className="wishlist-grid">
            {items.map((item) => (
              <article className="wishlist-card" key={item.id}>
                <CardImage card={item} className="wishlist-image" links={false} onClick={() => setZoomed(item)} />
                <div className="wishlist-card-info">
                  <strong>{item.name}</strong>
                  <small>{item.setName} · {item.number}</small>
                  <small>{owned.has(item.id) ? 'In your collection' : 'Not in your collection'}</small>
                </div>
                <div className="wishlist-quantity" aria-label={`Want ${item.wanted}`}>
                  <button type="button" onClick={() => changeWanted(item.id, -1)} aria-label={`Want one fewer ${item.name}`}>−</button>
                  <span>{item.wanted} wanted</span>
                  <button type="button" onClick={() => changeWanted(item.id, 1)} aria-label={`Want one more ${item.name}`}>+</button>
                </div>
                <button type="button" className="wishlist-action" onClick={() => markAcquired(item)}>
                  Mark one acquired
                </button>
                <button type="button" className="wishlist-remove" onClick={() => updateItems((current) => current.filter((entry) => entry.id !== item.id))}>
                  Remove
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      <CardViewer card={zoomed} onClose={() => setZoomed(null)} />
    </section>
  )
}
