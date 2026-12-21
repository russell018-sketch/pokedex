import { useCallback, useEffect, useMemo, useState } from 'react'
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom'
import { getSet, getSetRarities, SET_GROUPS } from '../api.js'
import CardImage from '../components/CardImage.jsx'
import SetLogo from '../components/SetLogo.jsx'
import { useOwned } from '../owned.js'
import CardViewer from '../components/CardViewer.jsx'
import OwnedButton from '../components/OwnedButton.jsx'
import WishlistButton from '../components/WishlistButton.jsx'
import useListParams from '../hooks/useListParams.js'

// Every card in one set, in number order, with rarity badges and your progress
export default function SetDetail() {
  const { setId } = useParams()
  // key: a fresh page (and fresh scroll memory) for every set
  return <SetPage key={setId} setId={setId} />
}

function SetPage({ setId }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [set, setSet] = useState(null)
  const [rarities, setRarities] = useState(null)
  const [error, setError] = useState('')
  const [owned, toggle] = useOwned()
  const [zoomed, setZoomed] = useState(null)
  const closeViewer = useCallback(() => setZoomed(null), [])

  // Filter, search and scroll position are remembered, so a refresh or coming back keeps your place
  const [params, update] = useListParams(`set-scroll:${setId}`, !!set && !!rarities)
  const filter = params.get('r') ?? 'ALL' // 'ALL' or a rarity group key
  const search = params.get('q') ?? ''
  const setFilter = (f) => update({ r: f === 'ALL' ? '' : f })
  const setSearch = (q) => update({ q })

  useEffect(() => {
    getSet(setId).then(setSet).catch(() => setError('Could not load this set. Try again later.'))
    getSetRarities(setId).then(setRarities).catch(() => setRarities(new Map()))
  }, [setId])

  const cards = useMemo(
    () => (set?.cards ?? []).map((c) => ({ ...c, group: rarities?.get(c.id) ?? 'OTHER' })),
    [set, rarities]
  )
  const groups = SET_GROUPS.map((g) => ({ ...g, count: cards.filter((c) => c.group === g.key).length }))

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase()
    return cards.filter((c) =>
      (!q || c.name.toLowerCase().includes(q) || c.number.toLowerCase() === q) &&
      (filter === 'ALL' || c.group === filter)
    )
  }, [cards, search, filter])

  if (error) return <p className="message">{error} <Link to="/sets">Back</Link></p>
  if (!set) return <p className="message">Loading set…</p>

  const have = cards.filter((c) => owned.has(c.id)).length
  const pct = cards.length ? Math.round((have / cards.length) * 100) : 0
  const official = set.cardCount?.official
  const groupShort = (key) => (key === 'OTHER' ? 'Rarity not listed yet' : SET_GROUPS.find((g) => g.key === key)?.short)

  return (
    <article className="detail set-detail">
      <Link
        to="/sets"
        className="back"
        onClick={(e) => { if (location.key !== 'default') { e.preventDefault(); navigate(-1) } }}
      >
        ← Back to sets
      </Link>

      <div className="set-head">
        <SetLogo set={set} className="set-head-logo" />
        <div>
          <h1>{set.name}</h1>
          <p className="set-meta">
            {set.serie?.name}{set.releaseDate ? ` · Released ${set.releaseDate}` : ''} · {cards.length} cards
            {official && cards.length > official ? ` (${official} + ${cards.length - official} secret)` : ''}
          </p>
        </div>
      </div>

      <div className="progress">
        <div className="progress-bar"><div style={{ width: `${pct}%` }} /></div>
        <span>You have <strong>{have}</strong> / {cards.length} ({pct}%){have === cards.length && cards.length > 0 ? ' — master set complete! 🎉' : ''}</span>
      </div>

      <div className="controls">
        <input type="search" placeholder="Search this set by name or number…" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <div className="tcg-badges">
        <button className={`badge all ${filter === 'ALL' ? 'active' : ''}`} onClick={() => setFilter('ALL')}>All ({cards.length})</button>
        {rarities && groups.filter((g) => g.count).map((g) => (
          <button key={g.key} className={`badge yes ${filter === g.key ? 'active' : ''}`} title={g.title}
            onClick={() => setFilter(filter === g.key ? 'ALL' : g.key)}>
            {g.short} ({g.count})
          </button>
        ))}
      </div>
      {!rarities && <p className="tcg-hint">Loading rarities…</p>}

      <div className="tcg-grid">
        {shown.map((c) => (
          <div key={c.id} className={`tcg-card ${owned.has(c.id) ? 'is-owned' : ''}`}>
            <CardImage card={c} onClick={() => setZoomed(c)} />
            <button type="button" className="tcg-name name-btn" onClick={() => setZoomed(c)} title="Show card details">{c.name}</button>
            <span className="tcg-set">
              #{c.number}{official ? `/${official}` : ''}{groupShort(c.group) ? ` · ${groupShort(c.group)}` : ''}
            </span>
            <OwnedButton owned={owned.has(c.id)} onToggle={() => toggle(c.id)} />
            <WishlistButton card={c} />
          </div>
        ))}
      </div>
      {!shown.length && <p className="message">No cards match.</p>}

      <CardViewer card={zoomed} onClose={closeViewer} />
    </article>
  )
}
