import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { getNoPictureCards, backupImage } from '../api.js'
import CardImage from '../components/CardImage.jsx'
import useListParams from '../hooks/useListParams.js'
import RetryMessage from '../components/RetryMessage.jsx'

// Remember which cards the backup server has, so the check only runs once a week
const CACHE_KEY = 'backup-picture-check'
const WEEK = 7 * 24 * 60 * 60 * 1000
function loadChecks() {
  try {
    const saved = JSON.parse(localStorage.getItem(CACHE_KEY))
    if (saved && Date.now() - saved.at < WEEK) return saved.results
  } catch { /* ignore */ }
  return {}
}
function saveChecks(results) {
  try { localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), results })) } catch { /* ignore */ }
}

// Does the backup server have a real picture? (it answers unknown cards with a 640x892 placeholder)
function backupHas(id) {
  return new Promise((resolve) => {
    const img = new Image()
    const timer = setTimeout(() => resolve(null), 15000)
    img.onload = () => { clearTimeout(timer); resolve(!(img.naturalWidth === 640 && img.naturalHeight === 892)) }
    img.onerror = () => { clearTimeout(timer); resolve(false) }
    img.src = backupImage(id)
  })
}

// Cards that still need a picture: TCGdex has none, the backup has none, and you haven't added one.
// Save your picture in src/card-pictures/ named after the card ID and the card drops off this list.
export default function Missing() {
  const [sets, setSets] = useState(null)
  const [error, setError] = useState('')
  const [checks, setChecks] = useState(loadChecks) // card id -> true (backup has it) / false (missing)
  const [params, update] = useListParams('missing-scroll', !!sets)
  const setFilter = params.get('set') ?? ''
  const search = params.get('q') ?? ''

  useEffect(() => {
    getNoPictureCards().then(setSets).catch(() => setError('Could not load the card list. Try again later.'))
  }, [])

  // Check every card we haven't checked yet, 12 at a time, in the background
  useEffect(() => {
    if (!sets) return
    let cancelled = false
    const todo = sets.flatMap((s) => s.cards.map((c) => c.id)).filter((id) => !(id in checks))
    if (!todo.length) return
    const found = { ...checks }
    let i = 0
    let pending = 0
    const flush = () => { if (!cancelled) { setChecks({ ...found }); saveChecks(found) } }
    const worker = async () => {
      while (!cancelled && i < todo.length) {
        const id = todo[i++]
        const has = await backupHas(id)
        if (has !== null) found[id] = has
        if (++pending % 40 === 0) flush()
      }
    }
    Promise.all(Array.from({ length: 12 }, worker)).then(flush)
    return () => { cancelled = true }
  }, [sets]) // eslint-disable-line react-hooks/exhaustive-deps

  const allCards = useMemo(() => (sets ?? []).flatMap((s) => s.cards), [sets])
  const checkedCount = allCards.filter((c) => c.id in checks).length
  const checking = sets && checkedCount < allCards.length

  // Only cards confirmed missing everywhere
  const missingSets = useMemo(
    () => (sets ?? [])
      .map((s) => ({ ...s, cards: s.cards.filter((c) => checks[c.id] === false) }))
      .filter((s) => s.cards.length)
      .sort((a, b) => b.cards.length - a.cards.length),
    [sets, checks]
  )
  const totalMissing = missingSets.reduce((n, s) => n + s.cards.length, 0)

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase()
    return missingSets
      .filter((s) => !setFilter || s.id === setFilter)
      .map((s) => ({ ...s, cards: s.cards.filter((c) => !q || c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q)) }))
      .filter((s) => s.cards.length)
  }, [missingSets, setFilter, search])

  if (error) return <RetryMessage>{error}</RetryMessage>
  if (!sets) return <p className="message">Finding cards without a picture…</p>

  return (
    <section className="missing">
      <h1>Missing pictures</h1>
      <p className="set-meta">
        These cards have no picture anywhere yet. Save your picture in <code>src/card-pictures/</code> named after
        the card ID (for example <code>mep-002.jpg</code>), refresh, and the card drops off this list.
      </p>
      <p className="tcg-hint">
        {checking
          ? <>Checking the backup server… {checkedCount} / {allCards.length} cards checked. <strong>{totalMissing} still need a picture so far.</strong></>
          : <><strong>{totalMissing} cards still need a picture.</strong></>}
      </p>

      <div className="controls">
        <input type="search" placeholder="Search by card name or ID…" value={search} onChange={(e) => update({ q: e.target.value })} />
        <select value={setFilter} onChange={(e) => update({ set: e.target.value })} className="set-select">
          <option value="">All sets ({missingSets.length})</option>
          {missingSets.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.cards.length})</option>)}
        </select>
      </div>

      {shown.map((s) => (
        <div key={s.id} className="tcg">
          <h3><Link to={`/sets/${s.id}`} className="set-link">{s.name}</Link> ({s.cards.length})</h3>
          <div className="tcg-grid">
            {s.cards.map((c) => (
              <div key={c.id} className="tcg-card">
                <CardImage card={c} className="" />
                <span className="tcg-name">{c.name}</span>
                <span className="tcg-set">#{c.number} · <code>{c.id}</code></span>
              </div>
            ))}
          </div>
        </div>
      ))}
      {!shown.length && !checking && (
        <p className="message">{totalMissing ? 'No cards match.' : 'Every card has a picture. Nothing left to add!'}</p>
      )}
    </section>
  )
}
