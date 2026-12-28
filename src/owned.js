// Owned card quantities are saved in this browser's local storage.
import { useEffect, useState } from 'react'
import { mergeOwned, normalizeOwned, OWNED_BACKUP_APP, parseOwnedBackup, totalOwnedCopies } from './ownedData.js'

const KEY = 'owned-cards'
const EVENT = 'owned-change'

export function loadOwned() {
  let value
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return new Map()
    value = JSON.parse(raw)
  } catch {
    return new Map()
  }
  const owned = normalizeOwned(value)
  // Migrate the previous stored string array to ID -> quantity data.
  if (Array.isArray(value)) {
    try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(owned))) } catch { /* keep the loaded collection in memory */ }
  }
  return owned
}

export function saveOwned(owned) {
  try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(owned))) } catch { /* ignore */ }
  window.dispatchEvent(new Event(EVENT))
}

export function toggleOwned(id) {
  const next = loadOwned()
  if (next.has(id)) next.delete(id)
  else next.set(id, 1)
  saveOwned(next)
  return next
}

export function addOwned(id, amount = 1) {
  const next = loadOwned()
  next.set(id, (next.get(id) ?? 0) + amount)
  saveOwned(next)
  return next
}

export function removeOwned(id, amount = 1) {
  const next = loadOwned()
  const remaining = (next.get(id) ?? 0) - amount
  if (remaining > 0) next.set(id, remaining)
  else next.delete(id)
  saveOwned(next)
  return next
}

export function useOwned() {
  const [owned, setOwned] = useState(loadOwned)
  useEffect(() => {
    const update = () => setOwned(loadOwned())
    window.addEventListener(EVENT, update)
    window.addEventListener('storage', update)
    return () => {
      window.removeEventListener(EVENT, update)
      window.removeEventListener('storage', update)
    }
  }, [])
  return [owned, (id) => setOwned(toggleOwned(id)), (id) => setOwned(addOwned(id)), (id) => setOwned(removeOwned(id))]
}

export function exportOwned() {
  const owned = loadOwned()
  const cards = [...owned].sort(([a], [b]) => a.localeCompare(b)).map(([id, qty]) => ({ id, qty }))
  const data = { app: OWNED_BACKUP_APP, version: 2, savedAt: new Date().toISOString(), count: totalOwnedCopies(owned), cards }
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = Object.assign(document.createElement('a'), {
    href: url,
    download: `pokedex-collection-${new Date().toISOString().slice(0, 10)}.json`,
  })
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return totalOwnedCopies(owned)
}

export async function importOwned(file) {
  const imported = parseOwnedBackup(await file.text())
  const current = loadOwned()
  const before = totalOwnedCopies(current)
  const merged = mergeOwned(current, imported)
  saveOwned(merged)
  return { added: totalOwnedCopies(merged) - before, total: totalOwnedCopies(merged), cards: merged.size }
}
