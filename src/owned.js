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

// ---------- Backup: download / load your collection as a small file ----------
const BACKUP_APP = 'pokedex-card-collection'

// Downloads "pokedex-collection-2026-12-18.json" with the IDs of every card you own
export function exportOwned() {
  const cards = [...loadOwned()].sort()
  const data = { app: BACKUP_APP, version: 1, savedAt: new Date().toISOString(), count: cards.length, cards }
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = Object.assign(document.createElement('a'), {
    href: url,
    download: `pokedex-collection-${new Date().toISOString().slice(0, 10)}.json`,
  })
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return cards.length
}

// Loads a backup file and ADDS its cards to what you already have (nothing is deleted)
export async function importOwned(file) {
  let data
  try { data = JSON.parse(await file.text()) } catch { throw new Error('That file is not a collection backup.') }
  const list = Array.isArray(data) ? data : data?.cards
  if (!Array.isArray(list)) throw new Error('That file is not a collection backup.')
  const ids = list.filter((id) => typeof id === 'string' && id.length < 60 && /^[\w.%!?'-]+$/.test(id))
  const current = loadOwned()
  const before = current.size
  ids.forEach((id) => current.add(id))
  saveOwned(current)
  return { added: current.size - before, total: current.size }
}
