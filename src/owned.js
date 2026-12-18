// The cards you ticked "I have it" on (saved in this browser only)
import { useEffect, useState } from 'react'

const KEY = 'owned-cards'
const EVENT = 'owned-change'

export function loadOwned() {
  try { return new Set(JSON.parse(localStorage.getItem(KEY)) || []) } catch { return new Set() }
}

export function saveOwned(set) {
  try { localStorage.setItem(KEY, JSON.stringify([...set])) } catch { /* ignore */ }
  window.dispatchEvent(new Event(EVENT)) // tell the rest of the page (e.g. the header count)
}

export function toggleOwned(id) {
  const next = loadOwned()
  next.has(id) ? next.delete(id) : next.add(id)
  saveOwned(next)
  return next
}

// React hook: the owned set, kept up to date everywhere on the page
export function useOwned() {
  const [owned, setOwned] = useState(loadOwned)
  useEffect(() => {
    const update = () => setOwned(loadOwned())
    window.addEventListener(EVENT, update)
    window.addEventListener('storage', update) // other browser tabs
    return () => {
      window.removeEventListener(EVENT, update)
      window.removeEventListener('storage', update)
    }
  }, [])
  return [owned, (id) => setOwned(toggleOwned(id))]
}
