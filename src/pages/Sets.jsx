import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { getSeriesWithSets } from '../api.js'
import SetLogo from '../components/SetLogo.jsx'
import { useOwned } from '../owned.js'
import useListParams from '../hooks/useListParams.js'
import RetryMessage from '../components/RetryMessage.jsx'

// All sets, grouped by series (newest first)
export default function Sets() {
  const [series, setSeries] = useState(null)
  const [error, setError] = useState('')
  const [owned] = useOwned()
  const [params, update] = useListParams('sets-scroll', !!series)
  const search = params.get('q') ?? ''

  useEffect(() => {
    getSeriesWithSets().then(setSeries).catch(() => setError('Could not load sets right now. Try again later.'))
  }, [])

  // how many of your cards are in each set ("sv08-167" -> "sv08")
  const ownedPerSet = useMemo(() => {
    const cardsBySet = new Map()
    for (const id of owned.keys()) {
      const cardId = id.split('::variant:')[0]
      const set = cardId.slice(0, cardId.lastIndexOf('-'))
      if (!cardsBySet.has(set)) cardsBySet.set(set, new Set())
      cardsBySet.get(set).add(cardId)
    }
    return new Map([...cardsBySet].map(([set, cards]) => [set, cards.size]))
  }, [owned])

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (series ?? [])
      .map((s) => ({ ...s, sets: s.sets.filter((x) => !q || x.name.toLowerCase().includes(q) || s.name.toLowerCase().includes(q)) }))
      .filter((s) => s.sets.length)
  }, [series, search])

  if (error) return <RetryMessage>{error}</RetryMessage>
  if (!series) return <p className="message">Loading sets…</p>

  return (
    <>
      {import.meta.env.DEV && (
        <p className="tcg-hint"><Link to="/missing">🖼 See all cards without a picture</Link> (only you see this)</p>
      )}
      <div className="controls">
        <input type="search" placeholder="Search sets…" value={search} onChange={(e) => update({ q: e.target.value })} />
      </div>
      {shown.map((s) => (
        <section key={s.id} className="series">
          <h2>{s.name}</h2>
          <div className="set-grid">
            {s.sets.map((x) => {
              const have = ownedPerSet.get(x.id) ?? 0
              const total = x.total ?? 0
              const percent = total ? Math.min(100, Math.round((have / total) * 100)) : 0
              return (
                <Link key={x.id} to={`/sets/${x.id}`} className="set-tile">
                  <div className="set-logo">
                    <SetLogo set={x} fallback={<span className="set-logo-text">{s.name}</span>} />
                  </div>
                  <span className="set-name">{x.name}</span>
                  <span className="set-meta">
                    {total ? `${have} / ${total} cards · ${percent}%` : `${have} cards collected`}
                  </span>
                  {total > 0 && (
                    <span className="set-progress" role="progressbar" aria-label={`${x.name} collection progress`} aria-valuemin="0" aria-valuemax={total} aria-valuenow={Math.min(have, total)}>
                      <span style={{ width: `${percent}%` }} />
                    </span>
                  )}
                </Link>
              )
            })}
          </div>
        </section>
      ))}
      {!shown.length && <p className="message">No sets match "{search}".</p>}
    </>
  )
}
