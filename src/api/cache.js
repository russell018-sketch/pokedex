// Shared request cache for PokéAPI and TCGdex.
// Results are cached in memory and in browser Cache Storage for one day.
export const cache = new Map()
const DAY = 24 * 60 * 60 * 1000
const REQUEST_TIMEOUT = 20_000
const saved = typeof caches !== 'undefined' ? caches.open('pokedex-api-v1').catch(() => null) : Promise.resolve(null)

async function loadJSON(url) {
  const box = await saved
  if (box) {
    const hit = await box.match(url).catch(() => null)
    if (hit && Date.now() - Number(hit.headers.get('x-saved-at')) < DAY) return hit.json()
  }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT)
  try {
    const res = await fetch(url, { signal: controller.signal })
    if (!res.ok) throw new Error(`Request failed: ${res.status}`)
    const text = await res.text()
    if (box) {
      box.put(url, new Response(text, { headers: { 'content-type': 'application/json', 'x-saved-at': String(Date.now()) } })).catch(() => {})
    }
    return JSON.parse(text)
  } finally {
    clearTimeout(timer)
  }
}

export async function getJSON(url) {
  if (!cache.has(url)) {
    const p = loadJSON(url)
    cache.set(url, p) // share one request between everyone asking at the same time
    p.catch(() => cache.delete(url))
  }
  return cache.get(url)
}
