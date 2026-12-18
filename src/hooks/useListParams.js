import { useEffect, useLayoutEffect, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'

// Keeps a list page's search/filter/"load more" in the URL (?q=...&n=...)
// and brings back the scroll position when you return to the page.
export default function useListParams(storageKey, ready) {
  const [params, setParams] = useSearchParams()

  function update(changes) {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(changes)) {
      if (v === '' || v == null) next.delete(k)
      else next.set(k, v)
    }
    setParams(next, { replace: true }) // replace: don't fill the Back button history
  }

  const listKey = params.toString()
  const restored = useRef(false)
  useLayoutEffect(() => {
    if (!ready || restored.current) return
    restored.current = true
    try {
      const saved = JSON.parse(sessionStorage.getItem(storageKey))
      if (saved && saved.key === listKey) window.scrollTo(0, saved.y)
      else window.scrollTo(0, 0) // first visit: start at the top
    } catch { window.scrollTo(0, 0) }
  }, [ready, listKey, storageKey])

  useEffect(() => {
    if (!ready) return
    const save = () => sessionStorage.setItem(storageKey, JSON.stringify({ key: listKey, y: window.scrollY }))
    window.addEventListener('scroll', save, { passive: true })
    return () => window.removeEventListener('scroll', save)
  }, [ready, listKey, storageKey])

  return [params, update]
}
