import { useEffect, useState } from 'react'

const KEY = 'pokedex-wishlist'
const EVENT = 'wishlist-change'

function loadWishlist() {
  try {
    const items = JSON.parse(localStorage.getItem(KEY) || '[]')
    return Array.isArray(items) ? items : []
  } catch {
    return []
  }
}

export default function WishlistButton({ card }) {
  const [saved, setSaved] = useState(() => loadWishlist().some((item) => item.id === card.id))

  useEffect(() => {
    const update = () => setSaved(loadWishlist().some((item) => item.id === card.id))
    window.addEventListener(EVENT, update)
    window.addEventListener('storage', update)
    return () => {
      window.removeEventListener(EVENT, update)
      window.removeEventListener('storage', update)
    }
  }, [card.id])

  const toggle = () => {
    const items = loadWishlist()
    const existing = items.some((item) => item.id === card.id)
    const next = existing
      ? items.filter((item) => item.id !== card.id)
      : [...items, {
          id: card.id,
          name: card.name,
          number: card.number,
          setName: card.setName,
          image: card.image,
          wanted: 1,
        }]
    try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* browser storage may be unavailable */ }
    setSaved(!existing)
    window.dispatchEvent(new Event(EVENT))
  }

  return (
    <button
      type="button"
      className={`wish-btn ${saved ? 'on' : ''}`}
      aria-pressed={saved}
      onClick={toggle}
    >
      {saved ? '♥ Wishlisted' : '♡ Wishlist'}
    </button>
  )
}
